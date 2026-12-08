import { CartItem, MenuCategory, MenuItem, PriceVariant, RestaurantInfo } from '../types/menu';

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_JSON_BYTES = 1_500_000; // 1.5 MB ceiling for imported JSON or stored blobs
const MAX_PRICE = 50_000;
const ALLOWED_TAGS = new Set(['spicy', 'popular', 'special', 'vegan', 'combo']);

export const ADMIN_CRED_STORAGE_KEY = 'salsabeel_admin_cred_v1';
const ADMIN_ATTEMPT_STORAGE_KEY = 'salsabeel_admin_attempts_v1';
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 60_000; // Base 60s cooldown, escalates progressively
const PBKDF2_ITERATIONS = 310_000; // OWASP PBKDF2-HMAC-SHA256 baseline

interface StoredAdminCredential {
  v: 1;
  alg: 'PBKDF2-SHA256';
  iter: number;
  salt: string;
  hash: string;
}

interface StoredAttemptState {
  count: number;
  lockedUntil: number;
}

/**
 * Recursively strips prototype-polluting keys from parsed JSON values.
 */
function stripDangerousKeys<T>(input: T, depth = 0): T {
  if (depth > 16 || input === null || typeof input !== 'object') {
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((el) => stripDangerousKeys(el, depth + 1)) as unknown as T;
  }
  const cleanObj: Record<string, unknown> = Object.create(null);
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (DANGEROUS_KEYS.has(k)) continue;
    cleanObj[k] = stripDangerousKeys(v, depth + 1);
  }
  return Object.assign({}, cleanObj) as T;
}

/**
 * Safely parses JSON with size limits and anti-prototype-pollution scrubbing.
 */
export function safeJsonParse<T>(raw: string | null): T | null {
  if (!raw || typeof raw !== 'string') return null;
  if (raw.length > MAX_JSON_BYTES) return null;
  try {
    const parsed = JSON.parse(raw);
    return stripDangerousKeys(parsed) as T;
  } catch {
    return null;
  }
}

/**
 * Strips HTML tags, dangerous URI schemes, invisible control characters, and enforces max length.
 */
export function sanitizeText(value: unknown, maxLen = 160, allowNewlines = false): string {
  if (typeof value !== 'string') return '';
  let cleaned = value
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/gi, '');
  cleaned = allowNewlines
    ? cleaned.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    : cleaned.replace(/[\u0000-\u001F\u007F]/g, ' ');
  return cleaned.trim().slice(0, maxLen);
}

/**
 * Sanitizes phone numbers to digits and optional leading '+' only.
 */
export function sanitizePhone(value: unknown, maxLen = 20): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/[^0-9]/g, '').slice(0, maxLen);
  return hasPlus && digits ? `+${digits}` : digits;
}

/**
 * Extracts strictly digits for WhatsApp wa.me links.
 */
export function sanitizeWhatsappDigits(value: unknown): string {
  if (typeof value !== 'string') return '';
  const digits = value.replace(/[^0-9]/g, '').slice(0, 15);
  return digits.length >= 8 ? digits : '';
}

/**
 * Validates and normalizes numeric prices within [0, MAX_PRICE].
 */
export function sanitizePrice(value: unknown, fallback = 0): number {
  const num = typeof value === 'number' ? value : typeof value === 'string' ? parseFloat(value) : NaN;
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.min(MAX_PRICE, Math.round(num * 100) / 100);
}

/**
 * Validates image URLs so only local app asset paths (/assets/...) or https URLs are permitted.
 */
