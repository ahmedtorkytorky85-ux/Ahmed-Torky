import { MenuCategory, MenuItem, RestaurantInfo } from '../types/menu';
import { stretchArabicWithKashida } from './arabicKashida';
import { FlyerPaperTheme, FlyerZoomLevel } from './renderFrontFlyerCanvas';

export interface RenderBackFlyerOptions {
  categories: MenuCategory[];
  items: MenuItem[];
  restaurant: RestaurantInfo;
  paperTheme: FlyerPaperTheme;
  zoomLevel: FlyerZoomLevel;
  isSquare: boolean;
  masterWidth: number;
  masterHeight: number;
  foodImages: {
    pizzaPullBg?: string;
    pasta: string;
    brandLogoCoin: string;
    brandBanner: string;
    juicesBanner: string;
  };
}

const WORDMARK_RED_WHITE_SVG = `
<svg viewBox="0 0 300 116" width="300" height="116" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="wm-grad-b" x1="0" y1="0" x2="0" y2="116" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ff3b3b" />
      <stop offset="50%" stop-color="#d81313" />
      <stop offset="100%" stop-color="#8c0707" />
    </linearGradient>
  </defs>
  <g stroke="#ffffff" stroke-width="13.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M 272 44 L 272 56 Q 272 65 264 65 Q 256 65 256 56 L 256 45 L 256 56 Q 256 65 248 65 Q 240 65 240 56 L 240 45 L 240 56 Q 240 65 230 65 L 214 65 L 214 14 L 214 65 L 202 65 Q 196 65 196 56 L 196 45 L 196 56 Q 196 65 188 65 Q 180 65 180 56 L 180 45 L 180 56 Q 180 65 172 65 Q 164 65 164 56 L 164 45 L 164 56 Q 164 65 154 65 L 143 65 L 143 46 L 143 65 L 123 65 L 123 46 L 123 65 L 103 65 L 103 14 L 103 60 C 103 75, 68 88, 40 85 C 16 82, 16 56, 42 55 C 70 54, 96 76, 132 88 C 185 103, 240 97, 272 76" />
    <circle cx="143" cy="77" r="2.2" fill="#ffffff" />
    <circle cx="117" cy="75" r="2.1" fill="#ffffff" />
    <circle cx="127" cy="76" r="2.1" fill="#ffffff" />
  </g>
  <g stroke="url(#wm-grad-b)" stroke-width="8.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M 272 44 L 272 56 Q 272 65 264 65 Q 256 65 256 56 L 256 45 L 256 56 Q 256 65 248 65 Q 240 65 240 56 L 240 45 L 240 56 Q 240 65 230 65 L 214 65 L 214 14 L 214 65 L 202 65 Q 196 65 196 56 L 196 45 L 196 56 Q 196 65 188 65 Q 180 65 180 56 L 180 45 L 180 56 Q 180 65 172 65 Q 164 65 164 56 L 164 45 L 164 56 Q 164 65 154 65 L 143 65 L 143 46 L 143 65 L 123 65 L 123 46 L 123 65 L 103 65 L 103 14 L 103 60 C 103 75, 68 88, 40 85 C 16 82, 16 56, 42 55 C 70 54, 96 76, 132 88 C 185 103, 240 97, 272 76" />
    <circle cx="143" cy="77" r="2.2" fill="url(#wm-grad-b)" stroke="none" />
    <circle cx="117" cy="75" r="2.1" fill="url(#wm-grad-b)" stroke="none" />
    <circle cx="127" cy="76" r="2.1" fill="url(#wm-grad-b)" stroke="none" />
  </g>
  <g stroke="rgba(255,255,255,0.32)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M 272 44 L 272 54 M 214 15 L 214 58 M 103 15 L 103 56 C 102 70, 72 84, 42 82" />
  </g>
</svg>`.trim();

const loadImageSafe = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const attemptLoad = (useCors: boolean) => {
      const img = new Image();
      if (useCors) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(() => resolve(img)).catch(() => resolve(img));
        } else {
          resolve(img);
        }
      };
      img.onerror = () => {
        if (useCors) {
          attemptLoad(false);
        } else {
          resolve(null);
        }
      };
      img.src = src;
    };

    let isCrossOrigin = false;
    if (!src.startsWith('data:') && !src.startsWith('blob:') && typeof window !== 'undefined') {
      try {
        isCrossOrigin = new URL(src, window.location.href).origin !== window.location.origin;
      } catch {
        isCrossOrigin = false;
      }
    }
    attemptLoad(isCrossOrigin);
  });

const traceRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fillStyle?: string | CanvasGradient,
  strokeStyle?: string,
  lineWidth = 1
) => {
  traceRoundedRect(ctx, x, y, w, h, r);
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle && lineWidth > 0) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = strokeStyle;
    ctx.stroke();
  }
};

function drawWhatsappIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = size * 0.42;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.65);
  ctx.lineTo(cx - r * 0.85, cy + r * 0.85);
  ctx.closePath();
  ctx.stroke();

  // Inner phone glyph
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.28, cy - r * 0.3);
  ctx.quadraticCurveTo(cx - r * 0.35, cy + r * 0.15, cx + r * 0.3, cy + r * 0.28);
  ctx.stroke();
  ctx.restore();
}

function drawPhoneIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = size * 0.36;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy - r * 0.85);
  ctx.lineTo(cx - r * 0.35, cy - r * 0.85);
  ctx.lineTo(cx - r * 0.15, cy - r * 0.25);
  ctx.lineTo(cx - r * 0.45, cy - r * 0.05);
  ctx.quadraticCurveTo(cx - r * 0.25, cy + r * 0.35, cx + r * 0.1, cy + r * 0.48);
  ctx.lineTo(cx + r * 0.32, cy + r * 0.18);
  ctx.lineTo(cx + r * 0.9, cy + r * 0.38);
  ctx.lineTo(cx + r * 0.9, cy + r * 0.92);
  ctx.quadraticCurveTo(cx - r * 1.15, cy + r * 1.0, cx - r, cy - r * 0.85);
  ctx.stroke();
  ctx.restore();
}

function drawMapPinIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = size * 0.35;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.2, r * 0.85, Math.PI, 0, false);
  ctx.lineTo(cx, cy + r * 1.1);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.2, r * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export async function renderBackFlyerToCanvas(
  opts: RenderBackFlyerOptions
): Promise<HTMLCanvasElement> {
  const {
    categories,
    items,
    restaurant,
    paperTheme,
    isSquare,
    masterWidth,
    masterHeight,
    foodImages
  } = opts;

  if (document.fonts) {
    await document.fonts.ready;
    await Promise.all([
      document.fonts.load('900 24px Cairo').catch(() => {}),
      document.fonts.load('900 18px Cairo').catch(() => {}),
      document.fonts.load('700 14px Cairo').catch(() => {})
    ]);
  }

  const wordmarkDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(WORDMARK_RED_WHITE_SVG)}`;
  const [wordmarkImg, bgTopRightImg, bgTopLeftImg, logoCoinImg, brandBannerImg, juicesBannerImg] =
    await Promise.all([
      loadImageSafe(wordmarkDataUrl),
      foodImages.pizzaPullBg ? loadImageSafe(foodImages.pizzaPullBg) : Promise.resolve(null),
      loadImageSafe(foodImages.pasta),
      loadImageSafe(foodImages.brandLogoCoin),
      loadImageSafe(foodImages.brandBanner),
      loadImageSafe(foodImages.juicesBanner)
    ]);

  const maxDim = Math.max(masterWidth, masterHeight);
  const exportScale = Math.min(2.5, 4050 / maxDim);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(masterWidth * exportScale);
  canvas.height = Math.round(masterHeight * exportScale);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذر تهيئة سياق الرسم للصورة');
  }

  ctx.scale(exportScale, exportScale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const isClassicBeige = paperTheme === 'classic-beige';
  const isSkyBlue = paperTheme === 'sky-blue';
  const isIceBlue = paperTheme === 'ice-blue';
  const isCleanWhite = paperTheme === 'clean-white';
  const isCalmCream = paperTheme === 'calm-cream';

  const theme = {
    pageBorder: isClassicBeige
      ? '#8e785f'
      : isSkyBlue
      ? '#7dd3fc'
      : isIceBlue
      ? '#38bdf8'
      : isCleanWhite
      ? '#b91c1c'
      : isCalmCream
      ? '#cbaf8b'
      : '#730909',
    cardOuterBg: isClassicBeige
      ? '#fdfbf7'
      : isSkyBlue
      ? '#09223d'
      : isIceBlue
      ? '#e0f2fe'
      : isCleanWhite
      ? '#ffffff'
      : isCalmCream
      ? '#fffaf0'
      : '#180202',
    cardBorder: isClassicBeige
      ? '#a8947b'
      : isSkyBlue
      ? 'rgba(56, 189, 248, 0.85)'
      : isIceBlue
      ? '#38bdf8'
      : isCleanWhite
      ? 'rgba(185, 28, 28, 0.85)'
      : isCalmCream
      ? '#cbaf8b'
      : 'rgba(245, 158, 11, 0.7)',
    headerStops: isClassicBeige
      ? ['#881337', '#991B1B', '#881337']
      : isSkyBlue
      ? ['#03446a', '#0284c7', '#03446a']
      : isIceBlue
      ? ['#012f52', '#025b96', '#012f52']
      : isCleanWhite
      ? ['#981414', '#c61b1b', '#981414']
      : isCalmCream
      ? ['#8b4513', '#a0522d', '#8b4513']
      : ['#981414', '#c61b1b', '#981414'],
    headerBottomBorder: isClassicBeige
      ? '#d4a359'
      : isIceBlue
      ? '#fbbf24'
      : isSkyBlue
      ? 'rgba(56, 189, 248, 0.5)'
      : 'rgba(127, 29, 29, 0.5)',
    cardBodyTop: isClassicBeige
      ? '#faf6ee'
      : isSkyBlue
      ? '#082038'
      : isIceBlue
      ? '#f0f9ff'
      : isCleanWhite
      ? '#ffffff'
      : isCalmCream
      ? '#fffaf0'
      : '#120101',
    cardBodyBot: isClassicBeige
      ? '#faf6ee'
      : isSkyBlue
      ? '#06192d'
      : isIceBlue
      ? '#f0f9ff'
      : isCleanWhite
      ? '#ffffff'
      : isCalmCream
      ? '#fffaf0'
      : '#120101',
    sizeRowBg: isClassicBeige
      ? '#ebe4d6'
      : isSkyBlue
      ? '#041424'
      : isIceBlue
      ? '#bae6fd'
      : isCleanWhite
      ? '#f5f5f5'
      : isCalmCream
      ? '#fef3c7'
      : '#450a0a',
    sizeRowBorder: isClassicBeige
      ? 'rgba(153, 27, 27, 0.45)'
      : isSkyBlue
      ? '#0284c7'
      : isIceBlue
      ? '#38bdf8'
      : isCleanWhite
      ? '#d4d4d4'
      : isCalmCream
      ? '#fcd34d'
      : '#7f1d1d',
    sizeRowLabel: isClassicBeige
      ? '#7f1d1d'
      : isSkyBlue
      ? '#bae6fd'
      : isIceBlue
      ? '#000000'
      : isCleanWhite
      ? '#000000'
      : '#fcd34d',
    sizeRowCol: isClassicBeige
      ? '#1c1917'
      : isSkyBlue
      ? '#ffffff'
      : isIceBlue
      ? '#000000'
      : isCleanWhite
      ? '#000000'
      : '#fde68a',
    itemName: isClassicBeige
      ? '#1c1917'
      : isSkyBlue
      ? '#ffffff'
      : isIceBlue
      ? '#000000'
      : isCleanWhite
      ? '#000000'
      : isCalmCream
      ? '#2b1704'
      : '#ffffff',
    priceColor: isClassicBeige
      ? '#881337'
      : isSkyBlue
      ? '#facc18'
      : isIceBlue
      ? '#000000'
      : isCleanWhite
      ? '#b91c1c'
      : '#facc18',
    leaderColor: isClassicBeige
      ? 'rgba(140, 122, 101, 0.65)'
      : isSkyBlue
      ? 'rgba(56, 189, 248, 0.4)'
      : isIceBlue
      ? 'rgba(56, 189, 248, 0.72)'
      : isCleanWhite
      ? '#d4d4d4'
      : 'rgba(153, 27, 27, 0.45)'
  };

  // 1. Page Background + Rounded Frame
  ctx.save();
  traceRoundedRect(ctx, 2, 2, masterWidth - 4, masterHeight - 4, 24);
  ctx.clip();

  if (isClassicBeige) {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, masterHeight);
    bgGrad.addColorStop(0, '#eae4d8');
    bgGrad.addColorStop(0.48, '#f4efe4');
    bgGrad.addColorStop(1, '#e6dfd1');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, masterWidth, masterHeight);

    ctx.save();
    ctx.globalAlpha = 0.11;
    if (bgTopRightImg && bgTopRightImg.naturalWidth > 0) {
      ctx.drawImage(bgTopRightImg, masterWidth - 360, -20, 380, 240);
    }
    if (bgTopLeftImg && bgTopLeftImg.naturalWidth > 0) {
      ctx.drawImage(bgTopLeftImg, -20, -20, 320, 220);
    }
    ctx.restore();
  } else if (isSkyBlue) {
    const bgGrad = ctx.createRadialGradient(
      masterWidth * 0.5,
      masterHeight * 0.1,
      20,
      masterWidth * 0.5,
      masterHeight * 0.25,
      masterWidth * 0.85
    );
    bgGrad.addColorStop(0, '#38bdf8');
    bgGrad.addColorStop(0.3, '#0ea5e9');
    bgGrad.addColorStop(0.65, '#0284c7');
    bgGrad.addColorStop(1, '#03537e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, masterWidth, masterHeight);
  } else if (isIceBlue) {
    const bgGrad = ctx.createRadialGradient(
      masterWidth * 0.5,
      masterHeight * 0.08,
      20,
      masterWidth * 0.5,
      masterHeight * 0.22,
      masterWidth * 0.85
    );
    bgGrad.addColorStop(0, '#e0f2fe');
    bgGrad.addColorStop(0.3, '#bae6fd');
    bgGrad.addColorStop(0.65, '#7dd3fc');
    bgGrad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, masterWidth, masterHeight);
  } else if (isCleanWhite) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, masterWidth, masterHeight);
  } else {
    ctx.fillStyle = '#fbf7f0';
    ctx.fillRect(0, 0, masterWidth, masterHeight);
  }

  ctx.fillStyle = isClassicBeige ? 'rgba(142, 120, 95, 0.14)' : 'rgba(2, 132, 199, 0.12)';
  for (let gx = 12; gx < masterWidth; gx += 24) {
    for (let gy = 12; gy < masterHeight; gy += 24) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  drawRoundedRect(ctx, 2, 2, masterWidth - 4, masterHeight - 4, 24, undefined, theme.pageBorder, 4);

  // 2. Main 2-Half Geometry (Right Half = Menu, Left Half = Brand & Contacts)
  const pagePad = 20;
  const colGap = 16;
  const halfWidth = (masterWidth - pagePad * 2 - colGap) / 2;
  const halfY = pagePad;
  const halfH = masterHeight - pagePad * 2;
  const rightHalfX = masterWidth - pagePad - halfWidth;
  const leftHalfX = pagePad;

  // =========================================================================
  // HALF 1 (RIGHT SIDE IN RTL): Hawawshi + Calzone + 2-Col Juices & Ice Cream
  // =========================================================================
  const hawawshiCat = categories.find((c) => c.id === 'hawawshi');
  const calzoneCat = categories.find((c) => c.id === 'calzone');
  const juicesCat = categories.find((c) => c.id === 'juices');

  const hawawshiItems = hawawshiCat ? items.filter((i) => i.categoryId === hawawshiCat.id) : [];
  const calzoneItems = calzoneCat ? items.filter((i) => i.categoryId === calzoneCat.id) : [];
  const juiceItems = juicesCat ? items.filter((i) => i.categoryId === juicesCat.id) : [];

  const drawTopCategoryCard = (
    cat: MenuCategory,
    catItems: MenuItem[],
    x: number,
    y: number,
    w: number,
    h: number
  ) => {
    const isHawawshi = cat.id === 'hawawshi';
    const sizeCols = cat.sizeLabels && cat.sizeLabels.length > 0 ? cat.sizeLabels : ['السعر'];

    ctx.save();
    ctx.shadowColor = isSkyBlue ? 'rgba(8, 47, 73, 0.5)' : 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    drawRoundedRect(ctx, x, y, w, h, 16, theme.cardOuterBg);
    ctx.restore();

    ctx.save();
    traceRoundedRect(ctx, x, y, w, h, 16);
    ctx.clip();

    // Header
    const headerH = isSquare ? 36 : 33;
    const hdrGrad = ctx.createLinearGradient(x, y, x + w, y);
    hdrGrad.addColorStop(0, theme.headerStops[0]);
    hdrGrad.addColorStop(0.5, theme.headerStops[1]);
    hdrGrad.addColorStop(1, theme.headerStops[2]);
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(x, y, w, headerH);

    ctx.fillStyle = theme.headerBottomBorder;
    ctx.fillRect(x, y + headerH - 2, w, 2);

    // Body gradient
    const bodyGrad = ctx.createLinearGradient(x, y + headerH, x, y + h);
    bodyGrad.addColorStop(0, theme.cardBodyTop);
    bodyGrad.addColorStop(1, theme.cardBodyBot);
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(x, y + headerH, w, h - headerH);

    // Header Title: ★ {cat.name} ★
    const titleFontSize = isHawawshi ? (isSquare ? 20 : 18) : isSquare ? 18 : 17;
    ctx.font = `900 ${titleFontSize}px Cairo, sans-serif`;
    const titleW = ctx.measureText(cat.name).width;
    ctx.font = '900 13px Cairo, sans-serif';
    const starW = ctx.measureText('★').width;
    const gap = 8;
    const totalHdrW = starW + gap + titleW + gap + starW;
    let cursorX = x + w / 2 + totalHdrW / 2;
    const centerY = y + headerH / 2;

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fcd34d';
    ctx.fillText('★', cursorX, centerY + 1);
    cursorX -= starW + gap;

    ctx.save();
    ctx.font = `900 ${titleFontSize}px Cairo, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 2;
    ctx.fillText(cat.name, cursorX, centerY + 1);
    ctx.restore();
    cursorX -= titleW + gap;

    ctx.fillStyle = '#fcd34d';
    ctx.fillText('★', cursorX, centerY + 1);

    // Body padding & Size Row (only when category has 2+ size columns, matching PrintMenuView)
    const bodyPad = 6;
    const innerX = x + bodyPad;
    const innerW = w - bodyPad * 2;
    let curY = y + headerH + bodyPad;

    const hasSizeHeader = sizeCols.length > 1;
    const colW = isSquare ? 62 : 54;
    const colGapX = 4;
    const wideColW = isSquare ? 80 : 72;
    const getColW = (lbl: string) => (lbl.trim().length > 5 ? wideColW : colW);
    const totalPriceAreaW = sizeCols.reduce(
      (acc, lbl, idx) => acc + getColW(lbl) + (idx > 0 ? colGapX : 0),
      0
    );

    if (hasSizeHeader) {
      const sizeRowH = 26;
      drawRoundedRect(ctx, innerX, curY, innerW, sizeRowH, 5, theme.sizeRowBg);
      ctx.fillStyle = theme.sizeRowBorder;
      ctx.fillRect(innerX + 1, curY + sizeRowH - 2, innerW - 2, 2);

      ctx.save();
      ctx.direction = 'rtl';
      ctx.font = '900 15px Cairo, sans-serif';
      ctx.fillStyle = theme.sizeRowLabel;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('الصنف', innerX + innerW - 6, curY + sizeRowH / 2 + 0.5);

      ctx.font = `900 ${isSquare ? 16.5 : 15.5}px Cairo, sans-serif`;
      ctx.fillStyle = theme.sizeRowCol;
      ctx.textAlign = 'center';
      let colRightX = innerX + 4 + totalPriceAreaW;
      sizeCols.forEach((lbl) => {
        const cw = getColW(lbl);
        ctx.fillText(lbl, colRightX - cw / 2, curY + sizeRowH / 2 + 0.5);
        colRightX -= cw + colGapX;
      });
      ctx.restore();

      curY += sizeRowH + 4;
    }

    // Items Area
    const itemsAreaH = y + h - bodyPad - curY;
    const rowCount = Math.max(1, catItems.length);
    const rowH = itemsAreaH / rowCount;

    const nameFont = isHawawshi
      ? isSquare
        ? 19.5
        : 18
      : isSquare
      ? 18
      : 16.5;
    const priceFont = isHawawshi
      ? isSquare
        ? 22
        : 20.5
      : isSquare
      ? 21.5
      : 19.5;

    const rightEdgeX = innerX + innerW - 5;
    const priceAreaStartX = innerX + 4;
    const priceAreaEndX = priceAreaStartX + totalPriceAreaW;
    const maxNameW = Math.max(60, rightEdgeX - priceAreaEndX - 14);

    catItems.forEach((item, idx) => {
      const rowMidY = curY + rowH * (idx + 0.5);
      const isCombo = Boolean(item.tags?.includes('combo'));
      const tagReserveW =
        (item.tags?.includes('spicy') ? 14 : 0) +
        (item.tags?.includes('popular') && !isCombo ? 12 : 0);
      const stretched = stretchArabicWithKashida({
        name: item.name,
        categoryId: cat.id,
        targetWidthPx: Math.max(60, maxNameW - tagReserveW),
        fontSizePx: nameFont,
        ctx
      });

      ctx.save();
      ctx.direction = 'rtl';
      ctx.font = `900 ${nameFont}px Cairo, sans-serif`;
      ctx.fillStyle = theme.itemName;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(stretched, rightEdgeX, rowMidY + 0.5, maxNameW - tagReserveW);

      let leftTagX = priceAreaEndX + 4;
      if (item.tags?.includes('spicy')) {
        ctx.font = '700 10px Cairo, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('🌶️', leftTagX, rowMidY + 0.5);
        leftTagX += 13;
      }
      if (item.tags?.includes('popular') && !isCombo) {
        ctx.font = '900 10px Cairo, sans-serif';
        ctx.fillStyle = '#f59e0b';
        ctx.textAlign = 'left';
        ctx.fillText('★', leftTagX, rowMidY + 0.5);
      }

      const clampedPriceFont = Math.min(priceFont, Math.max(14, rowH * 0.84));
      ctx.font = `900 ${clampedPriceFont}px Cairo, sans-serif`;
      ctx.textAlign = 'center';

      let pRightX = priceAreaStartX + totalPriceAreaW;
      sizeCols.forEach((sLbl, sIdx) => {
        const cw = getColW(sLbl);
        const cx = pRightX - cw / 2;
        const pObj =
          sizeCols.length === 1
            ? item.prices[0]
            : item.prices.find((pr) => pr.label.trim() === sLbl.trim()) || item.prices[sIdx];
        if (pObj) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = theme.priceColor;
          ctx.fillText(String(pObj.price), cx, rowMidY + 0.5);
        } else {
          ctx.globalAlpha = 0.3;
          ctx.fillStyle = theme.priceColor;
          ctx.fillText('-', cx, rowMidY + 0.5);
        }
        pRightX -= cw + colGapX;
      });
      ctx.restore();
    });

    ctx.restore(); // unclip
    drawRoundedRect(ctx, x, y, w, h, 16, undefined, theme.cardBorder, 2);
  };

  // Top Block dimensions (Hawawshi + Calzone — compact like screen so Juices & artwork breathe)
  const topGapX = 10;
  const topCardW = (halfWidth - topGapX) / 2;
  const maxTopItems = Math.max(hawawshiItems.length, calzoneItems.length, 6);
  const topBlockH = Math.min(
    Math.round(halfH * (isSquare ? 0.34 : 0.36)),
    (isSquare ? 52 : 46) + maxTopItems * (isSquare ? 24 : 22)
  );

  if (hawawshiCat && hawawshiItems.length > 0) {
    drawTopCategoryCard(
      hawawshiCat,
      hawawshiItems,
      rightHalfX + halfWidth - topCardW,
      halfY,
      topCardW,
      topBlockH
    );
  }
  if (calzoneCat && calzoneItems.length > 0) {
    drawTopCategoryCard(
      calzoneCat,
      calzoneItems,
      rightHalfX,
      halfY,
      topCardW,
      topBlockH
    );
  }

  // Bottom Block: ★ عصائر و آيس كريم ★
  if (juicesCat && juiceItems.length > 0) {
    const juicesSectionTop = halfY + topBlockH + 8;
    const ribbonH = 32;
    const cardTop = juicesSectionTop + 14;
    const cardBottom = halfY + halfH;
    const cardH = cardBottom - cardTop;

    const jCardBgTop = isClassicBeige
      ? '#faf6ee'
      : isCleanWhite
      ? '#ffffff'
      : '#08223d';
    const jCardBgBot = isClassicBeige
      ? '#faf6ee'
      : isCleanWhite
      ? '#ffffff'
      : '#06213a';
    const jCardBorder = isClassicBeige
      ? '#a8947b'
      : isCleanWhite
      ? 'rgba(185, 28, 28, 0.8)'
      : 'rgba(125, 211, 252, 0.72)';

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    drawRoundedRect(ctx, rightHalfX, cardTop, halfWidth, cardH, 16, jCardBgTop);
    ctx.restore();

    ctx.save();
    traceRoundedRect(ctx, rightHalfX, cardTop, halfWidth, cardH, 16);
    ctx.clip();

    const jBodyGrad = ctx.createLinearGradient(rightHalfX, cardTop, rightHalfX, cardBottom);
    jBodyGrad.addColorStop(0, jCardBgTop);
    jBodyGrad.addColorStop(1, jCardBgBot);
    ctx.fillStyle = jBodyGrad;
    ctx.fillRect(rightHalfX, cardTop, halfWidth, cardH);

    // 2 Columns of Juices
    const splitIdx = Math.ceil(juiceItems.length / 2);
    const rightJuiceCol = juiceItems.slice(0, splitIdx);
    const leftJuiceCol = juiceItems.slice(splitIdx);

    const listTop = cardTop + 24;
    const jRowH = isSquare ? 31 : 25.5;
    const listH = Math.max(rightJuiceCol.length, leftJuiceCol.length) * jRowH;
    const colPadX = 12;
    const colGapJuices = 14;
    const jColW = (halfWidth - colPadX * 2 - colGapJuices) / 2;

    // Dashed vertical divider between the two juice columns
    ctx.save();
    ctx.strokeStyle = isClassicBeige
      ? 'rgba(168, 148, 123, 0.48)'
      : 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    const divX = rightHalfX + halfWidth / 2;
    ctx.beginPath();
    ctx.moveTo(divX, listTop + 2);
    ctx.lineTo(divX, listTop + listH - 2);
    ctx.stroke();
    ctx.restore();

    const renderJuiceCol = (colItems: MenuItem[], colX: number) => {
      const badgeW = 60;
      const badgeH = isSquare ? 25.5 : 23;
      const nameRightX = colX + jColW - 2;
      const targetNameW = Math.max(80, jColW - badgeW - 14);

      colItems.forEach((jItem, idx) => {
        const midY = listTop + jRowH * (idx + 0.5);
        const stretched = stretchArabicWithKashida({
          name: jItem.name,
          categoryId: 'juices',
          targetWidthPx: targetNameW,
          fontSizePx: 16,
          ctx
        });

        ctx.save();
        ctx.direction = 'rtl';
        ctx.font = '900 16px Cairo, sans-serif';
        ctx.fillStyle = isClassicBeige || isCleanWhite ? '#1c1917' : '#ffffff';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(stretched, nameRightX, midY + 0.5, targetNameW + 4);

        // White rounded price pill on the left
        const p0 = jItem.prices[0] || { label: 'السعر', price: 0 };
        const p1 = jItem.prices[1];
        const hasRange = Boolean(p1) && p0.price > 0 && p1.price > 0 && p1.price !== p0.price;
        const hasPrice = p0.price > 0;

        const pillBg = isClassicBeige
          ? '#fdfbf7'
          : isCleanWhite
          ? '#fef2f2'
          : '#ffffff';
        const pillBorder = isClassicBeige
          ? '#b5a38d'
          : isCleanWhite
          ? '#fecaca'
          : '#bae6fd';
        const pillText = isClassicBeige
          ? '#881337'
          : isCleanWhite
          ? '#981414'
          : '#020617';

        drawRoundedRect(
          ctx,
          colX,
          midY - badgeH / 2,
          badgeW,
          badgeH,
          6,
          pillBg,
          pillBorder,
          1
        );

        if (hasPrice) {
          ctx.direction = 'ltr';
          ctx.fillStyle = pillText;
          ctx.textAlign = 'center';
          ctx.font = hasRange ? '900 14.5px Cairo, sans-serif' : '900 18px Cairo, sans-serif';
          const priceStr = hasRange ? `${p0.price}-${p1.price}` : `${p0.price}`;
          ctx.fillText(priceStr, colX + badgeW / 2, midY + 0.5);
        }
        ctx.restore();
      });
    };

    // Right Juice Column & Left Juice Column
    renderJuiceCol(rightJuiceCol, rightHalfX + halfWidth - colPadX - jColW);
    renderJuiceCol(leftJuiceCol, rightHalfX + colPadX);

    // Bottom Juices Artwork — Full Width Uncropped (matching screen object-fill / w-full h-auto)
    const artTop = listTop + listH + 8;
    const artH = Math.max(80, cardBottom - artTop);
    if (juicesBannerImg && juicesBannerImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(rightHalfX, artTop, halfWidth, artH);
      ctx.clip();

      const naturalRatio = juicesBannerImg.naturalHeight / Math.max(1, juicesBannerImg.naturalWidth);
      const naturalScaledH = halfWidth * naturalRatio;

      if (isSquare && artH > naturalScaledH + 8) {
        // Square flyer: show entire banner at exact natural aspect anchored to card bottom over dark navy #06213a
        ctx.fillStyle = '#06213a';
        ctx.fillRect(rightHalfX, artTop, halfWidth, artH);
        const drawY = cardBottom - naturalScaledH;
        ctx.drawImage(juicesBannerImg, rightHalfX, drawY, halfWidth, naturalScaledH);

        const seamGrad = ctx.createLinearGradient(0, artTop, 0, drawY + 12);
        seamGrad.addColorStop(
          0,
          isClassicBeige
            ? 'rgba(250,246,238,1)'
            : isCleanWhite
            ? 'rgba(255,255,255,1)'
            : 'rgba(6,33,58,1)'
        );
        seamGrad.addColorStop(0.55, 'rgba(6,33,58,0.95)');
        seamGrad.addColorStop(1, 'rgba(6,33,58,0)');
        ctx.fillStyle = seamGrad;
        ctx.fillRect(rightHalfX, artTop, halfWidth, drawY - artTop + 12);
      } else {
        // A4 Landscape (or tight fit): edge-to-edge fill matching CSS object-fill on screen — ZERO horizontal/vertical cropping
        ctx.drawImage(juicesBannerImg, rightHalfX, artTop, halfWidth, artH);

        const fadeGrad = ctx.createLinearGradient(0, artTop, 0, artTop + 12);
        fadeGrad.addColorStop(
          0,
          isClassicBeige
            ? 'rgba(250,246,238,0.95)'
            : isCleanWhite
            ? 'rgba(255,255,255,0.95)'
            : 'rgba(6,33,58,1)'
        );
        fadeGrad.addColorStop(1, 'rgba(6,33,58,0)');
        ctx.fillStyle = fadeGrad;
        ctx.fillRect(rightHalfX, artTop, halfWidth, 12);
      }

      ctx.restore();
    }

    ctx.restore(); // unclip juices card
    drawRoundedRect(ctx, rightHalfX, cardTop, halfWidth, cardH, 16, undefined, jCardBorder, 2);

    // Overlapping Top Ribbon Header ("★ عصائر و آيس كريم ★")
    ctx.save();
    ctx.font = '900 19.5px Cairo, sans-serif';
    const rTitleW = ctx.measureText(juicesCat.name).width;
    ctx.font = '900 14px Cairo, sans-serif';
    const rStarW = ctx.measureText('★').width;
    const ribbonW = Math.max(210, rTitleW + rStarW * 2 + 64);
    const ribbonX = rightHalfX + (halfWidth - ribbonW) / 2;
    const ribbonY = juicesSectionTop;

    const rGrad = ctx.createLinearGradient(ribbonX, ribbonY, ribbonX + ribbonW, ribbonY);
    if (isClassicBeige) {
      rGrad.addColorStop(0, '#881337');
      rGrad.addColorStop(0.5, '#991B1B');
      rGrad.addColorStop(1, '#881337');
    } else if (isCleanWhite) {
      rGrad.addColorStop(0, '#981414');
      rGrad.addColorStop(0.5, '#c61b1b');
      rGrad.addColorStop(1, '#981414');
    } else {
      rGrad.addColorStop(0, '#b91c1c');
      rGrad.addColorStop(0.5, '#dc2626');
      rGrad.addColorStop(1, '#b91c1c');
    }

    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    drawRoundedRect(
      ctx,
      ribbonX,
      ribbonY,
      ribbonW,
      ribbonH,
      ribbonH / 2,
      rGrad,
      isClassicBeige ? '#d4a359' : '#fcd34d',
      2
    );
    ctx.restore();

    ctx.save();
    ctx.direction = 'rtl';
    ctx.textBaseline = 'middle';
    const rCenterY = ribbonY + ribbonH / 2 + 0.5;
    const rContentW = rStarW + 8 + rTitleW + 8 + rStarW;
    let rCursorX = rightHalfX + halfWidth / 2 + rContentW / 2;

    ctx.textAlign = 'right';
    ctx.font = '900 14px Cairo, sans-serif';
    ctx.fillStyle = '#fcd34d';
    ctx.fillText('★', rCursorX, rCenterY);
    rCursorX -= rStarW + 8;

    ctx.font = '900 19.5px Cairo, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(juicesCat.name, rCursorX, rCenterY);
    rCursorX -= rTitleW + 8;

    ctx.font = '900 14px Cairo, sans-serif';
    ctx.fillStyle = '#fcd34d';
    ctx.fillText('★', rCursorX, rCenterY);
    ctx.restore();
  }

  // =========================================================================
  // HALF 2 (LEFT SIDE IN RTL): Brand Showcase Panel + Contacts + Address Bar
  // =========================================================================
  const leftGapY = 12;
  const addressBarH = 54;
  const contactCardH = 124;
  const showcaseH = halfH - addressBarH - contactCardH - leftGapY * 2;
  const showcaseY = halfY;
  const contactY = showcaseY + showcaseH + leftGapY;
  const addressY = contactY + contactCardH + leftGapY;

  // 1. Showcase Panel (Circular Logo + "بيتزا سلسبيل" Banner + 4 Dishes Strip)
  const showcaseGrad = ctx.createLinearGradient(leftHalfX, showcaseY, leftHalfX, showcaseY + showcaseH);
  if (isClassicBeige) {
    showcaseGrad.addColorStop(0, '#ebe4d6');
    showcaseGrad.addColorStop(0.5, '#f4efe4');
    showcaseGrad.addColorStop(1, '#e4dac8');
  } else {
    showcaseGrad.addColorStop(0, '#a5dffc');
    showcaseGrad.addColorStop(0.5, '#c7ecfe');
    showcaseGrad.addColorStop(1, '#87d3fa');
  }

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  drawRoundedRect(ctx, leftHalfX, showcaseY, halfWidth, showcaseH, 24, showcaseGrad);
  ctx.restore();

  ctx.save();
  traceRoundedRect(ctx, leftHalfX, showcaseY, halfWidth, showcaseH, 24);
  ctx.clip();

  // Radiant halo glow behind logo
  const haloCx = leftHalfX + halfWidth / 2;
  const haloCy = showcaseY + 210;
  const haloGrad = ctx.createRadialGradient(haloCx, haloCy, 20, haloCx, haloCy, 225);
  haloGrad.addColorStop(0, 'rgba(255,255,255,0.92)');
  haloGrad.addColorStop(0.46, 'rgba(255,230,0,0.24)');
  haloGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = haloGrad;
  ctx.fillRect(leftHalfX, showcaseY, halfWidth, 440);

  // Measure vertical spacing inside Showcase Panel
  const logoDia = isSquare ? 345 : 285;
  const logoOuterDia = logoDia + 18;
  const wordmarkSliceW = halfWidth - 16;
  const wordmarkSliceH = Math.round(wordmarkSliceW / (isSquare ? 2.52 : 2.88));
  const dishesStripW = halfWidth - 16;
  const dishesStripH = Math.round(dishesStripW / 4.1);
  const totalInnerH = logoOuterDia + wordmarkSliceH + dishesStripH;
  const spaceGap = Math.max(8, (showcaseH - totalInnerH - 22) / 3);

  // A. Circular Embossed Logo Coin
  const logoCy = showcaseY + 14 + spaceGap * 0.6 + logoOuterDia / 2;
  const logoCx = leftHalfX + halfWidth / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(1, 34, 61, 0.42)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.beginPath();
  ctx.arc(logoCx, logoCy, logoOuterDia / 2 + 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  const goldRingGrad = ctx.createLinearGradient(0, logoCy - logoOuterDia / 2, 0, logoCy + logoOuterDia / 2);
  goldRingGrad.addColorStop(0, '#ffe600');
  goldRingGrad.addColorStop(0.5, '#fbbf24');
  goldRingGrad.addColorStop(1, '#b45309');
  ctx.beginPath();
  ctx.arc(logoCx, logoCy, logoOuterDia / 2, 0, Math.PI * 2);
  ctx.fillStyle = goldRingGrad;
  ctx.fill();

  if (logoCoinImg && logoCoinImg.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(logoCx, logoCy, logoDia / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#4a2612';
    ctx.fill();
    ctx.clip();
    const coinSize = logoDia * 1.15;
    ctx.drawImage(logoCoinImg, logoCx - coinSize / 2, logoCy - coinSize / 2, coinSize, coinSize);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(logoCx, logoCy, logoDia / 2, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(1, 34, 61, 0.4)';
    ctx.stroke();
  }

  // B. "بيتزا سلسبيل" Banner Wordmark Slice (with horizontal + soft vertical edge feather mask)
  const wordmarkTop = logoCy + logoOuterDia / 2 + spaceGap * 0.9;
  const wordmarkX = leftHalfX + (halfWidth - wordmarkSliceW) / 2;

  if (brandBannerImg && brandBannerImg.naturalWidth > 0) {
    const offCanvas = document.createElement('canvas');
    offCanvas.width = Math.round(wordmarkSliceW * exportScale);
    offCanvas.height = Math.round(wordmarkSliceH * exportScale);
    const octx = offCanvas.getContext('2d');
    if (octx) {
      octx.scale(exportScale, exportScale);
      const bW = wordmarkSliceW * (isSquare ? 1.82 : 1.58);
      const bH = bW * (brandBannerImg.naturalHeight / brandBannerImg.naturalWidth);
      const bX = wordmarkSliceW * 0.5 - bW * 0.51;
      const bY = -bH * 0.095;
      octx.drawImage(brandBannerImg, bX, bY, bW, bH);

      octx.globalCompositeOperation = 'destination-in';
      const hMask = octx.createLinearGradient(0, 0, wordmarkSliceW, 0);
      hMask.addColorStop(0, 'rgba(0,0,0,0)');
      hMask.addColorStop(0.07, 'rgba(0,0,0,1)');
      hMask.addColorStop(0.93, 'rgba(0,0,0,1)');
      hMask.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = hMask;
      octx.fillRect(0, 0, wordmarkSliceW, wordmarkSliceH);

      const vMask = octx.createLinearGradient(0, 0, 0, wordmarkSliceH);
      vMask.addColorStop(0, 'rgba(0,0,0,0)');
      vMask.addColorStop(0.08, 'rgba(0,0,0,1)');
      vMask.addColorStop(0.92, 'rgba(0,0,0,1)');
      vMask.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = vMask;
      octx.fillRect(0, 0, wordmarkSliceW, wordmarkSliceH);

      ctx.drawImage(offCanvas, wordmarkX, wordmarkTop, wordmarkSliceW, wordmarkSliceH);
    }
  }

  // Crisp outlined "بيتزا" centered above the banner wordmark
  ctx.save();
  ctx.direction = 'rtl';
  ctx.font = `900 ${isSquare ? 42 : 38}px Cairo, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const pizzaWordY = wordmarkTop;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('بيتزا', haloCx, pizzaWordY);
  ctx.fillStyle = isClassicBeige ? '#881337' : '#012b4a';
  ctx.fillText('بيتزا', haloCx, pizzaWordY);
  ctx.restore();

  // C. Bottom 4 Dishes Strip (with radial feather mask)
  const dishesTop = wordmarkTop + wordmarkSliceH + spaceGap * 0.45;
  const dishesX = leftHalfX + (halfWidth - dishesStripW) / 2;

  if (brandBannerImg && brandBannerImg.naturalWidth > 0) {
    const offCanvas2 = document.createElement('canvas');
    offCanvas2.width = Math.round(dishesStripW * exportScale);
    offCanvas2.height = Math.round(dishesStripH * exportScale);
    const octx2 = offCanvas2.getContext('2d');
    if (octx2) {
      octx2.scale(exportScale, exportScale);
      const dW = dishesStripW * 1.15;
      const dH = dW * (brandBannerImg.naturalHeight / brandBannerImg.naturalWidth);
      const dX = dishesStripW * 0.5 - dW * 0.51;
      const dY = -dH * 0.515;
      octx2.drawImage(brandBannerImg, dX, dY, dW, dH);

      octx2.globalCompositeOperation = 'destination-in';
      const rGrad = octx2.createRadialGradient(
        dishesStripW / 2,
        dishesStripH / 2,
        dishesStripH * 0.2,
        dishesStripW / 2,
        dishesStripH / 2,
        dishesStripW * 0.52
      );
      rGrad.addColorStop(0, 'rgba(0,0,0,1)');
      rGrad.addColorStop(0.7, 'rgba(0,0,0,1)');
      rGrad.addColorStop(1, 'rgba(0,0,0,0)');
      octx2.fillStyle = rGrad;
      octx2.fillRect(0, 0, dishesStripW, dishesStripH);

      ctx.drawImage(offCanvas2, dishesX, dishesTop, dishesStripW, dishesStripH);
    }
  }

  ctx.restore(); // unclip showcase panel
  const showcaseBorder = isClassicBeige
    ? '#a8947b'
    : isCleanWhite
    ? 'rgba(185, 28, 28, 0.8)'
    : 'rgba(255, 255, 255, 0.95)';
  drawRoundedRect(ctx, leftHalfX, showcaseY, halfWidth, showcaseH, 24, undefined, showcaseBorder, 2);

  // 2. Contact & Delivery Numbers Card (WhatsApp + Vodafone Cash + Delivery Phone)
  const contactBg = isClassicBeige
    ? '#fdfbf7'
    : isCleanWhite
    ? '#ffffff'
    : 'rgba(8, 34, 61, 0.95)';
  const contactBorder = isClassicBeige
    ? '#a8947b'
    : isCleanWhite
    ? 'rgba(185, 28, 28, 0.8)'
    : 'rgba(125, 211, 252, 0.75)';

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  drawRoundedRect(ctx, leftHalfX, contactY, halfWidth, contactCardH, 24, contactBg, contactBorder, 2);
  ctx.restore();

  const cPadX = 18;
  const row1Y = contactY + 32;
  const dividerY = contactY + contactCardH / 2;
  const row2Y = contactY + contactCardH - 32;

  // Row 1 Left: Emerald Circle + 01094450011
  ctx.save();
  const waCircleX = leftHalfX + cPadX + 20;
  ctx.beginPath();
  ctx.arc(waCircleX, row1Y, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#10b981';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  drawWhatsappIcon(ctx, waCircleX, row1Y, 22);

  ctx.direction = 'ltr';
  ctx.font = '900 35px Cairo, sans-serif';
  ctx.fillStyle = isClassicBeige ? '#881337' : isCleanWhite ? '#b91c1c' : '#ffe600';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('01094450011', waCircleX + 30, row1Y + 2);
  ctx.restore();

  // Row 1 Right: [فودافون كاش] + [واتساب وطلبات]
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';
  const rEdge = leftHalfX + halfWidth - cPadX;

  const pill1W = 92;
  const pill1H = 26;
  drawRoundedRect(
    ctx,
    rEdge - pill1W,
    row1Y - pill1H / 2,
    pill1W,
    pill1H,
    10,
    '#b91c1c',
    'rgba(252, 211, 77, 0.85)',
    1
  );
  ctx.font = '900 12px Cairo, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText('فودافون كاش', rEdge - pill1W / 2, row1Y + 0.5);

  const pill2W = 90;
  const pill2X = rEdge - pill1W - 8 - pill2W;
  drawRoundedRect(
    ctx,
    pill2X,
    row1Y - pill1H / 2,
    pill2W,
    pill1H,
    8,
    isClassicBeige || isCleanWhite ? '#d1fae5' : 'rgba(16, 185, 129, 0.2)',
    isClassicBeige || isCleanWhite ? undefined : 'rgba(52, 211, 153, 0.4)',
    1
  );
  ctx.font = '900 11.5px Cairo, sans-serif';
  ctx.fillStyle = isClassicBeige || isCleanWhite ? '#064e3b' : '#a7f3d0';
  ctx.fillText('واتساب وطلبات', pill2X + pill2W / 2, row1Y + 0.5);
  ctx.restore();

  // Divider line
  ctx.fillStyle = isClassicBeige
    ? '#d6cbb8'
    : isCleanWhite
    ? '#fee2e2'
    : 'rgba(56, 189, 248, 0.25)';
  ctx.fillRect(leftHalfX + cPadX, dividerY, halfWidth - cPadX * 2, 1);

  // Row 2 Left: Phone Circle + 01159001520
  ctx.save();
  const phCircleX = leftHalfX + cPadX + 20;
  ctx.beginPath();
  ctx.arc(phCircleX, row2Y, 20, 0, Math.PI * 2);
  ctx.fillStyle = isClassicBeige ? '#881337' : isCleanWhite ? '#981414' : '#ffe600';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = isClassicBeige ? '#d4a359' : isCleanWhite ? '#ffe600' : '#ffffff';
  ctx.stroke();
  drawPhoneIcon(
    ctx,
    phCircleX,
    row2Y,
    20,
    isClassicBeige ? '#fde68a' : isCleanWhite ? '#ffe600' : '#01223d'
  );

  ctx.direction = 'ltr';
  ctx.font = '900 35px Cairo, sans-serif';
  ctx.fillStyle = isClassicBeige || isCleanWhite ? '#1c1917' : '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('01159001520', phCircleX + 30, row2Y + 2);
  ctx.restore();

  // Row 2 Right: [خدمة الدليفري السريعة]
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';
  const delW = 132;
  const delH = 26;
  drawRoundedRect(
    ctx,
    rEdge - delW,
    row2Y - delH / 2,
    delW,
    delH,
    8,
    isClassicBeige ? '#f5ebd6' : isCleanWhite ? '#fef3c7' : 'rgba(251, 191, 36, 0.2)',
    isClassicBeige ? '#c7a97b' : isCleanWhite ? undefined : 'rgba(251, 191, 36, 0.45)',
    1
  );
  ctx.font = '900 11.5px Cairo, sans-serif';
  ctx.fillStyle = isClassicBeige ? '#881337' : isCleanWhite ? '#451a03' : '#fcd34d';
  ctx.textAlign = 'center';
  ctx.fillText('خدمة الدليفري السريعة', rEdge - delW / 2, row2Y + 0.5);
  ctx.restore();

  // 3. Bottom Address & Facebook Strip
  const addrBg = isClassicBeige ? '#881337' : '#072238';
  const addrBorder = isClassicBeige ? '#d4a359' : 'rgba(125, 211, 252, 0.6)';
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  drawRoundedRect(ctx, leftHalfX, addressY, halfWidth, addressBarH, 16, addrBg, addrBorder, 2);
  ctx.restore();

  const barMidY = addressY + addressBarH / 2;

  // Right side (in RTL): Red MapPin + Address
  ctx.save();
  const pinBoxW = 32;
  const pinBoxX = leftHalfX + halfWidth - 14 - pinBoxW;
  drawRoundedRect(
    ctx,
    pinBoxX,
    barMidY - pinBoxW / 2,
    pinBoxW,
    pinBoxW,
    10,
    '#dc2626',
    'rgba(255,255,255,0.55)',
    1
  );
  drawMapPinIcon(ctx, pinBoxX + pinBoxW / 2, barMidY, 18);

  ctx.direction = 'rtl';
  ctx.font = '900 17.5px Cairo, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(restaurant.address, pinBoxX - 10, barMidY + 0.5);
  ctx.restore();

  // Left side (in RTL): Facebook "f" badge + بيتزا + Wordmark
  ctx.save();
  const fbBoxW = 32;
  const fbBoxX = leftHalfX + 14;
  drawRoundedRect(
    ctx,
    fbBoxX,
    barMidY - fbBoxW / 2,
    fbBoxW,
    fbBoxW,
    10,
    '#1877f2',
    'rgba(255,255,255,0.55)',
    1
  );
  ctx.font = '900 20px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('f', fbBoxX + fbBoxW / 2, barMidY + 1);

  const wmH = 44;
  const wmW =
    wordmarkImg && wordmarkImg.naturalWidth > 0
      ? (wordmarkImg.naturalWidth / Math.max(1, wordmarkImg.naturalHeight)) * wmH
      : 0;

  let lx = fbBoxX + fbBoxW + 8;
  if (wordmarkImg && wordmarkImg.naturalWidth > 0 && wmW > 0) {
    ctx.drawImage(wordmarkImg, lx, barMidY - wmH / 2, wmW, wmH);
    lx += wmW + 6;
  }

  ctx.direction = 'rtl';
  ctx.font = '900 19px Cairo, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('بيتزا', lx, barMidY + 0.5);
  ctx.restore();

  return canvas;
}
