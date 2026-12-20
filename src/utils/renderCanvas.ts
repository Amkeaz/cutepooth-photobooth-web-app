import { BG_COLOR_SWATCHES, getFilterPreset } from '../config/customization';
import { getFramePreset } from '../config/frames';
import { getLayoutConfig } from '../config/layouts';
import type { FilterId, FramePatternType, FramePreset, LayoutId } from '../types/booth';
import { drawSourceCover, loadImageElement } from './image';

/** Exact 1790x2240 aspect ratio of Sources/frame PNGs scaled cleanly for fast crisp HD export */
const OVERLAY_CANVAS_WIDTH = 1074;
const OVERLAY_CANVAS_HEIGHT = 1344;

export interface CanvasGeometry {
  width: number;
  height: number;
  innerX: number;
  innerY: number;
  innerWidth: number;
  innerHeight: number;
  slotWidth: number;
  slotHeight: number;
  rowGap: number;
  colGap: number;
}

export function computeCanvasGeometry(
  layoutId: LayoutId,
  frameId: string,
  extraFrames: FramePreset[] = []
): CanvasGeometry {
  const layout = getLayoutConfig(layoutId);
  const frame = getFramePreset(frameId, extraFrames);

  const width = OVERLAY_CANVAS_WIDTH;
  const height = OVERLAY_CANVAS_HEIGHT;

  const innerX = Math.round(width * frame.windowInsets.left);
  const innerY = Math.round(height * frame.windowInsets.top);
  const innerWidth = Math.round(width * (1 - frame.windowInsets.left - frame.windowInsets.right));
  const innerHeight = Math.round(height * (1 - frame.windowInsets.top - frame.windowInsets.bottom));

  const rowGap = layout.rows > 1 ? 14 : 0;
  // Couple layouts merge left & right photos seamlessly in each pair
  const colGap = layout.pairedSideBySide ? 0 : layout.cols > 1 ? 14 : 0;

  const slotWidth = Math.floor((innerWidth - (layout.cols - 1) * colGap) / layout.cols);
  const slotHeight = Math.floor((innerHeight - (layout.rows - 1) * rowGap) / layout.rows);

  return {
    width,
    height,
    innerX,
    innerY,
    innerWidth,
    innerHeight,
    slotWidth,
    slotHeight,
    rowGap,
    colGap,
  };
}

function resolveEffectiveFrame(
  frameId: string,
  extraFrames: FramePreset[],
  bgColorOverride?: string | null,
  patternOverride?: FramePatternType | null
): FramePreset {
  const base = getFramePreset(frameId, extraFrames);
  let resolved: FramePreset = { ...base };

  if (bgColorOverride) {
    const swatch = BG_COLOR_SWATCHES.find(
      (s) => s.hex.toLowerCase() === bgColorOverride.toLowerCase()
    );
    const isDark = swatch?.isDark ?? false;
    resolved = {
      ...resolved,
      bgColor: bgColorOverride,
      isDark,
      textColor: isDark ? '#f8fafc' : '#171717',
      slotBorderColor: isDark ? '#2d2933' : '#f1e8ee',
    };
  }

  if (patternOverride) {
    if (patternOverride === 'none') {
      resolved = { ...resolved, pattern: undefined };
    } else {
      const patternColor = resolved.isDark ? '#ffffff' : resolved.accentColor;
      resolved = {
        ...resolved,
        pattern: {
          type: patternOverride,
          color: patternColor,
          size: 24,
          opacity: resolved.isDark ? 0.14 : 0.25,
        },
      };
    }
  }

  return resolved;
}

