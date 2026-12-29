import { CHUM_MAP, RARITIES, ROD_MAP, SEA_MAP } from '../data/gameData';
import {
  ActiveChumState,
  ActiveFishFight,
  FishingPhase,
  FishingStyle,
  FloatingBottle,
  FrenzySpot,
  GearItemConfig,
  RodSpriteKey,
  RodTierId,
  SeaId,
  SonarBlip,
  TidePhase,
  TimeOfDay
} from '../types';
import { drawFishSpriteOnCanvas } from '../utils/fishArt';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  glow?: boolean;
  layer: 'water' | 'over';
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  speed: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  secondaryColor: string;
  lineWidth: number;
  life: number;
  maxLife: number;
}

interface BossPhaseBurst {
  normX: number;
  normY: number;
  life: number;
  maxLife: number;
}

interface SonarLayout {
  isNarrow: boolean;
  cx: number;
  cy: number;
  radius: number;
  outerR: number;
  innerR: number;
}

interface AmbientSpec {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

interface SkyStar {
  x: number;
  y: number; // 0.04..0.88 of sky band above horizon
  size: number;
  phase: number;
  speed: number;
  tint: string;
  sparkle: boolean;
}

interface SwimShadow {
  u: number; // normalized water X 0.12..0.88
  depth: number; // normalized depth 0.12 (far) .. 0.86 (near)
  vu: number;
  vdepth: number;
  baseLen: number;
  phase: number;
  isGiant: boolean;
}

interface WaterShimmer {
  u: number;
  depth: number;
  len: number;
  speed: number;
  phase: number;
  kind: 'glint' | 'wave' | 'foam';
}

interface BgRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

interface SeaWaterPalette {
  horizonV: number;
  shadowMultiply: string;
  shadowSoft: string;
  refractTint: string;
  glintColor: string;
  glintAltColor?: string;
  foamColor: string;
  isNaturallyDark: boolean;
  hasDeckLantern?: boolean;
  deckV: (u: number) => number;
}

const ALL_ROD_SPRITES: RodSpriteKey[] = [
  'bamboo',
  'mangrove_rod',
  'carbon',
  'gilded',
  'magma_rod',
  'abyssal',
  'celestial_rod'
];

const FALLBACK_ROD_PALETTE: NonNullable<GearItemConfig['rodPalette']> = {
  shaft: '#8c6940',
  shaftHighlight: '#d9b47a',
  grip: '#4a321e',
  ring: '#d4c3a1',
  glow: 'rgba(217, 180, 122, 0.25)'
};

const SEA_WATER_PALETTES: Record<SeaId, SeaWaterPalette> = {
  coral: {
    horizonV: 0.425,
    shadowMultiply: 'rgba(10, 74, 96, 0.34)',
    shadowSoft: 'rgba(12, 92, 114, 0.16)',
    refractTint: 'rgba(34, 158, 178, 0.34)',
    glintColor: '#fffbe0',
    foamColor: '#e9fbff',
    isNaturallyDark: false,
    deckV: (u) => 0.835 + Math.pow((u - 0.5) * 2, 2) * 0.105
  },
  mangrove: {
    horizonV: 0.495,
    shadowMultiply: 'rgba(14, 54, 42, 0.38)',
    shadowSoft: 'rgba(22, 74, 56, 0.18)',
    refractTint: 'rgba(42, 118, 92, 0.38)',
    glintColor: '#f6e1a4',
    glintAltColor: '#8be0b8',
    foamColor: '#dcefe3',
    isNaturallyDark: false,
    deckV: (u) => 0.725 + Math.pow((u - 0.5) * 2, 2) * 0.175
  },
  storm: {
    horizonV: 0.43,
    shadowMultiply: 'rgba(8, 36, 52, 0.38)',
    shadowSoft: 'rgba(14, 52, 70, 0.18)',
    refractTint: 'rgba(26, 74, 92, 0.42)',
    glintColor: '#ffe4a3',
    foamColor: '#ddeef7',
    isNaturallyDark: false,
    deckV: (u) => 0.685 + Math.pow(Math.abs(u - 0.5) * 2, 1.48) * 0.28
  },
  wreck: {
    horizonV: 0.43,
    shadowMultiply: 'rgba(10, 34, 44, 0.4)',
    shadowSoft: 'rgba(18, 52, 66, 0.2)',
    refractTint: 'rgba(34, 80, 96, 0.42)',
    glintColor: '#bfd9e4',
    glintAltColor: '#90bac9',
    foamColor: '#e3f1f6',
    isNaturallyDark: false,
    hasDeckLantern: true,
    deckV: (u) => 0.735 + Math.pow((u - 0.5) * 2, 2) * 0.215
  },
  abyss: {
    horizonV: 0.365,
    shadowMultiply: 'rgba(5, 16, 36, 0.42)',
    shadowSoft: 'rgba(12, 42, 78, 0.2)',
    refractTint: 'rgba(22, 82, 118, 0.44)',
    glintColor: '#88e8ff',
    glintAltColor: '#ff9b5e',
    foamColor: '#b7dced',
    isNaturallyDark: true,
    hasDeckLantern: true,
    deckV: (u) => 0.695 + Math.max(0, Math.abs(u - 0.5) - 0.34) * 0.36
  },
  aurora: {
    horizonV: 0.425,
    shadowMultiply: 'rgba(10, 32, 64, 0.38)',
    shadowSoft: 'rgba(22, 64, 102, 0.18)',
    refractTint: 'rgba(42, 116, 158, 0.38)',
    glintColor: '#a6ffec',
    glintAltColor: '#ccb2ff',
    foamColor: '#e2f5ff',
    isNaturallyDark: true,
    deckV: (u) => 0.728 + Math.pow(Math.abs(u - 0.5) * 2, 1.5) * 0.255
  },
  celestial: {
    horizonV: 0.425,
    shadowMultiply: 'rgba(8, 18, 46, 0.44)',
    shadowSoft: 'rgba(18, 46, 88, 0.22)',
    refractTint: 'rgba(30, 106, 138, 0.4)',
    glintColor: '#f3db94',
    glintAltColor: '#76efe6',
    foamColor: '#bdf4f0',
    isNaturallyDark: true,
    hasDeckLantern: true,
    deckV: (u) => 0.715 + Math.pow((u - 0.5) * 2, 2) * 0.22
  }
};

export interface CanvasRenderSnapshot {
  seaId: SeaId;
  rodId: RodTierId;
  style: FishingStyle;
  phase: FishingPhase;
  chargeRatio: number; // 0..1
  castProgress: number; // 0..1
  targetRingX: number; // normalized 0.25..0.75
  targetRingY: number; // normalized 0.48..0.64
  bobberX: number; // normalized 0.2..0.8
  bobberY: number; // normalized 0.45..0.68
  bobberDip: number; // 0..1
  biteUrgency: number; // 0..1
  lureCombo: number;
  activeChum: ActiveChumState | null;
  fight: ActiveFishFight | null;
  isReeling: boolean;
  autoFishing: boolean;
  bannerText: string;
  bannerColor: string;
  bannerAlpha: number;
  timeOfDay: TimeOfDay;
  tidePhase: TidePhase;
  frenzySpot: FrenzySpot | null;
  floatingBottle: FloatingBottle | null;
  sonarLevel: number; // 0..5
  showSonar: boolean;
  sonarBlips: SonarBlip[];
  deckLampLevel: number; // 0..5
  reduceShake: boolean;
  reduceFlash: boolean;
  sonarCooldownRatio?: number; // 0 = ready to ping, 0..1 = recharging ratio
  flowStreak?: number;
  isBossFight?: boolean;
}

const MAX_PARTICLES = 240;
const MAX_RIPPLES = 42;
const MAX_SHOCK_RINGS = 16;
const MAX_BOSS_BURSTS = 4;
const SEA_FADE_DURATION = 0.35;
const SONAR_PING_DURATION = 2.8;
const TARGET_RING_HIT_WINDOW = 0.045;
const FRENZY_SPOT_HIT_DIST = 0.085;
const BOTTLE_HIT_RADIUS = 44;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * clamp(t, 0, 1)) - 1) * 0.5;
}

function stripLeadingSymbols(text: string): string {
  return text.replace(/^[^\u4e00-\u9fffA-Za-z0-9]+/, '').trim();
}