export function sanitizeImageSrc(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) return undefined;
  if (trimmed.startsWith('/assets/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * Opens an external HTTPS link safely, mitigating reverse tabnabbing.
 */
export function openSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const win = window.open(parsed.toString(), '_blank', 'noopener,noreferrer');
    if (win) {
      win.opener = null;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Builds a validated HTTPS WhatsApp API URL (avoids wa.me default-app overrides toward WhatsApp Business).
 */
export function buildWhatsAppApiUrl(phoneDigits?: string, rawText?: string): string {
  const cleanDigits = phoneDigits ? sanitizeWhatsappDigits(phoneDigits) : '';
  const cleanText = typeof rawText === 'string' ? rawText.slice(0, 4000) : '';
  const queryParts: string[] = [];
  if (cleanDigits) queryParts.push(`phone=${cleanDigits}`);
  if (cleanText) queryParts.push(`text=${encodeURIComponent(cleanText)}`);
  const queryStr = queryParts.join('&');
  return `https://api.whatsapp.com/send${queryStr ? `?${queryStr}` : ''}`;
}

/**
 * Opens standard WhatsApp Messenger (com.whatsapp on Android, whatsapp:// on iOS)
 * so customers are not routed into WhatsApp Business when sending orders.
 */
export function openStandardWhatsApp(phoneDigits?: string, rawText?: string): boolean {
  const cleanDigits = phoneDigits ? sanitizeWhatsappDigits(phoneDigits) : '';
  const cleanText = typeof rawText === 'string' ? rawText.slice(0, 4000) : '';
  const queryParts: string[] = [];
  if (cleanDigits) queryParts.push(`phone=${cleanDigits}`);
  if (cleanText) queryParts.push(`text=${encodeURIComponent(cleanText)}`);
  const queryStr = queryParts.join('&');
  const httpsFallback = `https://api.whatsapp.com/send${queryStr ? `?${queryStr}` : ''}`;

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  if (isAndroid) {
    const intentUrl = `intent://send${queryStr ? `?${queryStr}` : ''}#Intent;scheme=whatsapp;package=com.whatsapp;S.browser_fallback_url=${encodeURIComponent(httpsFallback)};end`;
    try {
      window.location.assign(intentUrl);
      return true;
    } catch {
      return openSafeExternalUrl(httpsFallback);
    }
  }

  if (isIOS) {
    const iosUrl = `whatsapp://send${queryStr ? `?${queryStr}` : ''}`;
    try {
      window.location.assign(iosUrl);
      return true;
    } catch {
      return openSafeExternalUrl(httpsFallback);
    }
  }

  return openSafeExternalUrl(httpsFallback);
}

/**
 * Validates that an origin string is an http/https origin.
 */
export function sanitizeSafeOrigin(rawOrigin: string): string {
  try {
    const parsed = new URL(rawOrigin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // ignore invalid origin
  }
  return '';
}

/**
 * Validates stylesheet hrefs before cloning into a print popup window.
 */
export function isAllowedPrintStylesheetHref(href: string, currentOrigin: string): boolean {
  if (!href) return false;
  try {
    const parsed = new URL(href, currentOrigin);
    if (parsed.origin === currentOrigin) return true;
    return parsed.protocol === 'https:' && parsed.hostname === 'fonts.googleapis.com';
  } catch {
    return false;
  }
}

/**
 * Validates and sanitizes RestaurantInfo objects from storage or imported JSON.
 */
export function validateRestaurantInfo(
  raw: unknown,
  fallback: RestaurantInfo
): RestaurantInfo {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fallback;
  }
  const obj = raw as Record<string, unknown>;
  const name = sanitizeText(obj.name, 80) || fallback.name;
  const tagline = sanitizeText(obj.tagline, 120) || fallback.tagline;
  const address = sanitizeText(obj.address, 140) || fallback.address;
  const workingHours = sanitizeText(obj.workingHours, 100) || fallback.workingHours;
  const announcement = sanitizeText(obj.announcement, 220) || fallback.announcement;

  const rawPhones = Array.isArray(obj.deliveryPhones) ? obj.deliveryPhones : fallback.deliveryPhones;
  const deliveryPhones = rawPhones
    .map((p) => sanitizePhone(p))
    .filter((p) => p.length >= 6)
    .slice(0, 6);

  const whatsappNumber =
    sanitizeWhatsappDigits(obj.whatsappNumber) || sanitizeWhatsappDigits(fallback.whatsappNumber);

  return {
    name,
    tagline,
    deliveryPhones: deliveryPhones.length > 0 ? deliveryPhones : fallback.deliveryPhones,
    whatsappNumber,
    address,
    workingHours,
    announcement
  };
}

/**
 * Validates and sanitizes MenuCategory entries.
 */
export function validateMenuCategories(raw: unknown): MenuCategory[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 50) return null;
  const result: MenuCategory[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const c = entry as Record<string, unknown>;
    const id = sanitizeText(c.id, 60);
    const name = sanitizeText(c.name, 80);
    if (!id || !name) continue;
    const icon = sanitizeText(c.icon, 12) || '🍕';
    const subtitle = sanitizeText(c.subtitle, 200) || undefined;
    const sizeLabels = Array.isArray(c.sizeLabels)
      ? c.sizeLabels
          .map((lbl) => sanitizeText(lbl, 30))
          .filter(Boolean)
          .slice(0, 6)
      : undefined;
    result.push({ id, name, icon, subtitle, sizeLabels });
  }
  return result.length > 0 ? result : null;
}

/**
 * Validates and sanitizes MenuItem entries.
 */
export function validateMenuItems(raw: unknown): MenuItem[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 500) return null;
  const result: MenuItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const id = sanitizeText(item.id, 80);
    const name = sanitizeText(item.name, 100);
    const categoryId = sanitizeText(item.categoryId, 60);
    if (!id || !name || !categoryId) continue;

    const rawPrices = Array.isArray(item.prices) ? item.prices : [];
    const prices: PriceVariant[] = rawPrices
      .map((p) => {
        if (!p || typeof p !== 'object') return null;
        const pv = p as Record<string, unknown>;
        const label = sanitizeText(pv.label, 30) || 'السعر';
        const price = sanitizePrice(pv.price, -1);
        if (price < 0) return null;
        return { label, price };
      })
      .filter((v): v is PriceVariant => v !== null)
      .slice(0, 6);

    if (prices.length === 0) continue;

    const tags = Array.isArray(item.tags)
      ? (item.tags.filter(
          (t): t is NonNullable<MenuItem['tags']>[number] =>
            typeof t === 'string' && ALLOWED_TAGS.has(t)
        ))
      : undefined;

    result.push({
      id,
      name,
      categoryId,
      description: sanitizeText(item.description, 280) || undefined,
      prices,
      tags: tags && tags.length > 0 ? tags : undefined,
      image: sanitizeImageSrc(item.image),
      isAvailable: typeof item.isAvailable === 'boolean' ? item.isAvailable : undefined
    });
  }
  return result.length > 0 ? result : null;
}

