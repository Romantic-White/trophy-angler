import {
  ACHIEVEMENT_MAP,
  ANGLER_RANKS,
  APP_VERSION,
  AUTHOR_SIGNATURE,
  FISH_GRADES,
  FISH_MAP,
  FISHING_STYLE_META,
  GRADE_ORDER,
  PITY_MAX,
  RARITIES,
  ROD_MAP,
  SEA_BOSSES,
  SEA_BOSS_MAP,
  SEA_MAP,
  TIDE_PHASE_META,
  TIME_OF_DAY_META,
  getStarScoreTier
} from '../data/gameData';
import {
  CatchRecord,
  CrownGrade,
  FishGrade,
  LiveGradeRates,
  RarityId,
  SaveState
} from '../types';
import { drawFishSpriteOnCanvas, loadFishSpriteAsync } from './fishArt';
import { computeGearPower } from './storage';

const FONT_SERIF =
  '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", Georgia, serif';
const FONT_SANS =
  '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif';
const FONT_LATIN = 'Georgia, "Times New Roman", serif';
const FONT_MONO = '"Consolas", "Courier New", monospace';

interface WaxPalette {
  base: string;
  highlight: string;
  deep: string;
  rim: string;
  text: string;
  ink: string;
  cardBorder: string;
}

const GRADE_WAX_PALETTE: Record<FishGrade, WaxPalette> = {
  N: {
    base: '#68645d',
    highlight: '#8b857b',
    deep: '#433f3a',
    rim: '#c8b89a',
    text: '#f5efe2',
    ink: '#4d4841',
    cardBorder: '#9e9482'
  },
  R: {
    base: '#2b5e73',
    highlight: '#49849c',
    deep: '#1a3d4d',
    rim: '#b8d1d9',
    text: '#f5efe2',
    ink: '#1e5266',
    cardBorder: '#4f7f94'
  },
  SR: {
    base: '#693c7a',
    highlight: '#8e5da1',
    deep: '#442452',
    rim: '#d9c2e8',
    text: '#f8f0e2',
    ink: '#583069',
    cardBorder: '#7d548f'
  },
  SSR: {
    base: '#b37a1e',
    highlight: '#d9a443',
    deep: '#754c0c',
    rim: '#f5dc93',
    text: '#fff8e6',
    ink: '#8c5a0b',
    cardBorder: '#bd8a2f'
  },
  UR: {
    base: '#9c2622',
    highlight: '#c94942',
    deep: '#631311',
    rim: '#ebc66e',
    text: '#fff4d6',
    ink: '#8a1f1c',
    cardBorder: '#a8322c'
  }
};

const RARITY_ARCHIVAL_INK: Record<RarityId, string> = {
  common: '#5c5044',
  uncommon: '#23684c',
  rare: '#1e5673',
  epic: '#5c347a',
  legendary: '#915c0b',
  mythic: '#8f2239',
  ancient: '#7a4808'
};