function drawFramePattern(
  ctx: CanvasRenderingContext2D,
  frame: FramePreset,
  width: number,
  height: number
): void {
  if (!frame.pattern || frame.pattern.type === 'none') return;
  const { type, color, size = 24, opacity = 0.28 } = frame.pattern;

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  if (type === 'gingham') {
    for (let x = 0; x < width; x += size * 2) ctx.fillRect(x, 0, size, height);
    for (let y = 0; y < height; y += size * 2) ctx.fillRect(0, y, width, size);
  } else if (type === 'checker') {
    for (let y = 0; y < height; y += size) {
      for (let x = 0; x < width; x += size) {
        if ((Math.floor(x / size) + Math.floor(y / size)) % 2 === 0) {
          ctx.fillRect(x, y, size, size);
        }
      }
    }
  } else if (type === 'polkadot') {
    const r = Math.max(3, size * 0.16);
    for (let row = 0, y = size * 0.5; y < height + size; row += 1, y += size) {
      const offsetX = row % 2 === 0 ? 0 : size * 0.5;
      for (let x = offsetX; x < width + size; x += size) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (type === 'stripes') {
    ctx.lineWidth = size * 0.45;
    for (let i = -height; i < width + height; i += size * 1.4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + height, height);
      ctx.stroke();
    }
  } else if (type === 'grid') {
    ctx.lineWidth = 1.5;
    for (let x = 0; x < width; x += size) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += size) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export interface RenderBoothOptions {
  layoutId: LayoutId;
  frameId: string;
  customFrames?: FramePreset[];
  creatorPhotos: (string | null)[];
  partnerPhotos?: (string | null)[];
  bgColorOverride?: string | null;
  patternOverride?: FramePatternType | null;
  filterId?: FilterId;
  bottomText?: string;
  showDateStamp?: boolean;
}

export async function renderPhotoboothCanvas(
  options: RenderBoothOptions
): Promise<HTMLCanvasElement> {
  const {
    layoutId,
    frameId,
    customFrames = [],
    creatorPhotos,
    partnerPhotos = [],
    bgColorOverride = null,
    patternOverride = null,
    filterId = 'normal',
    bottomText = '',
    showDateStamp = false,
  } = options;

  const layout = getLayoutConfig(layoutId);
  const frame = resolveEffectiveFrame(frameId, customFrames, bgColorOverride, patternOverride);
  const geom = computeCanvasGeometry(layoutId, frameId, customFrames);
  const filterPreset = getFilterPreset(filterId);

  const canvas = document.createElement('canvas');
  canvas.width = geom.width;
  canvas.height = geom.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia.');
  }

  // 1. Base background + optional pattern
  ctx.fillStyle = frame.bgColor;
  ctx.fillRect(0, 0, geom.width, geom.height);
  drawFramePattern(ctx, frame, geom.width, geom.height);

  // 2. Load photos & optional PNG frame overlay in parallel
  const [loadedCreator, loadedPartner, overlayImg] = await Promise.all([
    Promise.all(creatorPhotos.map((src) => (src ? loadImageElement(src) : Promise.resolve(null)))),
    Promise.all(partnerPhotos.map((src) => (src ? loadImageElement(src) : Promise.resolve(null)))),
    frame.overlayImage ? loadImageElement(frame.overlayImage).catch(() => null) : Promise.resolve(null),
  ]);

  const totalGridW = layout.cols * geom.slotWidth + (layout.cols - 1) * geom.colGap;
  const totalGridH = layout.rows * geom.slotHeight + (layout.rows - 1) * geom.rowGap;
  const startX = geom.innerX + Math.floor((geom.innerWidth - totalGridW) / 2);
  const startY = geom.innerY + Math.floor((geom.innerHeight - totalGridH) / 2);
  const cornerRadius = frame.cornerRadius ?? 0;

  // 3. Draw photo grid clipped cleanly inside window corners (prevents corner leaks)
  ctx.save();
  if (cornerRadius > 0) {
    ctx.beginPath();
    ctx.roundRect(startX, startY, totalGridW, totalGridH, cornerRadius);
    ctx.clip();
  }

  for (let row = 0; row < layout.rows; row += 1) {
    for (let col = 0; col < layout.cols; col += 1) {
      const dx = startX + col * (geom.slotWidth + geom.colGap);
      const dy = startY + row * (geom.slotHeight + geom.rowGap);

      const img = layout.pairedSideBySide
        ? col === 0
          ? loadedCreator[row] ?? null
          : loadedPartner[row] ?? null
        : loadedCreator[row * layout.cols + col] ?? null;

      ctx.save();
      ctx.fillStyle = frame.isDark ? '#27242c' : '#f3f4f6';
      ctx.fillRect(dx, dy, geom.slotWidth, geom.slotHeight);

      if (img) {
        if (filterPreset.canvasFilter !== 'none') {
          ctx.filter = filterPreset.canvasFilter;
        }
        drawSourceCover(
          ctx,
          img,
          img.naturalWidth,
          img.naturalHeight,
          dx,
          dy,
          geom.slotWidth,
          geom.slotHeight,
          false
        );
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = frame.isDark ? '#71717a' : '#a3a3a3';
        ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          layout.pairedSideBySide && col === 1 ? 'Menunggu pasangan' : `Pose #${row + 1}`,
          dx + geom.slotWidth / 2,
          dy + geom.slotHeight / 2
        );
      }

      if (layout.pairedSideBySide && col === 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dx + geom.slotWidth, dy);
        ctx.lineTo(dx + geom.slotWidth, dy + geom.slotHeight);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();

  // Subtle inner frame hairline for classic solid frames
  if (!overlayImg) {
    ctx.save();
    ctx.strokeStyle = frame.slotBorderColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(startX, startY, totalGridW, totalGridH, cornerRadius);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Composite the real frame PNG overlay on top (if present)
  if (overlayImg) {
    ctx.drawImage(overlayImg, 0, 0, geom.width, geom.height);
  }

  // 5. Optional caption & date
  const trimmedText = bottomText.trim();
  const hasOverlay = Boolean(overlayImg);
  const displayCaption =
    trimmedText || (!hasOverlay ? (layout.pairedSideBySide ? 'cutepooth ♡ couple' : 'cutepooth') : '');
  if (displayCaption || showDateStamp) {
    const dateStr = showDateStamp
      ? new Date().toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '';
    const line = [displayCaption, dateStr].filter(Boolean).join(' · ');

    ctx.save();
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    if (hasOverlay) {
      const textW = ctx.measureText(line).width;
      const pillW = Math.min(geom.innerWidth - 40, textW + 34);
      const pillH = 38;
      const pillX = (geom.width - pillW) / 2;
      const pillY = geom.innerY + geom.innerHeight - pillH - 12;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 19);
      ctx.fill();

      ctx.fillStyle = frame.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(line, geom.width / 2, pillY + pillH / 2 + 1);
    } else {
      ctx.fillStyle = frame.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const footerY = geom.height - (geom.height - (startY + totalGridH)) / 2;
      ctx.fillText(line, geom.width / 2, footerY);
    }
    ctx.restore();
  }

  return canvas;
}