/**
 * Validates an imported JSON backup payload before applying it to state.
 */
export function validateImportedBackup(
  rawText: string,
  fallbackRestaurant: RestaurantInfo
): {
  items: MenuItem[];
  categories: MenuCategory[];
  restaurant: RestaurantInfo;
} | null {
  const parsed = safeJsonParse<Record<string, unknown>>(rawText);
  if (!parsed || typeof parsed !== 'object') return null;

  const categories = validateMenuCategories(parsed.categories);
  const rawItems = validateMenuItems(parsed.items);
  if (!rawItems || !categories) return null;

  const validCategoryIds = new Set(categories.map((c) => c.id));
  const items = rawItems.filter((item) => validCategoryIds.has(item.categoryId));
  if (items.length === 0) return null;

  const restaurant = validateRestaurantInfo(parsed.restaurant, fallbackRestaurant);
  return { items, categories, restaurant };
}

/**
 * Validates CartItems from localStorage and verifies every item's price against the official menu catalog.
 */
export function reconcileCartWithMenu(raw: unknown, menuItems: MenuItem[]): CartItem[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const itemMap = new Map(menuItems.map((m) => [m.id, m]));
  const result: CartItem[] = [];

  for (const entry of raw.slice(0, 80)) {
    if (!entry || typeof entry !== 'object') continue;
    const c = entry as Record<string, unknown>;
    const itemId = sanitizeText(c.itemId, 80);
    const officialItem = itemMap.get(itemId);
    if (!officialItem) continue;

    const rawLabel = sanitizeText(c.variantLabel, 30);
    const isSingleFixed =
      officialItem.categoryId === 'sweet-crepes' ||
      officialItem.categoryId === 'calzone' ||
      (officialItem.categoryId === 'juices' && officialItem.prices.length <= 1);

    // Look up authoritative price variant from the official menu catalog
    const matchedVariant =
      officialItem.prices.find((p) => p.label.trim() === rawLabel.trim()) ||
      (officialItem.prices.length === 1 ? officialItem.prices[0] : undefined);

    if (!matchedVariant || matchedVariant.price <= 0) continue;

    const cleanVariantLabel =
      isSingleFixed ||
      !matchedVariant.label.trim() ||
      matchedVariant.label === 'السعر' ||
      matchedVariant.label === 'عادي'
        ? ''
        : matchedVariant.label;

    const rawQty = typeof c.quantity === 'number' ? Math.floor(c.quantity) : 0;
    if (!Number.isFinite(rawQty) || rawQty < 1) continue;
    const quantity = Math.min(99, rawQty);

    result.push({
      cartId: `${officialItem.id}-${cleanVariantLabel || 'single'}`,
      itemId: officialItem.id,
      name: officialItem.name,
      variantLabel: cleanVariantLabel,
      price: sanitizePrice(matchedVariant.price),
      quantity,
      notes: sanitizeText(c.notes, 160) || undefined
    });
  }

  return result;
}