function getStarTierInk(score: number): {
  ink: string;
  border: string;
  badgeBg: string;
  badgeText: string;
} {
  if (score >= 10) {
    return {
      ink: '#8c1f24',
      border: '#b57b24',
      badgeBg: '#7a1c1e',
      badgeText: '#f7df99'
    };
  }
  if (score >= 7) {
    return {
      ink: '#87540b',
      border: '#b8862e',
      badgeBg: '#6e4610',
      badgeText: '#faecc2'
    };
  }
  if (score >= 4) {
    return {
      ink: '#58306e',
      border: '#7c5394',
      badgeBg: '#4c295e',
      badgeText: '#f2e4fc'
    };
  }
  return {
    ink: '#1e546b',
    border: '#497d94',
    badgeBg: '#1e4a5e',
    badgeText: '#e6f3f8'
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function formatDateTime(ts: number): string {
  const dt = new Date(ts);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}

function drawFittedSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  fontTemplate: (size: number) => string,
  startSize: number,
  minSize: number
): void {
  let size = startSize;
  ctx.font = fontTemplate(size);
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 1;
    ctx.font = fontTemplate(size);
  }
  ctx.fillText(truncateText(ctx, text, maxWidth), x, y);
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const chars = Array.from(text.trim());
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '\n') {
      lines.push(current);
      current = '';
      if (lines.length >= maxLines) break;
      continue;
    }
    const candidate = current + ch;
    if (ctx.measureText(candidate).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length >= maxLines) {
        lines[maxLines - 1] = truncateText(ctx, `${lines[maxLines - 1]}${current}`, maxWidth);
        current = '';
        break;
      }
    } else {
      current = candidate;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  lines.forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * lineHeight);
  });
  return lines.length;
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string
): void {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStarGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string,
  stroke?: string
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  ctx.restore();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 4;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawCrownGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  fill: string,
  stroke: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.moveTo(-11, 6);
  ctx.lineTo(-13, -5);
  ctx.lineTo(-6, 0);
  ctx.lineTo(0, -9);
  ctx.lineTo(6, 0);
  ctx.lineTo(13, -5);
  ctx.lineTo(11, 6);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Base band
  ctx.fillStyle = stroke;
  ctx.fillRect(-10.5, 6.5, 21, 2.5);

  // Tip finials
  for (const [tx, ty] of [
    [-13, -6.5],
    [0, -10.5],
    [13, -6.5]
  ]) {
    ctx.beginPath();
    ctx.arc(tx, ty, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Deep weathered oiled teak border with subtle woodgrain, double antique-brass hairline rules,
 * and riveted brass corner brackets.
 */
function drawTeakFrame(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  ctx.save();

  const teakGrad = ctx.createLinearGradient(0, 0, W, H);
  teakGrad.addColorStop(0, '#221912');
  teakGrad.addColorStop(0.45, '#1b140e');
  teakGrad.addColorStop(1, '#140e09');
  ctx.fillStyle = teakGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal weathered teak woodgrain
  for (let y = 3; y < H; y += 6) {
    const wave = Math.sin(y * 0.08) * 0.5 + 0.5;
    ctx.strokeStyle =
      y % 12 === 3
        ? `rgba(218, 178, 112, ${(0.018 + wave * 0.018).toFixed(3)})`
        : 'rgba(6, 4, 2, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(W * 0.33, y + (wave - 0.5) * 2.5, W * 0.66, y - (wave - 0.5) * 2.5, W, y);
    ctx.stroke();
  }

  // Outer antique-brass hairline rule
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 13, 13, W - 26, H - 26, 6);
  ctx.stroke();

  // Inner antique-brass hairline rule
  ctx.strokeStyle = 'rgba(201, 164, 92, 0.55)';
  ctx.lineWidth = 1;
  roundRectPath(ctx, 20, 20, W - 40, H - 40, 4);
  ctx.stroke();

  // Engraved brass corner brackets with rivet studs
  const bracketLen = 40;
  const bracketThick = 6;
  const corners: Array<[number, number, number, number]> = [
    [13, 13, 1, 1],
    [W - 13, 13, -1, 1],
    [13, H - 13, 1, -1],
    [W - 13, H - 13, -1, -1]
  ];

  for (const [cx, cy, dx, dy] of corners) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(dx, dy);

    // Outer stepped L-plate
    const brassGrad = ctx.createLinearGradient(0, 0, bracketLen, bracketLen);
    brassGrad.addColorStop(0, '#ead092');
    brassGrad.addColorStop(0.55, '#c9a45c');
    brassGrad.addColorStop(1, '#8c6930');
    ctx.fillStyle = brassGrad;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(bracketLen, 0);
    ctx.lineTo(bracketLen - 4, bracketThick);
    ctx.lineTo(bracketThick + 5, bracketThick);
    ctx.lineTo(bracketThick, bracketThick + 5);
    ctx.lineTo(bracketThick, bracketLen - 4);
    ctx.lineTo(0, bracketLen);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#5e431a';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Brass rivets
    for (const [rx, ry] of [
      [11, 3.2],
      [3.2, 11],
      [27, 3.2],
      [3.2, 27]
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff0c2';
      ctx.fill();
      ctx.strokeStyle = '#543b15';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Warm archival parchment sheet with aged edge toning, subtle paper grain,
 * and engraved double sepia plate borders.
 */
function drawParchmentSheet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();

  // Drop shadow separating sheet from deep teak recess
  ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
  ctx.shadowBlur = 16;
  roundRectPath(ctx, x, y, w, h, 4);
  ctx.fillStyle = '#f4ecdc';
  ctx.fill();
  ctx.shadowBlur = 0;

  // Clip interior for parchment shading & grain
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 4);
  ctx.clip();

  const paperGrad = ctx.createLinearGradient(x, y, x + w * 0.75, y + h);
  paperGrad.addColorStop(0, '#f7f1e3');
  paperGrad.addColorStop(0.45, '#f4ecdc');
  paperGrad.addColorStop(1, '#e8dbc3');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(x, y, w, h);

  // Subtle laid-paper horizontal fibers
  ctx.strokeStyle = 'rgba(130, 98, 58, 0.028)';
  ctx.lineWidth = 1;
  for (let py = y + 3; py < y + h; py += 5) {
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x + w, py);
    ctx.stroke();
  }

  // Deterministic archival paper foxing / fiber flecks
  let seed = 1847;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const fleckCount = Math.min(240, Math.floor((w * h) / 4200));
  for (let i = 0; i < fleckCount; i++) {
    const fx = x + nextRand() * w;
    const fy = y + nextRand() * h;
    const fr = 0.6 + nextRand() * 1.4;
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(128, 92, 48, 0.045)' : 'rgba(255, 252, 244, 0.14)';
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft aged sepia edge vignette
  const edgeFade = 36;
  const topVig = ctx.createLinearGradient(0, y, 0, y + edgeFade);
  topVig.addColorStop(0, 'rgba(105, 75, 42, 0.13)');
  topVig.addColorStop(1, 'rgba(105, 75, 42, 0)');
  ctx.fillStyle = topVig;
  ctx.fillRect(x, y, w, edgeFade);

  const botVig = ctx.createLinearGradient(0, y + h - edgeFade, 0, y + h);
  botVig.addColorStop(0, 'rgba(105, 75, 42, 0)');
  botVig.addColorStop(1, 'rgba(105, 75, 42, 0.16)');
  ctx.fillStyle = botVig;
  ctx.fillRect(x, y + h - edgeFade, w, edgeFade);

  const leftVig = ctx.createLinearGradient(x, 0, x + edgeFade, 0);
  leftVig.addColorStop(0, 'rgba(105, 75, 42, 0.12)');
  leftVig.addColorStop(1, 'rgba(105, 75, 42, 0)');
  ctx.fillStyle = leftVig;
  ctx.fillRect(x, y, edgeFade, h);

  const rightVig = ctx.createLinearGradient(x + w - edgeFade, 0, x + w, 0);
  rightVig.addColorStop(0, 'rgba(105, 75, 42, 0)');
  rightVig.addColorStop(1, 'rgba(105, 75, 42, 0.12)');
  ctx.fillStyle = rightVig;
  ctx.fillRect(x + w - edgeFade, y, edgeFade, h);

  ctx.restore();

  // Parchment outer hairline edge
  ctx.strokeStyle = 'rgba(145, 112, 66, 0.55)';
  ctx.lineWidth = 1;
  roundRectPath(ctx, x, y, w, h, 4);
  ctx.stroke();

  // Engraved inner double sepia border
  ctx.strokeStyle = 'rgba(116, 86, 48, 0.48)';
  ctx.lineWidth = 1.25;
  ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);

  ctx.strokeStyle = 'rgba(116, 86, 48, 0.24)';
  ctx.lineWidth = 0.75;
  ctx.strokeRect(x + 17, y + 17, w - 34, h - 34);

  // Tiny brass-sepia corner diamonds
  const cornerPts: Array<[number, number]> = [
    [x + 12, y + 12],
    [x + w - 12, y + 12],
    [x + 12, y + h - 12],
    [x + w - 12, y + h - 12]
  ];
  for (const [px, py] of cornerPts) {
    drawDiamond(ctx, px, py, 3.5, 3.5, '#a88346');
  }

  ctx.restore();
}

/**
 * Subtle 19th-century Admiralty nautical compass-rose & rhumb-line watermark.
 */
function drawCompassRoseWatermark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  clipBounds: { x: number; y: number; w: number; h: number },
  opacity = 0.075
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(clipBounds.x, clipBounds.y, clipBounds.w, clipBounds.h);
  ctx.clip();

  ctx.translate(cx, cy);
  ctx.strokeStyle = `rgba(115, 83, 45, ${opacity})`;
  ctx.fillStyle = `rgba(115, 83, 45, ${opacity})`;

  // Long rhumb navigation lines across the chart
  const rhumbLen = Math.max(clipBounds.w, clipBounds.h) * 1.4;
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 16; i++) {
    const ang = (i * Math.PI) / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * radius * 0.2, Math.sin(ang) * radius * 0.2);
    ctx.lineTo(Math.cos(ang) * rhumbLen, Math.sin(ang) * rhumbLen);
    ctx.stroke();
  }

  // Concentric degree rings
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
  ctx.stroke();

  // Degree tick marks
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const inner = deg % 30 === 0 ? radius * 0.88 : deg % 15 === 0 ? radius * 0.92 : radius * 0.95;
    ctx.beginPath();
    ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
    ctx.lineTo(Math.cos(rad) * radius, Math.sin(rad) * radius);
    ctx.stroke();
  }

  // 8-point mariner's compass rose needles (half-shaded classic engraving style)
  for (let i = 0; i < 8; i++) {
    const isCardinal = i % 2 === 0;
    const len = isCardinal ? radius * 0.84 : radius * 0.56;
    const halfW = isCardinal ? radius * 0.11 : radius * 0.075;
    const ang = -Math.PI / 2 + (i * Math.PI) / 4;

    ctx.save();
    ctx.rotate(ang);

    // Shaded right half
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.lineTo(halfW, halfW);
    ctx.closePath();
    ctx.fill();

    // Open engraved left half
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.lineTo(halfW, -halfW);
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  }

  // Cardinal indices
  ctx.font = `bold ${Math.round(radius * 0.13)}px ${FONT_LATIN}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labelDist = radius * 1.11;
  ctx.fillText('N', 0, -labelDist);
  ctx.fillText('E', labelDist, 0);
  ctx.fillText('S', 0, labelDist);
  ctx.fillText('W', -labelDist, 0);

  ctx.restore();
}

/**
 * Hand-pressed organic sealing wax medallion with scalloped edge, beveled inner groove,
 * and embossed typography.
 */
function drawWaxSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  palette: WaxPalette,
  topText: string,
  bottomText?: string,
  options?: { gildedHalo?: boolean; seedOffset?: number }
): void {
  ctx.save();
  ctx.translate(cx, cy);

  const seedOff = options?.seedOffset ?? 0;

  // Optional antique-gold starburst seal backing for SSR / UR seals
  if (options?.gildedHalo) {
    ctx.save();
    ctx.beginPath();
    const spikes = 24;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? radius * 1.14 : radius * 1.01;
      const ang = (i * Math.PI) / spikes;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(201, 164, 92, 0.36)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(181, 134, 44, 0.72)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // Organic melted-wax scalloped boundary path
  const traceWaxBlob = (scale: number) => {
    const pts = 72;
    ctx.beginPath();
    for (let i = 0; i <= pts; i++) {
      const ang = (i / pts) * Math.PI * 2;
      const wobble =
        1 +
        0.045 * Math.sin(ang * 7 + 0.6 + seedOff) +
        0.025 * Math.cos(ang * 11 - 0.9 + seedOff) +
        0.015 * Math.sin(ang * 3 + 1.4);
      const r = radius * scale * wobble;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  // Physical wax drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(32, 18, 10, 0.34)';
  ctx.shadowBlur = Math.max(6, radius * 0.24);
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 3;
  traceWaxBlob(1);
  ctx.fillStyle = palette.deep;
  ctx.fill();
  ctx.restore();

  // Main poured wax body
  traceWaxBlob(1);
  const waxGrad = ctx.createRadialGradient(
    -radius * 0.28,
    -radius * 0.28,
    radius * 0.1,
    0,
    0,
    radius * 1.05
  );
  waxGrad.addColorStop(0, palette.highlight);
  waxGrad.addColorStop(0.58, palette.base);
  waxGrad.addColorStop(1, palette.deep);
  ctx.fillStyle = waxGrad;
  ctx.fill();

  ctx.strokeStyle = palette.deep;
  ctx.lineWidth = Math.max(1, radius * 0.035);
  ctx.stroke();

  // Raised wax lip catch-light
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.28)';
  ctx.lineWidth = Math.max(1.2, radius * 0.055);
  ctx.stroke();

  // Recessed stamped impression circle
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.77, 0, Math.PI * 2);
  const innerGrad = ctx.createRadialGradient(
    radius * 0.18,
    radius * 0.22,
    radius * 0.08,
    0,
    0,
    radius * 0.8
  );
  innerGrad.addColorStop(0, palette.base);
  innerGrad.addColorStop(1, palette.deep);
  ctx.fillStyle = innerGrad;
  ctx.fill();

  // Antique-gold / embossed inner filigree rings
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.76, 0, Math.PI * 2);
  ctx.strokeStyle = palette.rim;
  ctx.lineWidth = Math.max(1, radius * 0.036);
  ctx.stroke();

  if (radius >= 28) {
    ctx.save();
    ctx.setLineDash([2.5, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.67, 0, Math.PI * 2);
    ctx.strokeStyle = palette.rim;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
  }

  // Embossed seal typography
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
  ctx.shadowBlur = 1.5;
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = palette.text;

  if (bottomText) {
    const topSize = Math.round(radius * 0.34);
    const botSize = Math.round(radius * 0.36);
    ctx.font = `bold ${topSize}px ${FONT_SERIF}`;
    ctx.fillText(topText, 0, -radius * 0.18);

    // Delicate divider rule between seal word and code
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = palette.rim;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.38, radius * 0.03);
    ctx.lineTo(radius * 0.38, radius * 0.03);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
    ctx.shadowBlur = 1.5;
    ctx.shadowOffsetY = 1;
    ctx.font = `bold ${botSize}px ${FONT_LATIN}`;
    ctx.fillText(bottomText, 0, radius * 0.27);

    // Tiny top & bottom decorative dots
    if (radius >= 34) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = palette.rim;
      ctx.beginPath();
      ctx.arc(0, -radius * 0.51, 1.8, 0, Math.PI * 2);
      ctx.arc(0, radius * 0.54, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const isCjk = /[\u4e00-\u9fff]/.test(topText);
    const singleSize = Math.max(
      9.5,
      Math.round(
        radius *
          (isCjk
            ? topText.length >= 2
              ? 0.5
              : 0.72
            : topText.length >= 3
              ? 0.54
              : topText.length === 2
                ? 0.64
                : 0.76)
      )
    );
    ctx.font = `bold ${singleSize}px ${isCjk ? FONT_SERIF : FONT_LATIN}`;
    ctx.fillText(topText, 0, 1);
  }

  ctx.restore();
}

/**
 * Engraved antique-brass specimen measurement ruler along the bottom of the showcase plate.
 */
function drawBrassRuler(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  lengthCm: number,
  seaName: string
): void {
  ctx.save();

  const barH = 12;
  const brassGrad = ctx.createLinearGradient(x, y, x, y + barH);
  brassGrad.addColorStop(0, '#e6cb8a');
  brassGrad.addColorStop(0.5, '#c9a45c');
  brassGrad.addColorStop(1, '#9c7838');

  // Brass scale bar
  ctx.fillStyle = brassGrad;
  ctx.fillRect(x, y, width, barH);
  ctx.strokeStyle = '#6b4e20';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, width, barH);

  // Fine engraved ticks & numeric scale labels
  const totalTicks = 40;
  ctx.font = `10px ${FONT_MONO}`;
  ctx.fillStyle = '#5c4631';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';

  for (let i = 0; i <= totalTicks; i++) {
    const tx = x + (width * i) / totalTicks;
    const isMajor = i % 10 === 0;
    const isMed = i % 5 === 0;
    const tickH = isMajor ? 10 : isMed ? 7 : 4.5;

    ctx.strokeStyle = isMajor ? '#3d2a12' : 'rgba(61, 42, 18, 0.72)';
    ctx.lineWidth = isMajor ? 1.15 : 0.75;
    ctx.beginPath();
    ctx.moveTo(tx, y + barH);
    ctx.lineTo(tx, y + barH - tickH);
    ctx.stroke();

    if (isMajor) {
      const val = (lengthCm * i) / totalTicks;
      const label = i === totalTicks ? `${val.toFixed(1)}` : i === 0 ? '0' : `${Math.round(val)}`;
      const labelX = i === 0 ? tx + 4 : i === totalTicks ? tx - 10 : tx;
      ctx.fillText(label, labelX, y - 3);
    }
  }

  // Bottom ruler caption row
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3b2917';
  ctx.font = `bold 14px ${FONT_MONO}`;
  ctx.fillText(`体长标尺 · ${lengthCm.toFixed(1)} cm`, x, y + barH + 8);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#7d5f3c';
  ctx.font = `13px ${FONT_SERIF}`;
  ctx.fillText(`采集海域 · ${seaName}`, x + width, y + barH + 9);

  ctx.restore();
}

function getCrownLabel(crown: CrownGrade): { title: string; stamp: string; isGilded: boolean } {
  switch (crown) {
    case 'SSS':
      return { title: 'SSS 顶级巨物', stamp: '金冠特级检定', isGilded: true };
    case 'S+':
      return { title: 'S+ 超重金冠', stamp: '金冠超重认证', isGilded: true };
    case 'S':
      return { title: 'S 级银冠巨物', stamp: '银冠巨物认证', isGilded: true };
    case 'A':
      return { title: 'A 级优等体型', stamp: '博物院优等录', isGilded: false };
    case 'B':
      return { title: 'B 级标准体型', stamp: '标准标本录', isGilded: false };
    default:
      return { title: 'C 级常规体型', stamp: '常规标本录', isGilded: false };
  }
}

/**
 * Draws a prominent vermilion-gold sovereign crest seal strip across the top-right header
 * for Sea Sovereign (七海霸主) trophy specimen plates.
 */
function drawBossCrestStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bossSubtitle: string
): void {
  const cy = y + h / 2;
  ctx.save();

  ctx.save();
  ctx.shadowColor = 'rgba(48, 12, 10, 0.28)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2;
  roundRectPath(ctx, x, y, w, h, 4);
  ctx.fillStyle = '#731513';
  ctx.fill();
  ctx.restore();

  const bgGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  bgGrad.addColorStop(0, '#6e1312');
  bgGrad.addColorStop(0.32, '#a3221c');
  bgGrad.addColorStop(0.62, '#b82c22');
  bgGrad.addColorStop(1, '#6b1211');
  roundRectPath(ctx, x, y, w, h, 4);
  ctx.fillStyle = bgGrad;
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, x, y, w, h, 4);
  ctx.clip();
  const sheen = ctx.createLinearGradient(x, y, x, y + h * 0.55);
  sheen.addColorStop(0, 'rgba(255, 226, 152, 0.2)');
  sheen.addColorStop(1, 'rgba(255, 226, 152, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h * 0.55);
  ctx.restore();

  ctx.strokeStyle = '#e5be62';
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, x, y, w, h, 4);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(248, 222, 148, 0.56)';
  ctx.lineWidth = 0.75;
  roundRectPath(ctx, x + 3.5, y + 3.5, w - 7, h - 7, 2);
  ctx.stroke();

  const crestX = x + 22;
  ctx.beginPath();
  ctx.arc(crestX, cy, 11.5, 0, Math.PI * 2);
  ctx.fillStyle = '#520e0d';
  ctx.fill();
  ctx.strokeStyle = '#ecc86e';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(crestX, cy, 8.8, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(246, 218, 144, 0.6)';
  ctx.lineWidth = 0.65;
  ctx.stroke();

  drawCrownGlyph(ctx, crestX, cy + 0.5, 0.46, '#f6d57a', '#6b440c');

  const mainLabel = '七海霸主 · 猎获特证';
  const mainX = x + 41;
  ctx.save();
  ctx.shadowColor = 'rgba(28, 5, 4, 0.58)';
  ctx.shadowBlur = 1.5;
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = '#fff1c9';
  ctx.font = `bold 15.5px ${FONT_SERIF}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(mainLabel, mainX, cy + 0.5);
  const mainW = ctx.measureText(mainLabel).width;
  ctx.restore();

  const dividerX = mainX + mainW + 12;
  drawDiamond(ctx, dividerX, cy, 3.2, 3.2, '#ecc76b');

  const subRightX = x + w - 13;
  const subMaxW = Math.max(60, subRightX - (dividerX + 10));
  const isLatinSub = /^[A-Za-z0-9\s·-]+$/.test(bossSubtitle);

  ctx.save();
  ctx.shadowColor = 'rgba(28, 5, 4, 0.5)';
  ctx.shadowBlur = 1;
  ctx.shadowOffsetY = 0.8;
  ctx.fillStyle = '#f7da8c';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  drawFittedSingleLine(
    ctx,
    bossSubtitle,
    subRightX,
    cy + 0.5,
    subMaxW,
    (sz) => `bold ${sz}px ${isLatinSub ? FONT_LATIN : FONT_SERIF}`,
    isLatinSub ? 11.5 : 13,
    10
  );
  ctx.restore();

  ctx.restore();
}

