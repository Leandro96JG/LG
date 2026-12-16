import * as THREE from 'three';

const TEXTURE_SIZE = 1024;
const LOGO_KNOCKOUT_MAX_DIM = 512;

/**
 * Normalizes near-white JPG background pixels to pure transparent on a capped 512px offscreen canvas
 * so the official LG monogram blends onto the vinyl sticker with zero square edge and zero main-thread stall.
 */
function createCleanLogoOffscreen(logoImage: HTMLImageElement): HTMLCanvasElement {
  const off = document.createElement('canvas');
  const maxNatural = Math.max(1, logoImage.naturalWidth, logoImage.naturalHeight);
  const scale = Math.min(1, LOGO_KNOCKOUT_MAX_DIM / maxNatural);
  const targetW = Math.max(1, Math.round(logoImage.naturalWidth * scale));
  const targetH = Math.max(1, Math.round(logoImage.naturalHeight * scale));

  off.width = targetW;
  off.height = targetH;
  const octx = off.getContext('2d');
  if (!octx) return off;

  octx.drawImage(logoImage, 0, 0, targetW, targetH);
  const imgData = octx.getImageData(0, 0, targetW, targetH);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] ?? 255;
    const g = data[i + 1] ?? 255;
    const b = data[i + 2] ?? 255;
    if (r > 242 && g > 242 && b > 242) {
      data[i + 3] = 0;
    }
  }
  octx.putImageData(imgData, 0, 0);
  return off;
}

/**
 * Paints the circular vinyl sticker face onto a 2D canvas using the official LG logo image.
 */
export function paintCircularLGStickerCanvas(
  canvas: HTMLCanvasElement,
  logoImage?: HTMLImageElement | null,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const center = TEXTURE_SIZE / 2;

  // Clean white vinyl disc background
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);

  // Subtle outer die-cut ring
  ctx.strokeStyle = '#E4E7EC';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(center, center, center - 22, 0, Math.PI * 2);
  ctx.stroke();

  // Inner dashed plotter cut ring
  ctx.save();
  ctx.setLineDash([11, 9]);
  ctx.strokeStyle = '#D8DCE2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(center, center, center - 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Four cardinal micro-registration ticks
  ctx.strokeStyle = '#8C95A2';
  ctx.lineWidth = 2;
  const tickInner = center - 68;
  const tickOuter = center - 54;
  const angles = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2];
  for (const angle of angles) {
    ctx.beginPath();
    ctx.moveTo(center + Math.cos(angle) * tickInner, center + Math.sin(angle) * tickInner);
    ctx.lineTo(center + Math.cos(angle) * tickOuter, center + Math.sin(angle) * tickOuter);
    ctx.stroke();
  }

  // Official LG logo centered with exact 1:1 aspect ratio and clean white knockout
  if (logoImage && logoImage.complete && logoImage.naturalWidth > 0) {
    const cleanLogo = createCleanLogoOffscreen(logoImage);
    const maxDim = TEXTURE_SIZE * 0.62;
    const aspect = logoImage.naturalWidth / logoImage.naturalHeight;
    const drawW = aspect >= 1 ? maxDim : maxDim * aspect;
    const drawH = aspect >= 1 ? maxDim / aspect : maxDim;
    const x = center - drawW / 2;
    const y = center - drawH / 2 - 5;

    ctx.drawImage(cleanLogo, x, y, drawW, drawH);
  }

  // Subtle bottom-right peel corner cue arc + arrow
  ctx.save();
  ctx.strokeStyle = '#FA5A00';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(center, center, center - 70, Math.PI * 0.21, Math.PI * 0.29);
  ctx.stroke();

  ctx.fillStyle = '#FA5A00';
  ctx.font = '600 19px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cueDist = center - 100;
  ctx.fillText(
    '↗',
    center + Math.cos(Math.PI * 0.25) * cueDist,
    center + Math.sin(Math.PI * 0.25) * cueDist,
  );
  ctx.restore();
}

/**
 * Creates a reusable THREE.CanvasTexture for the circular official LG sticker.
 */
export function createLGStickerTexture(logoImage?: HTMLImageElement | null): {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;

  paintCircularLGStickerCanvas(canvas, logoImage);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return { canvas, texture };
}
