import { MenuCategory, MenuItem, RestaurantInfo } from '../types/menu';
import { stretchArabicWithKashida } from './arabicKashida';

export type FlyerPaperTheme = 'classic-beige' | 'sky-blue' | 'ice-blue' | 'radial-burgundy' | 'clean-white' | 'calm-cream';
export type FlyerZoomLevel = 'normal' | 'large' | 'huge';

export interface RenderFrontFlyerOptions {
  categories: MenuCategory[];
  items: MenuItem[];
  restaurant: RestaurantInfo;
  paperTheme: FlyerPaperTheme;
  zoomLevel: FlyerZoomLevel;
  isSquare: boolean;
  masterWidth: number;
  masterHeight: number;
  foodImages: {
    pizza: string;
    feteer: string;
    sweetFeteer: string;
    crepeCloseUp: string;
    pasta: string;
    syrian: string;
    pizzaPullBg?: string;
  };
}

const WORDMARK_RED_WHITE_SVG = `
<svg viewBox="0 0 300 116" width="300" height="116" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="wm-grad" x1="0" y1="0" x2="0" y2="116" gradientUnits="userSpaceOnUse">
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
  <g stroke="url(#wm-grad)" stroke-width="8.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M 272 44 L 272 56 Q 272 65 264 65 Q 256 65 256 56 L 256 45 L 256 56 Q 256 65 248 65 Q 240 65 240 56 L 240 45 L 240 56 Q 240 65 230 65 L 214 65 L 214 14 L 214 65 L 202 65 Q 196 65 196 56 L 196 45 L 196 56 Q 196 65 188 65 Q 180 65 180 56 L 180 45 L 180 56 Q 180 65 172 65 Q 164 65 164 56 L 164 45 L 164 56 Q 164 65 154 65 L 143 65 L 143 46 L 143 65 L 123 65 L 123 46 L 123 65 L 103 65 L 103 14 L 103 60 C 103 75, 68 88, 40 85 C 16 82, 16 56, 42 55 C 70 54, 96 76, 132 88 C 185 103, 240 97, 272 76" />
    <circle cx="143" cy="77" r="2.2" fill="url(#wm-grad)" stroke="none" />
    <circle cx="117" cy="75" r="2.1" fill="url(#wm-grad)" stroke="none" />
    <circle cx="127" cy="76" r="2.1" fill="url(#wm-grad)" stroke="none" />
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

export async function renderFrontFlyerToCanvas(
  opts: RenderFrontFlyerOptions
): Promise<HTMLCanvasElement> {
  const {
    categories,
    items,
    restaurant,
    paperTheme,
    zoomLevel,
    isSquare,
    masterWidth,
    masterHeight,
    foodImages
  } = opts;

  if (document.fonts) {
    await document.fonts.ready;
    await Promise.all([
      document.fonts.load('900 18px Cairo').catch(() => {}),
      document.fonts.load('700 14px Cairo').catch(() => {})
    ]);
  }

  const badgeSrcByCat: Record<string, string> = {
    pizza: foodImages.pizza,
    'savory-pies': foodImages.feteer,
    'sweet-pies': foodImages.sweetFeteer,
    crepes: foodImages.crepeCloseUp,
    pasta: foodImages.pasta,
    sandwiches: foodImages.syrian
  };

  const wordmarkDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(WORDMARK_RED_WHITE_SVG)}`;
  const [wordmarkImg, bgTopRightImg, bgTopLeftImg, ...loadedBadges] = await Promise.all([
    loadImageSafe(wordmarkDataUrl),
    foodImages.pizzaPullBg ? loadImageSafe(foodImages.pizzaPullBg) : Promise.resolve(null),
    loadImageSafe(foodImages.pasta),
    ...Object.entries(badgeSrcByCat).map(async ([catId, src]) => [catId, await loadImageSafe(src)] as const)
  ]);

  const badgeImages: Record<string, HTMLImageElement | null> = {};
  for (const [catId, img] of loadedBadges) {
    badgeImages[catId] = img;
  }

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

  // Theme Palette matching PrintMenuView.tsx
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
      : 'rgba(153, 27, 27, 0.45)',
    comboBg: isClassicBeige
      ? '#f5ebd6'
      : isSkyBlue
      ? '#0e3459'
      : isIceBlue
      ? '#fef3c7'
      : isCleanWhite
      ? 'rgba(254, 243, 199, 0.92)'
      : 'rgba(120, 53, 15, 0.4)',
    comboBorder: isClassicBeige
      ? '#c7a97b'
      : isSkyBlue
      ? 'rgba(251, 191, 36, 0.8)'
      : isIceBlue
      ? '#fbbf24'
      : '#f59e0b',
    footerBorder: isClassicBeige
      ? 'rgba(153, 27, 27, 0.6)'
      : isIceBlue
      ? '#38bdf8'
      : isSkyBlue
      ? 'rgba(125, 211, 252, 0.7)'
      : 'rgba(185, 28, 28, 0.5)',
    footerText: isClassicBeige ? '#1c1917' : isSkyBlue ? '#e0f2fe' : '#0f172a'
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

    // Subtle translucent food photography accents in top corners
    ctx.save();
    ctx.globalAlpha = 0.09;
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

  // Subtle ambient dot pattern
  ctx.fillStyle = isClassicBeige ? 'rgba(142, 120, 95, 0.14)' : 'rgba(2, 132, 199, 0.12)';
  for (let gx = 12; gx < masterWidth; gx += 24) {
    for (let gy = 12; gy < masterHeight; gy += 24) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Outer 4px border
  drawRoundedRect(ctx, 2, 2, masterWidth - 4, masterHeight - 4, 24, undefined, theme.pageBorder, 4);

  // 2. Layout Geometry (matches p-3 sm:p-4, 4 RTL columns, footer)
  const pagePad = isSquare ? 16 : 14;
  const footerHeight = 38;
  const footerGap = 8;
  const colGapX = 10;
  const colGapY = 8;
  const gridTop = pagePad;
  const gridHeight = masterHeight - pagePad * 2 - footerHeight - footerGap;
  const colWidth = (masterWidth - pagePad * 2 - colGapX * 3) / 4;

  // RTL Column Order: index 0 is FAR RIGHT
  const columnCategoryIds: Array<[string, string]> = [
    ['pizza', 'sides'], // Col 1 (far right)
    ['savory-pies', 'sweet-pies'], // Col 2
    ['pasta', 'sandwiches'], // Col 3
    ['crepes', 'sweet-crepes'] // Col 4 (far left)
  ];

  const majorIds = new Set([
    'pizza',
    'savory-pies',
    'sweet-pies',
    'pasta',
    'crepes',
    'sweet-crepes'
  ]);

  const drawCategoryCard = (
    cat: MenuCategory,
    catItems: MenuItem[],
    x: number,
    y: number,
    w: number,
    h: number
  ) => {
    const isMajor = majorIds.has(cat.id);
    const isSides = cat.id === 'sides';
    const effectiveSizeLabels = isSides ? ['وسط', 'كبير'] : cat.sizeLabels;
    const hasMultipleSizes = Boolean(effectiveSizeLabels && effectiveSizeLabels.length > 1);

    // Card Shadow + Body
    ctx.save();
    ctx.shadowColor = isSkyBlue ? 'rgba(8, 47, 73, 0.5)' : 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    drawRoundedRect(ctx, x, y, w, h, 16, theme.cardOuterBg);
    ctx.restore();

    ctx.save();
    traceRoundedRect(ctx, x, y, w, h, 16);
    ctx.clip();

    // Header bar
    const headerH = isSquare ? 35 : 31;
    const hdrGrad = ctx.createLinearGradient(x, y, x + w, y);
    hdrGrad.addColorStop(0, theme.headerStops[0]);
    hdrGrad.addColorStop(0.5, theme.headerStops[1]);
    hdrGrad.addColorStop(1, theme.headerStops[2]);
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(x, y, w, headerH);

    // Header bottom accent border
    ctx.fillStyle = theme.headerBottomBorder;
    ctx.fillRect(x, y + headerH - 2, w, 2);

    // Body background gradient
    const bodyGrad = ctx.createLinearGradient(x, y + headerH, x, y + h);
    bodyGrad.addColorStop(0, theme.cardBodyTop);
    bodyGrad.addColorStop(1, theme.cardBodyBot);
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(x, y + headerH, w, h - headerH);

    // Header content: centered ★ + badgeImg + title + ★
    const titleFontSize = !isSquare
      ? 16.5
      : isMajor
      ? 19
      : 17;
    ctx.font = `900 ${titleFontSize}px Cairo, sans-serif`;
    const titleWidth = ctx.measureText(cat.name).width;
    const badgeImg = badgeImages[cat.id];
    const badgeDiameter = badgeImg ? 23 : 0;
    const gap = 7;
    ctx.font = '900 13px Cairo, sans-serif';
    const starW = ctx.measureText('★').width;
    const totalHdrContentW =
      starW + gap + (badgeDiameter ? badgeDiameter + gap : 0) + titleWidth + gap + starW;
    // In RTL layout: right edge is star, then badge, then title, then left star
    const centerX = x + w / 2;
    const centerY = y + headerH / 2;
    let cursorX = centerX + totalHdrContentW / 2;

    // Right ★
    ctx.save();
    ctx.font = '900 13px Cairo, sans-serif';
    ctx.fillStyle = '#fcd34d';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', cursorX, centerY + 1);
    cursorX -= starW + gap;

    // Circular badge photo
    if (badgeImg && badgeDiameter > 0) {
      const cx = cursorX - badgeDiameter / 2;
      const cy = centerY;
      const rad = badgeDiameter / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.clip();
      const imgRatio = badgeImg.naturalWidth / Math.max(1, badgeImg.naturalHeight);
      let drawW = badgeDiameter;
      let drawH = badgeDiameter;
      if (imgRatio > 1) {
        drawW = badgeDiameter * imgRatio;
      } else {
        drawH = badgeDiameter / imgRatio;
      }
      ctx.drawImage(badgeImg, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#fcd34d';
      ctx.stroke();

      cursorX -= badgeDiameter + gap;
    }

    // Category title
    ctx.save();
    ctx.font = `900 ${titleFontSize}px Cairo, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 2;
    ctx.fillText(cat.name, cursorX, centerY + 1);
    ctx.restore();
    cursorX -= titleWidth + gap;

    // Left ★
    ctx.font = '900 13px Cairo, sans-serif';
    ctx.fillStyle = '#fcd34d';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', cursorX, centerY + 1);
    ctx.restore();

    // Card body content area
    const bodyPad = isSquare ? 6 : 5;
    const innerX = x + bodyPad;
    const innerW = w - bodyPad * 2;
    let curY = y + headerH + bodyPad;

    // Compute price column widths
    const isHuge = zoomLevel === 'huge';
    const isNormal = zoomLevel === 'normal';
    const baseColW = !isSquare
      ? isHuge
        ? 48
        : isNormal
        ? 42
        : 45
      : isHuge
      ? 51
      : isNormal
      ? 45
      : 48;
    const wideColW = isSquare ? 78 : 70;
    const isCrepesSplit = cat.id === 'crepes' && Boolean(effectiveSizeLabels && effectiveSizeLabels.length > 1);
    const colGap = isCrepesSplit ? 10 : 4;

    const sizeCols = hasMultipleSizes && effectiveSizeLabels ? effectiveSizeLabels : null;
    const getColWidth = (lbl: string) => (lbl.trim().length > 5 ? wideColW : baseColW);
    const maxItemPricesCount = catItems.reduce((mx, it) => Math.max(mx, it.prices.length), 1);
    const singleCatColW = isSides ? baseColW : baseColW + 8;
    const totalPriceAreaW = isSides
      ? Math.max(sizeCols?.length || 2, maxItemPricesCount) * baseColW +
        Math.max(0, Math.max(sizeCols?.length || 2, maxItemPricesCount) - 1) * colGap
      : sizeCols
      ? sizeCols.reduce((acc, lbl, idx) => acc + getColWidth(lbl) + (idx > 0 ? colGap : 0), 0)
      : maxItemPricesCount * singleCatColW + Math.max(0, maxItemPricesCount - 1) * colGap;
    const headerPriceAreaW = sizeCols
      ? sizeCols.reduce((acc, lbl, idx) => acc + getColWidth(lbl) + (idx > 0 ? colGap : 0), 0)
      : totalPriceAreaW;

    // Size Header Row
    const sizeRowH = sizeCols ? 25 : 0;
    if (sizeCols) {
      drawRoundedRect(ctx, innerX, curY, innerW, sizeRowH, 5, theme.sizeRowBg);
      ctx.fillStyle = theme.sizeRowBorder;
      ctx.fillRect(innerX + 1, curY + sizeRowH - 2, innerW - 2, 2);

      // Right label: الصنف
      const sizeTitleSize = !isSquare ? 14.5 : 16;
      ctx.save();
      ctx.direction = 'rtl';
      ctx.font = `900 ${sizeTitleSize}px Cairo, sans-serif`;
      ctx.fillStyle = theme.sizeRowLabel;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('الصنف', innerX + innerW - 6, curY + sizeRowH / 2 + 0.5);

      // Left columns: rendered in RTL order (first sizeLabel is rightmost of price area)
      const sizeColFontSize = !isSquare
        ? isHuge
          ? 15
          : isNormal
          ? 13.5
          : 14.5
        : isHuge
        ? 17
        : isNormal
        ? 15.5
        : 16.5;
      ctx.font = `900 ${sizeColFontSize}px Cairo, sans-serif`;
      ctx.fillStyle = theme.sizeRowCol;
      ctx.textAlign = 'center';

      let colRightX = innerX + 4 + headerPriceAreaW;
      sizeCols.forEach((lbl, lblIdx) => {
        const cw = getColWidth(lbl);
        if (isCrepesSplit && lblIdx > 0) {
          const divX = colRightX + colGap / 2;
          ctx.fillStyle = theme.sizeRowBorder;
          ctx.fillRect(divX - 1, curY + 4, 2, sizeRowH - 9);
          ctx.fillStyle = theme.sizeRowCol;
        }
        ctx.fillText(lbl, colRightX - cw / 2, curY + sizeRowH / 2 + 0.5);
        colRightX -= cw + colGap;
      });
      ctx.restore();

      curY += sizeRowH + 3;
    }

    // Item Rows Area — Uniform Bold Font Size (NO Auto-Shrinking) with Safe Wrapping
    const itemsAreaH = y + h - bodyPad - curY;

    const baseItemFont = !isSquare
      ? isHuge
        ? 17.5
        : isNormal
        ? 15.5
        : 16.5
      : isHuge
      ? isMajor
        ? 19.2
        : 18.2
      : isNormal
      ? isMajor
        ? 17.2
        : 16.2
      : isMajor
      ? 18.2
      : 17.2;

    const basePriceFont = !isSquare
      ? isHuge
        ? 20.5
        : isNormal
        ? 17.5
        : 19
      : isHuge
      ? 22
      : isNormal
      ? 19
      : 20.5;

    const rightEdgeX = innerX + innerW - 5;
    const priceAreaStartX = innerX + 4;
    const priceAreaEndX = priceAreaStartX + totalPriceAreaW;
    const maxNameWidth = Math.max(70, rightEdgeX - priceAreaEndX - 14);

    const wrapRtlLines = (text: string, maxW: number, fontSize: number): string[] => {
      ctx.save();
      ctx.font = `900 ${fontSize}px Cairo, sans-serif`;
      if (ctx.measureText(text).width <= maxW) {
        ctx.restore();
        return [text];
      }
      const words = text.split(/\s+/).filter(Boolean);
      const lines: string[] = [];
      let current = '';
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (ctx.measureText(candidate).width <= maxW) {
          current = candidate;
        } else {
          if (current) lines.push(current);
          current = word;
        }
      }
      if (current) lines.push(current);
      ctx.restore();
      return lines.length > 0 ? lines : [text];
    };

    const preparedItems = catItems.map((item) => {
      const isCombo = Boolean(item.tags?.includes('combo'));
      const tagReserveW =
        (isCombo ? 14 : 0) +
        (item.tags?.includes('spicy') ? 14 : 0) +
        (item.tags?.includes('popular') && !isCombo ? 12 : 0);
      const stretchedName = stretchArabicWithKashida({
        name: item.name,
        categoryId: cat.id,
        targetWidthPx: Math.max(60, maxNameWidth - tagReserveW),
        fontSizePx: baseItemFont,
        ctx
      });
      const lines = wrapRtlLines(stretchedName, maxNameWidth, baseItemFont);
      const weight = lines.length > 1 ? 1 + (lines.length - 1) * 0.48 : 1;
      return { item, lines, weight };
    });

    const totalWeight = Math.max(1, preparedItems.reduce((sum, p) => sum + p.weight, 0));
    const unitStep = itemsAreaH / totalWeight;

    if (isCrepesSplit && sizeCols && sizeCols.length >= 2) {
      const firstColW = getColWidth(sizeCols[0]);
      const divX = innerX + 4 + totalPriceAreaW - firstColW - colGap / 2;
      ctx.save();
      ctx.fillStyle = theme.leaderColor;
      ctx.fillRect(divX - 0.8, curY + 2, 1.6, Math.max(0, itemsAreaH - 4));
      ctx.restore();
    }

    let runningY = curY;
    preparedItems.forEach(({ item, lines, weight }) => {
      const rowH = unitStep * weight;
      const rowTop = runningY;
      const rowMidY = rowTop + rowH / 2;
      runningY += rowH;
      const isCombo = Boolean(item.tags?.includes('combo'));

      if (isCombo) {
        const boxH = Math.min(rowH - 1, Math.max(18, rowH * 0.9));
        drawRoundedRect(
          ctx,
          innerX + 1,
          rowMidY - boxH / 2,
          innerW - 2,
          boxH,
          5,
          theme.comboBg,
          theme.comboBorder,
          1
        );
      }

      // Uniform bold font size — zero shrinking!
      const itemFontSize = baseItemFont;

      ctx.save();
      ctx.direction = 'rtl';
      ctx.font = `900 ${itemFontSize}px Cairo, sans-serif`;
      ctx.fillStyle = theme.itemName;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      const lineSpacing = Math.round(itemFontSize * 1.02);
      const firstLineY = rowMidY - ((lines.length - 1) * lineSpacing) / 2;
      lines.forEach((lineText, lineIdx) => {
        ctx.fillText(lineText, rightEdgeX, firstLineY + lineIdx * lineSpacing + 0.5);
      });

      const lastLineText = lines[lines.length - 1];
      const lastLineW = ctx.measureText(lastLineText).width;
      const leaderY = firstLineY + (lines.length - 1) * lineSpacing;

      let iconX = rightEdgeX - lastLineW - 5;

      if (isCombo) {
        ctx.font = '700 10px Cairo, sans-serif';
        ctx.fillText('🔥', iconX, leaderY + 0.5);
      }

      // Optional tags near left edge of name zone (no dotted leader — Kashida stretches the word)
      let leftIconX = priceAreaEndX + 5;
      if (item.tags?.includes('spicy')) {
        ctx.font = '700 10px Cairo, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('🌶️', leftIconX, leaderY + 0.5);
        leftIconX += ctx.measureText('🌶️').width + 3;
      }
      if (item.tags?.includes('popular') && !isCombo) {
        ctx.font = '900 10px Cairo, sans-serif';
        ctx.fillStyle = '#f59e0b';
        ctx.textAlign = 'left';
        ctx.fillText('★', leftIconX, leaderY + 0.5);
      }

      // Prices
      const clampedPriceFont = Math.min(basePriceFont, Math.max(14, rowH * 0.78));
      ctx.font = `900 ${clampedPriceFont}px Cairo, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (sizeCols && !isSides) {
        let colRightX = priceAreaStartX + headerPriceAreaW;
        for (const sLabel of sizeCols) {
          const cw = getColWidth(sLabel);
          const colCenterX = colRightX - cw / 2;
          const priceObj = item.prices.find((pr) => pr.label.trim() === sLabel.trim());
          if (priceObj) {
            ctx.globalAlpha = 1;
            ctx.fillStyle = theme.priceColor;
            ctx.fillText(String(priceObj.price), colCenterX, rowMidY + 0.5);
          } else {
            ctx.globalAlpha = 0.3;
            ctx.fillStyle = theme.priceColor;
            ctx.fillText('-', colCenterX, rowMidY + 0.5);
          }
          colRightX -= cw + colGap;
        }
        ctx.globalAlpha = 1;
      } else {
        const rowColW = isSides ? baseColW : singleCatColW;
        const rowAreaW = isSides
          ? Math.max(sizeCols?.length || 2, item.prices.length) * rowColW +
            Math.max(0, Math.max(sizeCols?.length || 2, item.prices.length) - 1) * colGap
          : totalPriceAreaW;
        let colRightX = priceAreaStartX + rowAreaW;
        for (const p of item.prices) {
          const colCenterX = colRightX - rowColW / 2;
          ctx.fillStyle = theme.priceColor;
          ctx.font = `900 ${clampedPriceFont}px Cairo, sans-serif`;
          ctx.fillText(`${p.price}`, colCenterX, rowMidY + 0.5);
          colRightX -= rowColW + colGap;
        }
      }

      ctx.restore();
    });

    ctx.restore(); // unclip card

    // Card 2px border
    drawRoundedRect(ctx, x, y, w, h, 16, undefined, theme.cardBorder, 2);
  };

  // Draw all 4 Columns
  columnCategoryIds.forEach(([topId, botId], colIdx) => {
    const colX = masterWidth - pagePad - colWidth * (colIdx + 1) - colGapX * colIdx;
    const topCat = categories.find((c) => c.id === topId);
    const botCat = categories.find((c) => c.id === botId);
    const topItems = topCat ? items.filter((i) => i.categoryId === topCat.id) : [];
    const botItems = botCat ? items.filter((i) => i.categoryId === botCat.id) : [];

    const activeCards: Array<{ cat: MenuCategory; catItems: MenuItem[]; weight: number }> = [];
    if (topCat && topItems.length > 0) {
      activeCards.push({ cat: topCat, catItems: topItems, weight: topItems.length });
    }
    if (botCat && botItems.length > 0) {
      activeCards.push({ cat: botCat, catItems: botItems, weight: botItems.length });
    }

    if (activeCards.length === 1) {
      drawCategoryCard(activeCards[0].cat, activeCards[0].catItems, colX, gridTop, colWidth, gridHeight);
    } else if (activeCards.length === 2) {
      const availH = gridHeight - colGapY;
      const overhead = (c: MenuCategory) =>
        (c.id === 'sides' || (c.sizeLabels && c.sizeLabels.length > 1)) ? 66 : 42;
      const w0 = overhead(activeCards[0].cat) + activeCards[0].weight * 26;
      const w1 = overhead(activeCards[1].cat) + activeCards[1].weight * 26;
      const h0 = Math.round((availH * w0) / (w0 + w1));
      const h1 = availH - h0;

      drawCategoryCard(activeCards[0].cat, activeCards[0].catItems, colX, gridTop, colWidth, h0);
      drawCategoryCard(activeCards[1].cat, activeCards[1].catItems, colX, gridTop + h0 + colGapY, colWidth, h1);
    }
  });

  // 3. Footer Bar
  const footerTop = masterHeight - pagePad - footerHeight;
  ctx.fillStyle = theme.footerBorder;
  ctx.fillRect(pagePad, footerTop, masterWidth - pagePad * 2, 2);

  const footerMidY = footerTop + 2 + (footerHeight - 2) / 2;

  // Centered Footer: ★ بيتزا [Wordmark] • {tagline} ★
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';

  ctx.font = '900 18px Cairo, sans-serif';
  const starW = ctx.measureText('★').width;
  ctx.font = '900 19px Cairo, sans-serif';
  const pizzaW = ctx.measureText('بيتزا').width;
  const wmH = 46;
  const wmW =
    wordmarkImg && wordmarkImg.naturalWidth > 0
      ? (wordmarkImg.naturalWidth / Math.max(1, wordmarkImg.naturalHeight)) * wmH
      : 0;
  ctx.font = '900 16px Cairo, sans-serif';
  const taglineText = `•  ${restaurant.tagline}`;
  const taglineW = ctx.measureText(taglineText).width;

  const totalFooterW =
    starW + 9 + pizzaW + 8 + (wmW > 0 ? wmW + 9 : 0) + taglineW + 9 + starW;
  let fx = masterWidth / 2 + totalFooterW / 2;
  ctx.textAlign = 'right';

  ctx.font = '900 18px Cairo, sans-serif';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('★', fx, footerMidY);
  fx -= starW + 9;

  ctx.font = '900 19px Cairo, sans-serif';
  ctx.fillStyle = theme.footerText;
  ctx.fillText('بيتزا', fx, footerMidY);
  fx -= pizzaW + 8;

  if (wordmarkImg && wordmarkImg.naturalWidth > 0 && wmW > 0) {
    ctx.drawImage(wordmarkImg, fx - wmW, footerMidY - wmH / 2, wmW, wmH);
    fx -= wmW + 9;
  }

  ctx.font = '900 16px Cairo, sans-serif';
  ctx.fillStyle = theme.footerText;
  ctx.fillText(taglineText, fx, footerMidY);
  fx -= taglineW + 9;

  ctx.font = '900 18px Cairo, sans-serif';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('★', fx, footerMidY);
  ctx.restore();

  return canvas;
}