// ================= Admin Passcode Authentication (Web Crypto PBKDF2-SHA256) =================

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/[^0-9a-f]/gi, '');
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePasscodeHash(passcode: string, saltHex: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const enc = new TextEncoder();
  const saltBytes = hexToBytes(saltHex);

  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(passcode),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const derivedBits = await window.crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes.buffer as ArrayBuffer,
        iterations,
        hash: 'SHA-256'
      },
      keyMaterial,
      256
    );
    return bytesToHex(new Uint8Array(derivedBits));
  }

  throw new Error('Web Crypto SubtleCrypto API unavailable in this browser context.');
}

function getStoredAdminCredential(): StoredAdminCredential | null {
  try {
    const parsed = safeJsonParse<StoredAdminCredential>(
      localStorage.getItem(ADMIN_CRED_STORAGE_KEY)
    );
    if (
      parsed &&
      parsed.v === 1 &&
      parsed.alg === 'PBKDF2-SHA256' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string' &&
      typeof parsed.iter === 'number' &&
      parsed.salt.length === 32 &&
      parsed.hash.length === 64
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function hasAdminPasscode(): boolean {
  return getStoredAdminCredential() !== null;
}

function getAttemptState(): StoredAttemptState {
  const parsed = safeJsonParse<StoredAttemptState>(
    localStorage.getItem(ADMIN_ATTEMPT_STORAGE_KEY)
  );
  if (!parsed || typeof parsed.count !== 'number' || typeof parsed.lockedUntil !== 'number') {
    return { count: 0, lockedUntil: 0 };
  }
  return {
    count: Math.max(0, Math.floor(parsed.count)),
    lockedUntil: Math.max(0, parsed.lockedUntil)
  };
}

function setAttemptState(state: StoredAttemptState) {
  try {
    localStorage.setItem(ADMIN_ATTEMPT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function getAdminLockoutRemainingSec(): number {
  const state = getAttemptState();
  const diff = state.lockedUntil - Date.now();
  return diff > 0 ? Math.ceil(diff / 1000) : 0;
}

const WEAK_PASSCODES = new Set([
  '123456',
  '1234567',
  '12345678',
  '123456789',
  '654321',
  '000000',
  '111111',
  '222222',
  '123123',
  'password',
  'qwerty',
  'admin1',
  'admin123',
  'salsabeel'
]);

export function validateNewPasscodeStrength(passcode: string): string | null {
  const clean = passcode.trim();
  if (clean.length < 6 || clean.length > 64) {
    return 'يجب أن يتكون رمز المرور من 6 أحرف أو أرقام على الأقل.';
  }
  if (WEAK_PASSCODES.has(clean.toLowerCase()) || /^(.)\1+$/.test(clean)) {
    return 'رمز المرور ضعيف أو متكرر. اختر رمزاً أقوى وأكثر تنوعاً.';
  }
  return null;
}

/**
 * Claims/sets the initial admin passcode (PBKDF2-SHA256 salted hash).
 * Rejects if a passcode already exists unless overwritten by an authenticated session via changeAdminPasscode.
 */
export async function setupInitialAdminPasscode(passcode: string): Promise<{ ok: boolean; error?: string }> {
  if (hasAdminPasscode()) {
    return { ok: false, error: 'تم تعيين رمز الإدارة مسبقاً.' };
  }
  const clean = passcode.trim();
  const strengthError = validateNewPasscodeStrength(clean);
  if (strengthError) {
    return { ok: false, error: strengthError };
  }

  const saltBytes = new Uint8Array(16);
  window.crypto.getRandomValues(saltBytes);
  const saltHex = bytesToHex(saltBytes);
  const hashHex = await derivePasscodeHash(clean, saltHex, PBKDF2_ITERATIONS);

  const cred: StoredAdminCredential = {
    v: 1,
    alg: 'PBKDF2-SHA256',
    iter: PBKDF2_ITERATIONS,
    salt: saltHex,
    hash: hashHex
  };

  localStorage.setItem(ADMIN_CRED_STORAGE_KEY, JSON.stringify(cred));
  setAttemptState({ count: 0, lockedUntil: 0 });
  return { ok: true };
}

/**
 * Verifies an entered passcode against the stored PBKDF2 hash with progressive brute-force lockout protection.
 */
export async function verifyAdminPasscode(
  passcode: string
): Promise<{ ok: boolean; error?: string; remainingSec?: number }> {
  const remainingSec = getAdminLockoutRemainingSec();
  if (remainingSec > 0) {
    return {
      ok: false,
      remainingSec,
      error: `تم قفل المحاولات مؤقتاً للحماية. انتظر ${remainingSec} ثانية.`
    };
  }

  const cred = getStoredAdminCredential();
  if (!cred) {
    return { ok: false, error: 'لم يتم إعداد رمز الإدارة بعد.' };
  }

  const clean = passcode.trim();
  const safeIter = Math.max(100_000, Math.min(1_000_000, cred.iter));
  const candidateHash = await derivePasscodeHash(clean, cred.salt, safeIter);
  const matches = timingSafeHexEqual(candidateHash, cred.hash);

  if (matches) {
    setAttemptState({ count: 0, lockedUntil: 0 });
    // Upgrade legacy 120k credential transparently to 310k iterations
    if (cred.iter < PBKDF2_ITERATIONS) {
      try {
        const saltBytes = new Uint8Array(16);
        window.crypto.getRandomValues(saltBytes);
        const newSalt = bytesToHex(saltBytes);
        const newHash = await derivePasscodeHash(clean, newSalt, PBKDF2_ITERATIONS);
        localStorage.setItem(
          ADMIN_CRED_STORAGE_KEY,
          JSON.stringify({
            v: 1,
            alg: 'PBKDF2-SHA256',
            iter: PBKDF2_ITERATIONS,
            salt: newSalt,
            hash: newHash
          })
        );
      } catch {
        // non-fatal upgrade fallback
      }
    }
    return { ok: true };
  }

  const current = getAttemptState();
  const nextCount = current.count + 1;

  if (nextCount >= MAX_FAILED_ATTEMPTS) {
    // Progressive lockout: 60s at 5, 300s (5m) at 8, 900s (15m) at 11+
    const multiplier = nextCount >= 11 ? 15 : nextCount >= 8 ? 5 : 1;
    const durationMs = LOCKOUT_DURATION_MS * multiplier;
    const lockedUntil = Date.now() + durationMs;
    setAttemptState({ count: nextCount, lockedUntil });
    const sec = Math.ceil(durationMs / 1000);
    return {
      ok: false,
      remainingSec: sec,
      error: `تم تجاوز الحد الأقصى للمحاولات الخاطئة. تم القفل مؤقتاً لمدة ${sec} ثانية.`
    };
  }

  setAttemptState({ count: nextCount, lockedUntil: 0 });
  const left = MAX_FAILED_ATTEMPTS - nextCount;
  return {
    ok: false,
    error: `رمز المرور غير صحيح. متبقي ${left} ${left === 1 ? 'محاولة' : 'محاولات'}.`
  };
}

/**
 * Updates the admin passcode after verifying the current passcode.
 */
export async function changeAdminPasscode(
  currentPasscode: string,
  newPasscode: string
): Promise<{ ok: boolean; error?: string }> {
  const verified = await verifyAdminPasscode(currentPasscode);
  if (!verified.ok) {
    return { ok: false, error: verified.error || 'رمز المرور الحالي غير صحيح.' };
  }
  const cleanNew = newPasscode.trim();
  const strengthError = validateNewPasscodeStrength(cleanNew);
  if (strengthError) {
    return { ok: false, error: strengthError };
  }

  const saltBytes = new Uint8Array(16);
  window.crypto.getRandomValues(saltBytes);
  const saltHex = bytesToHex(saltBytes);
  const hashHex = await derivePasscodeHash(cleanNew, saltHex, PBKDF2_ITERATIONS);

  const cred: StoredAdminCredential = {
    v: 1,
    alg: 'PBKDF2-SHA256',
    iter: PBKDF2_ITERATIONS,
    salt: saltHex,
    hash: hashHex
  };

  localStorage.setItem(ADMIN_CRED_STORAGE_KEY, JSON.stringify(cred));
  return { ok: true };
}
