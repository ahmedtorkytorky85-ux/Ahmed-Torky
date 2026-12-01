// Arabic Kashida (Tatweel 'ـ' U+0640) justification helper for Print Menu items.
// Stretches item names horizontally up to the price columns while preserving
// natural Arabic ligatures and never shrinking the font size.

const TATWEEL = '\u0640';

const LEFT_JOINING_ARABIC = new Set([
  'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'س', 'ش', 'ص', 'ض',
  'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن',
  'ه', 'ي', 'ئ'
]);

const ALL_ARABIC_LETTERS = new Set([
  ...LEFT_JOINING_ARABIC,
  'ا', 'أ', 'إ', 'آ', 'ى', 'د', 'ذ', 'ر', 'ز', 'و', 'ؤ', 'ة'
]);

const ALEF_FORMS = new Set(['ا', 'أ', 'إ', 'آ']);

let sharedMeasureCtx: CanvasRenderingContext2D | null = null;

function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (sharedMeasureCtx) return sharedMeasureCtx;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  sharedMeasureCtx = canvas.getContext('2d');
  return sharedMeasureCtx;
}

function canInsertKashidaAt(text: string, indexAfter: number): boolean {
  if (indexAfter < 0 || indexAfter >= text.length - 1) return false;
  const curr = text[indexAfter];
  const next = text[indexAfter + 1];
  if (!LEFT_JOINING_ARABIC.has(curr)) return false;
  if (!ALL_ARABIC_LETTERS.has(next)) return false;
  // Never break the "لا" ligature
  if (curr === 'ل' && ALEF_FORMS.has(next)) return false;
  // Never split leading "ال" definite article
  if (curr === 'ل' && indexAfter > 0 && text[indexAfter - 1] === 'ا') return false;
  return true;
}

/**
 * Finds the best character index AFTER which Kashida ('ـ') should be inserted,
 * matching classic printed Egyptian menu typography:
 * - كــــــــــــــــــريب ...
 * - مكــــــــــــرونة ...
 * - سنـــــــــــــــدوتش ...
 * - فطيــــــــــرة ...
 * - بيتزا مـــــــــــــــارجريتا
 */
function findKashidaAnchorIndex(name: string, categoryId?: string): number {
  const trimmed = name.trim();

  // Category/prefix-aware preferred stretch positions
  if (trimmed.startsWith('كريب ') && canInsertKashidaAt(trimmed, 0)) {
    return 0; // كـ...ـريب
  }
  if ((trimmed.startsWith('مكرونة ') || trimmed.startsWith('مكرونه ')) && canInsertKashidaAt(trimmed, 1)) {
    return 1; // مكـ...ـرونة
  }
  if (trimmed.startsWith('سندوتش ') && canInsertKashidaAt(trimmed, 1)) {
    return 1; // سنـ...ـدوتش
  }
  if ((trimmed.startsWith('فطيرة ') || trimmed.startsWith('فطيره ')) && canInsertKashidaAt(trimmed, 2)) {
    return 2; // فطيـ...ـرة
  }
  if (trimmed.startsWith('حواوشي ') && canInsertKashidaAt(trimmed, 0)) {
    return 0; // حـ...ـواوشي
  }
  if (trimmed.startsWith('كالزوني ') && canInsertKashidaAt(trimmed, 0)) {
    return 0; // كـ...ـالزوني
  }

  // For "بيتزا <flavor>", stretch inside the flavor word (just like بيتزا مـــــارجريتا)
  if ((categoryId === 'pizza' || trimmed.startsWith('بيتزا ')) && trimmed.startsWith('بيتزا ')) {
    for (let i = 6; i < trimmed.length - 1; i++) {
      if (canInsertKashidaAt(trimmed, i)) {
        return i;
      }
    }
  }

  // General fallback: first valid Arabic join in the name (preferring first word)
  for (let i = 0; i < trimmed.length - 1; i++) {
    if (canInsertKashidaAt(trimmed, i)) {
      return i;
    }
  }

  return -1;
}

export interface StretchKashidaOptions {
  name: string;
  categoryId?: string;
  targetWidthPx: number;
  fontSizePx: number;
  fontFamily?: string;
  fontWeight?: number | string;
  ctx?: CanvasRenderingContext2D;
}

/**
 * Dynamically justifies an Arabic item name with Kashida ('ـ') to fill `targetWidthPx`
 * cleanly right up to the price columns without ever shrinking the font size.
 */
export function stretchArabicWithKashida(opts: StretchKashidaOptions): string {
  const {
    name,
    categoryId,
    targetWidthPx,
    fontSizePx,
    fontFamily = 'Cairo, sans-serif',
    fontWeight = 900,
    ctx: externalCtx
  } = opts;

  const clean = name.trim();
  if (!clean || targetWidthPx <= 0) return name;

  const anchor = findKashidaAnchorIndex(clean, categoryId);
  if (anchor < 0) return clean;

  const ctx = externalCtx || getMeasureCtx();
  if (!ctx) return clean;

  ctx.save();
  ctx.font = `${fontWeight} ${fontSizePx}px ${fontFamily}`;

  const baseWidth = ctx.measureText(clean).width;
  // Leave a comfortable safety buffer and keep Kashida stretching moderate & balanced
  const usableTarget = targetWidthPx - 6;
  const remainingGap = usableTarget - baseWidth;
  if (remainingGap < 18) {
    ctx.restore();
    return clean;
  }

  // Cap stretch to a moderate, tasteful width (~55% of empty gap, max ~58px, max 10 tatweels)
  const moderateTarget = baseWidth + Math.min(remainingGap * 0.55, 58);

  const head = clean.slice(0, anchor + 1);
  const tail = clean.slice(anchor + 1);

  // Binary search exact Kashida count (1..10)
  let low = 1;
  let high = 10;
  let bestCount = 0;

  while (low <= high) {
    const mid = (low + high) >> 1;
    const candidate = `${head}${TATWEEL.repeat(mid)}${tail}`;
    const measured = ctx.measureText(candidate).width;
    if (measured <= moderateTarget) {
      bestCount = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  ctx.restore();

  if (bestCount <= 0) return clean;
  return `${head}${TATWEEL.repeat(bestCount)}${tail}`;
}
