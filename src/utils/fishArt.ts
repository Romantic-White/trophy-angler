import { FISH_MAP, FISH_SPECIES } from '../data/gameData';

const imageCache = new Map<string, HTMLImageElement>();
const loadState = new Map<string, 'loading' | 'loaded' | 'error'>();

export function getFishAssetUrl(fishId: string): string {
  return `./assets/fish/${fishId}.png`;
}

export function preloadAllFishSprites(): void {
  for (const species of FISH_SPECIES) {
    getFishSpriteImage(species.id);
  }
}

export function getFishSpriteImage(fishId: string): HTMLImageElement | null {
  const existing = imageCache.get(fishId);
  if (existing) {
    return loadState.get(fishId) === 'loaded' ? existing : null;
  }
  const img = new Image();
  loadState.set(fishId, 'loading');
  img.onload = () => {
    loadState.set(fishId, 'loaded');
  };
  img.onerror = () => {
    loadState.set(fishId, 'error');
  };
  img.src = getFishAssetUrl(fishId);
  imageCache.set(fishId, img);
  return null;
}

export function loadFishSpriteAsync(fishId: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const existing = imageCache.get(fishId);
    if (existing) {
      const st = loadState.get(fishId);
      if (st === 'loaded') {
        resolve(existing);
        return;
      }
      if (st === 'error') {
        resolve(null);
        return;
      }
      existing.addEventListener('load', () => resolve(existing), { once: true });
      existing.addEventListener('error', () => resolve(null), { once: true });
      return;
    }
    const img = new Image();
    loadState.set(fishId, 'loading');
    img.onload = () => {
      loadState.set(fishId, 'loaded');
      resolve(img);
    };
    img.onerror = () => {
      loadState.set(fishId, 'error');
      resolve(null);
    };
    img.src = getFishAssetUrl(fishId);
    imageCache.set(fishId, img);
  });
}

/**
 * Draw fish sprite onto a 2D Canvas (used by FishingCanvas jump animation & 1200x720 poster).
 * Automatically falls back to crisp pixel-art fish silhouette if PNG is not yet loaded.
 */
export function drawFishSpriteOnCanvas(
  ctx: CanvasRenderingContext2D,
  fishId: string,
  cx: number,
  cy: number,
  maxWidth: number,
  maxHeight: number,
  options?: {
    isShiny?: boolean;
    flipX?: boolean;
    rotation?: number;
    glowColor?: string;
    alpha?: number;
  }
): void {
  const img = getFishSpriteImage(fishId);
  const species = FISH_MAP[fishId];
  const isShiny = Boolean(options?.isShiny);
  const flipX = Boolean(options?.flipX);
  const rotation = options?.rotation ?? 0;

  ctx.save();
  ctx.translate(cx, cy);
  if (rotation !== 0) ctx.rotate(rotation);
  if (flipX) ctx.scale(-1, 1);
  if (options?.alpha !== undefined) ctx.globalAlpha = options.alpha;

  ctx.imageSmoothingEnabled = false;

  if (options?.glowColor) {
    ctx.shadowColor = options.glowColor;
    ctx.shadowBlur = isShiny ? 28 : 16;
  }

  if (isShiny) {
    ctx.filter = 'hue-rotate(38deg) saturate(1.45) brightness(1.12) contrast(1.08)';
  }

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const ratio = Math.min(maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
    const dw = img.naturalWidth * ratio;
    const dh = img.naturalHeight * ratio;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  } else if (species) {
    // Fallback pixel fish body
    const w = maxWidth * 0.72;
    const h = maxHeight * 0.42;
    ctx.fillStyle = species.art.primary;
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.45, h * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = species.art.fin;
    ctx.beginPath();
    ctx.moveTo(-w * 0.4, 0);
    ctx.lineTo(-w * 0.65, -h * 0.45);
    ctx.lineTo(-w * 0.65, h * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = species.art.eye;
    ctx.fillRect(w * 0.22, -h * 0.14, Math.max(4, w * 0.06), Math.max(4, w * 0.06));
  }

  ctx.filter = 'none';

  // Shiny sparkles overlay
  if (isShiny) {
    const t = performance.now() * 0.004;
    for (let i = 0; i < 6; i++) {
      const ang = t + i * 1.05;
      const sx = Math.cos(ang * 1.1) * maxWidth * 0.34;
      const sy = Math.sin(ang * 1.4) * maxHeight * 0.28;
      const s = 3 + (i % 3) * 2;
      ctx.fillStyle = i % 2 === 0 ? '#fff6a8' : '#7ef9ff';
      ctx.fillRect(Math.round(sx - s), Math.round(sy - 1), s * 2, 2);
      ctx.fillRect(Math.round(sx - 1), Math.round(sy - s), 2, s * 2);
    }
  }

  ctx.restore();
}