/**
 * Draws a compact archival brass-bordered nameplate for the angler's worn title.
 */
function drawAnglerTitleBadge(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  centerY: number,
  maxWidth: number,
  title: string,
  align: 'left' | 'right'
): void {
  const label = `持证钓手：${title}`;
  const padLeft = 18;
  const padRight = 10;
  const badgeH = 22;

  ctx.save();
  let fontSize = 12.5;
  ctx.font = `bold ${fontSize}px ${FONT_SERIF}`;
  const textMaxW = Math.max(40, maxWidth - padLeft - padRight);
  while (fontSize > 10.5 && ctx.measureText(label).width > textMaxW) {
    fontSize -= 0.5;
    ctx.font = `bold ${fontSize}px ${FONT_SERIF}`;
  }
  const fitted = truncateText(ctx, label, textMaxW);
  const textW = ctx.measureText(fitted).width;
  const badgeW = Math.min(maxWidth, Math.ceil(textW + padLeft + padRight));
  const bx = align === 'right' ? anchorX - badgeW : anchorX;
  const by = centerY - badgeH / 2;

  roundRectPath(ctx, bx, by, badgeW, badgeH, 3);
  ctx.fillStyle = 'rgba(201, 164, 92, 0.2)';
  ctx.fill();
  ctx.strokeStyle = '#b58c44';
  ctx.lineWidth = 1;
  ctx.stroke();

  drawDiamond(ctx, bx + 9, centerY, 3, 3, '#a8322c');

  ctx.fillStyle = '#4a2b10';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(fitted, bx + padLeft, centerY + 0.5);
  ctx.restore();
}

/**
 * Generates a 1200x720 19th-Century Maritime Naturalist Specimen Plate Certificate PNG.
 */