export class FishingCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImages = new Map<SeaId, HTMLImageElement>();
  private rodImages = new Map<RodSpriteKey, HTMLImageElement>();
  private particles: Particle[] = [];
  private ripples: Ripple[] = [];
  private shockRings: ShockRing[] = [];
  private bossPhaseBursts: BossPhaseBurst[] = [];
  private ambient: AmbientSpec[] = [];
  private skyStars: SkyStar[] = [];
  private shadows: SwimShadow[] = [];
  private shimmers: WaterShimmer[] = [];

  private width = 1280;
  private height = 800;
  private dpr = 1;

  // Trauma-based screen shake & real-time hitstop / flash state
  private trauma = 0;
  private readonly traumaDecay = 1.45;
  private shakeClock = 0;
  private realClock = 0;
  private lastFlashTime = -10;
  private hitstopTimer = 0;
  private flashAlpha = 0;
  private flashColor = '#f0ce6e';
  private lastReduceShake = false;
  private lastReduceFlash = false;

  // Active ocean sonar ping wave state (2.8s expanding sweep from boat bow)
  private sonarPingActive = false;
  private sonarPingElapsed = 0;
  private sonarPingHasRare = false;

  private time = 0;
  private rodWhip = 0;
  private reelSpin = 0;

  // Smooth sea crossfade state
  private hasRenderedOnce = false;
  private lastSeaId: SeaId = 'coral';
  private prevSeaId: SeaId | null = null;
  private seaFadeElapsed = SEA_FADE_DURATION;
  private lastBgRect: BgRect = { dx: 0, dy: 0, dw: 1280, dh: 800 };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.preloadAssets();
    this.initAmbient();
    this.initSkyStars();
    this.initShadows();
    this.initShimmers();
    this.resize();
  }

  private preloadAssets(): void {
    (Object.keys(SEA_MAP) as SeaId[]).forEach((id) => {
      const img = new Image();
      img.src = SEA_MAP[id].bgAsset;
      this.bgImages.set(id, img);
    });
    for (const rk of ALL_ROD_SPRITES) {
      const img = new Image();
      img.src = `./assets/rods/${rk}.png`;
      this.rodImages.set(rk, img);
    }
  }

  private initAmbient(): void {
    this.ambient = [];
    for (let i = 0; i < 44; i++) {
      this.ambient.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.035,
        vy: 0.02 + Math.random() * 0.055,
        size: 2 + Math.floor(Math.random() * 3),
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  private initSkyStars(): void {
    this.skyStars = [];
    const tints = ['#f6f3e4', '#dbeaff', '#f8e6b8', '#c8eef6'];
    for (let i = 0; i < 52; i++) {
      // Golden-ratio distribution for natural even star dispersion
      const x = ((i * 0.61803398875 + 0.07) % 1);
      const y = 0.05 + Math.pow(((i * 0.38196601125 + 0.13) % 1), 1.15) * 0.82;
      this.skyStars.push({
        x,
        y,
        size: i % 9 === 0 ? 2.5 : i % 3 === 0 ? 2 : 1.5,
        phase: i * 1.37,
        speed: 1.4 + (i % 7) * 0.35,
        tint: tints[i % tints.length],
        sparkle: i % 9 === 0
      });
    }
  }

  private initShadows(): void {
    this.shadows = [];
    for (let i = 0; i < 5; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      this.shadows.push({
        u: 0.16 + Math.random() * 0.68,
        depth: 0.18 + i * 0.15 + Math.random() * 0.06,
        vu: dir * (0.014 + Math.random() * 0.018),
        vdepth: (Math.random() - 0.5) * 0.008,
        baseLen: i === 4 ? 54 : 30 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        isGiant: i === 4
      });
    }
  }

  private initShimmers(): void {
    this.shimmers = [];
    for (let i = 0; i < 36; i++) {
      const depth = 0.05 + Math.pow(Math.random(), 1.35) * 0.9;
      this.shimmers.push({
        u: Math.random(),
        depth,
        len: (14 + Math.random() * 34) * (0.45 + depth * 0.9),
        speed: (0.012 + Math.random() * 0.024) * (0.5 + depth * 0.8),
        phase: Math.random() * Math.PI * 2,
        kind: i % 5 === 0 ? 'foam' : i % 3 === 0 ? 'glint' : 'wave'
      });
    }
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(480, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
  }

  public addTrauma(amount: number): void {
    this.trauma = clamp(this.trauma + Math.max(0, amount), 0, 1);
  }

  public triggerShake(intensity: number, duration = 0.28): void {
    const mapped = clamp(intensity / 13.5, 0.14, 1.0);
    if (duration < 0.14) {
      // Sustained per-frame tension rumble should not infinitely stack trauma
      this.trauma = Math.max(this.trauma, mapped);
    } else {
      // Discrete impacts stack smoothly up to 1.0
      this.trauma = clamp(Math.max(this.trauma + mapped * 0.35, mapped), 0, 1);
    }
  }

  public triggerHitstop(duration = 0.09, flashColor = '#f0d47e'): void {
    this.hitstopTimer = Math.max(this.hitstopTimer, clamp(duration, 0, 0.15));
    // Guard against exceeding WCAG 2.3.1 3-flash/sec threshold on rapid triggers
    if (this.realClock - this.lastFlashTime >= 0.35) {
      this.flashAlpha = 0.34;
      this.lastFlashTime = this.realClock;
    } else {
      this.flashAlpha = Math.max(this.flashAlpha, 0.12);
    }
    this.flashColor = flashColor;
  }

  public triggerRodWhip(): void {
    this.rodWhip = 1.0;
  }

  public hitTestBottle(clientX: number, clientY: number, bottle: FloatingBottle | null): boolean {
    if (!bottle || !bottle.active) return false;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const cx = ((clientX - rect.left) / rect.width) * this.width;
    const cy = ((clientY - rect.top) / rect.height) * this.height;
    const pt = this.mapWaterPoint(bottle.x, bottle.y);
    const bob = Math.sin(this.time * 2.8 + bottle.bobPhase) * 3.5;
    const dist = Math.hypot(cx - pt.x, cy - (pt.y + bob * 0.5));
    return dist <= BOTTLE_HIT_RADIUS;
  }

  private getSonarLayout(): SonarLayout {
    const isNarrow = this.width < 680;
    const radius = isNarrow ? 42 : clamp(Math.round(this.width * 0.045), 48, 60);
    const outerR = radius + 6;
    const innerR = radius - 3;
    // Desktop: bottom-left above dock. Narrow mobile: top-right below top HUD (never touches dock or rod).
    const cx = isNarrow ? this.width - 14 - outerR : 20 + outerR;
    const cy = isNarrow
      ? clamp(98 + outerR, 76 + outerR, this.height - 130 - outerR)
      : clamp(this.height - 132 - outerR, 92 + outerR, this.height - 118 - outerR);
    return { isNarrow, cx, cy, radius, outerR, innerR };
  }

  public triggerSonarPing(hasRareEcho = false): void {
    this.sonarPingActive = true;
    this.sonarPingElapsed = 0;
    this.sonarPingHasRare = hasRareEcho;
  }

  public hitTestSonar(
    clientX: number,
    clientY: number,
    sonarLevel: number,
    showSonar: boolean
  ): boolean {
    if (sonarLevel <= 0 || !showSonar) return false;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const x = ((clientX - rect.left) / rect.width) * this.width;
    const y = ((clientY - rect.top) / rect.height) * this.height;
    const layout = this.getSonarLayout();
    if (Math.hypot(x - layout.cx, y - layout.cy) <= layout.outerR + 6) {
      return true;
    }
    // Also accept taps on the attached brass nameplate caption directly below the scope
    const tagHalfW = layout.isNarrow ? 40 : 44;
    const tagTop = layout.cy + layout.outerR - 9;
    const tagBot = tagTop + 20;
    return x >= layout.cx - tagHalfW && x <= layout.cx + tagHalfW && y >= tagTop && y <= tagBot;
  }

  public spawnBossPhaseBurst(normX: number, normY: number): void {
    const pt = this.mapWaterPoint(normX, normY);
    const persp = 0.72 + pt.depth * 0.42;

    if (this.bossPhaseBursts.length >= MAX_BOSS_BURSTS) {
      this.bossPhaseBursts.shift();
    }
    this.bossPhaseBursts.push({
      normX,
      normY,
      life: 0,
      maxLife: 0.92
    });

    // Strong boss phase hitstop & trauma shake (attenuated cleanly when reduceFlash / reduceShake are active)
    this.triggerHitstop(0.11, '#d9483b');
    if (this.lastReduceFlash) {
      this.flashAlpha = Math.min(this.flashAlpha, 0.22);
    }
    this.addTrauma(this.lastReduceShake ? 0.55 : 0.92);
    this.triggerRodWhip();

    // Heavy crimson & antique-gold eruption splashes
    this.spawnSplash(normX, normY, 34, '#f4c86a', 1.85);
    this.spawnSplash(normX, normY, 18, '#d94038', 1.45);

    // Expanding crimson-gold shockwave rings
    this.pushShockRing({
      x: pt.x,
      y: pt.y - 18,
      radius: 14,
      maxRadius: 162 * persp,
      color: '#d93d38',
      secondaryColor: '#f5d072',
      lineWidth: 4.0,
      life: 0,
      maxLife: 0.56
    });
    this.pushShockRing({
      x: pt.x,
      y: pt.y - 18,
      radius: 8,
      maxRadius: 108 * persp,
      color: '#f5d072',
      secondaryColor: '#fff1c4',
      lineWidth: 2.8,
      life: 0,
      maxLife: 0.42
    });

    // Surging upward water-pillar spray & crimson-gold embers
    const pillarColors = ['#c92d34', '#e85240', '#f5ce6e', '#fff0be'];
    for (let i = 0; i < 32; i++) {
      const spreadX = (Math.random() - 0.5) * 44 * persp;
      const vx = spreadX * 2.6 + (Math.random() - 0.5) * 85;
      const vy = -(210 + Math.random() * 270) * persp;
      this.pushParticle({
        x: pt.x + spreadX * 0.65,
        y: pt.y - Math.random() * 22,
        vx,
        vy,
        size: i % 3 === 0 ? 5 : 3 + (i % 2),
        color: pillarColors[i % pillarColors.length],
        alpha: 1,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.42,
        gravity: 410,
        glow: i % 2 === 0,
        layer: i % 3 === 0 ? 'over' : 'water'
      });
    }
  }

  private pushParticle(p: Particle): void {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  private pushRipple(r: Ripple): void {
    if (this.ripples.length >= MAX_RIPPLES) {
      this.ripples.shift();
    }
    this.ripples.push(r);
  }

  private pushShockRing(ring: ShockRing): void {
    if (this.shockRings.length >= MAX_SHOCK_RINGS) {
      this.shockRings.shift();
    }
    this.shockRings.push(ring);
  }

  private mapWaterPoint(normX: number, normY: number): { x: number; y: number; depth: number } {
    const x = clamp(normX * this.width, 24, this.width - 24);
    const hY = this.getHorizonY(this.lastSeaId, this.lastBgRect);
    const dY = this.getDeckArcY(x, this.lastSeaId, this.lastBgRect);
    // Remap gameplay normY (0.45..0.68) cleanly into visible water band (14%..84% between horizon and boat deck)
    const depth = clamp((normY - 0.42) / 0.28, 0.14, 0.84);
    const y = hY + (dY - hY) * depth;
    return { x, y, depth };
  }

  public spawnSplash(
    normX: number,
    normY: number,
    count = 16,
    color = '#e4f9ff',
    power = 1
  ): void {
    const pt = this.mapWaterPoint(normX, normY);
    this.pushRipple({
      x: pt.x,
      y: pt.y,
      radius: 5,
      maxRadius: (42 * power + 20) * (0.65 + pt.depth * 0.55),
      color,
      alpha: 0.82,
      speed: 68 * power
    });
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * (0.14 + Math.random() * 0.72);
      const spd = (68 + Math.random() * 155) * power;
      this.pushParticle({
        x: pt.x + (Math.random() - 0.5) * 14,
        y: pt.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.floor(Math.random() * 3),
        color: i % 3 === 0 ? '#ffffff' : color,
        alpha: 0.95,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.34,
        gravity: 430,
        glow: power > 1.25,
        layer: 'water'
      });
    }
  }

  public spawnChumBurst(normX: number, normY: number, color: string): void {
    const pt = this.mapWaterPoint(normX, normY);
    for (let k = 0; k < 3; k++) {
      this.pushRipple({
        x: pt.x + (Math.random() - 0.5) * 34,
        y: pt.y + (Math.random() - 0.5) * 10,
        radius: 6 + k * 7,
        maxRadius: 74 + k * 20,
        color,
        alpha: 0.78,
        speed: 52
      });
    }
    for (let i = 0; i < 30; i++) {
      const ang = -Math.PI * (0.16 + Math.random() * 0.68);
      const spd = 62 + Math.random() * 145;
      this.pushParticle({
        x: pt.x + (Math.random() - 0.5) * 36,
        y: pt.y - 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.floor(Math.random() * 4),
        color: i % 3 === 0 ? '#fff6bd' : color,
        alpha: 0.95,
        life: 0,
        maxLife: 0.58 + Math.random() * 0.44,
        gravity: 340,
        glow: true,
        layer: 'water'
      });
    }
  }

  public spawnCounterImpact(normX: number, normY: number): void {
    const pt = this.mapWaterPoint(normX, normY);
    this.triggerHitstop(0.065, '#f0ce6e');
    this.addTrauma(0.52);
    this.triggerRodWhip();
    this.spawnSplash(normX, normY, 22, '#7ef2e8', 1.4);

    // Golden-turquoise expanding radial shock rings
    this.pushShockRing({
      x: pt.x,
      y: pt.y - 14,
      radius: 10,
      maxRadius: 112 * (0.72 + pt.depth * 0.4),
      color: '#f5d273',
      secondaryColor: '#67ebe0',
      lineWidth: 3.4,
      life: 0,
      maxLife: 0.42
    });
    this.pushShockRing({
      x: pt.x,
      y: pt.y - 14,
      radius: 4,
      maxRadius: 78 * (0.72 + pt.depth * 0.4),
      color: '#67ebe0',
      secondaryColor: '#fff4c4',
      lineWidth: 2.2,
      life: 0,
      maxLife: 0.34
    });

    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 95 + Math.random() * 195;
      this.pushParticle({
        x: pt.x,
        y: pt.y - 12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: i % 3 === 0 ? 4 : 3,
        color: i % 2 === 0 ? '#f6d878' : '#6af0e4',
        alpha: 1,
        life: 0,
        maxLife: 0.36 + Math.random() * 0.26,
        gravity: 240,
        glow: true,
        layer: 'over'
      });
    }
  }

  public spawnFuryLightning(normX: number, normY: number): void {
    const pt = this.mapWaterPoint(normX, normY);
    this.triggerHitstop(0.11, '#f5d56e');
    this.addTrauma(0.84);
    this.spawnSplash(normX, normY, 34, '#ffe066', 1.75);
    this.pushShockRing({
      x: pt.x,
      y: pt.y - 16,
      radius: 14,
      maxRadius: 145 * (0.7 + pt.depth * 0.4),
      color: '#ffe066',
      secondaryColor: '#63f5ff',
      lineWidth: 3.6,
      life: 0,
      maxLife: 0.48
    });
    for (let i = 0; i < 36; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 115 + Math.random() * 250;
      this.pushParticle({
        x: pt.x,
        y: pt.y - 12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        size: 4 + Math.floor(Math.random() * 4),
        color: i % 2 === 0 ? '#ffea75' : '#63f5ff',
        alpha: 1,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.35,
        gravity: 220,
        glow: true,
        layer: 'over'
      });
    }
  }

  // ===== Exact Background-Aligned Water & Boat Deck Geometry =====

  private computeBgRect(seaId: SeaId, swellX: number, swellY: number): BgRect {
    const img = this.bgImages.get(seaId);
    const overscan = 34;
    const targetW = this.width + overscan * 2;
    const targetH = this.height + overscan * 2;
    if (img && img.complete && img.naturalWidth > 0) {
      const scale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (this.width - dw) * 0.5 + swellX;
      const dy = (this.height - dh) * 0.46 + swellY;
      return { dx, dy, dw, dh };
    }
    return { dx: -overscan + swellX, dy: -overscan + swellY, dw: targetW, dh: targetH };
  }

  private getHorizonY(seaId: SeaId, bg: BgRect): number {
    const pal = SEA_WATER_PALETTES[seaId];
    return clamp(bg.dy + bg.dh * pal.horizonV, this.height * 0.25, this.height * 0.56);
  }

  private getDeckArcY(screenX: number, seaId: SeaId, bg: BgRect): number {
    const pal = SEA_WATER_PALETTES[seaId];
    const u = clamp((screenX - bg.dx) / Math.max(1, bg.dw), 0, 1);
    const rawY = bg.dy + bg.dh * pal.deckV(u);
    return clamp(rawY, this.height * 0.62, this.height + 16);
  }

  private buildWaterClipPath(ctx: CanvasRenderingContext2D, seaId: SeaId, bg: BgRect): void {
    const hY = this.getHorizonY(seaId, bg);
    const steps = 28;
    ctx.beginPath();
    ctx.moveTo(-36, hY);
    ctx.lineTo(this.width + 36, hY);
    for (let i = steps; i >= 0; i--) {
      const sx = -36 + ((this.width + 72) * i) / steps;
      ctx.lineTo(sx, this.getDeckArcY(sx, seaId, bg));
    }
    ctx.closePath();
  }

  private buildDeckClipPath(ctx: CanvasRenderingContext2D, seaId: SeaId, bg: BgRect): void {
    const steps = 28;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const sx = -36 + ((this.width + 72) * i) / steps;
      const sy = this.getDeckArcY(sx, seaId, bg);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.lineTo(this.width + 36, this.height + 40);
    ctx.lineTo(-36, this.height + 40);
    ctx.closePath();
  }

  // ===== Main 6-Layer Physically Correct Render Pipeline =====

  public render(dt: number, snap: CanvasRenderSnapshot): void {
    const realDt = clamp(dt, 0, 0.05);
    this.realClock += realDt;
    this.lastReduceShake = snap.reduceShake;
    this.lastReduceFlash = snap.reduceFlash;

    // Advance active 2.8s ocean sonar ping wave in real time
    if (this.sonarPingActive) {
      this.sonarPingElapsed += realDt;
      if (this.sonarPingElapsed >= SONAR_PING_DURATION) {
        this.sonarPingActive = false;
        this.sonarPingElapsed = 0;
      }
    }

    // Hitstop slows simulation time only; trauma, flash, and transitions always run in real time
    let simDt = realDt;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - realDt);
      simDt = realDt * 0.12;
    }

    // Smooth sea switching crossfade tracking (skip on very first rendered frame)
    if (!this.hasRenderedOnce) {
      this.hasRenderedOnce = true;
      this.lastSeaId = snap.seaId;
      this.prevSeaId = null;
      this.seaFadeElapsed = SEA_FADE_DURATION;
    } else if (snap.seaId !== this.lastSeaId) {
      this.prevSeaId = this.lastSeaId;
      this.lastSeaId = snap.seaId;
      this.seaFadeElapsed = 0;
    }

    if (this.prevSeaId !== null) {
      this.seaFadeElapsed += realDt;
      if (this.seaFadeElapsed >= SEA_FADE_DURATION) {
        this.prevSeaId = null;
        this.seaFadeElapsed = SEA_FADE_DURATION;
      }
    }
    const seaFadeT =
      this.prevSeaId !== null ? easeInOutSine(this.seaFadeElapsed / SEA_FADE_DURATION) : 1;

    // Trauma-squared camera shake decay in real time
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - this.traumaDecay * realDt);
      this.shakeClock += realDt;
    }

    this.time += simDt;
    this.rodWhip = Math.max(0, this.rodWhip - simDt * 3.8);
    if (snap.isReeling && snap.phase === 'fighting') {
      this.reelSpin += simDt * 20;
    } else if (snap.phase === 'casting') {
      this.reelSpin -= simDt * 26;
    }

    const tideSwellMult =
      snap.tidePhase === 'spring'
        ? 1.24
        : snap.tidePhase === 'rising'
          ? 1.1
          : snap.tidePhase === 'high'
            ? 0.92
            : 1.0;
    const swellX = Math.sin(this.time * 0.85) * 3.0 * tideSwellMult;
    const swellY = Math.cos(this.time * 1.15) * 2.5 * tideSwellMult;
    const bgRect = this.computeBgRect(snap.seaId, swellX, swellY);
    this.lastBgRect = bgRect;
    const prevBgRect =
      this.prevSeaId !== null ? this.computeBgRect(this.prevSeaId, swellX, swellY) : null;

    this.updateParticlesAndWorld(simDt, snap);

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.imageSmoothingEnabled = false;

    // Decaying trauma-squared summed-sine shake (never noisy Math.random buzz)
    const shakeStrength = snap.reduceShake ? 0.15 : 1.0;
    const shakeAmt = this.trauma * this.trauma * shakeStrength;
    if (shakeAmt > 0.0004) {
      const t = this.shakeClock;
      const nx = 0.62 * Math.sin(t * 27.0 + 1.3) + 0.38 * Math.sin(t * 53.0 + 4.1);
      const ny = 0.58 * Math.sin(t * 31.0 + 2.7) + 0.42 * Math.sin(t * 61.0 + 0.9);
      const nr = 0.65 * Math.sin(t * 19.0 + 0.5) + 0.35 * Math.sin(t * 41.0 + 3.2);
      const sx = nx * 14 * shakeAmt;
      const sy = ny * 10 * shakeAmt;
      const sRoll = snap.reduceShake ? 0 : nr * 0.012 * shakeAmt;
      if (Math.abs(sRoll) > 0.0001) {
        ctx.translate(this.width * 0.5 + sx, this.height * 0.5 + sy);
        ctx.rotate(sRoll);
        ctx.translate(-this.width * 0.5, -this.height * 0.5);
      } else {
        ctx.translate(sx, sy);
      }
    }

    const rodGeom = this.computeRodGeometry(snap, swellX, swellY);

    // ------------------------------------------------------------------
    // LAYER 0: Sea Painting (with 0.35s crossfade), Time-of-Day Sky & Seabirds
    // ------------------------------------------------------------------
    this.drawLayer0Background(ctx, snap, bgRect, prevBgRect, seaFadeT);
    this.drawSkyAndRainAmbient(ctx, snap, bgRect);
    this.drawFrenzySeabirds(ctx, snap, bgRect);

    // ------------------------------------------------------------------
    // LAYER 1: Underwater Depth Layer (STRICTLY clipped inside ocean band)
    // ------------------------------------------------------------------
    ctx.save();
    this.buildWaterClipPath(ctx, snap.seaId, bgRect);
    ctx.clip();
    this.drawLayer1UnderwaterShadows(ctx, snap, bgRect);
    ctx.restore();

    // ------------------------------------------------------------------
    // LAYER 2: Water Surface Lighting, Attract Lamp, Wave Glints, Frenzy & Ripples
    // ------------------------------------------------------------------
    ctx.save();
    this.buildWaterClipPath(ctx, snap.seaId, bgRect);
    ctx.clip();
    this.drawLayer2SurfaceOpticsAndRipples(ctx, snap, bgRect, tideSwellMult);
    ctx.restore();

    // ------------------------------------------------------------------
    // LAYER 3: Interactive Ocean Elements, Fishing Line, Bobber & Breaching Fish
    // ------------------------------------------------------------------
    this.drawFrenzyBaitfishAndLabel(ctx, snap);
    this.drawFloatingBottle(ctx, snap, bgRect);
    this.drawLayer3LineBobberAndFish(ctx, snap, bgRect, rodGeom.tipX, rodGeom.tipY);

    // ------------------------------------------------------------------
    // LAYER 4: Foreground Splash Collars, Spray Droplets & Fury Water Pillars
    // ------------------------------------------------------------------
    this.drawLayer4SplashCollarsAndParticles(ctx, snap, bgRect, rodGeom.tipX, rodGeom.tipY);

    // ------------------------------------------------------------------
    // LAYER 5: Boat Bow Rail Occlusion, Lantern Pools & First-Person Pixel Rod
    // ------------------------------------------------------------------
    this.drawLayer5BoatOcclusionAndRod(ctx, snap, bgRect, prevBgRect, seaFadeT, rodGeom);

    // Over-layer particles & counter shockwave rings
    this.drawParticles(ctx, 'over');
    this.drawShockRings(ctx);

    // Subtle atmospheric crimson-amber edge vignette during Sea Sovereign Boss encounters
    if (snap.phase === 'fighting' && Boolean(snap.fight?.bossId || snap.isBossFight)) {
      this.drawBossEncounterVignette(ctx, snap);
    }

    // Antique Brass Phosphor Fish-Finder Sonar (mounted cleanly clear of dock & rod)
    if (snap.sonarLevel > 0 && snap.showSonar) {
      this.drawSonarScope(ctx, snap);
    }

    // Accessible Flash / Reduced-Flash Subtle Tint
    if (this.flashAlpha > 0.008) {
      if (snap.reduceFlash) {
        const tintAlpha = Math.min(0.11, this.flashAlpha * 0.28);
        const vig = ctx.createRadialGradient(
          this.width * 0.5,
          this.height * 0.5,
          Math.min(this.width, this.height) * 0.28,
          this.width * 0.5,
          this.height * 0.5,
          Math.max(this.width, this.height) * 0.72
        );
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, this.flashColor);
        ctx.save();
        ctx.globalAlpha = tintAlpha;
        ctx.fillStyle = vig;
        ctx.fillRect(-36, -36, this.width + 72, this.height + 72);
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = this.flashColor;
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillRect(-36, -36, this.width + 72, this.height + 72);
        ctx.restore();
      }
      this.flashAlpha = Math.max(0, this.flashAlpha - realDt * 2.4);
    }

    if (snap.bannerAlpha > 0.02 && snap.bannerText) {
      this.drawCalloutBanner(ctx, snap.bannerText, snap.bannerColor, snap.bannerAlpha);
    }

    ctx.restore();
  }

  // ===== LAYER 0: Sea Painting + Dynamic Time-of-Day Sky Atmosphere =====

  private drawLayer0Background(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect,
    prevBg: BgRect | null,
    fadeT: number
  ): void {
    ctx.fillStyle = '#070b14';
    ctx.fillRect(-36, -36, this.width + 72, this.height + 72);

    ctx.imageSmoothingEnabled = false;

    if (this.prevSeaId !== null && prevBg && fadeT < 1) {
      const prevImg = this.bgImages.get(this.prevSeaId);
      if (prevImg && prevImg.complete && prevImg.naturalWidth > 0) {
        ctx.drawImage(
          prevImg,
          Math.round(prevBg.dx),
          Math.round(prevBg.dy),
          Math.round(prevBg.dw),
          Math.round(prevBg.dh)
        );
      }
    }

    const img = this.bgImages.get(snap.seaId);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      if (this.prevSeaId !== null && fadeT < 1) {
        ctx.globalAlpha = fadeT;
      }
      ctx.drawImage(
        img,
        Math.round(bg.dx),
        Math.round(bg.dy),
        Math.round(bg.dw),
        Math.round(bg.dh)
      );
      ctx.restore();
    }

    // Dynamic Time-of-Day Sky & Horizon Atmospheric Grading
    this.drawTimeOfDaySkyGrading(ctx, snap.seaId, snap.timeOfDay, bg);

    // Gentle top HUD contrast scrim only (leave water crystal clear)
    const topGrad = ctx.createLinearGradient(0, 0, 0, this.height * 0.22);
    topGrad.addColorStop(0, 'rgba(6, 10, 17, 0.64)');
    topGrad.addColorStop(1, 'rgba(6, 10, 17, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, this.width, this.height * 0.22);
  }

  private drawTimeOfDaySkyGrading(
    ctx: CanvasRenderingContext2D,
    seaId: SeaId,
    timeOfDay: TimeOfDay,
    bg: BgRect
  ): void {
    const pal = SEA_WATER_PALETTES[seaId];
    const hY = this.getHorizonY(seaId, bg);
    const darkScale = pal.isNaturallyDark ? 0.42 : 1.0;

    ctx.save();
    if (timeOfDay === 'dawn') {
      // Warm golden-rose sunrise horizon wash
      const wash = ctx.createLinearGradient(0, 0, 0, hY + 90);
      wash.addColorStop(0, `rgba(74, 62, 98, ${(0.12 * darkScale).toFixed(3)})`);
      wash.addColorStop(0.55, `rgba(242, 152, 118, ${(0.19 * darkScale).toFixed(3)})`);
      wash.addColorStop(0.84, `rgba(255, 214, 146, ${(0.22 * darkScale).toFixed(3)})`);
      wash.addColorStop(1, 'rgba(255, 214, 146, 0)');
      ctx.fillStyle = wash;
      ctx.fillRect(-36, -36, this.width + 72, hY + 126);

      // Soft rose-gold horizon bloom
      ctx.globalCompositeOperation = 'screen';
      const bloom = ctx.createRadialGradient(
        this.width * 0.5,
        hY,
        12,
        this.width * 0.5,
        hY,
        this.width * 0.58
      );
      bloom.addColorStop(0, `rgba(255, 214, 152, ${(0.22 * darkScale).toFixed(3)})`);
      bloom.addColorStop(0.55, `rgba(242, 148, 122, ${(0.1 * darkScale).toFixed(3)})`);
      bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(-36, -36, this.width + 72, hY + 110);
    } else if (timeOfDay === 'day') {
      if (!pal.isNaturallyDark) {
        // Crisp sunlit clarity
        const clear = ctx.createLinearGradient(0, 0, 0, hY);
        clear.addColorStop(0, 'rgba(98, 188, 226, 0.08)');
        clear.addColorStop(1, 'rgba(255, 250, 232, 0.04)');
        ctx.fillStyle = clear;
        ctx.fillRect(-36, -36, this.width + 72, hY + 36);
      }
    } else if (timeOfDay === 'dusk') {
      // Amber-terracotta sunset grading
      const sunset = ctx.createLinearGradient(0, 0, 0, hY + 100);
      sunset.addColorStop(0, `rgba(38, 22, 54, ${(0.3 * darkScale).toFixed(3)})`);
      sunset.addColorStop(0.52, `rgba(176, 74, 58, ${(0.26 * darkScale).toFixed(3)})`);
      sunset.addColorStop(0.84, `rgba(244, 144, 72, ${(0.3 * darkScale).toFixed(3)})`);
      sunset.addColorStop(1, 'rgba(244, 144, 72, 0)');
      ctx.fillStyle = sunset;
      ctx.fillRect(-36, -36, this.width + 72, hY + 136);

      ctx.globalCompositeOperation = 'screen';
      const sunGlow = ctx.createRadialGradient(
        this.width * 0.5,
        hY + 4,
        14,
        this.width * 0.5,
        hY + 4,
        this.width * 0.52
      );
      sunGlow.addColorStop(0, `rgba(255, 178, 92, ${(0.26 * darkScale).toFixed(3)})`);
      sunGlow.addColorStop(0.6, `rgba(224, 96, 58, ${(0.12 * darkScale).toFixed(3)})`);
      sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(-36, -36, this.width + 72, hY + 120);
    } else if (timeOfDay === 'night') {
      // Deep indigo twilight veil
      const veilTop = pal.isNaturallyDark ? 0.14 : 0.58;
      const veilMid = pal.isNaturallyDark ? 0.1 : 0.44;
      const nightSky = ctx.createLinearGradient(0, 0, 0, hY + 40);
      nightSky.addColorStop(0, `rgba(7, 13, 36, ${veilTop})`);
      nightSky.addColorStop(0.75, `rgba(12, 24, 54, ${veilMid})`);
      nightSky.addColorStop(1, `rgba(10, 20, 44, ${(veilMid * 0.72).toFixed(3)})`);
      ctx.fillStyle = nightSky;
      ctx.fillRect(-36, -36, this.width + 72, hY + 76);

      // Subtle twinkling stars in the upper sky for daytime seas (coral/mangrove/storm/wreck)
      if (!pal.isNaturallyDark) {
        const starBandH = Math.max(60, hY - 22);
        const cloudDim = seaId === 'storm' ? 0.5 : seaId === 'wreck' ? 0.65 : 1.0;
        for (const st of this.skyStars) {
          const sx = Math.round(st.x * this.width);
          const sy = Math.round(st.y * starBandH);
          const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * st.speed + st.phase));
          const horizonFade = clamp(1 - st.y * 0.75, 0.2, 1);
          const alpha = twinkle * horizonFade * 0.84 * cloudDim;
          ctx.fillStyle = st.tint;
          ctx.globalAlpha = alpha;
          const sz = Math.max(1, Math.round(st.size));
          ctx.fillRect(sx, sy, sz, sz);
          if (st.sparkle && twinkle > 0.78) {
            ctx.globalAlpha = alpha * 0.55;
            ctx.fillRect(sx - 2, sy + Math.floor(sz / 2), sz + 4, 1);
            ctx.fillRect(sx + Math.floor(sz / 2), sy - 2, 1, sz + 4);
          }
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  private drawSkyAndRainAmbient(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect
  ): void {
    const theme = SEA_MAP[snap.seaId].ambientTheme;
    const hY = this.getHorizonY(snap.seaId, bg);

    // Soft drifting low estuary mist band for mangrove & moody fog wisps for wreck
    if (theme === 'mangrove' || theme === 'wreck') {
      ctx.save();
      const mistColor = theme === 'mangrove' ? 'rgba(246, 232, 184, 0.1)' : 'rgba(176, 206, 218, 0.1)';
      for (let i = 0; i < 4; i++) {
        const mx = (((i * 0.29 + this.time * (0.008 + i * 0.002)) % 1.3) - 0.15) * this.width;
        const my = hY - 12 + (i % 2) * 18;
        const mw = this.width * (0.28 + (i % 3) * 0.08);
        const mh = theme === 'mangrove' ? 28 : 34;
        const grad = ctx.createRadialGradient(mx, my, 6, mx, my, mw * 0.5);
        grad.addColorStop(0, mistColor);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(mx, my, mw * 0.5, mh, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const p of this.ambient) {
      const px = ((p.x + this.time * p.vx) % 1 + 1) % 1;
      const py = ((p.y + this.time * p.vy) % 1 + 1) % 1;
      const x = Math.round(px * this.width);
      const y = Math.round(py * this.height);

      if (theme === 'storm') {
        ctx.fillStyle = 'rgba(215, 234, 255, 0.24)';
        ctx.fillRect(x, y, 2, 15);
      } else if (theme === 'mangrove') {
        if (y < hY + 95) {
          const glow = 0.3 + 0.5 * Math.sin(this.time * 2.6 + p.phase);
          ctx.fillStyle =
            snap.timeOfDay === 'night' || snap.timeOfDay === 'dusk'
              ? `rgba(214, 246, 148, ${(glow * 0.55).toFixed(3)})`
              : `rgba(255, 232, 166, ${(glow * 0.34).toFixed(3)})`;
          ctx.fillRect(x, y, p.size > 3 ? 3 : 2, p.size > 3 ? 3 : 2);
        }
      } else if (theme === 'wreck') {
        if (p.size <= 3) {
          ctx.fillStyle = 'rgba(196, 224, 234, 0.2)';
          ctx.fillRect(x, y, 2, 7);
        }
      } else if (theme === 'abyss') {
        const ay = Math.round((1 - py) * this.height);
        ctx.fillStyle = p.size > 3 ? 'rgba(255, 118, 52, 0.48)' : 'rgba(90, 230, 255, 0.34)';
        ctx.fillRect(x, ay, p.size, p.size);
      } else if (theme === 'aurora') {
        if (y < hY + 60) {
          ctx.fillStyle = p.size > 3 ? 'rgba(130, 255, 220, 0.42)' : 'rgba(210, 170, 255, 0.38)';
          ctx.fillRect(x, y, p.size, p.size);
        }
      } else if (theme === 'celestial') {
        const ay = Math.round((1 - py) * this.height);
        const tw = 0.32 + 0.5 * Math.sin(this.time * 3.1 + p.phase);
        ctx.fillStyle =
          p.size > 3
            ? `rgba(245, 218, 134, ${(tw * 0.52).toFixed(3)})`
            : `rgba(116, 240, 230, ${(tw * 0.46).toFixed(3)})`;
        ctx.fillRect(x, ay, p.size > 3 ? 3 : 2, p.size > 3 ? 3 : 2);
      }
    }
  }

  /**
   * 2-3 crisp pixel-art seabirds (gulls) wheeling and diving gracefully above an active feeding frenzy!
   */
  private drawFrenzySeabirds(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect
  ): void {
    const frenzy = snap.frenzySpot;
    if (!frenzy || !frenzy.active || frenzy.seaId !== snap.seaId) return;

    const pt = this.mapWaterPoint(frenzy.x, frenzy.y);
    const hY = this.getHorizonY(snap.seaId, bg);
    const baseSkyY = Math.max(58, Math.min(hY - 26, pt.y - 84));
    const gullCount = 3;

    ctx.save();
    const isDark =
      snap.timeOfDay === 'night' || SEA_WATER_PALETTES[snap.seaId].isNaturallyDark;
    const bodyColor = isDark ? '#cfdbe6' : '#f7f4eb';
    const wingTipColor = isDark ? '#4a5c70' : '#3d4d5c';
    const beakColor = '#e39a3e';

    for (let i = 0; i < gullCount; i++) {
      const orbitSpeed = 0.85 + i * 0.16;
      const phase = this.time * orbitSpeed + i * 2.15;
      const orbitRx = 52 + i * 18;
      const orbitRy = 14 + i * 6;

      // Occasional graceful swoop-dive toward the churning baitfish ring
      const diveCycle = (this.time * 0.42 + i * 0.37) % 1;
      let diveDrop = 0;
      if (diveCycle > 0.72) {
        const localT = (diveCycle - 0.72) / 0.28;
        diveDrop = Math.sin(localT * Math.PI) * Math.min(72, Math.max(8, pt.y - baseSkyY - 18));
      }

      const gx = pt.x + Math.cos(phase) * orbitRx;
      const gy = baseSkyY - i * 14 + Math.sin(phase * 2) * orbitRy * 0.55 + diveDrop;
      const vx = -Math.sin(phase) * orbitRx;
      const facing = vx >= 0 ? 1 : -1;
      const bank = clamp(Math.cos(phase) * 0.24 + (diveDrop > 8 ? 0.18 : 0), -0.35, 0.35);
      const wingFlap = diveDrop > 14 ? -0.55 : Math.sin(this.time * (7.2 + i * 1.1) + i * 1.8);
      const scale = 0.86 + (i === 1 ? 0.22 : i * 0.06);

      ctx.save();
      ctx.translate(Math.round(gx), Math.round(gy));
      ctx.scale(facing * scale, scale);
      ctx.rotate(bank);

      const lift = Math.round(wingFlap * 4.5);

      // Left / far wing
      ctx.fillStyle = bodyColor;
      ctx.fillRect(-10, -2 - lift, 7, 2);
      ctx.fillRect(-5, -1 - Math.round(lift * 0.5), 5, 2);
      ctx.fillStyle = wingTipColor;
      ctx.fillRect(-13, -3 - lift, 4, 2);

      // Sleek gull torso & tail
      ctx.fillStyle = bodyColor;
      ctx.fillRect(-4, -1, 9, 3);
      ctx.fillStyle = wingTipColor;
      ctx.fillRect(-7, 0, 3, 2);

      // Right / near swept wing
      ctx.fillStyle = bodyColor;
      ctx.fillRect(0, -2 - Math.round(lift * 0.8), 6, 2);
      ctx.fillRect(4, -3 - lift, 5, 2);
      ctx.fillStyle = wingTipColor;
      ctx.fillRect(8, -3 - lift, 3, 2);

      // Head & tiny ochre beak
      ctx.fillStyle = bodyColor;
      ctx.fillRect(4, -2, 3, 3);
      ctx.fillStyle = beakColor;
      ctx.fillRect(7, -1, 3, 1);

      ctx.restore();
    }
    ctx.restore();
  }

  // ===== LAYER 1: Underwater Organic Fish Shadows =====

  private drawLayer1UnderwaterShadows(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect
  ): void {
    const pal = SEA_WATER_PALETTES[snap.seaId];
    const hY = this.getHorizonY(snap.seaId, bg);
    const isGoldChum = snap.activeChum?.id === 'goldfoil';
    const isFluorChum = snap.activeChum?.id === 'fluorescent' || snap.activeChum?.id === 'star_kelp';

    // Subtle submerged chum cloud tint under the surface
    if (snap.activeChum) {
      const chumCfg = CHUM_MAP[snap.activeChum.id];
      const pt = this.mapWaterPoint(0.5, 0.55);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const cloud = ctx.createRadialGradient(pt.x, pt.y, 6, pt.x, pt.y, 115);
      cloud.addColorStop(0, `${chumCfg.particleColor}24`);
      cloud.addColorStop(0.65, `${chumCfg.particleColor}0e`);
      cloud.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cloud;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, 125, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Ambient submerged swimming fish shadows
    const sonarWave = this.sonarPingActive ? this.getSonarWaveMetrics(snap.seaId, bg) : null;
    for (const sh of this.shadows) {
      const sx = sh.u * this.width;
      const deckY = this.getDeckArcY(sx, snap.seaId, bg);
      const sy = hY + (deckY - hY) * sh.depth;
      const persp = 0.44 + sh.depth * 0.72;
      const flattenY = 0.42 + sh.depth * 0.11;
      const dir = sh.vu >= 0 ? 1 : -1;
      const length = sh.baseLen * persp * (isGoldChum && sh.isGiant ? 1.28 : 1);
      const depthFade = 0.48 + sh.depth * 0.52;

      // Active sonar ping wave temporarily illuminates submerged fish shadows underneath
      const sonarIllum = sonarWave ? this.evalSonarShadowIllumination(sx, sy, sonarWave) : 0;
      const isRareGiantGlow = sonarIllum > 0.02 && sh.isGiant && this.sonarPingHasRare;

      let submergedGlow: string | null =
        isGoldChum && sh.isGiant
          ? 'rgba(255, 206, 78, 0.16)'
          : isFluorChum
            ? 'rgba(72, 245, 255, 0.14)'
            : null;

      if (isRareGiantGlow) {
        const shimmer = 0.5 + 0.5 * Math.sin(this.time * 10.5 + sh.phase);
        const auraR = length * 0.85;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const aura = ctx.createRadialGradient(sx, sy, 4, sx, sy, auraR);
        aura.addColorStop(
          0,
          `rgba(255, 228, 128, ${(sonarIllum * (0.3 + shimmer * 0.22)).toFixed(3)})`
        );
        aura.addColorStop(
          0.52,
          `rgba(76, 244, 198, ${(sonarIllum * (0.24 + (1 - shimmer) * 0.14)).toFixed(3)})`
        );
        aura.addColorStop(1, 'rgba(42, 214, 178, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.ellipse(sx, sy, auraR, auraR * flattenY * 1.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        submergedGlow =
          shimmer > 0.46
            ? `rgba(255, 224, 118, ${(0.24 + sonarIllum * 0.42).toFixed(3)})`
            : `rgba(88, 252, 210, ${(0.22 + sonarIllum * 0.38).toFixed(3)})`;
      } else if (sonarIllum > 0.02) {
        submergedGlow = `rgba(74, 244, 204, ${(0.16 + sonarIllum * 0.34).toFixed(3)})`;
      }

      this.drawOrganicFishShadow(ctx, {
        x: sx,
        y: sy,
        length,
        flattenY,
        dir,
        swimPhase: this.time * (4.2 + (1 - sh.depth) * 1.4) + sh.phase,
        tailAmp: 0.22,
        multiplyColor: pal.shadowMultiply,
        softColor: pal.shadowSoft,
        alphaScale: clamp(depthFade + sonarIllum * 0.34, 0.2, 1),
        submergedGlow
      });
    }

    // Active Fighting Fish submerged shadow (hidden while fish is airborne breaching)
    if (snap.phase === 'fighting' && snap.fight) {
      const f = snap.fight;
      const isAirborne = f.jumpTimer > 0 || f.furyBurstTimer > 0 || f.stance === 'breach';
      const pt = this.mapWaterPoint(f.fishX, f.fishY);

      // Deep dark vortex pit under dive stance
      if (f.stance === 'dive') {
        ctx.save();
        const pitRx = 34 * (0.7 + pt.depth * 0.42);
        const pitGrad = ctx.createRadialGradient(pt.x, pt.y + 4, 4, pt.x, pt.y + 4, pitRx);
        pitGrad.addColorStop(0, 'rgba(3, 14, 26, 0.62)');
        pitGrad.addColorStop(0.6, 'rgba(6, 26, 44, 0.28)');
        pitGrad.addColorStop(1, 'rgba(6, 26, 44, 0)');
        ctx.fillStyle = pitGrad;
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y + 4, pitRx, pitRx * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!isAirborne) {
        const dir = Math.cos(f.fishPullPhase * 0.85) >= 0 ? 1 : -1;
        const fishLen = (72 + Math.min(48, f.species.fightPower * 12)) * (0.68 + pt.depth * 0.52);
        const diveSink = f.stance === 'dive' ? 16 : 8;
        const speedMult = f.stance === 'sprint' ? 19.5 : f.stance === 'exhausted' ? 5.2 : 13.5;

        this.drawOrganicFishShadow(ctx, {
          x: pt.x,
          y: pt.y + diveSink,
          length: fishLen * (f.stance === 'dive' ? 0.86 : 1),
          flattenY: f.stance === 'dive' ? 0.42 : 0.48,
          dir,
          swimPhase: this.time * speedMult,
          tailAmp: f.stance === 'sprint' ? 0.52 : f.stance === 'exhausted' ? 0.16 : 0.4,
          multiplyColor: 'rgba(4, 24, 42, 0.46)',
          softColor: 'rgba(8, 42, 68, 0.22)',
          alphaScale: f.stance === 'dive' ? 0.72 : 0.92,
          submergedGlow: `${RARITIES[f.rarity].color}22`
        });
      }
    }
  }

  private drawOrganicFishShadow(
    ctx: CanvasRenderingContext2D,
    opt: {
      x: number;
      y: number;
      length: number;
      flattenY: number;
      dir: number;
      swimPhase: number;
      tailAmp: number;
      multiplyColor: string;
      softColor: string;
      alphaScale: number;
      submergedGlow: string | null;
    }
  ): void {
    const L = opt.length;
    const W = L * 0.25;
    const wag1 = Math.sin(opt.swimPhase) * W * opt.tailAmp;
    const wag2 = Math.sin(opt.swimPhase - 1.2) * W * (opt.tailAmp * 1.9);

    const traceBody = (scalePad: number) => {
      const sL = L * scalePad;
      const sW = W * scalePad;
      ctx.beginPath();
      ctx.moveTo(sL * 0.5, 0);
      ctx.bezierCurveTo(
        sL * 0.34,
        -sW * 0.95,
        -sL * 0.04,
        -sW * 0.88 + wag1 * 0.45,
        -sL * 0.34,
        -sW * 0.22 + wag1
      );
      ctx.quadraticCurveTo(
        -sL * 0.48,
        -sW * 0.78 + wag2,
        -sL * 0.62,
        -sW * 0.85 + wag2
      );
      ctx.quadraticCurveTo(
        -sL * 0.48,
        wag2 * 0.85,
        -sL * 0.62,
        sW * 0.85 + wag2
      );
      ctx.quadraticCurveTo(
        -sL * 0.48,
        sW * 0.78 + wag2,
        -sL * 0.34,
        sW * 0.22 + wag1
      );
      ctx.bezierCurveTo(
        -sL * 0.04,
        sW * 0.82 + wag1 * 0.45,
        sL * 0.34,
        sW * 0.9,
        sL * 0.5,
        0
      );
      ctx.closePath();

      ctx.moveTo(sL * 0.14, -sW * 0.58);
      ctx.quadraticCurveTo(sL * 0.02, -sW * 1.48, -sL * 0.14, -sW * 1.15);
      ctx.quadraticCurveTo(-sL * 0.02, -sW * 0.72, sL * 0.04, -sW * 0.62);
      ctx.closePath();

      ctx.moveTo(sL * 0.14, sW * 0.58);
      ctx.quadraticCurveTo(sL * 0.02, sW * 1.48, -sL * 0.14, sW * 1.15);
      ctx.quadraticCurveTo(-sL * 0.02, sW * 0.72, sL * 0.04, sW * 0.62);
      ctx.closePath();
    };

    ctx.save();
    ctx.translate(Math.round(opt.x), Math.round(opt.y));
    ctx.scale(opt.dir, opt.flattenY);
    ctx.globalAlpha = clamp(opt.alphaScale * 0.72, 0.12, 0.75);
    ctx.filter = 'blur(2.5px)';
    ctx.globalCompositeOperation = 'multiply';

    ctx.fillStyle = opt.softColor;
    traceBody(1.22);
    ctx.fill();

    ctx.fillStyle = opt.multiplyColor;
    traceBody(0.98);
    ctx.fill();

    if (opt.submergedGlow) {
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = opt.submergedGlow;
      traceBody(0.84);
      ctx.fill();
    }
    ctx.filter = 'none';
    ctx.restore();
  }

  // ===== LAYER 2: Water Surface Lighting, Attract Lamp, Shimmers, Frenzy & Ripples =====

  private drawLayer2SurfaceOpticsAndRipples(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect,
    tideSwellMult: number
  ): void {
    const pal = SEA_WATER_PALETTES[snap.seaId];
    const hY = this.getHorizonY(snap.seaId, bg);

    // 1. Time-of-Day water reflection tint & sun/moon shimmer column
    this.drawTimeOfDayWaterGrading(ctx, snap.seaId, snap.timeOfDay, bg);

    // 2. Ship Attract Fishing Lamp Cone & Bow Lantern Reflections on Near Water
    this.drawDeckLampAndWaterLanterns(ctx, snap, bg);

    // 3. Dynamic wave highlights, glints & sea-foam streaks drawn OVER Layer 1 fish shadows
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const shimmerSpeedBoost = tideSwellMult;
    const isNightDim = snap.timeOfDay === 'night' && !pal.isNaturallyDark ? 0.65 : 1.0;

    for (let idx = 0; idx < this.shimmers.length; idx++) {
      const sh = this.shimmers[idx];
      const sx = (((sh.u + this.time * sh.speed * shimmerSpeedBoost) % 1.12) - 0.06) * this.width;
      const dY = this.getDeckArcY(sx, snap.seaId, bg);
      const sy = hY + (dY - hY) * sh.depth;
      const pulse = Math.sin(this.time * 2.8 + sh.phase) * 0.5 + 0.5;
      const h = sh.depth > 0.55 ? 3 : 2;

      if (sh.kind === 'glint') {
        const useAlt = Boolean(pal.glintAltColor) && idx % 2 === 1;
        ctx.fillStyle =
          snap.timeOfDay === 'dusk' && !pal.isNaturallyDark
            ? '#f8c37c'
            : useAlt
              ? pal.glintAltColor!
              : pal.glintColor;
        ctx.globalAlpha = (0.08 + pulse * 0.24) * isNightDim;
        ctx.fillRect(Math.round(sx), Math.round(sy), Math.round(sh.len * 0.55), h);
        if (pulse > 0.72) {
          ctx.globalAlpha = 0.4 * isNightDim;
          ctx.fillRect(Math.round(sx + sh.len * 0.22), Math.round(sy - 1), 3, 3);
        }
      } else if (sh.kind === 'foam') {
        ctx.fillStyle = pal.foamColor;
        ctx.globalAlpha = (0.09 + pulse * 0.14) * isNightDim;
        ctx.fillRect(Math.round(sx), Math.round(sy), Math.round(sh.len * 0.85), h);
      } else {
        ctx.fillStyle = SEA_MAP[snap.seaId].highlightColor;
        ctx.globalAlpha = (0.06 + pulse * 0.11) * isNightDim;
        ctx.fillRect(Math.round(sx), Math.round(sy), Math.round(sh.len), h);
      }
    }
    ctx.restore();

    // 4. Chum rising surface bubbles
    if (snap.activeChum) {
      const chumCfg = CHUM_MAP[snap.activeChum.id];
      const pt = this.mapWaterPoint(0.5, 0.55);
      for (let i = 0; i < 10; i++) {
        const bx = pt.x + Math.sin(this.time * 1.5 + i * 1.9) * 76;
        const by = pt.y + Math.cos(this.time * 2.0 + i * 1.3) * 16 - ((this.time * 18 + i * 9) % 16);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.68)' : `${chumCfg.particleColor}bb`;
        ctx.fillRect(Math.round(bx), Math.round(by), 3, 3);
      }
    }

    // 5. Feeding Frenzy churning white-foam ring on the water surface
    if (snap.frenzySpot && snap.frenzySpot.active && snap.frenzySpot.seaId === snap.seaId) {
      this.drawFrenzySurfaceRing(ctx, snap.frenzySpot, pal.foamColor);
    }

    // 6. Floating Bottle concentric surface water ring
    if (snap.floatingBottle && snap.floatingBottle.active) {
      const bPt = this.mapWaterPoint(snap.floatingBottle.x, snap.floatingBottle.y);
      const ringPhase = (this.time * 0.72 + snap.floatingBottle.bobPhase) % 1;
      const r1 = 10 + ringPhase * 22;
      const r2 = 10 + ((ringPhase + 0.5) % 1) * 22;
      ctx.save();
      ctx.strokeStyle = 'rgba(214, 248, 240, 0.62)';
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = (1 - ringPhase) * 0.55;
      ctx.beginPath();
      ctx.ellipse(bPt.x, bPt.y + 4, r1, r1 * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = (1 - ((ringPhase + 0.5) % 1)) * 0.55;
      ctx.beginPath();
      ctx.ellipse(bPt.x, bPt.y + 4, r2, r2 * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6b. Active Ocean Sonar Ping Wave & Echoing Depth-Ring Pulses
    if (this.sonarPingActive) {
      this.drawActiveSonarPingWave(ctx, snap, bg);
    }

    // 7. Target golden cast ring
    if (snap.phase === 'idle' || snap.phase === 'charging' || snap.phase === 'casting') {
      this.drawTargetRing(ctx, snap);
    }

    // 8. Perspective-flattened concentric water ripples
    for (const r of this.ripples) {
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = r.alpha * 0.78;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 9. Stance-reactive fighting water surface effects & Boss stagger break ring
    if (snap.phase === 'fighting' && snap.fight) {
      this.drawFightStanceWaterCues(ctx, snap.fight, pal.foamColor);
      if (
        Boolean(snap.fight.bossId || snap.isBossFight) &&
        (snap.fight.staggerTimer ?? 0) > 0
      ) {
        this.drawBossStaggerBreakRing(ctx, snap.fight);
      }
    }
  }

  private getSonarWaveMetrics(seaId: SeaId, bg: BgRect) {
    const hY = this.getHorizonY(seaId, bg);
    const bowX = this.width * 0.5;
    const bowY = this.getDeckArcY(bowX, seaId, bg) + 6;
    const waterBandH = Math.max(120, bowY - hY);
    const p = clamp(this.sonarPingElapsed / SONAR_PING_DURATION, 0, 1);
    const ease = 1 - Math.pow(1 - p, 1.55);
    const maxRx = Math.max(this.width * 0.76, waterBandH * 2.2);
    const maxRy = waterBandH * 1.22;
    const rx = 26 + ease * maxRx;
    const ry = 12 + ease * maxRy;
    return { hY, bowX, bowY, waterBandH, p, ease, rx, ry, maxRx, maxRy };
  }

  private evalSonarShadowIllumination(
    sx: number,
    sy: number,
    wave: { bowX: number; bowY: number; p: number; rx: number; ry: number }
  ): number {
    const normDist = Math.hypot(
      (sx - wave.bowX) / Math.max(1, wave.rx),
      (sy - wave.bowY) / Math.max(1, wave.ry)
    );
    if (normDist > 1.06) return 0;
    const hitProgress = clamp((1.06 - normDist) / 0.16, 0, 1);
    const tailFade = clamp((1 - wave.p) / 0.42, 0, 1);
    const crestBoost = Math.exp(-Math.pow((normDist - 0.94) / 0.2, 2));
    return hitProgress * tailFade * (0.52 + 0.48 * crestBoost);
  }

  private drawActiveSonarPingWave(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect
  ): void {
    const wave = this.getSonarWaveMetrics(snap.seaId, bg);
    const flashScale = snap.reduceFlash ? 0.68 : 1.0;
    const fade =
      clamp(wave.p / 0.07, 0, 1) * clamp((1 - wave.p) / 0.38, 0, 1) * flashScale;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // 1. Primary sweeping translucent emerald-teal sonar ring wave from boat bow
    if (fade > 0.005) {
      // Wide soft emerald-teal trailing wake band
      ctx.strokeStyle = `rgba(42, 224, 186, ${(0.18 * fade).toFixed(3)})`;
      ctx.lineWidth = 20 * (1 - wave.p * 0.35);
      ctx.beginPath();
      ctx.ellipse(wave.bowX, wave.bowY, wave.rx, wave.ry, 0, Math.PI, Math.PI * 2);
      ctx.stroke();

      // Medium bright turquoise acoustic band
      ctx.strokeStyle = `rgba(88, 246, 212, ${(0.38 * fade).toFixed(3)})`;
      ctx.lineWidth = 6.5 * (1 - wave.p * 0.25);
      ctx.beginPath();
      ctx.ellipse(wave.bowX, wave.bowY, wave.rx, wave.ry, 0, Math.PI, Math.PI * 2);
      ctx.stroke();

      // Crisp luminous leading wave crest
      ctx.strokeStyle = this.sonarPingHasRare
        ? `rgba(248, 232, 152, ${(0.74 * fade).toFixed(3)})`
        : `rgba(176, 255, 236, ${(0.76 * fade).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(wave.bowX, wave.bowY, wave.rx + 1.5, wave.ry + 1, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Faint echoing depth-ring pulses trailing across the water surface
    const echoOffsets = [0.16, 0.34];
    for (let idx = 0; idx < echoOffsets.length; idx++) {
      const ep = wave.p - echoOffsets[idx];
      if (ep <= 0 || ep >= 0.96) continue;
      const eEase = 1 - Math.pow(1 - ep, 1.55);
      const erx = 24 + eEase * wave.maxRx;
      const ery = 10 + eEase * wave.maxRy;
      const eFade =
        clamp(ep / 0.08, 0, 1) *
        clamp((0.96 - ep) / 0.45, 0, 1) *
        (idx === 0 ? 0.44 : 0.28) *
        flashScale;

      ctx.strokeStyle =
        this.sonarPingHasRare && idx === 0
          ? `rgba(245, 220, 128, ${eFade.toFixed(3)})`
          : `rgba(92, 240, 206, ${eFade.toFixed(3)})`;
      ctx.lineWidth = idx === 0 ? 1.8 : 1.3;
      ctx.setLineDash(idx === 0 ? [10, 7] : [6, 9]);
      ctx.lineDashOffset = -this.time * (22 + idx * 10);
      ctx.beginPath();
      ctx.ellipse(wave.bowX, wave.bowY, erx, ery, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 3. Echoing water-surface rings right above illuminated submerged fish shadows
    for (const sh of this.shadows) {
      const sx = sh.u * this.width;
      const deckY = this.getDeckArcY(sx, snap.seaId, bg);
      const sy = wave.hY + (deckY - wave.hY) * sh.depth;
      const illum = this.evalSonarShadowIllumination(sx, sy, wave);
      if (illum < 0.14) continue;

      const persp = 0.55 + sh.depth * 0.65;
      const pulse = (this.time * 1.45 + sh.phase) % 1;
      const ringRx = (12 + pulse * (sh.isGiant ? 34 : 22)) * persp;
      const ringRy = ringRx * 0.34;
      const isRareGiant = sh.isGiant && this.sonarPingHasRare;

      ctx.strokeStyle = isRareGiant
        ? `rgba(255, 226, 126, ${(illum * (1 - pulse * 0.68) * 0.85 * flashScale).toFixed(3)})`
        : `rgba(104, 248, 214, ${(illum * (1 - pulse * 0.72) * 0.56 * flashScale).toFixed(3)})`;
      ctx.lineWidth = isRareGiant ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.ellipse(sx, sy, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (isRareGiant) {
        const innerRx = (10 + ((pulse + 0.45) % 1) * 28) * persp;
        ctx.strokeStyle = `rgba(92, 250, 212, ${(illum * 0.65 * flashScale).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(sx, sy, innerRx, innerRx * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawBossStaggerBreakRing(ctx: CanvasRenderingContext2D, f: ActiveFishFight): void {
    const pt = this.mapWaterPoint(f.fishX, f.fishY);
    const persp = 0.74 + pt.depth * 0.44;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 10);
    const rx = (48 + pulse * 5) * persp;
    const ry = rx * 0.35;

    ctx.save();

    // Warm glowing antique-gold break aura on water surface
    ctx.globalCompositeOperation = 'screen';
    const aura = ctx.createRadialGradient(pt.x, pt.y, 4, pt.x, pt.y, rx * 1.32);
    aura.addColorStop(0, 'rgba(255, 234, 152, 0.34)');
    aura.addColorStop(0.58, 'rgba(224, 174, 72, 0.16)');
    aura.addColorStop(1, 'rgba(224, 174, 72, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, rx * 1.32, ry * 1.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // Crisp solid antique-gold inner break ring
    ctx.shadowColor = '#ffe484';
    ctx.shadowBlur = 11;
    ctx.strokeStyle = '#f5d272';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating segmented outer antique-gold halo ring
    ctx.strokeStyle = '#fff2be';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -this.time * 38;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, rx * 1.18, ry * 1.18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4 cardinal antique-gold break notch ticks
    ctx.fillStyle = '#fff3c4';
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const tx = pt.x + Math.cos(a) * rx * 1.18;
      const ty = pt.y + Math.sin(a) * ry * 1.18;
      ctx.fillRect(Math.round(tx - 2.5), Math.round(ty - 2.5), 5, 5);
    }

    ctx.restore();
  }

  private drawTimeOfDayWaterGrading(
    ctx: CanvasRenderingContext2D,
    seaId: SeaId,
    timeOfDay: TimeOfDay,
    bg: BgRect
  ): void {
    const pal = SEA_WATER_PALETTES[seaId];
    const hY = this.getHorizonY(seaId, bg);
    const darkScale = pal.isNaturallyDark ? 0.4 : 1.0;

    ctx.save();
    if (timeOfDay === 'dawn') {
      const grad = ctx.createLinearGradient(0, hY, 0, this.height);
      grad.addColorStop(0, `rgba(246, 178, 134, ${(0.18 * darkScale).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(232, 162, 132, ${(0.07 * darkScale).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, hY, this.width, this.height - hY);
    } else if (timeOfDay === 'dusk') {
      const grad = ctx.createLinearGradient(0, hY, 0, this.height);
      grad.addColorStop(0, `rgba(232, 118, 66, ${(0.22 * darkScale).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(148, 62, 54, ${(0.12 * darkScale).toFixed(3)})`);
      grad.addColorStop(1, `rgba(24, 18, 42, ${(0.16 * darkScale).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, hY, this.width, this.height - hY);

      // Rippling terracotta-gold sunset reflection path across the waves
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 11; i++) {
        const d = 0.04 + (i / 11) * 0.72;
        const ry = hY + (this.height * 0.76 - hY) * d;
        const rw = (36 + d * 130) * (0.85 + 0.15 * Math.sin(this.time * 2.4 + i));
        const rx = this.width * 0.5 + Math.sin(this.time * 1.9 + i * 1.4) * (10 + d * 14);
        ctx.fillStyle = `rgba(255, 188, 108, ${((0.2 - d * 0.14) * darkScale).toFixed(3)})`;
        ctx.fillRect(Math.round(rx - rw * 0.5), Math.round(ry), Math.round(rw), d > 0.4 ? 3 : 2);
      }
    } else if (timeOfDay === 'night') {
      const veilAlpha = pal.isNaturallyDark ? 0.1 : 0.42;
      ctx.fillStyle = `rgba(6, 15, 38, ${veilAlpha})`;
      ctx.fillRect(0, hY, this.width, this.height - hY);

      if (!pal.isNaturallyDark) {
        // Soft silvery moonlight shimmer path
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 9; i++) {
          const d = 0.06 + (i / 9) * 0.68;
          const ry = hY + (this.height * 0.76 - hY) * d;
          const rw = (22 + d * 78) * (0.8 + 0.2 * Math.sin(this.time * 2.1 + i * 1.7));
          const rx = this.width * 0.52 + Math.sin(this.time * 1.6 + i * 1.2) * 10;
          ctx.fillStyle = `rgba(176, 214, 248, ${(0.15 - d * 0.1).toFixed(3)})`;
          ctx.fillRect(Math.round(rx - rw * 0.5), Math.round(ry), Math.round(rw), 2);
        }
      }
    }
    ctx.restore();
  }

  private drawDeckLampAndWaterLanterns(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect
  ): void {
    const pal = SEA_WATER_PALETTES[snap.seaId];
    const isNightOrDark = snap.timeOfDay === 'night' || pal.isNaturallyDark;
    const isDusk = snap.timeOfDay === 'dusk';

    // 1. Warm bow lantern water reflections at dusk/night or dark seas
    if (isNightOrDark || isDusk || pal.hasDeckLantern) {
      const flicker = 0.92 + Math.sin(this.time * 5.2) * 0.05 + Math.sin(this.time * 11.7) * 0.03;
      const strength = (isNightOrDark ? 0.22 : isDusk ? 0.16 : 0.1) * flicker;
      const leftX = this.width * 0.18;
      const rightX = this.width * 0.82;
      const leftY = this.getDeckArcY(leftX, snap.seaId, bg) - 8;
      const rightY = this.getDeckArcY(rightX, snap.seaId, bg) - 8;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const lx of [leftX, rightX]) {
        const ly = lx === leftX ? leftY : rightY;
        const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, 125);
        grad.addColorStop(0, `rgba(255, 198, 102, ${strength.toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(235, 148, 68, ${(strength * 0.42).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 128, 44, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Ship Attract Fishing Lamp (deckLampLevel 1..5): warm-turquoise translucent light cone on near water
    if (snap.deckLampLevel > 0) {
      const levelNorm = clamp(snap.deckLampLevel / 5, 0.2, 1.0);
      const envMult = isNightOrDark ? 1.0 : isDusk ? 0.82 : 0.34;
      const hY = this.getHorizonY(snap.seaId, bg);
      const bowX = this.width * 0.5;
      const bowY = this.getDeckArcY(bowX, snap.seaId, bg) + 6;
      const reachY = bowY - (bowY - hY) * (0.48 + levelNorm * 0.28);
      const halfSpread = this.width * (0.17 + levelNorm * 0.13);
      const breath = 0.94 + Math.sin(this.time * 2.2) * 0.06;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Outer warm-turquoise cone
      const coneGrad = ctx.createLinearGradient(bowX, bowY, bowX, reachY);
      coneGrad.addColorStop(0, `rgba(246, 224, 152, ${(0.24 * levelNorm * envMult * breath).toFixed(3)})`);
      coneGrad.addColorStop(0.38, `rgba(78, 224, 212, ${(0.2 * levelNorm * envMult * breath).toFixed(3)})`);
      coneGrad.addColorStop(1, 'rgba(54, 196, 196, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(bowX - 24, bowY);
      ctx.lineTo(bowX + 24, bowY);
      ctx.lineTo(bowX + halfSpread, reachY);
      ctx.lineTo(bowX - halfSpread, reachY);
      ctx.closePath();
      ctx.fill();

      // Soft oval luminous pool on near water surface
      const poolY = bowY - (bowY - reachY) * 0.42;
      const poolRx = halfSpread * 0.72;
      const poolRy = (bowY - reachY) * 0.36;
      const poolGrad = ctx.createRadialGradient(bowX, poolY, 8, bowX, poolY, poolRx);
      poolGrad.addColorStop(0, `rgba(116, 240, 228, ${(0.18 * levelNorm * envMult).toFixed(3)})`);
      poolGrad.addColorStop(0.6, `rgba(240, 212, 134, ${(0.08 * levelNorm * envMult).toFixed(3)})`);
      poolGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = poolGrad;
      ctx.beginPath();
      ctx.ellipse(bowX, poolY, poolRx, poolRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny phototactic plankton specks glimmering inside the lamp cone
      const speckCount = 6 + snap.deckLampLevel * 2;
      for (let i = 0; i < speckCount; i++) {
        const u = ((i * 0.37 + Math.sin(this.time * 0.9 + i) * 0.08) % 1) * 2 - 1;
        const v = 0.14 + ((i * 0.29 + this.time * 0.04) % 0.74);
        const sx = bowX + u * halfSpread * (0.28 + v * 0.56);
        const sy = bowY - (bowY - reachY) * v;
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * 4.2 + i * 2.1));
        ctx.fillStyle = i % 3 === 0 ? '#f8e6a8' : '#7ef4e8';
        ctx.globalAlpha = tw * 0.42 * envMult;
        ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      }

      ctx.restore();
    }
  }

  private drawFrenzySurfaceRing(
    ctx: CanvasRenderingContext2D,
    frenzy: FrenzySpot,
    foamColor: string
  ): void {
    const pt = this.mapWaterPoint(frenzy.x, frenzy.y);
    const persp = 0.68 + pt.depth * 0.46;
    const pulse = 1 + Math.sin(this.time * 5.2) * 0.06;
    const rx = 50 * persp * pulse;
    const ry = rx * 0.34;

    ctx.save();
    // Bright agitated turquoise-white water patch
    const churn = ctx.createRadialGradient(pt.x, pt.y, 4, pt.x, pt.y, rx * 1.12);
    churn.addColorStop(0, 'rgba(220, 252, 255, 0.3)');
    churn.addColorStop(0.55, 'rgba(104, 218, 224, 0.18)');
    churn.addColorStop(1, 'rgba(104, 218, 224, 0)');
    ctx.fillStyle = churn;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, rx * 1.12, ry * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer rotating dashed white-foam ring
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -this.time * 24;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner counter-rotating foam ring
    ctx.strokeStyle = foamColor;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 7]);
    ctx.lineDashOffset = this.time * 18;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, rx * 0.64, ry * 0.64, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Lively bubbling foam flecks around the churning surface
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + this.time * 1.4;
      const rad = 0.35 + ((i * 29) % 10) * 0.065;
      const fx = pt.x + Math.cos(ang) * rx * rad;
      const fy = pt.y + Math.sin(ang) * ry * rad;
      const pop = Math.sin(this.time * 12 + i * 1.9);
      if (pop > -0.2) {
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : foamColor;
        ctx.globalAlpha = 0.55 + pop * 0.35;
        const sz = i % 3 === 0 ? 4 : 3;
        ctx.fillRect(Math.round(fx - sz / 2), Math.round(fy - sz / 2), sz, sz);
      }
    }
    ctx.restore();
  }

  private drawFightStanceWaterCues(
    ctx: CanvasRenderingContext2D,
    f: ActiveFishFight,
    foamColor: string
  ): void {
    const pt = this.mapWaterPoint(f.fishX, f.fishY);
    const persp = 0.68 + pt.depth * 0.42;

    if (f.stance === 'sprint') {
      // Fierce directional white water streaks & cutting wake behind dashing fish
      const moveDir = Math.cos(f.fishPullPhase * 0.85) >= 0 ? 1 : -1;
      const trailDir = -moveDir;
      ctx.save();
      for (let i = 0; i < 7; i++) {
        const spreadY = (i - 3) * 4.5 * persp;
        const len = (36 + (i % 3) * 22) * persp;
        const drift = ((this.time * 130 + i * 23) % 44) * trailDir;
        const sx = pt.x + trailDir * (8 + (i % 2) * 10) + drift * 0.45;
        const sy = pt.y + spreadY;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.84)' : 'rgba(186, 240, 252, 0.62)';
        ctx.lineWidth = i === 3 ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + trailDir * len, sy + spreadY * 0.45);
        ctx.stroke();
      }
      ctx.restore();
    } else if (f.stance === 'dive') {
      // Dark spiraling bubbling vortex pulling downward
      const rx = 32 * persp;
      const ry = rx * 0.36;
      ctx.save();
      ctx.strokeStyle = 'rgba(138, 224, 242, 0.68)';
      ctx.lineWidth = 2.2;
      for (let arm = 0; arm < 3; arm++) {
        const baseAng = this.time * 5.6 + (arm * Math.PI * 2) / 3;
        ctx.beginPath();
        for (let s = 0; s <= 12; s++) {
          const t = s / 12;
          const a = baseAng + t * 2.1;
          const rScale = 0.2 + t * 0.95;
          const vx = pt.x + Math.cos(a) * rx * rScale;
          const vy = pt.y + Math.sin(a) * ry * rScale;
          if (s === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }
      // Rising air bubbles popping out of the deep dive vortex
      for (let b = 0; b < 8; b++) {
        const cycle = (this.time * 1.9 + b * 0.37) % 1;
        const bx = pt.x + Math.sin(b * 2.3 + this.time * 3) * rx * 0.55;
        const by = pt.y + 4 - cycle * 14;
        ctx.fillStyle = b % 2 === 0 ? 'rgba(255, 255, 255, 0.78)' : 'rgba(134, 232, 248, 0.7)';
        ctx.globalAlpha = 1 - cycle;
        ctx.fillRect(Math.round(bx), Math.round(by), 3, 3);
      }
      ctx.restore();
    } else if (f.stance === 'exhausted') {
      // Calm slow glistening fatigue ripples
      const rx = (26 + Math.sin(this.time * 4.5) * 4) * persp;
      ctx.save();
      ctx.strokeStyle = 'rgba(154, 236, 178, 0.52)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, rx, rx * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      // Steady or Breach surface churn vortex
      const rx = (28 + Math.sin(this.time * 16) * 5) * persp;
      const ry = rx * 0.34;
      ctx.save();
      ctx.strokeStyle =
        f.furyBurstTimer > 0
          ? 'rgba(255, 224, 112, 0.76)'
          : f.stance === 'breach'
            ? 'rgba(255, 248, 220, 0.78)'
            : foamColor;
      ctx.globalAlpha = f.stance === 'breach' ? 0.78 : 0.52;
      ctx.lineWidth = f.stance === 'breach' ? 2.6 : 2;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawTargetRing(ctx: CanvasRenderingContext2D, snap: CanvasRenderSnapshot): void {
    const pt = this.mapWaterPoint(snap.targetRingX, snap.targetRingY);
    const pulse = 1 + Math.sin(this.time * 4.2) * 0.07;
    const persp = 0.65 + pt.depth * 0.5;
    const rx = 42 * pulse * persp;
    const ry = rx * 0.34;

    ctx.save();
    ctx.strokeStyle =
      snap.style === 'float' ? '#e8c264' : snap.style === 'lure' ? '#66dce8' : '#c69ae8';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle =
      snap.style === 'float' ? 'rgba(232, 194, 100, 0.16)' : 'rgba(102, 220, 232, 0.14)';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, rx * 0.56, ry * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    const minPillY = this.getHorizonY(snap.seaId, this.lastBgRect) + 15;
    const nearFrenzy =
      Boolean(snap.frenzySpot && snap.frenzySpot.active && snap.frenzySpot.seaId === snap.seaId) &&
      Math.hypot(snap.targetRingX - snap.frenzySpot!.x, snap.targetRingY - snap.frenzySpot!.y) < 0.14;
    if (snap.phase === 'charging') {
      const castNormY = 0.68 - snap.chargeRatio * 0.24;
      const castPt = this.mapWaterPoint(snap.targetRingX, castNormY);
      const inTarget = Math.abs(castNormY - snap.targetRingY) < TARGET_RING_HIT_WINDOW;
      const inFrenzy = Boolean(
        snap.frenzySpot &&
          snap.frenzySpot.active &&
          snap.frenzySpot.seaId === snap.seaId &&
          Math.hypot(snap.targetRingX - snap.frenzySpot.x, castNormY - snap.frenzySpot.y) <
            FRENZY_SPOT_HIT_DIST
      );
      const inSweet = inTarget || inFrenzy;
      ctx.fillStyle = inSweet ? 'rgba(255, 228, 132, 0.35)' : 'rgba(243, 234, 216, 0.28)';
      ctx.beginPath();
      ctx.ellipse(castPt.x, castPt.y, inSweet ? 14 : 9, inSweet ? 4.8 : 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      this.drawCanvasPill(
        ctx,
        inFrenzy && !inTarget ? '鱼潮精准落点' : inSweet ? '完美落点' : '蓄力松手抛竿',
        pt.x,
        Math.max(minPillY, pt.y - 24),
        inSweet ? '#ffe484' : '#f5dfa2',
        12,
        12,
        5,
        inSweet ? 'rgba(255, 228, 132, 0.84)' : undefined
      );
    } else if (!nearFrenzy) {
      const label =
        snap.style === 'float'
          ? '金圈落点 · 稀有加成'
          : snap.style === 'lure'
            ? '掠食鱼影活跃区'
            : '深海沉底寻宝点';
      const color =
        snap.style === 'float' ? '#f3dfa2' : snap.style === 'lure' ? '#a6eef5' : '#e0c6f7';
      this.drawCanvasPill(ctx, label, pt.x - 10, Math.max(minPillY, pt.y - 24), color, 12);
    }
    ctx.restore();
  }

  /**
   * Refined warm oiled-teak & antique-brass maritime plaque (zero emojis).
   */
  private drawCanvasPill(
    ctx: CanvasRenderingContext2D,
    text: string,
    cx: number,
    cy: number,
    textColor: string,
    fontSize: number,
    padX = 13,
    padY = 5,
    borderOverride?: string
  ): void {
    ctx.save();
    const weight = fontSize <= 13 ? 700 : 600;
    ctx.font = `${weight} ${fontSize}px "Noto Serif SC", "Songti SC", "PingFang SC", "Microsoft YaHei", serif`;
    const metrics = ctx.measureText(text);
    const w = Math.ceil(metrics.width + padX * 2);
    const h = Math.ceil(fontSize + padY * 2 + 2);
    const x = Math.round(clamp(cx - w / 2, 12, this.width - w - 12));
    const y = Math.round(cy - h / 2);
    const r = Math.min(8, Math.floor(h * 0.32));

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();

    // Warm oiled-teak lacquer fill with crisp drop shadow for sharp readability over bright noon clouds
    ctx.save();
    ctx.shadowColor = 'rgba(5, 3, 2, 0.76)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;
    const bgGrad = ctx.createLinearGradient(x, y, x, y + h);
    bgGrad.addColorStop(0, 'rgba(26, 19, 13, 0.92)');
    bgGrad.addColorStop(0.5, 'rgba(18, 13, 9, 0.90)');
    bgGrad.addColorStop(1, 'rgba(12, 8, 6, 0.95)');
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.restore();

    // Antique-brass border
    ctx.strokeStyle = borderOverride ?? 'rgba(218, 180, 106, 0.68)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Subtle warm inner top bevel highlight
    ctx.strokeStyle = 'rgba(246, 220, 164, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + r + 1, y + 1.5);
    ctx.lineTo(x + w - r - 1, y + 1.5);
    ctx.stroke();

    // Tiny antique-brass flank studs on wide plaques
    if (w >= 104) {
      ctx.fillStyle = borderOverride ?? 'rgba(222, 186, 112, 0.74)';
      const studY = Math.round(y + h * 0.5);
      ctx.fillRect(x + 5, studY - 1, 2, 2);
      ctx.fillRect(x + w - 7, studY - 1, 2, 2);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(4, 2, 1, 0.88)';
    ctx.fillText(text, Math.round(x + w * 0.5), Math.round(y + h * 0.5 + 1.4));
    ctx.fillStyle = textColor;
    ctx.fillText(text, Math.round(x + w * 0.5), Math.round(y + h * 0.5 + 0.3));
    ctx.restore();
  }

  // ===== LAYER 3: Living Ocean Elements, Line, Bobber & Breaching Fish =====

  private drawFrenzyBaitfishAndLabel(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot
  ): void {
    const frenzy = snap.frenzySpot;
    if (!frenzy || !frenzy.active || frenzy.seaId !== snap.seaId) return;

    const pt = this.mapWaterPoint(frenzy.x, frenzy.y);
    const persp = 0.68 + pt.depth * 0.46;

    // 7 jumping tiny silver baitfish flecks arcing out of the churning foam
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const cycle = (this.time * (1.55 + (i % 3) * 0.35) + i * 0.41) % 1;
      if (cycle > 0.78) continue;
      const t = cycle / 0.78;
      const dir = i % 2 === 0 ? 1 : -1;
      const startX = pt.x + ((i - 3) * 11) * persp;
      const startY = pt.y + ((i % 3) - 1) * 4 * persp;
      const bx = startX + dir * t * 24 * persp;
      const by = startY - Math.sin(t * Math.PI) * (15 + (i % 3) * 6) * persp;
      const ang = Math.atan2(-Math.cos(t * Math.PI) * 1.1, dir);

      ctx.save();
      ctx.translate(Math.round(bx), Math.round(by));
      ctx.rotate(ang);
      ctx.fillStyle = '#e8f6ff';
      ctx.fillRect(-3, -1, 6, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -1, 3, 1);
      ctx.fillStyle = '#9ac8de';
      ctx.fillRect(-4, -2, 2, 4);
      ctx.restore();
    }
    ctx.restore();

    // Subtle warm-brass canvas plaque (avoid overlapping target cast ring label)
    let labelY = pt.y - 26 * persp;
    if (snap.phase === 'idle' || snap.phase === 'charging' || snap.phase === 'casting') {
      const ringPt = this.mapWaterPoint(snap.targetRingX, snap.targetRingY);
      if (Math.hypot(ringPt.x - pt.x, ringPt.y - pt.y) < 110) {
        labelY = pt.y + 26 * persp;
      }
    }
    this.drawCanvasPill(
      ctx,
      '鱼群炸水 · 落点加成',
      pt.x,
      labelY,
      '#f2d692',
      11.5,
      11,
      4,
      'rgba(222, 184, 102, 0.64)'
    );
  }

  private drawFloatingBottle(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect
  ): void {
    const bottle = snap.floatingBottle;
    if (!bottle || !bottle.active) return;

    const pt = this.mapWaterPoint(bottle.x, bottle.y);
    const persp = clamp(0.84 + pt.depth * 0.34, 0.82, 1.2);
    const bob = Math.sin(this.time * 2.8 + bottle.bobPhase) * 3.5;
    const tilt = Math.sin(this.time * 1.9 + bottle.bobPhase * 1.3) * 0.22 - 0.34;
    const bx = pt.x;
    const by = pt.y + bob;

    ctx.save();
    // Subtle sunlit beacon halo so players spot the drift bottle cleanly even in dim seas
    ctx.globalCompositeOperation = 'screen';
    const halo = ctx.createRadialGradient(bx, by, 3, bx, by, 26 * persp);
    halo.addColorStop(0, 'rgba(246, 232, 168, 0.24)');
    halo.addColorStop(0.55, 'rgba(98, 218, 194, 0.14)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(bx, by, 26 * persp, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Tilted sea-green glass bottle with parchment scroll & cork stopper
    ctx.save();
    ctx.translate(Math.round(bx), Math.round(by));
    ctx.rotate(tilt);
    ctx.scale(persp, persp);

    // Outer glass bottle silhouette (dark sea-green border)
    ctx.fillStyle = '#18544b';
    ctx.fillRect(-11, -6, 17, 13);
    ctx.fillRect(6, -3, 6, 7);

    // Translucent sea-green glass body fill
    ctx.fillStyle = '#2d9480';
    ctx.fillRect(-10, -5, 15, 11);
    ctx.fillRect(5, -2, 6, 5);

    // Inner bright sea-glass shimmer
    ctx.fillStyle = '#5ac9b4';
    ctx.fillRect(-9, -4, 13, 3);
    ctx.fillRect(6, -2, 4, 2);

    // Tiny rolled parchment scroll visible inside the glass!
    ctx.fillStyle = '#eed7a4';
    ctx.fillRect(-7, -2, 10, 5);
    ctx.fillStyle = '#d4b476';
    ctx.fillRect(-7, 2, 10, 1);
    // Tiny twine ribbon around the scroll
    ctx.fillStyle = '#9c5c32';
    ctx.fillRect(-2, -2, 2, 5);

    // Glass lip highlight & warm brown cork stopper
    ctx.fillStyle = '#7de2ce';
    ctx.fillRect(10, -3, 2, 7);
    ctx.fillStyle = '#b8824c';
    ctx.fillRect(12, -2, 5, 5);
    ctx.fillStyle = '#7d502a';
    ctx.fillRect(12, 1, 5, 2);

    // Specular white highlight along upper shoulder
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(-7, -4, 7, 1);
    ctx.fillRect(2, -4, 2, 1);
    ctx.restore();

    // Subtle waterline foam kiss across bottle bottom (clipped to ocean band)
    ctx.save();
    this.buildWaterClipPath(ctx, snap.seaId, bg);
    ctx.clip();
    ctx.strokeStyle = 'rgba(235, 252, 250, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(bx, pt.y + 4, 14 * persp, 4.5 * persp, 0, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.restore();

    // Animated sunlight sparkle on bottle shoulder
    const glintWave = Math.sin(this.time * 4.4 + bottle.bobPhase);
    if (glintWave > 0.35) {
      const s = (glintWave - 0.35) / 0.65;
      const gx = Math.round(bx + 3 * persp);
      const gy = Math.round(by - 5 * persp);
      const arm = Math.max(3, Math.round(6 * s * persp));
      ctx.save();
      ctx.globalAlpha = 0.45 + s * 0.55;
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(gx - arm, gy, arm * 2 + 1, 1);
      ctx.fillRect(gx, gy - arm, 1, arm * 2 + 1);
      ctx.fillRect(gx - 1, gy - 1, 3, 3);
      ctx.restore();
    }
  }

  private drawLayer3LineBobberAndFish(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect,
    tipX: number,
    tipY: number
  ): void {
    if (snap.phase === 'idle' || snap.phase === 'charging') return;

    const pal = SEA_WATER_PALETTES[snap.seaId];
    let entryPt = this.mapWaterPoint(snap.bobberX, snap.bobberY);

    if (snap.phase === 'casting') {
      const t = snap.castProgress;
      const targetPt = this.mapWaterPoint(snap.targetRingX, snap.targetRingY);
      entryPt = {
        x: tipX + (targetPt.x - tipX) * t,
        y: tipY + (targetPt.y - tipY) * t - Math.sin(t * Math.PI) * 140,
        depth: targetPt.depth
      };
    } else if (snap.phase === 'fighting' && snap.fight) {
      entryPt = this.mapWaterPoint(snap.fight.fishX, snap.fight.fishY);
    }

    const isFighting = snap.phase === 'fighting' && Boolean(snap.fight);
    const f = snap.fight;

    // Determine breach height if fish is leaping / breaching
    const breachArc =
      isFighting && f
        ? f.jumpTimer > 0
          ? Math.sin(clamp(1 - f.jumpTimer / 0.75, 0, 1) * Math.PI)
          : f.stance === 'breach'
            ? 0.42 + 0.58 * Math.abs(Math.sin(this.time * 4.8))
            : 0
        : 0;

    // 1. Fishing line from rod tip down to water entry / breaching fish
    ctx.save();
    let lineEndX = entryPt.x;
    let lineEndY = entryPt.y;
    if (isFighting && f && breachArc > 0.05) {
      lineEndY = entryPt.y - breachArc * 84;
    }

    const tension = isFighting && f ? f.tension : 14;
    let lineColor = 'rgba(235, 246, 255, 0.85)';
    if (isFighting && f) {
      if (f.furyBurstTimer > 0) lineColor = '#f5da70';
      else if (f.counterWindow > 0) lineColor = '#f4cf6a';
      else if (tension > 80) lineColor = '#e85b66';
      else if (tension >= f.sweetMin && tension <= f.sweetMax) lineColor = '#6fe6a8';
      else lineColor = '#f0cb72';
    }

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = isFighting ? (tension > 78 || f?.stance === 'dive' ? 2.8 : 2.1) : 1.5;
    if (isFighting && (tension > 74 || (f && f.counterWindow > 0))) {
      ctx.shadowColor = lineColor;
      ctx.shadowBlur = 9;
    }

    // Stance-reactive line geometry: dive pulls steeply downward taut; sprint sweeps tight
    let sag = isFighting ? Math.max(0, (58 - tension) * 0.62) : 26;
    if (isFighting && f) {
      if (f.stance === 'dive') {
        sag = Math.max(0, (32 - tension) * 0.25);
        lineEndY = entryPt.y + 5;
      } else if (f.stance === 'sprint') {
        sag *= 0.45;
      }
    }
    const midX = (tipX + lineEndX) * 0.5;
    const midY = (tipY + lineEndY) * 0.5 + sag;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(midX, midY, lineEndX, lineEndY);
    ctx.stroke();

    // Underwater refracted leader piercing downward (extra steep and deep during dive stance)
    if (snap.phase !== 'casting' && breachArc <= 0.05) {
      ctx.shadowBlur = 0;
      const isDive = isFighting && f?.stance === 'dive';
      ctx.strokeStyle = isDive ? 'rgba(136, 232, 255, 0.52)' : 'rgba(130, 225, 255, 0.32)';
      ctx.lineWidth = isDive ? 2.1 : 1.5;
      ctx.beginPath();
      ctx.moveTo(entryPt.x, entryPt.y);
      ctx.lineTo(
        entryPt.x + (isDive ? Math.sin(this.time * 28) * 2.5 : isFighting ? Math.sin(this.time * 12) * 8 : 0),
        entryPt.y + (isDive ? 34 : 18)
      );
      ctx.stroke();
    }
    ctx.restore();

    // 2. Waterline-clipped Bobber / Lure / Deep Sinker
    if (snap.phase === 'waiting' || snap.phase === 'biting' || snap.phase === 'casting') {
      const dipPx =
        snap.phase === 'biting' ? 11 + Math.sin(this.time * 28) * 3.5 : snap.bobberDip * 9;
      const waterlineY = entryPt.y;
      const bodyY = waterlineY + dipPx;

      if (snap.phase === 'casting') {
        this.drawBobberShape(ctx, snap.style, entryPt.x, entryPt.y, false);
      } else {
        ctx.save();
        this.buildWaterClipPath(ctx, snap.seaId, bg);
        ctx.clip();
        ctx.beginPath();
        ctx.rect(entryPt.x - 40, waterlineY, 80, 60);
        ctx.clip();
        ctx.globalAlpha = 0.36;
        this.drawBobberShape(ctx, snap.style, entryPt.x, bodyY, snap.phase === 'biting');
        ctx.fillStyle = pal.refractTint;
        ctx.fillRect(entryPt.x - 12, waterlineY, 24, 20);
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.rect(entryPt.x - 40, waterlineY - 60, 80, 60);
        ctx.clip();
        this.drawBobberShape(ctx, snap.style, entryPt.x, bodyY, snap.phase === 'biting');
        ctx.restore();
      }

      // Bite alert callout in oiled-teak & brass plaque (ZERO emojis)
      if (snap.phase === 'biting') {
        const bounce = Math.sin(this.time * 24) * 4;
        this.drawCanvasPill(
          ctx,
          '咬钩！提竿刺鱼',
          entryPt.x,
          waterlineY - 36 + bounce,
          '#ffd88a',
          this.width < 640 ? 17 : 20,
          16,
          7,
          'rgba(232, 118, 92, 0.88)'
        );
      }
    }

    // 3. Fighting Fish Breach + Dramatic Golden Counter-Ring Pulse
    if (isFighting && f) {
      const waterlineY = entryPt.y;
      const isLeaping = f.jumpTimer > 0 || f.stance === 'breach';
      const isFury = f.furyBurstTimer > 0;
      const progressRatio = 1 - f.stamina / Math.max(1, f.maxStamina);
      const dorsalPeek =
        !isLeaping && !isFury && progressRatio > 0.65 && Math.sin(this.time * 8) > 0.35;

      let fishVisualY = waterlineY;

      if (isLeaping || isFury || dorsalPeek) {
        const rarityMeta = RARITIES[f.rarity];
        const persp = (0.68 + entryPt.depth * 0.48) * (this.width < 680 ? 0.8 : 1.0);
        const spriteW = 168 * persp;
        const spriteH = 112 * persp;

        let centerY = waterlineY + spriteH * 0.28;
        let rot = Math.sin(this.time * 12) * 0.14;
        if (f.jumpTimer > 0) {
          const t = clamp(1 - f.jumpTimer / 0.75, 0, 1);
          const arc = Math.sin(t * Math.PI);
          centerY = waterlineY + spriteH * 0.34 - arc * (spriteH * 1.18);
          rot = (0.5 - t) * -0.75 * (f.fishX > 0.52 ? -1 : 1);
        } else if (f.stance === 'breach') {
          centerY = waterlineY + spriteH * 0.22 - breachArc * (spriteH * 1.1);
          rot = Math.sin(this.time * 10) * 0.28 * (f.fishX > 0.52 ? -1 : 1);
        } else if (isFury) {
          centerY = waterlineY - spriteH * 0.42 + Math.sin(this.time * 24) * 6;
          rot = Math.sin(this.time * 20) * 0.22;
        } else if (dorsalPeek) {
          centerY = waterlineY + spriteH * 0.32;
        }
        fishVisualY = centerY;

        const flipX = f.fishX > 0.52;

        // Pass A1: Physically aligned drop-shadow & breach foam ring at (fishX, waterlineY)
        if (isLeaping || isFury) {
          const airHeight = Math.max(0, waterlineY - centerY);
          const heightFade = Math.max(0, 1 - airHeight / (spriteH * 1.35));

          ctx.save();
          this.buildWaterClipPath(ctx, snap.seaId, bg);
          ctx.clip();

          if (heightFade > 0.05) {
            const shRx = spriteW * (0.34 + heightFade * 0.14);
            const shRy = shRx * 0.3;
            const shGrad = ctx.createRadialGradient(
              entryPt.x,
              waterlineY + 2,
              shRx * 0.15,
              entryPt.x,
              waterlineY + 2,
              shRx
            );
            shGrad.addColorStop(0, `rgba(4, 18, 32, ${(0.34 * heightFade).toFixed(3)})`);
            shGrad.addColorStop(0.7, `rgba(6, 26, 44, ${(0.14 * heightFade).toFixed(3)})`);
            shGrad.addColorStop(1, 'rgba(6, 26, 44, 0)');
            ctx.fillStyle = shGrad;
            ctx.beginPath();
            ctx.ellipse(entryPt.x, waterlineY + 2, shRx, shRy, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          const ringRx = (26 + (1 - heightFade) * 20) * persp;
          const ringRy = ringRx * 0.34;
          ctx.strokeStyle = pal.foamColor;
          ctx.globalAlpha = 0.28 + heightFade * 0.44;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(entryPt.x, waterlineY + 2, ringRx, ringRy, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Pass A2: Submerged portion below waterline
        const bodyBottomY = centerY + spriteH * 0.5;
        if (bodyBottomY > waterlineY) {
          ctx.save();
          this.buildWaterClipPath(ctx, snap.seaId, bg);
          ctx.clip();
          ctx.beginPath();
          ctx.rect(entryPt.x - spriteW, waterlineY, spriteW * 2, spriteH * 1.4);
          ctx.clip();
          drawFishSpriteOnCanvas(ctx, f.species.id, entryPt.x, centerY, spriteW, spriteH, {
            isShiny: f.isShiny,
            flipX,
            rotation: rot,
            alpha: 0.24
          });
          ctx.fillStyle = pal.refractTint;
          ctx.fillRect(entryPt.x - spriteW * 0.6, waterlineY, spriteW * 1.2, spriteH * 0.7);
          ctx.restore();
        }

        // Pass B: Breaching portion above waterline
        ctx.save();
        ctx.beginPath();
        ctx.rect(entryPt.x - spriteW, waterlineY - spriteH * 2.2, spriteW * 2, spriteH * 2.2);
        ctx.clip();
        drawFishSpriteOnCanvas(ctx, f.species.id, entryPt.x, centerY, spriteW, spriteH, {
          isShiny: f.isShiny,
          flipX,
          rotation: rot,
          glowColor: isFury ? '#ffe066' : f.counterWindow > 0 ? '#f4cf6a' : rarityMeta.color,
          alpha: 1.0
        });
        ctx.restore();
      }

      // Dramatic Golden Counter-Ring Pulse when counterWindow > 0 (extra luminous during breach!)
      if (f.counterWindow > 0) {
        this.drawCounterWindowPulse(
          ctx,
          entryPt.x,
          isLeaping ? fishVisualY : waterlineY - 14,
          f,
          0.74 + entryPt.depth * 0.4
        );
      }
    }
  }

  private drawCounterWindowPulse(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    fight: ActiveFishFight,
    scale: number
  ): void {
    const isBreach = fight.stance === 'breach' || fight.jumpTimer > 0;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 16);
    const baseR = (isBreach ? 54 : 42) * scale;
    const outerR = baseR + pulse * 14;
    const innerR = baseR * (0.72 + (1 - pulse) * 0.14);

    ctx.save();
    // Soft warm-gold radial aura
    ctx.globalCompositeOperation = 'screen';
    const aura = ctx.createRadialGradient(cx, cy, innerR * 0.2, cx, cy, outerR * 1.25);
    aura.addColorStop(0, 'rgba(255, 232, 148, 0.26)');
    aura.addColorStop(0.65, 'rgba(232, 178, 72, 0.14)');
    aura.addColorStop(1, 'rgba(232, 178, 72, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // Outer rotating antique-gold segmented ring
    ctx.strokeStyle = '#f5d272';
    ctx.lineWidth = isBreach ? 3 : 2.4;
    ctx.setLineDash([12, 7]);
    ctx.lineDashOffset = -this.time * 42;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Inner bright counter timing ring
    ctx.strokeStyle = '#fff3be';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.72 + pulse * 0.28;
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.stroke();

    // 4 compass-style cardinal lock ticks
    ctx.strokeStyle = '#f8df8c';
    ctx.lineWidth = 2.4;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (innerR - 4), cy + Math.sin(a) * (innerR - 4));
      ctx.lineTo(cx + Math.cos(a) * (outerR + 6), cy + Math.sin(a) * (outerR + 6));
      ctx.stroke();
    }
    ctx.restore();

    const promptClean = stripLeadingSymbols(fight.counterPrompt) || '反制窗口 · 压竿';
    this.drawCanvasPill(
      ctx,
      promptClean,
      cx,
      cy - outerR - 18,
      '#ffe394',
      13,
      14,
      5,
      'rgba(244, 204, 102, 0.88)'
    );
  }

  private drawBobberShape(
    ctx: CanvasRenderingContext2D,
    style: FishingStyle,
    x: number,
    y: number,
    biting: boolean
  ): void {
    ctx.save();
    if (style === 'float') {
      ctx.fillStyle = '#e8eef5';
      ctx.fillRect(Math.round(x - 4), Math.round(y - 2), 8, 9);
      ctx.fillStyle = biting ? '#ffea00' : '#ff364c';
      ctx.fillRect(Math.round(x - 4), Math.round(y - 10), 8, 8);
      ctx.fillStyle = '#ffd147';
      ctx.fillRect(Math.round(x - 1.5), Math.round(y - 18), 3, 8);
    } else if (style === 'lure') {
      ctx.translate(x, y);
      ctx.rotate(Math.sin(this.time * 12) * 0.3);
      ctx.fillStyle = '#7ef9ff';
      ctx.fillRect(-9, -3, 18, 7);
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(-12, -2, 5, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-4, -2, 7, 2);
    } else {
      ctx.fillStyle = '#c77dff';
      ctx.fillRect(Math.round(x - 4), Math.round(y - 5), 8, 9);
      ctx.fillStyle = '#f3d9ff';
      ctx.fillRect(Math.round(x - 2), Math.round(y - 12), 4, 7);
    }
    ctx.restore();
  }

  // ===== LAYER 4: Foreground Splash Collars, Spray Droplets & Fury Arcs =====

  private drawLayer4SplashCollarsAndParticles(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect,
    tipX: number,
    tipY: number
  ): void {
    const pal = SEA_WATER_PALETTES[snap.seaId];

    ctx.save();
    this.buildWaterClipPath(ctx, snap.seaId, bg);
    ctx.clip();

    if (snap.phase === 'waiting' || snap.phase === 'biting') {
      const pt = this.mapWaterPoint(snap.bobberX, snap.bobberY);
      const r =
        snap.phase === 'biting'
          ? 14 + Math.sin(this.time * 24) * 4
          : 8 + Math.sin(this.time * 6) * 1.5;
      this.drawSplashCollar(ctx, pt.x, pt.y, r, pal.foamColor, snap.phase === 'biting' ? 1.0 : 0.72);
    }

    if (snap.phase === 'fighting' && snap.fight) {
      const f = snap.fight;
      const pt = this.mapWaterPoint(f.fishX, f.fishY);
      const isLeaping = f.jumpTimer > 0 || f.furyBurstTimer > 0 || f.stance === 'breach';
      const isSprint = f.stance === 'sprint';
      const isDive = f.stance === 'dive';
      const collarW = (isLeaping ? 40 : isSprint ? 32 : 26) * (0.68 + pt.depth * 0.45);

      this.drawSplashCollar(
        ctx,
        pt.x,
        pt.y,
        collarW,
        f.furyBurstTimer > 0 ? '#fff0a8' : pal.foamColor,
        f.stance === 'exhausted' ? 0.56 : 0.94
      );

      // Stance-reactive spray droplets
      const spawnChance = isLeaping ? 0.85 : isSprint ? 0.78 : isDive ? 0.52 : f.stance === 'exhausted' ? 0.16 : 0.42;
      if (Math.random() < spawnChance) {
        if (isSprint) {
          // Fierce directional horizontal water streaks spraying backward
          const moveDir = Math.cos(f.fishPullPhase * 0.85) >= 0 ? 1 : -1;
          const spd = 110 + Math.random() * 140;
          this.pushParticle({
            x: pt.x + (Math.random() - 0.5) * 14,
            y: pt.y - 2,
            vx: -moveDir * spd,
            vy: -40 - Math.random() * 75,
            size: 3 + Math.floor(Math.random() * 2),
            color: Math.random() < 0.6 ? '#ffffff' : pal.foamColor,
            alpha: 0.94,
            life: 0,
            maxLife: 0.28 + Math.random() * 0.22,
            gravity: 340,
            layer: 'water'
          });
        } else if (isDive) {
          // Popping vertical vortex bubbles
          this.pushParticle({
            x: pt.x + (Math.random() - 0.5) * collarW * 0.9,
            y: pt.y + 2,
            vx: (Math.random() - 0.5) * 32,
            vy: -55 - Math.random() * 60,
            size: 3,
            color: Math.random() < 0.5 ? '#b6f2ff' : '#ffffff',
            alpha: 0.85,
            life: 0,
            maxLife: 0.36 + Math.random() * 0.25,
            gravity: 220,
            layer: 'water'
          });
        } else {
          const ang = -Math.PI * (0.18 + Math.random() * 0.64);
          const spd = 45 + Math.random() * (isLeaping ? 155 : 95);
          this.pushParticle({
            x: pt.x + (Math.random() - 0.5) * collarW * 1.2,
            y: pt.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size: 3 + Math.floor(Math.random() * 3),
            color: Math.random() < 0.5 ? '#ffffff' : pal.foamColor,
            alpha: 0.92,
            life: 0,
            maxLife: 0.34 + Math.random() * 0.28,
            gravity: 380,
            layer: 'water'
          });
        }
      }
    }

    ctx.restore();

    this.drawParticles(ctx, 'water');

    if (this.bossPhaseBursts.length > 0) {
      this.drawBossPhaseBursts(ctx, snap);
    }

    if (snap.fight && snap.fight.furyBurstTimer > 0) {
      this.drawFuryArcs(ctx, snap.fight, tipX, tipY);
    }
  }

  private drawBossPhaseBursts(ctx: CanvasRenderingContext2D, snap: CanvasRenderSnapshot): void {
    const intensity = snap.reduceFlash ? 0.58 : 1.0;

    for (const burst of this.bossPhaseBursts) {
      const pt = this.mapWaterPoint(burst.normX, burst.normY);
      const persp = 0.72 + pt.depth * 0.42;
      const t = clamp(burst.life / burst.maxLife, 0, 1);
      const rise = clamp(t / 0.18, 0, 1);
      const fade = 1 - Math.pow(clamp((t - 0.22) / 0.78, 0, 1), 1.35);
      const alpha = fade * intensity;
      if (alpha <= 0.01) continue;

      const pillarH = (205 + pt.depth * 55) * rise * persp;
      const baseW = (46 + rise * 14) * persp;
      const topW = baseW * 0.42;
      const fx = pt.x;
      const fy = pt.y + 6;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Outer deep-crimson water eruption pillar
      const outerGrad = ctx.createLinearGradient(fx, fy - pillarH, fx, fy);
      outerGrad.addColorStop(0, 'rgba(182, 34, 38, 0)');
      outerGrad.addColorStop(0.32, `rgba(196, 42, 42, ${(0.42 * alpha).toFixed(3)})`);
      outerGrad.addColorStop(0.76, `rgba(222, 82, 48, ${(0.56 * alpha).toFixed(3)})`);
      outerGrad.addColorStop(1, `rgba(244, 178, 86, ${(0.64 * alpha).toFixed(3)})`);
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.moveTo(fx - baseW, fy);
      ctx.quadraticCurveTo(fx - baseW * 0.65, fy - pillarH * 0.52, fx - topW, fy - pillarH);
      ctx.lineTo(fx + topW, fy - pillarH);
      ctx.quadraticCurveTo(fx + baseW * 0.65, fy - pillarH * 0.52, fx + baseW, fy);
      ctx.closePath();
      ctx.fill();

      // Inner incandescent antique-gold eruption core
      const coreW = baseW * 0.46;
      const coreGrad = ctx.createLinearGradient(fx, fy - pillarH * 0.92, fx, fy);
      coreGrad.addColorStop(0, 'rgba(255, 232, 148, 0)');
      coreGrad.addColorStop(0.38, `rgba(255, 212, 108, ${(0.52 * alpha).toFixed(3)})`);
      coreGrad.addColorStop(0.84, `rgba(255, 242, 198, ${(0.72 * alpha).toFixed(3)})`);
      coreGrad.addColorStop(1, `rgba(255, 250, 224, ${(0.78 * alpha).toFixed(3)})`);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.moveTo(fx - coreW, fy);
      ctx.lineTo(fx - coreW * 0.38, fy - pillarH * 0.92);
      ctx.lineTo(fx + coreW * 0.38, fy - pillarH * 0.92);
      ctx.lineTo(fx + coreW, fy);
      ctx.closePath();
      ctx.fill();

      // Churning crimson-gold foam crown at the base of the water pillar
      const crownRx = baseW * (1.15 + t * 0.55);
      const crownRy = crownRx * 0.34;
      ctx.strokeStyle = `rgba(255, 224, 134, ${(0.76 * alpha).toFixed(3)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(fx, fy - 4, crownRx, crownRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(218, 56, 48, ${(0.62 * alpha).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(fx, fy - 4, crownRx * 1.24, crownRy * 1.24, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  private drawSplashCollar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    foamColor: string,
    alpha: number
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, radius, radius * 0.32, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.stroke();

    const dots = Math.max(5, Math.floor(radius * 0.32));
    for (let i = 0; i < dots; i++) {
      const t = i / Math.max(1, dots - 1);
      const ang = 0.1 * Math.PI + t * 0.8 * Math.PI;
      const px = x + Math.cos(ang) * (radius * (0.72 + ((i * 37) % 10) * 0.04));
      const py =
        y +
        Math.sin(ang) * (radius * 0.32) -
        Math.abs(Math.sin(this.time * 14 + i * 2.1)) * 4;
      const sz = i % 2 === 0 ? 4 : 3;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : foamColor;
      ctx.fillRect(Math.round(px - sz / 2), Math.round(py - sz / 2), sz, sz);
    }
    ctx.restore();
  }

  // ===== LAYER 5: Boat Bow Rail Foreground Occlusion, Lanterns & Pixel Rod =====

  private drawLayer5BoatOcclusionAndRod(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect,
    prevBg: BgRect | null,
    fadeT: number,
    geom: { baseX: number; baseY: number; ctrlX: number; ctrlY: number; tipX: number; tipY: number }
  ): void {
    // 1. Re-stamp boat bow rail cleanly above water splashes (crossfaded during sea switch)
    if (this.prevSeaId !== null && prevBg && fadeT < 1) {
      const prevImg = this.bgImages.get(this.prevSeaId);
      if (prevImg && prevImg.complete && prevImg.naturalWidth > 0) {
        ctx.save();
        this.buildDeckClipPath(ctx, this.prevSeaId, prevBg);
        ctx.clip();
        ctx.globalAlpha = 1 - fadeT;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          prevImg,
          Math.round(prevBg.dx),
          Math.round(prevBg.dy),
          Math.round(prevBg.dw),
          Math.round(prevBg.dh)
        );
        ctx.restore();
      }
    }

    const img = this.bgImages.get(snap.seaId);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      this.buildDeckClipPath(ctx, snap.seaId, bg);
      ctx.clip();
      if (this.prevSeaId !== null && fadeT < 1) {
        ctx.globalAlpha = fadeT;
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        img,
        Math.round(bg.dx),
        Math.round(bg.dy),
        Math.round(bg.dw),
        Math.round(bg.dh)
      );
      ctx.restore();
    }

    // 2. Warm boat-bow corner lantern glow pools at dusk/night or in dark seas
    this.drawBowLanternGlowPools(ctx, snap, bg);

    // Subtle bottom HUD readability gradient over lower deck
    const botGrad = ctx.createLinearGradient(0, this.height * 0.78, 0, this.height);
    botGrad.addColorStop(0, 'rgba(5, 8, 15, 0)');
    botGrad.addColorStop(1, 'rgba(5, 8, 15, 0.78)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, this.height * 0.78, this.width, this.height * 0.22);

    // 3. First-Person Pixel Sea Fishing Rod (all 7 bespoke rod sprites)
    this.drawFirstPersonRod(ctx, snap, geom);

    // 4. Tactile Parabolic Cast Arc Preview during charging phase (crisp in Layer 5)
    if (snap.phase === 'charging') {
      this.drawParabolicCastArc(ctx, snap, geom);
    }
  }

  private drawParabolicCastArc(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    geom: { baseX: number; baseY: number; ctrlX: number; ctrlY: number; tipX: number; tipY: number }
  ): void {
    const castNormX = snap.targetRingX;
    const castNormY = 0.68 - snap.chargeRatio * 0.24;
    const castPt = this.mapWaterPoint(castNormX, castNormY);

    // Proximity to golden target ring OR active feeding frenzy spot drives smooth ivory -> bright gold shift
    const targetDist = Math.abs(castNormY - snap.targetRingY);
    const inTarget = targetDist < TARGET_RING_HIT_WINDOW;
    const targetMix = clamp(
      1 - Math.max(0, targetDist - TARGET_RING_HIT_WINDOW) / 0.048,
      0,
      1
    );

    let inFrenzy = false;
    let frenzyMix = 0;
    if (snap.frenzySpot && snap.frenzySpot.active && snap.frenzySpot.seaId === snap.seaId) {
      const frenzyDist = Math.hypot(
        castNormX - snap.frenzySpot.x,
        castNormY - snap.frenzySpot.y
      );
      inFrenzy = frenzyDist < FRENZY_SPOT_HIT_DIST;
      frenzyMix = clamp(
        1 - Math.max(0, frenzyDist - FRENZY_SPOT_HIT_DIST) / 0.055,
        0,
        1
      );
    }

    const inHighlight = inTarget || inFrenzy;
    const goldMix = Math.max(targetMix, frenzyMix);

    // Smooth RGB + alpha interpolation: rgba(243, 234, 216, 0.72) -> #ffe484 (rgba(255, 228, 132, 0.96))
    const r = Math.round(243 + (255 - 243) * goldMix);
    const g = Math.round(234 + (228 - 234) * goldMix);
    const b = Math.round(216 + (132 - 216) * goldMix);
    const arcAlpha = 0.72 + (0.96 - 0.72) * goldMix;
    const strokeColor =
      goldMix >= 0.99 ? '#ffe484' : `rgba(${r}, ${g}, ${b}, ${arcAlpha.toFixed(3)})`;

    // Parabolic curve control point arcing high from bent rod tip down to water landing point
    const minPeakY = Math.max(44, this.height * 0.075);
    const rawPeakY = Math.min(geom.tipY, castPt.y) - (86 + snap.chargeRatio * 74);
    const arcPeakY = Math.max(minPeakY, rawPeakY);
    const arcCtrlX = (geom.tipX + castPt.x) * 0.5;
    const arcCtrlY = 2 * arcPeakY - 0.5 * (geom.tipY + castPt.y);

    ctx.save();

    // Subtle dark backing dash so the dotted trajectory stays legible against sunlit clouds
    ctx.strokeStyle = 'rgba(12, 16, 22, 0.36)';
    ctx.lineWidth = 3.8 + goldMix * 0.8;
    ctx.lineCap = 'round';
    ctx.setLineDash([5, 8]);
    ctx.lineDashOffset = -this.time * 42;
    ctx.beginPath();
    ctx.moveTo(geom.tipX, geom.tipY);
    ctx.quadraticCurveTo(arcCtrlX, arcCtrlY, castPt.x, castPt.y);
    ctx.stroke();

    // Main graceful dotted parabolic trajectory curve
    if (goldMix > 0.25) {
      ctx.shadowColor = '#ffe484';
      ctx.shadowBlur = 10 * goldMix;
    }
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.2 + goldMix * 0.85;
    ctx.beginPath();
    ctx.moveTo(geom.tipX, geom.tipY);
    ctx.quadraticCurveTo(arcCtrlX, arcCtrlY, castPt.x, castPt.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Flowing luminous trajectory beads traveling from rod tip toward water landing point
    const beadCount = 6;
    const beadFlow = (this.time * 0.72) % 1;
    for (let i = 0; i < beadCount; i++) {
      const t = (i / beadCount + beadFlow / beadCount) % 1;
      if (t < 0.06 || t > 0.96) continue;
      const pt = this.quadPoint(
        geom.tipX,
        geom.tipY,
        arcCtrlX,
        arcCtrlY,
        castPt.x,
        castPt.y,
        t
      );
      const edgeFade = Math.sin(t * Math.PI);
      const dotR = (1.6 + goldMix * 0.8) * (0.65 + 0.35 * edgeFade);
      ctx.fillStyle = goldMix > 0.7 ? '#fff3be' : strokeColor;
      ctx.globalAlpha = clamp(arcAlpha * edgeFade, 0.2, 0.96);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Projected water surface landing reticle & expanding golden highlight ring
    const persp = 0.65 + castPt.depth * 0.5;
    if (inHighlight) {
      // Expanding bright gold landing ring highlight
      const ringCycle = (this.time * 1.95) % 1;
      const expandRx = (12 + ringCycle * 28) * persp;
      const expandRy = expandRx * 0.34;

      ctx.strokeStyle = '#ffe484';
      ctx.lineWidth = 2.2 * (1 - ringCycle * 0.45);
      ctx.globalAlpha = (1 - ringCycle) * 0.92;
      ctx.beginPath();
      ctx.ellipse(castPt.x, castPt.y, expandRx, expandRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Secondary offset harmonic golden ring
      const ringCycle2 = (ringCycle + 0.5) % 1;
      const expandRx2 = (12 + ringCycle2 * 28) * persp;
      ctx.lineWidth = 1.6 * (1 - ringCycle2 * 0.45);
      ctx.globalAlpha = (1 - ringCycle2) * 0.68;
      ctx.beginPath();
      ctx.ellipse(castPt.x, castPt.y, expandRx2, expandRx2 * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 1;
    }

    // Crisp core landing ring & center point at (castPt.x, castPt.y)
    const coreRx = (inHighlight ? 12.5 : 8.5) * persp;
    const coreRy = coreRx * 0.34;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = inHighlight ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.ellipse(castPt.x, castPt.y, coreRx, coreRy, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = inHighlight ? '#ffe484' : strokeColor;
    ctx.beginPath();
    ctx.ellipse(castPt.x, castPt.y, coreRx * 0.36, coreRy * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawBowLanternGlowPools(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect
  ): void {
    const pal = SEA_WATER_PALETTES[snap.seaId];
    const isNightOrDark = snap.timeOfDay === 'night' || pal.isNaturallyDark;
    const isDusk = snap.timeOfDay === 'dusk';
    if (!isNightOrDark && !isDusk && !pal.hasDeckLantern) return;

    const flicker = 0.92 + Math.sin(this.time * 5.2) * 0.05 + Math.sin(this.time * 12.1) * 0.03;
    const baseAlpha = (isNightOrDark ? 0.36 : isDusk ? 0.26 : 0.16) * flicker;
    const leftX = this.width * 0.16;
    const rightX = this.width * 0.84;
    const leftY = this.getDeckArcY(leftX, snap.seaId, bg) + 14;
    const rightY = this.getDeckArcY(rightX, snap.seaId, bg) + 14;
    const radius = Math.min(130, this.width * 0.16);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const corners: [number, number][] = [
      [leftX, leftY],
      [rightX, rightY]
    ];
    for (const [cx, cy] of corners) {
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
      grad.addColorStop(0, `rgba(255, 224, 142, ${baseAlpha.toFixed(3)})`);
      grad.addColorStop(0.42, `rgba(244, 168, 72, ${(baseAlpha * 0.52).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(244, 168, 72, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private computeRodGeometry(snap: CanvasRenderSnapshot, swellX: number, swellY: number) {
    const isNarrowPortrait = this.width < 640;
    const isMobile = this.width < 680;
    const baseX = isNarrowPortrait
      ? this.width * 0.78
      : isMobile
        ? this.width * 0.8
        : this.width * 0.75;
    const baseY = isNarrowPortrait
      ? this.height - 105 + swellY * 0.5
      : this.height + 20 + swellY * 0.5;

    let tipOffsetX = isNarrowPortrait
      ? -this.width * 0.27
      : isMobile
        ? -this.width * 0.28
        : -this.width * 0.23;
    let tipOffsetY = isNarrowPortrait
      ? -this.height * 0.34
      : isMobile
        ? -this.height * 0.36
        : -this.height * 0.45;
    let bendX = 0;
    let bendY = 0;

    if (snap.phase === 'idle') {
      tipOffsetY += Math.sin(this.time * 1.55) * 6;
      tipOffsetX += Math.cos(this.time * 1.05) * 4 + swellX * 0.4;
    } else if (snap.phase === 'charging') {
      const c = snap.chargeRatio;
      tipOffsetX += c * 112;
      tipOffsetY += c * 36;
      bendX = 50 * c;
      bendY = -30 * c;
    } else if (snap.phase === 'casting') {
      const p = snap.castProgress;
      tipOffsetX -= Math.sin(p * Math.PI) * 96;
      tipOffsetY += Math.sin(p * Math.PI) * 56;
      bendX = -48 * Math.sin(p * Math.PI);
    } else if (snap.phase === 'waiting' || snap.phase === 'biting') {
      const dip =
        snap.phase === 'biting' ? 24 + Math.sin(this.time * 32) * 14 : snap.bobberDip * 14;
      tipOffsetY += dip + this.rodWhip * -34;
      bendY = dip * 0.65;
    } else if (snap.phase === 'fighting' && snap.fight) {
      const tensionNorm = snap.fight.tension / 100;
      const fishPullX = (snap.fight.fishX - 0.5) * this.width * 0.25;
      const tremble =
        (Math.sin(this.time * 48) * 3.8 + Math.cos(this.time * 37) * 2.8) * (0.4 + tensionNorm);
      const diveDip = snap.fight.stance === 'dive' ? 32 : 0;
      const whipLift = this.rodWhip * -38;
      tipOffsetX += fishPullX * 0.56 + tremble;
      tipOffsetY += 44 + tensionNorm * 98 + diveDip + whipLift + (snap.isReeling ? -18 : 12);
      bendX = -58 - tensionNorm * 46 + fishPullX * 0.22;
      bendY = -72 - tensionNorm * 52 - diveDip * 0.4;
      if (snap.fight.furyBurstTimer > 0) {
        tipOffsetY -= 44;
        bendY -= 34;
      }
    }

    const tipX = baseX + tipOffsetX;
    const tipY = baseY + tipOffsetY;
    const ctrlX = (baseX + tipX) * 0.5 + bendX;
    const ctrlY = (baseY + tipY) * 0.5 + bendY;

    return { baseX, baseY, ctrlX, ctrlY, tipX, tipY };
  }

  private drawFirstPersonRod(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    geom: { baseX: number; baseY: number; ctrlX: number; ctrlY: number; tipX: number; tipY: number }
  ): void {
    const rod = ROD_MAP[snap.rodId];
    const pal = rod.rodPalette ?? FALLBACK_ROD_PALETTE;
    const spriteKey: RodSpriteKey = rod.rodSpriteKey ?? 'bamboo';
    const rodImg = this.rodImages.get(spriteKey);

    ctx.save();
    if (rod.tier >= 2) {
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 8 + rod.tier * 3.5;
    }

    if (rodImg && rodImg.complete && rodImg.naturalWidth > 0 && rodImg.naturalHeight > 0) {
      const imgW = rodImg.naturalWidth;
      const imgH = rodImg.naturalHeight;
      const curveLen = this.estimateQuadLength(geom);
      const drawW = clamp(curveLen * (imgW / imgH) * 1.12, 54, 110);
      const shaftAxisRatio = 0.24;
      const pivotOffsetX = drawW * shaftAxisRatio;

      ctx.imageSmoothingEnabled = false;

      // 1. Rigid Handle + Reel Section (curve t: 0.0 -> 0.36)
      const handleSplitT = 0.36;
      const pBase = this.quadPoint(geom.baseX, geom.baseY, geom.ctrlX, geom.ctrlY, geom.tipX, geom.tipY, 0);
      const pSplit = this.quadPoint(
        geom.baseX,
        geom.baseY,
        geom.ctrlX,
        geom.ctrlY,
        geom.tipX,
        geom.tipY,
        handleSplitT
      );
      const handleDx = pSplit.x - pBase.x;
      const handleDy = pSplit.y - pBase.y;
      const handleLen = Math.hypot(handleDx, handleDy);
      const handleAngle = Math.atan2(handleDy, handleDx) + Math.PI * 0.5;

      ctx.save();
      ctx.translate(pBase.x, pBase.y);
      ctx.rotate(handleAngle);
      const srcHandleY = imgH * (1 - handleSplitT);
      const srcHandleH = imgH * handleSplitT;
      ctx.drawImage(
        rodImg,
        0,
        srcHandleY,
        imgW,
        srcHandleH,
        -pivotOffsetX,
        -handleLen - 2,
        drawW,
        handleLen + 4
      );
      ctx.restore();

      // 2. Flexible Bent Upper Shaft (curve t: 0.36 -> 1.0)
      const upperStrips = 22;
      for (let i = 0; i < upperStrips; i++) {
        const u0 = i / upperStrips;
        const u1 = (i + 1) / upperStrips;
        const t0 = handleSplitT + u0 * (1 - handleSplitT);
        const t1 = handleSplitT + u1 * (1 - handleSplitT);

        const p0 = this.quadPoint(geom.baseX, geom.baseY, geom.ctrlX, geom.ctrlY, geom.tipX, geom.tipY, t0);
        const p1 = this.quadPoint(geom.baseX, geom.baseY, geom.ctrlX, geom.ctrlY, geom.tipX, geom.tipY, t1);
        const segDx = p1.x - p0.x;
        const segDy = p1.y - p0.y;
        const segLen = Math.hypot(segDx, segDy);
        if (segLen < 0.5) continue;
        const segAngle = Math.atan2(segDy, segDx) + Math.PI * 0.5;

        const srcY0 = imgH * (1 - t1);
        const srcH = Math.max(1, imgH * (t1 - t0));

        ctx.save();
        ctx.translate(p0.x, p0.y);
        ctx.rotate(segAngle);
        ctx.drawImage(
          rodImg,
          0,
          srcY0,
          imgW,
          srcH,
          -pivotOffsetX,
          -segLen - 1.5,
          drawW,
          segLen + 3
        );
        ctx.restore();
      }
    } else {
      const segments = 24;
      for (let i = 0; i < segments; i++) {
        const t0 = i / segments;
        const t1 = (i + 1) / segments;
        const p0 = this.quadPoint(geom.baseX, geom.baseY, geom.ctrlX, geom.ctrlY, geom.tipX, geom.tipY, t0);
        const p1 = this.quadPoint(geom.baseX, geom.baseY, geom.ctrlX, geom.ctrlY, geom.tipX, geom.tipY, t1);
        const isGrip = i < 6;
        const thickness = Math.max(2.5, (1 - t0) * 14 + 2.5 + (isGrip ? 3 : 0));

        ctx.strokeStyle = isGrip ? pal.grip : pal.shaft;
        ctx.lineWidth = thickness;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.strokeStyle = pal.shaftHighlight;
        ctx.lineWidth = Math.max(1, thickness * 0.28);
        ctx.beginPath();
        ctx.moveTo(p0.x - 1.5, p0.y - 1.5);
        ctx.lineTo(p1.x - 1.5, p1.y - 1.5);
        ctx.stroke();
      }
    }

    if (pal.particle && Math.random() < (snap.phase === 'fighting' ? 0.45 : 0.16)) {
      const rt = 0.42 + Math.random() * 0.56;
      const pt = this.quadPoint(
        geom.baseX,
        geom.baseY,
        geom.ctrlX,
        geom.ctrlY,
        geom.tipX,
        geom.tipY,
        rt
      );
      this.pushParticle({
        x: pt.x + (Math.random() - 0.5) * 10,
        y: pt.y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 24,
        vy: -18 - Math.random() * 34,
        size: 3,
        color: pal.particle,
        alpha: 0.8,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.3,
        gravity: -14,
        glow: true,
        layer: 'over'
      });
    }

    // Subtle antique-gold hot-streak glimmer at rod tip when flowStreak >= 3
    if ((snap.flowStreak ?? 0) >= 3) {
      const streakAmt = clamp(((snap.flowStreak ?? 0) - 2) / 5, 0.25, 1);
      const pulse = 0.72 + 0.28 * Math.sin(this.time * 5.4);
      const tipR = 11 + streakAmt * 8;
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = 'screen';
      const tipGlow = ctx.createRadialGradient(geom.tipX, geom.tipY, 1, geom.tipX, geom.tipY, tipR);
      tipGlow.addColorStop(0, `rgba(255, 236, 162, ${(0.34 * streakAmt * pulse).toFixed(3)})`);
      tipGlow.addColorStop(1, 'rgba(255, 224, 128, 0)');
      ctx.fillStyle = tipGlow;
      ctx.beginPath();
      ctx.arc(geom.tipX, geom.tipY, tipR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // ===== Atmospheric Boss Encounter Crimson-Amber Vignette =====

  private drawBossEncounterVignette(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot
  ): void {
    const phaseBoost =
      snap.fight?.bossPhase === 3 ? 1.24 : snap.fight?.bossPhase === 2 ? 1.12 : 1.0;
    const breath = snap.reduceFlash
      ? 0.94 + 0.06 * Math.sin(this.time * 1.8)
      : 0.86 + 0.14 * Math.sin(this.time * 3.1);
    const alphaScale = (snap.reduceFlash ? 0.68 : 1.0) * phaseBoost * breath;

    ctx.save();
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const innerR = Math.min(this.width, this.height) * 0.34;
    const outerR = Math.max(this.width, this.height) * 0.74;

    const vig = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.58, `rgba(116, 22, 18, ${(0.1 * alphaScale).toFixed(3)})`);
    vig.addColorStop(0.84, `rgba(168, 42, 24, ${(0.22 * alphaScale).toFixed(3)})`);
    vig.addColorStop(1, `rgba(196, 76, 30, ${(0.31 * alphaScale).toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(-36, -36, this.width + 72, this.height + 72);
    ctx.restore();
  }

  // ===== Antique Brass Phosphor Fish-Finder Sonar =====

  private drawSonarScope(ctx: CanvasRenderingContext2D, snap: CanvasRenderSnapshot): void {
    const layout = this.getSonarLayout();
    const { isNarrow, cx, cy, radius, outerR, innerR } = layout;
    const cooldown = clamp(snap.sonarCooldownRatio ?? 0, 0, 1);
    const isReady = cooldown <= 0.001;
    const readyPulse = 0.5 + 0.5 * Math.sin(this.time * 4.4);

    ctx.save();

    // Soft cast shadow behind brass instrument housing
    ctx.shadowColor = 'rgba(4, 6, 10, 0.72)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#1c150c';
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Double antique-brass outer bezel
    const brassOuter = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
    brassOuter.addColorStop(0, '#f0d58c');
    brassOuter.addColorStop(0.28, '#b58a42');
    brassOuter.addColorStop(0.58, '#684c20');
    brassOuter.addColorStop(0.84, '#d9b566');
    brassOuter.addColorStop(1, '#4f3817');
    ctx.fillStyle = brassOuter;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fill();

    // Inner recessed dark-bronze ring
    ctx.fillStyle = '#1e160d';
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 1, 0, Math.PI * 2);
    ctx.fill();

    // Second inner antique-brass hairline ring
    ctx.strokeStyle = 'rgba(222, 184, 104, 0.78)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, innerR + 1.5, 0, Math.PI * 2);
    ctx.stroke();

    // 4 tiny brass rivets on the outer flange
    const rivetR = radius + 3.4;
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2 + Math.PI / 4;
      const rx = cx + Math.cos(ang) * rivetR;
      const ry = cy + Math.sin(ang) * rivetR;
      ctx.fillStyle = '#3d2b12';
      ctx.beginPath();
      ctx.arc(rx, ry, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f3dc98';
      ctx.beginPath();
      ctx.arc(rx - 0.5, ry - 0.5, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Clip to dark-emerald phosphor glass interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.clip();

    // Deep emerald CRT phosphor backdrop
    const glassGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, innerR);
    glassGrad.addColorStop(0, '#0a2d25');
    glassGrad.addColorStop(0.7, '#051d18');
    glassGrad.addColorStop(1, '#02100d');
    ctx.fillStyle = glassGrad;
    ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

    // Subtle phosphor scanlines
    ctx.fillStyle = 'rgba(72, 238, 174, 0.045)';
    for (let sy = Math.floor(cy - innerR); sy < cy + innerR; sy += 3) {
      ctx.fillRect(cx - innerR, sy, innerR * 2, 1);
    }

    // Subtle depth grid rings (浅 / 中 / 深) & crosshair axes
    ctx.strokeStyle = 'rgba(84, 214, 162, 0.22)';
    ctx.lineWidth = 1;
    for (const frac of [0.34, 0.66, 0.96]) {
      ctx.beginPath();
      ctx.arc(cx, cy, innerR * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(84, 214, 162, 0.14)';
    ctx.beginPath();
    ctx.moveTo(cx - innerR, cy);
    ctx.lineTo(cx + innerR, cy);
    ctx.moveTo(cx, cy - innerR);
    ctx.lineTo(cx, cy + innerR);
    ctx.stroke();

    // Wavy bathymetric seabed contour along the lower portion of the scope
    const bedBaseY = cy + innerR * 0.64;
    ctx.beginPath();
    ctx.moveTo(cx - innerR, cy + innerR);
    for (let x = -innerR; x <= innerR; x += 3) {
      const nx = x / innerR;
      const wave =
        Math.sin(nx * 4.4 + this.time * 0.9) * 3.8 +
        Math.cos(nx * 8.2 - this.time * 0.55) * 2.1;
      ctx.lineTo(cx + x, bedBaseY + wave);
    }
    ctx.lineTo(cx + innerR, cy + innerR);
    ctx.closePath();
    ctx.fillStyle = 'rgba(20, 88, 68, 0.42)';
    ctx.fill();

    ctx.strokeStyle = 'rgba(84, 232, 176, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = -innerR; x <= innerR; x += 3) {
      const nx = x / innerR;
      const wave =
        Math.sin(nx * 4.4 + this.time * 0.9) * 3.8 +
        Math.cos(nx * 8.2 - this.time * 0.55) * 2.1;
      const px = cx + x;
      const py = bedBaseY + wave;
      if (x === -innerR) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Animated sweeping phosphor radar beam (trailing wedge + bright leading arm)
    const sweepAngle = (this.time * 1.75) % (Math.PI * 2);
    const trailArc = 0.88;
    const slices = 10;
    for (let s = 0; s < slices; s++) {
      const f0 = s / slices;
      const f1 = (s + 1) / slices;
      const a0 = sweepAngle - trailArc * (1 - f0);
      const a1 = sweepAngle - trailArc * (1 - f1);
      ctx.fillStyle = `rgba(74, 242, 178, ${(0.015 + f1 * f1 * 0.16).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, innerR, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(136, 255, 206, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweepAngle) * innerR, cy + Math.sin(sweepAngle) * innerR);
    ctx.stroke();

    // Pulsing fish blips from snap.sonarBlips
    for (const blip of snap.sonarBlips) {
      const depth = clamp(blip.depth, 0.12, 0.88);
      const angle = clamp(blip.angle, -1, 1);
      const normY = -0.76 + depth * 1.38; // places shallow near top, deep right above seabed
      const maxNormX = Math.sqrt(Math.max(0.08, 1 - normY * normY)) * 0.8;
      const bx = cx + angle * maxNormX * innerR;
      const by = cy + normY * innerR;

      const blipAng = ((Math.atan2(by - cy, bx - cx) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const diff = ((sweepAngle - blipAng) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const ping = diff < 1.55 ? Math.pow(1 - diff / 1.55, 2) : 0;
      const basePulse = 0.55 + 0.45 * Math.sin(this.time * 3.8 + blip.phase);
      const glowAlpha = clamp(0.42 + basePulse * 0.3 + ping * 0.45, 0.3, 1);

      if (blip.strength === 'small') {
        ctx.fillStyle = `rgba(68, 176, 128, ${(glowAlpha * 0.72).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (blip.strength === 'medium') {
        ctx.fillStyle = `rgba(98, 245, 172, ${glowAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, 3.1 + ping * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (blip.strength === 'large') {
        ctx.strokeStyle = `rgba(246, 184, 86, ${(glowAlpha * 0.72).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bx, by, 5.2 + basePulse * 2.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(248, 194, 92, ${glowAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, 3.9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Rare shimmering gold-cyan blip
        const shimmer = 0.5 + 0.5 * Math.sin(this.time * 9 + blip.phase);
        ctx.strokeStyle =
          shimmer > 0.5
            ? `rgba(116, 248, 255, ${(0.55 + ping * 0.45).toFixed(3)})`
            : `rgba(255, 224, 120, ${(0.55 + ping * 0.45).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, 6.2 + basePulse * 3.0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#fff0a6';
        ctx.beginPath();
        ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7ef8ff';
        ctx.beginPath();
        ctx.arc(bx, by, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp depth zone labels (浅 / 中 / 深)
    ctx.font = `600 ${isNarrow ? 8.5 : 9.5}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(132, 232, 188, 0.74)';
    ctx.fillText('浅', cx - innerR * 0.52, cy - innerR * 0.54);
    ctx.fillText('中', cx - innerR * 0.78, cy - 2);
    ctx.fillText('深', cx - innerR * 0.58, cy + innerR * 0.42);

    // Internal phosphor ping ripple when active ocean sonar wave is fired
    if (this.sonarPingActive && this.sonarPingElapsed < 1.35) {
      const localP = clamp(this.sonarPingElapsed / 1.35, 0, 1);
      const pingR = 3 + localP * innerR * 1.05;
      const pingAlpha = (1 - localP) * 0.85;
      ctx.strokeStyle = this.sonarPingHasRare
        ? `rgba(255, 232, 134, ${pingAlpha.toFixed(3)})`
        : `rgba(126, 255, 214, ${pingAlpha.toFixed(3)})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(cx, cy, pingR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Center phosphor origin dot
    ctx.fillStyle = '#92ffd0';
    ctx.beginPath();
    ctx.arc(cx, cy, 2, 0, Math.PI * 2);
    ctx.fill();

    // Subtle domed glass upper-left specular reflection
    const lensShine = ctx.createLinearGradient(
      cx - innerR * 0.8,
      cy - innerR * 0.85,
      cx + innerR * 0.2,
      cy + innerR * 0.1
    );
    lensShine.addColorStop(0, 'rgba(225, 255, 245, 0.16)');
    lensShine.addColorStop(0.55, 'rgba(225, 255, 245, 0.03)');
    lensShine.addColorStop(1, 'rgba(225, 255, 245, 0)');
    ctx.fillStyle = lensShine;
    ctx.beginPath();
    ctx.ellipse(
      cx - innerR * 0.22,
      cy - innerR * 0.34,
      innerR * 0.62,
      innerR * 0.36,
      -0.42,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.restore(); // end glass clip

    // Subtle outer antique-brass recharge arc when recharging, or gentle ready halo when ready
    if (!isReady) {
      const arcR = outerR + 3.5;
      const chargeFrac = clamp(1 - cooldown, 0.02, 1);
      const startAng = -Math.PI * 0.5;
      const endAng = startAng + chargeFrac * Math.PI * 2;

      ctx.strokeStyle = 'rgba(24, 17, 10, 0.72)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(232, 194, 108, 0.92)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, startAng, endAng);
      ctx.stroke();
      ctx.lineCap = 'butt';

      // Tiny gleaming leading brass bead along recharge ring
      ctx.fillStyle = '#fff0b8';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(endAng) * arcR, cy + Math.sin(endAng) * arcR, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = `rgba(104, 240, 196, ${(0.18 + readyPulse * 0.24).toFixed(3)})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR + 2.8, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle ready pulse dot mounted on upper-right bezel when sonar ping is ready
    if (isReady) {
      const dotAng = -Math.PI * 0.24;
      const dotX = cx + Math.cos(dotAng) * (outerR - 1.5);
      const dotY = cy + Math.sin(dotAng) * (outerR - 1.5);
      ctx.save();
      ctx.fillStyle = `rgba(116, 248, 206, ${(0.22 + readyPulse * 0.34).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 4.6 + readyPulse * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8efad4';
      ctx.beginPath();
      ctx.arc(dotX, dotY, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fffc';
      ctx.beginPath();
      ctx.arc(dotX - 0.5, dotY - 0.5, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Antique-brass nameplate badge at bottom rim showing clickable prompt when ready or tier while recharging
    const caption = isReady ? '声呐·点按探测' : `声呐 Lv.${snap.sonarLevel}`;
    ctx.font = `700 ${isNarrow ? 8.5 : 9}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    const measuredW = Math.ceil(ctx.measureText(caption).width);
    const tagW = Math.max(isNarrow ? 50 : 58, measuredW + 12);
    const tagH = 15;
    const tagX = Math.round(clamp(cx - tagW * 0.5, 8, this.width - tagW - 8));
    const tagY = Math.round(cy + outerR - 8);
    ctx.fillStyle = 'rgba(20, 14, 9, 0.94)';
    ctx.strokeStyle = isReady ? 'rgba(126, 236, 194, 0.78)' : 'rgba(214, 176, 102, 0.78)';
    ctx.lineWidth = 1;
    ctx.fillRect(tagX, tagY, tagW, tagH);
    ctx.strokeRect(tagX, tagY, tagW, tagH);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isReady ? '#d8faec' : '#efd490';
    ctx.fillText(caption, Math.round(tagX + tagW * 0.5), Math.round(tagY + tagH * 0.5 + 0.5));

    ctx.restore();
  }

  private estimateQuadLength(geom: {
    baseX: number;
    baseY: number;
    ctrlX: number;
    ctrlY: number;
    tipX: number;
    tipY: number;
  }): number {
    let total = 0;
    let prev = { x: geom.baseX, y: geom.baseY };
    for (let i = 1; i <= 10; i++) {
      const cur = this.quadPoint(
        geom.baseX,
        geom.baseY,
        geom.ctrlX,
        geom.ctrlY,
        geom.tipX,
        geom.tipY,
        i / 10
      );
      total += Math.hypot(cur.x - prev.x, cur.y - prev.y);
      prev = cur;
    }
    return total;
  }

  private drawFuryArcs(
    ctx: CanvasRenderingContext2D,
    fight: ActiveFishFight,
    tipX: number,
    tipY: number
  ): void {
    const pt = this.mapWaterPoint(fight.fishX, fight.fishY);
    const fx = pt.x;
    const fy = pt.y;

    ctx.save();
    const pillarGrad = ctx.createLinearGradient(fx, fy - 220, fx, fy + 16);
    pillarGrad.addColorStop(0, 'rgba(255, 224, 92, 0)');
    pillarGrad.addColorStop(0.5, 'rgba(255, 212, 71, 0.42)');
    pillarGrad.addColorStop(1, 'rgba(94, 242, 255, 0.65)');
    ctx.fillStyle = pillarGrad;
    ctx.fillRect(fx - 34, fy - 220, 68, 236);

    for (let bolt = 0; bolt < 3; bolt++) {
      ctx.strokeStyle = bolt === 0 ? '#ffffff' : bolt === 1 ? '#ffe066' : '#63f5ff';
      ctx.lineWidth = bolt === 0 ? 3.2 : 2.0;
      ctx.shadowColor = '#ffd84d';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      const steps = 8;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const lx = tipX + (fx - tipX) * t + (Math.random() - 0.5) * 32;
        const ly = tipY + (fy - tipY) * t + (Math.random() - 0.5) * 26;
        ctx.lineTo(lx, ly);
      }
      ctx.lineTo(fx, fy - 24);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, layer: 'water' | 'over'): void {
    for (const p of this.particles) {
      if (p.layer !== layer) continue;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 7;
      }
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
      ctx.restore();
    }
  }

  private drawShockRings(ctx: CanvasRenderingContext2D): void {
    for (const ring of this.shockRings) {
      const progress = clamp(ring.life / ring.maxLife, 0, 1);
      const alpha = (1 - progress) * (1 - progress);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ring.color;
      ctx.shadowColor = ring.secondaryColor;
      ctx.shadowBlur = 10;
      ctx.lineWidth = Math.max(1, ring.lineWidth * (1 - progress * 0.55));
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Secondary inner turquoise/gold harmonic ring
      ctx.strokeStyle = ring.secondaryColor;
      ctx.lineWidth = Math.max(1, ring.lineWidth * 0.55);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius * 0.74, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawCalloutBanner(
    ctx: CanvasRenderingContext2D,
    text: string,
    color: string,
    alpha: number
  ): void {
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    const isNarrow = this.width < 680;
    const y = this.height * (isNarrow ? 0.3 : 0.26);
    const fontSize = isNarrow ? 19 : 25;
    this.drawCanvasPill(
      ctx,
      text,
      this.width * 0.5,
      y,
      color,
      fontSize,
      isNarrow ? 16 : 24,
      isNarrow ? 8 : 10
    );
    ctx.restore();
  }

  private updateParticlesAndWorld(dt: number, snap: CanvasRenderSnapshot): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += r.speed * dt;
      r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
      if (r.radius >= r.maxRadius) {
        this.ripples.splice(i, 1);
      }
    }

    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const ring = this.shockRings[i];
      ring.life += dt;
      if (ring.life >= ring.maxLife) {
        this.shockRings.splice(i, 1);
        continue;
      }
      const easeOut = 1 - Math.pow(1 - ring.life / ring.maxLife, 3);
      ring.radius = ring.maxRadius * easeOut;
    }

    for (let i = this.bossPhaseBursts.length - 1; i >= 0; i--) {
      const burst = this.bossPhaseBursts[i];
      burst.life += dt;
      if (burst.life >= burst.maxLife) {
        this.bossPhaseBursts.splice(i, 1);
      }
    }

    for (const sh of this.shadows) {
      sh.u += sh.vu * dt;
      sh.depth += sh.vdepth * dt;
      if (sh.u < 0.08 || sh.u > 0.92) sh.vu *= -1;
      if (sh.depth < 0.12 || sh.depth > 0.84) sh.vdepth *= -1;

      if (snap.phase === 'waiting' || snap.phase === 'biting') {
        const du = snap.bobberX - sh.u;
        sh.u += du * dt * 0.18;
      }
    }
  }

  private quadPoint(
    x0: number,
    y0: number,
    cx: number,
    cy: number,
    x1: number,
    y1: number,
    t: number
  ) {
    const u = 1 - t;
    return {
      x: u * u * x0 + 2 * u * t * cx + t * t * x1,
      y: u * u * y0 + 2 * u * t * cy + t * t * y1
    };
  }
}
