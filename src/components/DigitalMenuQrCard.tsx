import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { RestaurantInfo } from '../types/menu';
import { sanitizePhone, sanitizeSafeOrigin, sanitizeText } from '../utils/security';
import { Download, QrCode, Check, Copy, Link2, Wallet } from 'lucide-react';

interface DigitalMenuQrCardProps {
  restaurant: RestaurantInfo;
  allowUrlCustomization?: boolean;
}

type UrlPreset = 'public' | 'brand' | 'current' | 'custom';

function validateHttpsQrUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (parsed.protocol === 'https:' || isLocalHttp) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export const DigitalMenuQrCard: React.FC<DigitalMenuQrCardProps> = ({
  restaurant,
  allowUrlCustomization = true
}) => {
  const rawOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const origin = sanitizeSafeOrigin(rawOrigin);
  const isCustomHostedDomain =
    Boolean(origin) &&
    !origin.includes('ais-dev-') &&
    !origin.includes('ais-pre-') &&
    !origin.includes('aistudio') &&
    !origin.includes('localhost');

  const publicSharedUrl = isCustomHostedDomain
    ? origin
    : 'https://ais-pre-vdurahzzova44qfuc6tfrn-743744296146.europe-west2.run.app/menu-salsabeel';
  const cleanBrandUrl = 'https://menu-salsabeel.vercel.app';
  const currentDeviceUrl = origin
    ? `${origin}/menu-salsabeel`
    : publicSharedUrl;

  const [preset, setPreset] = useState<UrlPreset>(isCustomHostedDomain ? 'public' : 'public');
  const [customUrlInput, setCustomUrlInput] = useState<string>(cleanBrandUrl);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isDownloading, setIsDownloading] = useState<'card' | 'qr' | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const customValidated = validateHttpsQrUrl(customUrlInput);
  const activeUrl =
    preset === 'brand'
      ? cleanBrandUrl
      : preset === 'current'
      ? currentDeviceUrl
      : preset === 'custom'
      ? customValidated || publicSharedUrl
      : publicSharedUrl;

  const isCustomInvalid = preset === 'custom' && customUrlInput.trim().length > 0 && !customValidated;

  useEffect(() => {
    let cancelled = false;

    const generate = async () => {
      try {
        const dataUrl = await QRCode.toDataURL(activeUrl, {
          errorCorrectionLevel: 'H',
          margin: 2,
          width: 640,
          color: {
            dark: '#01223d',
            light: '#ffffff'
          }
        });
        if (!cancelled) {
          setQrDataUrl(dataUrl);
        }
        if (qrCanvasRef.current && !cancelled) {
          await QRCode.toCanvas(qrCanvasRef.current, activeUrl, {
            errorCorrectionLevel: 'H',
            margin: 2,
            width: 220,
            color: {
              dark: '#01223d',
              light: '#ffffff'
            }
          });
        }
      } catch {
        if (!cancelled) setQrDataUrl('');
      }
    };

    generate();
    return () => {
      cancelled = true;
    };
  }, [activeUrl]);

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(activeUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleDownloadQrOnly = async () => {
    if (isDownloading) return;
    setIsDownloading('qr');
    try {
      const highRes = await QRCode.toDataURL(activeUrl, {
        errorCorrectionLevel: 'H',
        margin: 3,
        width: 1000,
        color: {
          dark: '#01223d',
          light: '#ffffff'
        }
      });
      const link = document.createElement('a');
      link.download = 'salsabeel-digital-menu-qr.png';
      link.href = highRes;
      link.click();
    } finally {
      setIsDownloading(null);
    }
  };

  const handleDownloadBrandedCard = async () => {
    if (isDownloading) return;
    setIsDownloading('card');
    try {
      const width = 1000;
      const height = 1280;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Sky-blue radial background
      const bgGrad = ctx.createRadialGradient(width / 2, 160, 40, width / 2, height / 2, 900);
      bgGrad.addColorStop(0, '#e0f2fe');
      bgGrad.addColorStop(0.55, '#bae6fd');
      bgGrad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Outer rounded card
      const pad = 44;
      const cardW = width - pad * 2;
      const cardH = height - pad * 2;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, pad, cardW, cardH, 42);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(1, 34, 61, 0.28)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 12;
      ctx.fill();
      ctx.restore();

      // Clip card
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, pad, cardW, cardH, 42);
      ctx.clip();

      // Deep Navy header band
      const headerH = 250;
      const hdrGrad = ctx.createLinearGradient(pad, pad, pad + cardW, pad + headerH);
      hdrGrad.addColorStop(0, '#01223d');
      hdrGrad.addColorStop(0.5, '#013b66');
      hdrGrad.addColorStop(1, '#01223d');
      ctx.fillStyle = hdrGrad;
      ctx.fillRect(pad, pad, cardW, headerH);

      // Gold accent line under header
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(pad, pad + headerH - 8, cardW, 8);

      // Header Brand Text
      const safeName = sanitizeText(restaurant.name, 60) || 'بيتزا سلسبيل';
      const safeTagline = sanitizeText(restaurant.tagline, 80) || 'نحن لا نرضى إلا بالأفضل';

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 64px Cairo, sans-serif';
      ctx.fillText(`★  ${safeName}  ★`, width / 2, pad + 98);

      ctx.fillStyle = '#ffe600';
      ctx.font = '800 32px Cairo, sans-serif';
      ctx.fillText(safeTagline, width / 2, pad + 178);

      // Scan title
      ctx.fillStyle = '#012b4a';
      ctx.font = '900 40px Cairo, sans-serif';
      ctx.fillText('امسح الباركود لفتح المنيو الرقمي', width / 2, pad + headerH + 96);

      // Crisp QR frame
      const qrSize = 550;
      const qrX = (width - qrSize) / 2;
      const qrY = pad + headerH + 150;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48, 32);
      ctx.fillStyle = '#f0f9ff';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0284c7';
      ctx.stroke();
      ctx.restore();

      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, activeUrl, {
        errorCorrectionLevel: 'H',
        margin: 2,
        width: qrSize,
        color: {
          dark: '#01223d',
          light: '#ffffff'
        }
      });
      ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

      // Bottom phone & Vodafone Cash footer band
      const footerH = 160;
      const footerY = pad + cardH - footerH;
      ctx.fillStyle = '#012b4a';
      ctx.fillRect(pad, footerY, cardW, footerH);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(pad, footerY, cardW, 6);

      const cleanPhones = restaurant.deliveryPhones.map((p) => sanitizePhone(p)).filter(Boolean);
      const cashNum = cleanPhones.find((p) => p.startsWith('010')) || '01094450011';
      const otherNum = cleanPhones.find((p) => p !== cashNum) || '01159001520';
      const safeAddress = sanitizeText(restaurant.address, 80);

      ctx.fillStyle = '#ffe600';
      ctx.font = '900 32px Cairo, sans-serif';
      ctx.fillText(`فودافون كاش: ${cashNum}   •   دليفري: ${otherNum}`, width / 2, footerY + 58);

      ctx.fillStyle = '#e0f2fe';
      ctx.font = '700 24px Cairo, sans-serif';
      ctx.fillText(safeAddress || 'إيتاي البارود - شارع الجمهورية', width / 2, footerY + 114);

      ctx.restore();

      // Gold outer border
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, pad, cardW, cardH, 42);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0284c7';
      ctx.stroke();
      ctx.restore();

      const link = document.createElement('a');
      link.download = 'salsabeel-digital-menu-qr-card.png';
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
    } finally {
      setIsDownloading(null);
    }
  };

  return (
    <div className="space-y-4 font-['Cairo'] text-right" dir="rtl">
      {/* URL Source Selector (Admin Only) */}
      {allowUrlCustomization && (
        <div className="bg-slate-950/90 border border-sky-500/40 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-sky-300 flex items-center gap-1.5">
              <Link2 size={14} className="text-amber-400" />
              <span>اختر الرابط الذي يفتحه الباركود:</span>
            </span>
            <span className="text-[10px] bg-sky-500/20 text-sky-200 px-2 py-0.5 rounded-full font-bold">
              خاص بالمنيو الرقمي فقط
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setPreset('public')}
              className={`px-2.5 py-2 rounded-xl font-bold border transition-colors cursor-pointer ${
                preset === 'public'
                  ? 'bg-sky-500 text-slate-950 border-sky-300 font-black'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-sky-500/60'
              }`}
            >
              الرابط العام
            </button>
            <button
              type="button"
              onClick={() => setPreset('brand')}
              className={`px-2.5 py-2 rounded-xl font-bold border transition-colors cursor-pointer ${
                preset === 'brand'
                  ? 'bg-sky-500 text-slate-950 border-sky-300 font-black'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-sky-500/60'
              }`}
            >
              رابط Vercel النظيف
            </button>
            <button
              type="button"
              onClick={() => setPreset('current')}
              className={`px-2.5 py-2 rounded-xl font-bold border transition-colors cursor-pointer ${
                preset === 'current'
                  ? 'bg-sky-500 text-slate-950 border-sky-300 font-black'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-sky-500/60'
              }`}
            >
              الرابط الحالي
            </button>
            <button
              type="button"
              onClick={() => setPreset('custom')}
              className={`px-2.5 py-2 rounded-xl font-bold border transition-colors cursor-pointer ${
                preset === 'custom'
                  ? 'bg-sky-500 text-slate-950 border-sky-300 font-black'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-sky-500/60'
              }`}
            >
              رابط مخصص
            </button>
          </div>

          {preset === 'custom' && (
            <div className="space-y-1">
              <input
                type="url"
                dir="ltr"
                maxLength={500}
                value={customUrlInput}
                onChange={(e) => setCustomUrlInput(e.target.value)}
                placeholder="https://menu-salsabeel.vercel.app"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-sky-400 text-left"
              />
              {isCustomInvalid && (
                <p className="text-[11px] text-amber-300 font-bold">
                  يجب أن يبدأ الرابط المخصص بـ <span className="font-mono">https://</span> ليعمل بأمان على الموبايل.
                </p>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5">
            <span className="text-[11px] text-emerald-300 font-mono truncate flex-1 text-left" dir="ltr">
              {activeUrl}
            </span>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="text-[11px] font-black px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {copiedUrl ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
              <span>{copiedUrl ? 'تم' : 'نسخ'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Pure QR Only View for Customers */}
      {!allowUrlCustomization ? (
        <div className="flex flex-col items-center gap-4">
          <div className="p-4 rounded-2xl bg-white border-2 border-sky-400 shadow-lg inline-flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR"
                className="w-56 h-56 sm:w-60 sm:h-60 object-contain"
              />
            ) : (
              <canvas ref={qrCanvasRef} className="w-56 h-56 sm:w-60 sm:h-60" />
            )}
          </div>

          <button
            type="button"
            onClick={handleDownloadQrOnly}
            disabled={isDownloading !== null}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#025b96] to-[#0284c7] hover:from-[#0369a1] hover:to-[#0ea5e9] text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-transform active:scale-95 disabled:opacity-60"
          >
            <Download size={16} className="text-[#ffe600]" />
            <span>{isDownloading === 'qr' ? 'جارٍ الحفظ...' : 'حفظ QR'}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Branded Digital Menu QR Preview Card (Admin Mode) */}
          <div className="rounded-3xl overflow-hidden border-2 border-sky-400 shadow-2xl bg-white text-center">
            <div className="bg-gradient-to-r from-[#01223d] via-[#013b66] to-[#01223d] border-b-4 border-amber-400 px-4 py-3 text-white">
              <div className="flex items-center justify-center gap-2">
                <span className="text-[#ffe600] text-base">★</span>
                <h3 className="text-lg sm:text-xl font-black">{restaurant.name}</h3>
                <span className="text-[#ffe600] text-base">★</span>
              </div>
              <p className="text-xs font-bold text-[#ffe600] mt-0.5">{restaurant.tagline}</p>
            </div>

            <div className="p-5 bg-gradient-to-b from-sky-50 to-white flex flex-col items-center gap-3">
              <div className="flex items-center gap-1.5 text-[#012b4a] font-black text-sm">
                <QrCode size={17} className="text-[#0284c7]" />
                <span>امسح ال QR</span>
              </div>

              <div className="p-3 rounded-2xl bg-white border-2 border-sky-400 shadow-md inline-flex items-center justify-center">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`باركود المنيو الرقمي - ${restaurant.name}`}
                    className="w-48 h-48 sm:w-52 sm:h-52 object-contain"
                  />
                ) : (
                  <canvas ref={qrCanvasRef} className="w-48 h-48 sm:w-52 sm:h-52" />
                )}
              </div>
            </div>

            <div className="bg-[#012b4a] border-t-2 border-amber-400 px-3 py-2 text-[11px] font-bold text-sky-100 flex flex-wrap items-center justify-center gap-2.5" dir="ltr">
              <span className="inline-flex items-center gap-1.5 bg-[#b91c1c] text-white border border-amber-300/70 rounded-lg px-2 py-0.5 font-black">
                <span className="text-[#ffe600]">01094450011</span>
                <span dir="rtl" className="bg-white text-[#991b1b] text-[10px] px-1.5 py-0.5 rounded font-black inline-flex items-center gap-0.5">
                  <Wallet size={10} />
                  <span>فودافون كاش</span>
                </span>
              </span>
              <span className="text-sky-300">•</span>
              <span className="text-[#ffe600] font-black">01159001520</span>
            </div>
          </div>

          {/* Download Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadBrandedCard}
              disabled={isDownloading !== null}
              className="py-3 px-4 rounded-2xl bg-gradient-to-r from-[#025b96] to-[#0284c7] hover:from-[#0369a1] hover:to-[#0ea5e9] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-transform active:scale-95 disabled:opacity-60"
            >
              <Download size={16} className="text-[#ffe600]" />
              <span>{isDownloading === 'card' ? 'جارٍ تجهيز البطاقة...' : 'تحميل بطاقة الباركود (PNG)'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadQrOnly}
              disabled={isDownloading !== null}
              className="py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 disabled:opacity-60"
            >
              <QrCode size={16} />
              <span>{isDownloading === 'qr' ? 'جارٍ التجهيز...' : 'تحميل رمز QR فقط'}</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