export async function generateTrophyPosterDataUrl(
  record: CatchRecord,
  anglerTitle?: string | null
): Promise<string> {
  const species = FISH_MAP[record.fishId];
  const sea = SEA_MAP[record.seaId] ?? SEA_MAP.coral;
  const rarity = RARITIES[record.rarity] ?? RARITIES.common;
  const grade: FishGrade = record.grade && record.grade in FISH_GRADES ? record.grade : 'R';
  const gradeMeta = FISH_GRADES[grade];
  const styleMeta = FISHING_STYLE_META[record.style] ?? FISHING_STYLE_META.float;
  const timeMeta = record.timeOfDay ? TIME_OF_DAY_META[record.timeOfDay] : null;
  const rarityInk = RARITY_ARCHIVAL_INK[rarity.id] ?? '#5c4631';
  const bossConfig = record.bossId ? SEA_BOSS_MAP[record.bossId] : undefined;
  const cleanBossTitle = record.bossTitle?.trim() || '';
  const isBossCatch = Boolean(record.bossId || cleanBossTitle);
  const bossSubtitle =
    cleanBossTitle || bossConfig?.name || bossConfig?.epithet || 'SOVEREIGN SEAL';
  const cleanAnglerTitle = anglerTitle?.trim() || '';

  const [bgImg] = await Promise.all([
    loadImage(sea.bgAsset),
    loadFishSpriteAsync(record.fishId)
  ]);

  const W = 1200;
  const H = 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // 1. Deep weathered teak frame + antique brass rules & brackets
  drawTeakFrame(ctx, W, H);

  // 2. Warm archival parchment sheet
  const sheetX = 32;
  const sheetY = 32;
  const sheetW = W - 64;
  const sheetH = H - 64;
  drawParchmentSheet(ctx, sheetX, sheetY, sheetW, sheetH);

  // 3. Subtle nautical compass-rose watermark on the right parchment area
  drawCompassRoseWatermark(
    ctx,
    925,
    415,
    185,
    { x: sheetX + 18, y: sheetY + 18, w: sheetW - 36, h: sheetH - 36 },
    0.062
  );

  const plateNo = String((species?.index ?? 0) + 1).padStart(2, '0');
  const certCode = record.uid.slice(-8).toUpperCase();

  // 4. Top Archival Masthead
  ctx.save();
  ctx.fillStyle = '#4a3520';
  ctx.font = `bold 17px ${FONT_SERIF}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('沧溟海洋博物志 · 渔获标本检定图版', 64, isBossCatch ? 71 : 75);

  if (isBossCatch) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7d5f3c';
    drawFittedSingleLine(
      ctx,
      `PLATE ${plateNo} · ${sea.regionCode} · #${certCode}`,
      638,
      71,
      270,
      (sz) => `bold ${sz}px ${FONT_MONO}`,
      12,
      10
    );
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7d5f3c';
    ctx.font = `bold 13px ${FONT_MONO}`;
    ctx.fillText(`PLATE NO. ${plateNo}  ·  ${sea.regionCode}  ·  CERT #${certCode}`, W - 64, 75);
  }
  ctx.restore();

  if (isBossCatch) {
    drawBossCrestStrip(ctx, 668, 53, W - 64 - 668, 34, bossSubtitle);
  }

  // Masthead double rule
  ctx.strokeStyle = 'rgba(122, 92, 54, 0.52)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(64, 93);
  ctx.lineTo(W - 64, 93);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(122, 92, 54, 0.24)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(64, 97);
  ctx.lineTo(W - 64, 97);
  ctx.stroke();

  // 5. Left Archival Museum Specimen Plate
  const plateX = 64;
  const plateY = 112;
  const plateW = 574;
  const plateH = 506;

  ctx.save();
  // Recessed archival specimen mounting mat
  const matGrad = ctx.createLinearGradient(plateX, plateY, plateX, plateY + plateH);
  matGrad.addColorStop(0, '#faf5e8');
  matGrad.addColorStop(0.55, '#f4ebda');
  matGrad.addColorStop(1, '#ece0c9');
  ctx.fillStyle = matGrad;
  ctx.fillRect(plateX, plateY, plateW, plateH);

  // Clipped interior of the specimen plate
  ctx.save();
  ctx.beginPath();
  ctx.rect(plateX + 6, plateY + 6, plateW - 12, plateH - 12);
  ctx.clip();

  // Faint faded sea backdrop vignette at very low opacity (0.08)
  if (bgImg && bgImg.naturalWidth > 0 && bgImg.naturalHeight > 0) {
    const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
    const boxRatio = plateW / plateH;
    let drawW = plateW;
    let drawH = plateH;
    let drawX = plateX;
    let drawY = plateY;
    if (imgRatio > boxRatio) {
      drawW = plateH * imgRatio;
      drawX = plateX - (drawW - plateW) / 2;
    } else {
      drawH = plateW / imgRatio;
      drawY = plateY - (drawH - plateH) / 2;
    }
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);
    ctx.restore();

    // Soft parchment vignette feathering the sea backdrop into the archival mat
    const fadeVig = ctx.createRadialGradient(
      plateX + plateW * 0.5,
      plateY + plateH * 0.45,
      90,
      plateX + plateW * 0.5,
      plateY + plateH * 0.48,
      plateW * 0.62
    );
    fadeVig.addColorStop(0, 'rgba(248, 241, 226, 0.06)');
    fadeVig.addColorStop(0.7, 'rgba(244, 234, 214, 0.52)');
    fadeVig.addColorStop(1, 'rgba(238, 226, 203, 0.92)');
    ctx.fillStyle = fadeVig;
    ctx.fillRect(plateX, plateY, plateW, plateH);
  }

  // Subtle museum plate framing oval & scientific axis crosshairs
  const specCx = plateX + plateW * 0.5;
  const specCy = plateY + 230;
  ctx.strokeStyle = 'rgba(130, 98, 58, 0.13)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(specCx, specCy, 236, 152, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = 'rgba(130, 98, 58, 0.11)';
  ctx.beginPath();
  ctx.moveTo(plateX + 26, specCy);
  ctx.lineTo(plateX + plateW - 26, specCy);
  ctx.moveTo(specCx, plateY + 34);
  ctx.lineTo(specCx, plateY + 422);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp fish specimen sprite with gentle physical paper shadow
  drawFishSpriteOnCanvas(ctx, record.fishId, specCx, specCy, 466, 300, {
    isShiny: record.isShiny,
    glowColor: record.isShiny ? 'rgba(186, 130, 34, 0.45)' : 'rgba(42, 27, 14, 0.28)'
  });

  ctx.restore();

  // Double engraved specimen plate border
  ctx.strokeStyle = '#9a7b50';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(plateX, plateY, plateW, plateH);

  ctx.strokeStyle = 'rgba(154, 123, 80, 0.48)';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(plateX + 6, plateY + 6, plateW - 12, plateH - 12);

  // Top-left plate figure tag
  ctx.fillStyle = '#5c4631';
  ctx.font = `bold 12px ${FONT_MONO}`;
  ctx.textBaseline = 'top';
  ctx.fillText(`FIG. ${plateNo}  ·  ${sea.depthRangeLabel}`, plateX + 20, plateY + 18);

  if (record.isShiny) {
    const tagX = plateX + 20;
    const tagY = plateY + 38;
    roundRectPath(ctx, tagX, tagY, 122, 24, 3);
    ctx.fillStyle = '#332014';
    ctx.fill();
    ctx.strokeStyle = '#d4af57';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawFourPointStar(ctx, tagX + 14, tagY + 12, 5.5, 2.2, '#f0ce74');
    ctx.fillStyle = '#f8e5b0';
    ctx.font = `bold 12px ${FONT_SERIF}`;
    ctx.textBaseline = 'middle';
    ctx.fillText('稀世异色标本', tagX + 25, tagY + 12.5);
  }

  // Engraved brass measurement ruler along bottom of specimen plate
  drawBrassRuler(ctx, plateX + 24, plateY + plateH - 54, plateW - 48, record.lengthCm, sea.name);

  // Circular red/gold wax-seal stamp in top-right corner of the specimen plate
  const posterSealPalette: WaxPalette =
    grade === 'UR'
      ? GRADE_WAX_PALETTE.UR
      : grade === 'SSR'
        ? {
            base: '#a8441e',
            highlight: '#d16b38',
            deep: '#6b230c',
            rim: '#f2cf74',
            text: '#fff6dc',
            ink: '#8c4014',
            cardBorder: '#b87d28'
          }
        : {
            base: '#962c27',
            highlight: '#bf4b44',
            deep: '#5e1714',
            rim: '#e5c16c',
            text: '#faf0d7',
            ink: '#7d2420',
            cardBorder: '#a8483c'
          };

  drawWaxSeal(
    ctx,
    plateX + plateW - 58,
    plateY + 62,
    46,
    posterSealPalette,
    gradeMeta.sealName,
    gradeMeta.label,
    { gildedHalo: grade === 'SSR' || grade === 'UR', seedOffset: 0.4 }
  );

  ctx.restore();

  // 6. Right Naturalist Log Column
  const colX = 668;
  const colW = W - 64 - colX; // 468px

  // 6a. Rarity stars + archival classification line
  ctx.save();
  const starCount = Math.max(1, Math.min(7, rarity.stars));
  const starY = 123;
  for (let i = 0; i < starCount; i++) {
    drawStarGlyph(
      ctx,
      colX + 9 + i * 20,
      starY,
      8.2,
      3.8,
      rarity.id === 'legendary' || rarity.id === 'ancient' ? '#b8821b' : rarityInk,
      'rgba(48, 30, 12, 0.35)'
    );
  }

  const labelAfterStarsX = colX + starCount * 20 + 8;
  ctx.fillStyle = rarityInk;
  ctx.font = `bold 14px ${FONT_SERIF}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(`${rarity.name}  ·  ${gradeMeta.name}`, labelAfterStarsX, starY + 0.5);

  const statusTag = record.isNewSpecies
    ? '首次入录'
    : record.isNewRecord
      ? '刷新纪录'
      : record.isShiny
        ? '异色变体'
        : null;
  if (statusTag) {
    ctx.font = `bold 12px ${FONT_SERIF}`;
    const tw = ctx.measureText(statusTag).width + 16;
    const sx = colX + colW - tw;
    const sy = starY - 11;
    roundRectPath(ctx, sx, sy, tw, 22, 3);
    ctx.fillStyle = 'rgba(156, 38, 34, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(156, 38, 34, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#8c221f';
    ctx.textAlign = 'center';
    ctx.fillText(statusTag, sx + tw / 2, starY + 0.5);
  }
  ctx.restore();

  // 6b. Serif Chinese Species Name
  ctx.save();
  ctx.fillStyle = '#241a12';
  ctx.textBaseline = 'alphabetic';
  const speciesName = species ? species.name : record.fishId;
  drawFittedSingleLine(
    ctx,
    speciesName,
    colX,
    183,
    colW,
    (sz) => `bold ${sz}px ${FONT_SERIF}`,
    42,
    28
  );

  // 6c. Italic English Naturalist Name
  ctx.fillStyle = '#6b5339';
  const enName = species ? species.enName : 'Unclassified Marine Specimen';
  drawFittedSingleLine(
    ctx,
    enName,
    colX,
    213,
    colW,
    (sz) => `italic ${sz}px ${FONT_LATIN}`,
    19,
    14
  );

  // Ornamental hairline separator under title
  ctx.strokeStyle = 'rgba(142, 108, 62, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(colX, 226);
  ctx.lineTo(colX + colW, 226);
  ctx.stroke();
  drawDiamond(ctx, colX + colW / 2, 226, 4.5, 3, '#b88f46');
  ctx.restore();

  // 6d. Crown Certificate Ribbon
  const crownInfo = getCrownLabel(record.crown);
  const ribY = 238;
  const ribH = 44;

  ctx.save();
  const ribGrad = ctx.createLinearGradient(colX, ribY, colX + colW, ribY);
  if (crownInfo.isGilded) {
    ribGrad.addColorStop(0, '#f0dfb4');
    ribGrad.addColorStop(0.5, '#f6ebd0');
    ribGrad.addColorStop(1, '#e8d098');
  } else {
    ribGrad.addColorStop(0, '#ede2cc');
    ribGrad.addColorStop(0.5, '#f5ecda');
    ribGrad.addColorStop(1, '#e6d8be');
  }
  roundRectPath(ctx, colX, ribY, colW, ribH, 4);
  ctx.fillStyle = ribGrad;
  ctx.fill();
  ctx.strokeStyle = crownInfo.isGilded ? '#b5842a' : '#a88f68';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.strokeStyle = crownInfo.isGilded ? 'rgba(181, 132, 42, 0.45)' : 'rgba(168, 143, 104, 0.4)';
  ctx.lineWidth = 0.75;
  roundRectPath(ctx, colX + 4, ribY + 4, colW - 8, ribH - 8, 2);
  ctx.stroke();

  drawCrownGlyph(
    ctx,
    colX + 26,
    ribY + ribH / 2 + 1,
    0.92,
    crownInfo.isGilded ? '#d9a43b' : '#968061',
    crownInfo.isGilded ? '#69460e' : '#52402b'
  );

  ctx.fillStyle = crownInfo.isGilded ? '#4a2c07' : '#2e2115';
  ctx.font = `bold 21px ${FONT_SERIF}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(crownInfo.title, colX + 48, ribY + ribH / 2 + 1);

  ctx.textAlign = 'right';
  ctx.fillStyle = crownInfo.isGilded ? '#7d5212' : '#735b3d';
  ctx.font = `12px ${FONT_SERIF}`;
  ctx.fillText(crownInfo.stamp, colX + colW - 14, ribY + ribH / 2 + 1);
  ctx.restore();

  // 6e. Optional Ornate Numbered Star-Fish Seal Strip
  const hasStarFish = Boolean(record.starFish);
  let cursorY = ribY + ribH + 12;

  if (record.starFish) {
    const sf = record.starFish;
    const sfTier = getStarScoreTier(sf.score);
    const stripH = 40;

    ctx.save();
    const sfGrad = ctx.createLinearGradient(colX, cursorY, colX + colW, cursorY);
    sfGrad.addColorStop(0, '#2a1614');
    sfGrad.addColorStop(0.5, '#3b1d19');
    sfGrad.addColorStop(1, '#261412');
    roundRectPath(ctx, colX, cursorY, colW, stripH, 4);
    ctx.fillStyle = sfGrad;
    ctx.fill();

    ctx.strokeStyle = '#d4af57';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(212, 175, 87, 0.42)';
    ctx.lineWidth = 0.7;
    roundRectPath(ctx, colX + 3.5, cursorY + 3.5, colW - 7, stripH - 7, 2);
    ctx.stroke();

    drawFourPointStar(ctx, colX + 20, cursorY + stripH / 2, 7.5, 2.8, '#f0cc70');

    ctx.fillStyle = '#faebc2';
    ctx.font = `bold 16px ${FONT_SERIF}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(`编号星鱼 ${sf.serial} · ${sf.score}/12分`, colX + 35, cursorY + stripH / 2 + 0.5);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#e8c468';
    ctx.font = `bold 13px ${FONT_SERIF}`;
    ctx.fillText(sfTier.label, colX + colW - 14, cursorY + stripH / 2 + 0.5);
    ctx.restore();

    cursorY += stripH + 10;
  }

  // 6f. Four Clean Archival Metric Boxes (2x2 Grid)
  const metricGapX = 12;
  const metricGapY = 10;
  const metricW = (colW - metricGapX) / 2;
  const metricH = hasStarFish ? 72 : 80;

  const metrics = [
    { label: '实测体重', value: `${record.weightKg.toFixed(1)} kg`, ink: '#241a12' },
    { label: '实测体长', value: `${record.lengthCm.toFixed(1)} cm`, ink: '#1e5266' },
    { label: '综合概率', value: `${record.dropRatePct.toFixed(2)}%`, ink: rarityInk },
    { label: '港口估值', value: `${record.valueCoins.toLocaleString()} 渔币`, ink: '#8a560b' }
  ];

  metrics.forEach((m, idx) => {
    const mx = colX + (idx % 2) * (metricW + metricGapX);
    const my = cursorY + Math.floor(idx / 2) * (metricH + metricGapY);

    ctx.save();
    roundRectPath(ctx, mx, my, metricW, metricH, 4);
    ctx.fillStyle = '#faf4e6';
    ctx.fill();
    ctx.strokeStyle = '#bfa47a';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Subtle brass corner accent
    ctx.fillStyle = '#c9a45c';
    ctx.fillRect(mx + 1, my + 1, 20, 2.5);

    ctx.fillStyle = '#7d5f3c';
    ctx.font = `13px ${FONT_SANS}`;
    ctx.textBaseline = 'top';
    ctx.fillText(m.label, mx + 14, my + 11);

    ctx.fillStyle = m.ink;
    ctx.textBaseline = 'alphabetic';
    drawFittedSingleLine(
      ctx,
      m.value,
      mx + 14,
      my + metricH - 14,
      metricW - 26,
      (sz) => `bold ${sz}px ${FONT_MONO}`,
      23,
      16
    );
    ctx.restore();
  });

  cursorY += metricH * 2 + metricGapY + 12;

  // 6g. Archival Habitat / Lore Field Note
  const noteMaxLines = hasStarFish ? 2 : 3;
  const noteLineH = hasStarFish ? 20 : 21;
  const noteText = species
    ? hasStarFish
      ? species.lore || species.habitatNote
      : [species.habitatNote, species.lore].filter(Boolean).join(' ')
    : '采集自沧溟远海之珍稀鱼类标本，经港口博物志核验入档。';

  ctx.save();
  const noteBlockH = hasStarFish ? 54 : 84;
  ctx.fillStyle = '#b0894a';
  ctx.fillRect(colX, cursorY + 2, 3, noteBlockH - 4);

  ctx.fillStyle = '#7d5f3c';
  ctx.font = `bold 12px ${FONT_SERIF}`;
  ctx.textBaseline = 'top';
  ctx.fillText('博物志注', colX + 12, cursorY);

  ctx.fillStyle = '#473422';
  ctx.font = `13.5px ${FONT_SERIF}`;
  drawWrappedText(
    ctx,
    noteText,
    colX + 12,
    cursorY + 18,
    colW - 14,
    noteLineH,
    noteMaxLines
  );
  ctx.restore();

  // 6h. Provenance Bar (Sea · Style · Time)
  const dateStr = formatDateTime(record.caughtAt);
  const provY = 576;
  const provH = 42;

  ctx.save();
  roundRectPath(ctx, colX, provY, colW, provH, 4);
  ctx.fillStyle = '#ece0c8';
  ctx.fill();
  ctx.strokeStyle = '#bfa47a';
  ctx.lineWidth = 1;
  ctx.stroke();

  const leftProv = timeMeta
    ? `钓场：${sea.name}  ·  ${styleMeta.name}  ·  ${timeMeta.shortLabel}`
    : `钓场：${sea.name}  ·  钓法：${styleMeta.name}`;

  ctx.fillStyle = '#3b2917';
  ctx.textBaseline = 'middle';
  drawFittedSingleLine(
    ctx,
    leftProv,
    colX + 12,
    provY + provH / 2 + 0.5,
    colW - 148,
    (sz) => `bold ${sz}px ${FONT_SANS}`,
    13.5,
    11.5
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#6e563c';
  ctx.font = `12.5px ${FONT_MONO}`;
  ctx.fillText(dateStr, colX + colW - 12, provY + provH / 2 + 0.5);
  ctx.restore();

  // 7. Archival Footer Bar
  ctx.strokeStyle = 'rgba(122, 92, 54, 0.48)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(64, 632);
  ctx.lineTo(W - 64, 632);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(122, 92, 54, 0.22)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(64, 636);
  ctx.lineTo(W - 64, 636);
  ctx.stroke();

  ctx.save();
  const footerCenterY = 656;
  const leftFooterText = `捕捞记录：${dateStr}   ·   图版编号 PLATE-${plateNo}`;
  const rightFooterText = `神竿钓王 · 沧溟海钓录 ${APP_VERSION} · ${AUTHOR_SIGNATURE}`;

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#6e563c';
  ctx.font = `13px ${FONT_SANS}`;
  ctx.fillText(leftFooterText, 64, footerCenterY);
  const leftFooterW = ctx.measureText(leftFooterText).width;

  ctx.textAlign = 'right';
  ctx.fillStyle = '#362413';
  ctx.font = `bold 16px ${FONT_SERIF}`;
  ctx.fillText(rightFooterText, W - 64, footerCenterY);
  const rightFooterW = ctx.measureText(rightFooterText).width;
  ctx.restore();

  if (cleanAnglerTitle) {
    const sigLeftX = W - 64 - rightFooterW;
    const badgeAnchorRightX = sigLeftX - 24;
    const badgeMaxW = badgeAnchorRightX - (64 + leftFooterW + 16);
    if (badgeMaxW >= 90) {
      drawAnglerTitleBadge(
        ctx,
        badgeAnchorRightX,
        footerCenterY,
        badgeMaxW,
        cleanAnglerTitle,
        'right'
      );
      drawDiamond(ctx, sigLeftX - 12, footerCenterY, 2.8, 2.8, '#b88f46');
    }
  }

  return canvas.toDataURL('image/png');
}

/**
 * Generates a 1080xDynamic-Height Captain's Voyage Catch Ledger (航海渔获总录) PNG.
 */
export async function generateLivewellReportDataUrl(
  state: SaveState,
  rates: LiveGradeRates
): Promise<string> {
  const lw = state.livewell;
  const sea = SEA_MAP[state.currentSea] ?? SEA_MAP.coral;
  const rod = ROD_MAP[state.gear.equippedRod] ?? ROD_MAP.bamboo;
  const rankNo = Math.max(1, state.anglerRank || 1);
  const rankInfo =
    ANGLER_RANKS.find((r) => r.rank === rankNo) ??
    ANGLER_RANKS[Math.min(ANGLER_RANKS.length - 1, rankNo - 1)] ??
    ANGLER_RANKS[0];
  const equippedAchievement =
    state.equippedTitleId && state.equippedTitleId in ACHIEVEMENT_MAP
      ? ACHIEVEMENT_MAP[state.equippedTitleId]
      : null;
  const equippedTitle = equippedAchievement?.badgeTitle ?? null;
  const totalBossCount = SEA_BOSSES.length;
  const defeatedBossCount = SEA_BOSSES.reduce((acc, boss) => {
    const rec = state.bossRecords?.[boss.id];
    return acc + (rec && rec.defeatedCount > 0 ? 1 : 0);
  }, 0);

  const stacks = Object.values(lw.stacks).sort((a, b) => {
    const gDiff = GRADE_ORDER.indexOf(b.grade) - GRADE_ORDER.indexOf(a.grade);
    if (gDiff !== 0) return gDiff;
    return b.totalValue - a.totalValue;
  });

  const starFishes = [...lw.starFishes].sort((a, b) => b.score - a.score);

  const fishIds = Array.from(
    new Set([...stacks.map((s) => s.fishId), ...starFishes.map((s) => s.baseFishId)])
  );
  await Promise.all([loadImage(sea.bgAsset), ...fishIds.map((id) => loadFishSpriteAsync(id))]);

  const W = 1080;
  const sheetX = 30;
  const sheetY = 30;
  const sheetW = W - 60;
  const contentX = 60;
  const contentW = W - 120; // 960px

  // Grid geometry
  const cols = 4;
  const cardW = 228;
  const cardH = 180;
  const cardGap = 16; // 4*228 + 3*16 = 960
  const stackRows = stacks.length > 0 ? Math.ceil(stacks.length / cols) : 0;

  const starCols = 3;
  const sCardW = 310;
  const sCardH = 128;
  const sGapX = 15; // 3*310 + 2*15 = 960
  const sGapY = 14;
  const starRows = starFishes.length > 0 ? Math.ceil(starFishes.length / starCols) : 0;

  // Dynamic height calculation
  const cardsStartY = 352;
  const stacksBlockH =
    stacks.length === 0 ? 114 : stackRows * cardH + (stackRows - 1) * cardGap;
  let contentBottomY = cardsStartY + stacksBlockH + 28;

  const starSectionY = contentBottomY + 8;
  if (starRows > 0) {
    const starGridH = starRows * sCardH + (starRows - 1) * sGapY;
    contentBottomY = starSectionY + 42 + starGridH + 28;
  }

  const footerReserve = 126;
  const H = Math.max(740, Math.ceil(contentBottomY + footerReserve));

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // 1. Deep weathered teak border + antique brass rules & brackets
  drawTeakFrame(ctx, W, H);

  // 2. Warm archival parchment ledger sheet
  drawParchmentSheet(ctx, sheetX, sheetY, sheetW, H - sheetY * 2);

  // 3. Subtle nautical compass-rose watermark
  drawCompassRoseWatermark(
    ctx,
    W - 210,
    245,
    170,
    { x: sheetX + 18, y: sheetY + 18, w: sheetW - 36, h: H - sheetY * 2 - 36 },
    0.055
  );

  // 4. Captain's Voyage Ledger Masthead
  ctx.save();
  ctx.fillStyle = '#7d5f3c';
  ctx.font = `bold 13px ${FONT_SERIF}`;
  ctx.textBaseline = 'top';
  ctx.fillText('神竿钓王 · 沧溟海钓录 · 航海账册', contentX, 60);

  ctx.textAlign = 'right';
  ctx.font = `bold 12.5px ${FONT_MONO}`;
  ctx.fillText(`VOYAGE LEDGER  ·  ${sea.regionCode}  ·  ${APP_VERSION}`, contentX + contentW, 60);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#241a12';
  ctx.font = `bold 36px ${FONT_SERIF}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('航海渔获总录', contentX, 114);

  const titleWidth = ctx.measureText('航海渔获总录').width;
  ctx.fillStyle = '#7d5f3c';
  ctx.font = `italic 17px ${FONT_LATIN}`;
  ctx.fillText("Captain's Voyage Catch Ledger", contentX + titleWidth + 16, 112);

  const elapsedMin = Math.max(1, Math.round((Date.now() - lw.startedAt) / 60000));
  const timeMeta = state.timeOfDay ? TIME_OF_DAY_META[state.timeOfDay] : null;
  const tideMeta = state.tidePhase ? TIDE_PHASE_META[state.tidePhase] : null;
  const seaCondition =
    timeMeta && tideMeta ? `  ·  海况：${timeMeta.shortLabel} / ${tideMeta.shortLabel}` : '';
  const metaLine = `海域：${sea.name}  ·  执竿：${rod.name}（战力 ${computeGearPower(state)}）  ·  本轮航时 ${elapsedMin} 分钟${seaCondition}  ·  已伏霸主 ${defeatedBossCount}/${totalBossCount}`;

  ctx.fillStyle = '#5c4631';
  drawFittedSingleLine(
    ctx,
    metaLine,
    contentX,
    142,
    contentW - 96,
    (sz) => `${sz}px ${FONT_SANS}`,
    14,
    11
  );
  ctx.restore();

  // Official ledger red-gold wax stamp in header right corner
  drawWaxSeal(
    ctx,
    contentX + contentW - 38,
    112,
    34,
    GRADE_WAX_PALETTE.UR,
    '总录',
    '鉴印',
    { seedOffset: 1.7 }
  );

  // Header double rule
  ctx.strokeStyle = 'rgba(122, 92, 54, 0.5)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(contentX, 155);
  ctx.lineTo(contentX + contentW, 155);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(122, 92, 54, 0.22)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(contentX, 159);
  ctx.lineTo(contentX + contentW, 159);
  ctx.stroke();

  // 5. Header Summary Strip (5 Archival Ledger Boxes, plus Worn Title Plaque when equipped)
  const summaryY = 170;
  const summaryH = 74;
  const summaryGap = 10;
  const summaryWidths = equippedTitle
    ? [156, 118, 118, 214, 164]
    : [196, 148, 148, 232, 196];
  const summaryItems: Array<{
    label: string;
    value: string;
    sub?: string;
    width: number;
    ink: string;
    bgFill?: string;
    borderStroke?: string;
    accentBar?: string;
    useSerifValue?: boolean;
  }> = [
    {
      label: '本轮总估值',
      value: `${lw.totalValue.toLocaleString()}`,
      sub: '渔币折算',
      width: summaryWidths[0],
      ink: '#8a560b'
    },
    {
      label: '入护条数',
      value: `${lw.totalCaught} 尾`,
      sub: `${stacks.length} 组品阶`,
      width: summaryWidths[1],
      ink: '#1e5266'
    },
    {
      label: '编号星鱼',
      value: `${starFishes.length} 尾`,
      sub: `星库总计 ${state.starVault.length}`,
      width: summaryWidths[2],
      ink: '#8a1f24'
    },
    {
      label: '保底进度',
      value: `箱${state.pity.chest}/${PITY_MAX.chest} · SSR${state.pity.ssr}/${PITY_MAX.ssr}`,
      sub: `星鱼保底 ${state.pity.urStar}/${PITY_MAX.urStar}`,
      width: summaryWidths[3],
      ink: '#583069'
    },
    {
      label: '船长段位',
      value: `Lv.${rankInfo.rank} ${rankInfo.title}`,
      sub: `生涯 ${state.totalCatches.toLocaleString()} 尾`,
      width: summaryWidths[4],
      ink: '#2b4f3e'
    }
  ];

  if (equippedTitle) {
    summaryItems.push({
      label: '佩戴称号',
      value: equippedTitle,
      sub: equippedAchievement?.title ?? '持证荣誉',
      width: 140,
      ink: '#7d1e1a',
      bgFill: '#fbf1d8',
      borderStroke: '#b88635',
      accentBar: '#a62620',
      useSerifValue: true
    });
  }

  let sxCursor = contentX;
  for (const item of summaryItems) {
    ctx.save();
    roundRectPath(ctx, sxCursor, summaryY, item.width, summaryH, 4);
    ctx.fillStyle = item.bgFill ?? '#faf4e6';
    ctx.fill();
    ctx.strokeStyle = item.borderStroke ?? '#bfa47a';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.fillStyle = item.accentBar ?? '#c9a45c';
    ctx.fillRect(sxCursor + 1, summaryY + 1, item.width - 2, 2.5);

    ctx.fillStyle = '#7d5f3c';
    ctx.font = `12px ${FONT_SANS}`;
    ctx.textBaseline = 'top';
    ctx.fillText(item.label, sxCursor + 12, summaryY + 10);

    ctx.fillStyle = item.ink;
    ctx.textBaseline = 'alphabetic';
    const valueFont = item.useSerifValue ? FONT_SERIF : FONT_MONO;
    drawFittedSingleLine(
      ctx,
      item.value,
      sxCursor + 12,
      summaryY + 48,
      item.width - 22,
      (sz) => `bold ${sz}px ${valueFont}`,
      item.useSerifValue ? 19 : 20,
      13
    );

    if (item.sub) {
      ctx.fillStyle = '#8a7254';
      ctx.font = `11px ${FONT_SANS}`;
      ctx.fillText(truncateText(ctx, item.sub, item.width - 22), sxCursor + 12, summaryY + 65);
    }
    ctx.restore();
    sxCursor += item.width + summaryGap;
  }

  // 6. Live Probability Strip
  const probY = 256;
  const probH = 40;
  ctx.save();
  roundRectPath(ctx, contentX, probY, contentW, probH, 4);
  ctx.fillStyle = '#ece0c8';
  ctx.fill();
  ctx.strokeStyle = '#bfa47a';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Left title box
  roundRectPath(ctx, contentX + 6, probY + 6, 134, probH - 12, 3);
  ctx.fillStyle = '#2e2116';
  ctx.fill();
  ctx.fillStyle = '#f2deb0';
  ctx.font = `bold 12.5px ${FONT_SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('实时海域概率', contentX + 73, probY + probH / 2 + 0.5);

  const probChips: Array<{ label: string; pct: string; color: string }> = [
    { label: '凡品 N', pct: `${rates.N.toFixed(1)}%`, color: GRADE_WAX_PALETTE.N.base },
    { label: '良品 R', pct: `${rates.R.toFixed(1)}%`, color: GRADE_WAX_PALETTE.R.base },
    { label: '珍品 SR', pct: `${rates.SR.toFixed(1)}%`, color: GRADE_WAX_PALETTE.SR.base },
    { label: '传说 SSR', pct: `${rates.SSR.toFixed(1)}%`, color: GRADE_WAX_PALETTE.SSR.base },
    { label: '瑰宝 UR', pct: `${rates.UR.toFixed(1)}%`, color: GRADE_WAX_PALETTE.UR.base },
    { label: '编号星鱼', pct: `${rates.starFishPct.toFixed(1)}%`, color: '#7a1c36' }
  ];

  const chipZoneX = contentX + 154;
  const chipZoneW = contentW - 164;
  const chipStep = chipZoneW / probChips.length;
  ctx.textAlign = 'left';

  probChips.forEach((chip, idx) => {
    const cx = chipZoneX + idx * chipStep;
    const cy = probY + probH / 2;

    ctx.beginPath();
    ctx.arc(cx + 5, cy, 4, 0, Math.PI * 2);
    ctx.fillStyle = chip.color;
    ctx.fill();

    ctx.fillStyle = '#5c4631';
    ctx.font = `12px ${FONT_SANS}`;
    ctx.fillText(chip.label, cx + 14, cy + 0.5);

    const lblW = ctx.measureText(chip.label).width;
    ctx.fillStyle = '#241a12';
    ctx.font = `bold 13px ${FONT_MONO}`;
    ctx.fillText(chip.pct, cx + 19 + lblW, cy + 0.5);
  });
  ctx.restore();

  // 7. Section 1: Archival Fish Specimen Cards Grid
  const drawSectionHeading = (title: string, meta: string, yPos: number) => {
    ctx.save();
    drawDiamond(ctx, contentX + 5, yPos, 5, 5, '#a88346');
    ctx.fillStyle = '#241a12';
    ctx.font = `bold 20px ${FONT_SERIF}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(title, contentX + 18, yPos + 0.5);
    const titleW = ctx.measureText(title).width;

    ctx.fillStyle = '#7d5f3c';
    ctx.font = `13px ${FONT_SANS}`;
    ctx.fillText(meta, contentX + 28 + titleW, yPos + 1);
    const metaW = ctx.measureText(meta).width;

    const ruleStart = contentX + 42 + titleW + metaW;
    if (ruleStart < contentX + contentW - 20) {
      ctx.strokeStyle = 'rgba(138, 106, 64, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ruleStart, yPos);
      ctx.lineTo(contentX + contentW, yPos);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawSectionHeading(
    '本轮入护标本名录',
    `共 ${stacks.length} 组品阶 · 合计 ${lw.totalCaught} 尾`,
    328
  );

  if (stacks.length === 0) {
    ctx.save();
    roundRectPath(ctx, contentX, cardsStartY, contentW, 114, 5);
    ctx.fillStyle = '#f8f2e4';
    ctx.fill();
    ctx.strokeStyle = '#c4ab82';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#7d5f3c';
    ctx.font = `17px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      '当前活水舱尚无入护标本，启航抛竿后将自动收录本轮渔获。',
      W / 2,
      cardsStartY + 57
    );
    ctx.restore();
  } else {
    stacks.forEach((st, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = contentX + col * (cardW + cardGap);
      const cy = cardsStartY + row * (cardH + cardGap);
      const sp = FISH_MAP[st.fishId];
      const waxPal = GRADE_WAX_PALETTE[st.grade] ?? GRADE_WAX_PALETTE.R;
      const isTopGrade = st.grade === 'UR' || st.grade === 'SSR';

      ctx.save();
      // Archival specimen card body
      const cardGrad = ctx.createLinearGradient(cx, cy, cx, cy + cardH);
      cardGrad.addColorStop(0, '#fbf6ea');
      cardGrad.addColorStop(1, '#efe4cd');
      roundRectPath(ctx, cx, cy, cardW, cardH, 5);
      ctx.fillStyle = cardGrad;
      ctx.fill();

      ctx.strokeStyle = waxPal.cardBorder;
      ctx.lineWidth = isTopGrade ? 1.8 : 1.15;
      ctx.stroke();

      // Inner hairline mat frame
      ctx.strokeStyle = 'rgba(154, 123, 80, 0.28)';
      ctx.lineWidth = 0.75;
      ctx.strokeRect(cx + 5, cy + 5, cardW - 10, cardH - 10);

      // Subtle specimen showcase well behind fish
      ctx.fillStyle = 'rgba(232, 218, 192, 0.42)';
      ctx.fillRect(cx + 10, cy + 12, cardW - 20, 102);

      // Fish specimen sprite
      drawFishSpriteOnCanvas(ctx, st.fishId, cx + cardW * 0.52, cy + 68, 154, 76, {
        isShiny: st.shinyCount > 0,
        glowColor: st.shinyCount > 0 ? 'rgba(186, 130, 34, 0.42)' : 'rgba(42, 27, 14, 0.24)'
      });

      // Color-coded wax seal corner badge (top-left)
      drawWaxSeal(ctx, cx + 27, cy + 27, 18, waxPal, st.grade, undefined, {
        gildedHalo: st.grade === 'UR',
        seedOffset: idx * 0.7
      });

      // Quantity count (top-right)
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#332212';
      ctx.font = `bold 15px ${FONT_MONO}`;
      ctx.fillText(`×${st.count}`, cx + cardW - 13, cy + 14);

      if (st.shinyCount > 0) {
        ctx.fillStyle = '#915c0b';
        ctx.font = `bold 11px ${FONT_SERIF}`;
        ctx.fillText(`异色×${st.shinyCount}`, cx + cardW - 13, cy + 33);
      }

      // Horizontal archival divider
      ctx.strokeStyle = 'rgba(145, 112, 66, 0.36)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx + 12, cy + 118);
      ctx.lineTo(cx + cardW - 12, cy + 118);
      ctx.stroke();

      // Species Chinese name
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#241a12';
      drawFittedSingleLine(
        ctx,
        sp ? sp.name : st.fishId,
        cx + 13,
        cy + 141,
        cardW - 26,
        (sz) => `bold ${sz}px ${FONT_SERIF}`,
        16,
        13
      );

      // Value & Best Weight row
      ctx.fillStyle = '#8a560b';
      ctx.font = `bold 13px ${FONT_MONO}`;
      ctx.fillText(`${st.totalValue.toLocaleString()} 渔币`, cx + 13, cy + 165);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#6b5339';
      ctx.font = `12px ${FONT_MONO}`;
      ctx.fillText(`${st.bestWeightKg.toFixed(1)} kg`, cx + cardW - 13, cy + 165);

      ctx.restore();
    });
  }

  // 8. Section 2: Numbered Star-Fish Showcase Strip
  if (starFishes.length > 0) {
    drawSectionHeading(
      '唯一编号奇珍星鱼录',
      `本轮收录 ${starFishes.length} 尾`,
      starSectionY + 10
    );

    const starCardsY = starSectionY + 34;
    starFishes.forEach((sf, idx) => {
      const col = idx % starCols;
      const row = Math.floor(idx / starCols);
      const sx = contentX + col * (sCardW + sGapX);
      const sy = starCardsY + row * (sCardH + sGapY);
      const tier = getStarScoreTier(sf.score);
      const inkMeta = getStarTierInk(sf.score);

      ctx.save();
      const sGrad = ctx.createLinearGradient(sx, sy, sx, sy + sCardH);
      sGrad.addColorStop(0, '#fbf3de');
      sGrad.addColorStop(1, '#ede0be');
      roundRectPath(ctx, sx, sy, sCardW, sCardH, 5);
      ctx.fillStyle = sGrad;
      ctx.fill();
      ctx.strokeStyle = inkMeta.border;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Top dark teak-brass serial strip
      ctx.save();
      roundRectPath(ctx, sx, sy, sCardW, 30, 5);
      ctx.clip();
      ctx.fillStyle = '#2a1812';
      ctx.fillRect(sx, sy, sCardW, 30);
      ctx.restore();

      ctx.strokeStyle = '#c9a45c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 30);
      ctx.lineTo(sx + sCardW, sy + 30);
      ctx.stroke();

      drawFourPointStar(ctx, sx + 16, sy + 15, 5.5, 2.1, '#f0ce74');
      ctx.fillStyle = '#f8e6b5';
      ctx.font = `bold 13px ${FONT_MONO}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(`编号星鱼 ${sf.serial}`, sx + 28, sy + 15.5);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#e8c468';
      ctx.font = `bold 12.5px ${FONT_MONO}`;
      ctx.fillText(`${sf.score}/12分`, sx + sCardW - 12, sy + 15.5);

      // Left specimen sprite well
      ctx.fillStyle = 'rgba(232, 214, 178, 0.5)';
      ctx.fillRect(sx + 10, sy + 38, 104, 80);
      ctx.strokeStyle = 'rgba(154, 123, 80, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(sx + 10, sy + 38, 104, 80);

      drawFishSpriteOnCanvas(ctx, sf.baseFishId, sx + 62, sy + 78, 94, 62, {
        isShiny: true,
        glowColor: 'rgba(186, 130, 34, 0.4)'
      });

      // Right star-fish catalog text
      const tx = sx + 126;
      const tw = sCardW - 138;
      ctx.textAlign = 'left';

      // Tier pill
      roundRectPath(ctx, tx, sy + 40, 74, 20, 3);
      ctx.fillStyle = inkMeta.badgeBg;
      ctx.fill();
      ctx.fillStyle = inkMeta.badgeText;
      ctx.font = `bold 11px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.fillText(tier.label, tx + 37, sy + 50.5);

      // Star fish species name
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#241a12';
      drawFittedSingleLine(
        ctx,
        sf.name,
        tx,
        sy + 86,
        tw,
        (sz) => `bold ${sz}px ${FONT_SERIF}`,
        17,
        13
      );

      // Weight & valuation
      ctx.fillStyle = inkMeta.ink;
      drawFittedSingleLine(
        ctx,
        `${sf.weightKg.toFixed(1)} kg  ·  ${sf.valueCoins.toLocaleString()} 渔币`,
        tx,
        sy + 111,
        tw,
        (sz) => `bold ${sz}px ${FONT_MONO}`,
        13,
        11
      );

      ctx.restore();
    });
  }

  // 9. Clean Archival Footer Stamp
  const footerRuleY = H - 106;
  ctx.strokeStyle = 'rgba(122, 92, 54, 0.5)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(contentX, footerRuleY);
  ctx.lineTo(contentX + contentW, footerRuleY);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(122, 92, 54, 0.22)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(contentX, footerRuleY + 4);
  ctx.lineTo(contentX + contentW, footerRuleY + 4);
  ctx.stroke();

  const nowStr = formatDateTime(Date.now());
  const issuedText = `签发时间：${nowStr}`;
  const rightSigText = `神竿钓王 · 沧溟海钓录 ${APP_VERSION} · ${AUTHOR_SIGNATURE}`;

  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#4a3520';
  ctx.font = `bold 14px ${FONT_SANS}`;
  ctx.fillText(issuedText, contentX, footerRuleY + 32);
  const issuedW = ctx.measureText(issuedText).width;

  ctx.fillStyle = '#7d5f3c';
  ctx.font = `12.5px ${FONT_SANS}`;
  ctx.fillText(
    `船长段位：Lv.${rankInfo.rank} ${rankInfo.title}   ·   累计生涯渔获 ${state.totalCatches.toLocaleString()} 尾`,
    contentX,
    footerRuleY + 54
  );

  // Small archival wax stamp next to right footer signature
  drawWaxSeal(
    ctx,
    contentX + contentW - 22,
    footerRuleY + 38,
    20,
    GRADE_WAX_PALETTE.SSR,
    '封存',
    undefined,
    { seedOffset: 2.9 }
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#2e1f11';
  ctx.font = `bold 17px ${FONT_SERIF}`;
  ctx.fillText(rightSigText, contentX + contentW - 54, footerRuleY + 33);
  const rightSigW = ctx.measureText(rightSigText).width;

  ctx.fillStyle = '#7d5f3c';
  ctx.font = `italic 12px ${FONT_LATIN}`;
  ctx.fillText(
    'NATURALIST MARITIME ARCHIVE  ·  OFFICIAL VOYAGE LEDGER',
    contentX + contentW - 54,
    footerRuleY + 53
  );
  ctx.restore();

  if (equippedTitle) {
    const badgeLeftX = contentX + issuedW + 14;
    const rightSigLeftX = contentX + contentW - 54 - rightSigW;
    const badgeMaxW = rightSigLeftX - 18 - badgeLeftX;
    if (badgeMaxW >= 90) {
      drawAnglerTitleBadge(ctx, badgeLeftX, footerRuleY + 27, badgeMaxW, equippedTitle, 'left');
    }
  }

  return canvas.toDataURL('image/png');
}

export function triggerDownloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
