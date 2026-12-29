import { FISH_GRADES, FISH_MAP } from '../data/gameData';
import type { AquariumFishEntry, AquariumThemeId, FishSpecies } from '../types';
import { drawFishSpriteOnCanvas, getFishSpriteImage } from '../utils/fishArt';

interface TankFish {
  uid: string;
  entry: AquariumFishEntry;
  species: FishSpecies | undefined;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  pitch: number;
  depth: number; // 0 (back) .. 1 (front)
  drawW: number;
  drawH: number;
  cruiseSpeed: number;
  swimPhase: number;
  bobFreq: number;
  bobAmp: number;
  targetX: number;
  targetY: number;
  waypointTimer: number;
  glideTimer: number;
  wiggleTimer: number;
  happyTimer: number;
  targetPelletId: number | null;
  sparkleCooldown: number;
}

interface FoodPellet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  age: number;
  maxAge: number;
  settled: boolean;
}

interface TankBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  wobbleAmp: number;
  alpha: number;
  tint: string;
}

interface TankSparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'star' | 'crumb';
}

interface SurfaceRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface AmbientMote {
  u: number; // 0..1
  v: number; // 0..1
  vu: number;
  vv: number;
  size: number;
  phase: number;
  speed: number;
  bright: boolean;
}

interface KelpBlade {
  u: number; // 0..1 horizontal anchor
  heightRatio: number; // fraction of tank height
  width: number;
  segments: number;
  phase: number;
  speed: number;
  lean: number;
  foreground: boolean;
  toneIndex: number;
}

interface LightShaft {
  uTop: number;
  widthTop: number;
  widthBottom: number;
  slant: number;
  phase: number;
  speed: number;
  alpha: number;
}

interface BubbleVent {
  u: number;
  vOffset: number; // slightly above seabed
  cooldown: number;
  minInterval: number;
  maxInterval: number;
}

interface ThemePalette {
  waterStops: [number, string][];
  surfaceHighlight: string;
  surfaceBand: string;
  shaftRgb: string;
  seabedTop: string;
  seabedBottom: string;
  seabedRidge: string;
  kelpTones: [string, string, string];
  motePrimary: string;
  moteSecondary: string;
  bubbleTint: string;
  vignetteColor: string;
}

const THEME_PALETTES: Record<AquariumThemeId, ThemePalette> = {
  coral_reef: {
    waterStops: [
      [0.0, '#46d8dc'],
      [0.16, '#1fa5b8'],
      [0.54, '#116e89'],
      [1.0, '#093c53']
    ],
    surfaceHighlight: 'rgba(226, 253, 255, 0.72)',
    surfaceBand: 'rgba(138, 244, 248, 0.24)',
    shaftRgb: '202, 250, 244',
    seabedTop: '#8e8462',
    seabedBottom: '#4d4a3a',
    seabedRidge: '#13546c',
    kelpTones: ['#269870', '#38b584', '#1d765c'],
    motePrimary: '#d4faf2',
    moteSecondary: '#fff2be',
    bubbleTint: 'rgba(218, 250, 255, 0.85)',
    vignetteColor: 'rgba(4, 24, 36, 0.42)'
  },
  wreck_grotto: {
    waterStops: [
      [0.0, '#27595d'],
      [0.2, '#173e44'],
      [0.62, '#0c262e'],
      [1.0, '#06151b']
    ],
    surfaceHighlight: 'rgba(182, 232, 224, 0.5)',
    surfaceBand: 'rgba(116, 188, 178, 0.16)',
    shaftRgb: '176, 226, 214',
    seabedTop: '#263f41',
    seabedBottom: '#101f22',
    seabedRidge: '#0e282e',
    kelpTones: ['#1b6b59', '#298770', '#134d42'],
    motePrimary: '#72f0c4',
    moteSecondary: '#b2e8da',
    bubbleTint: 'rgba(182, 238, 226, 0.78)',
    vignetteColor: 'rgba(3, 12, 16, 0.56)'
  },
  abyss_aurora: {
    waterStops: [
      [0.0, '#182c5c'],
      [0.24, '#0f1b42'],
      [0.64, '#090f2b'],
      [1.0, '#040614']
    ],
    surfaceHighlight: 'rgba(148, 244, 232, 0.58)',
    surfaceBand: 'rgba(128, 176, 255, 0.18)',
    shaftRgb: '130, 242, 226',
    seabedTop: '#191f38',
    seabedBottom: '#080a16',
    seabedRidge: '#101530',
    kelpTones: ['#1a4563', '#235e82', '#173452'],
    motePrimary: '#76f2eb',
    moteSecondary: '#f6d884',
    bubbleTint: 'rgba(164, 236, 255, 0.8)',
    vignetteColor: 'rgba(2, 4, 14, 0.62)'
  }
};

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w * 0.5, h * 0.5);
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

export class AquariumCanvas {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly onFishInspect?: (entry: AquariumFishEntry) => void;

  private theme: AquariumThemeId = 'coral_reef';
  private fishMap = new Map<string, TankFish>();
  private fishList: TankFish[] = [];

  private pellets: FoodPellet[] = [];
  private nextPelletId = 1;
  private bubbles: TankBubble[] = [];
  private sparkles: TankSparkle[] = [];
  private ripples: SurfaceRipple[] = [];

  private motes: AmbientMote[] = [];
  private kelpBlades: KelpBlade[] = [];
  private lightShafts: LightShaft[] = [];
  private bubbleVents: BubbleVent[] = [];

  private width = 640;
  private height = 360;
  private dpr = 1;
  private time = 0;
  private lastFrameMs = 0;
  private rafId: number | null = null;
  private listenersBound = false;
  private resizeObserver: ResizeObserver | null = null;

  private pointerX = -9999;
  private pointerY = -9999;
  private hoveredUid: string | null = null;
  private inspectedUid: string | null = null;
  private inspectedTimer = 0;

  private readonly handlePointerMove = (ev: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointerX = ((ev.clientX - rect.left) / rect.width) * this.width;
    this.pointerY = ((ev.clientY - rect.top) / rect.height) * this.height;
    const hit = this.hitTestFish(this.pointerX, this.pointerY);
    this.hoveredUid = hit ? hit.uid : null;
    this.canvas.style.cursor = this.hoveredUid ? 'pointer' : '';
  };

  private readonly handlePointerLeave = (): void => {
    this.pointerX = -9999;
    this.pointerY = -9999;
    this.hoveredUid = null;
    this.canvas.style.cursor = '';
  };

  private readonly handleWindowResize = (): void => {
    this.resize();
  };

  constructor(canvas: HTMLCanvasElement, onFishInspect?: (entry: AquariumFishEntry) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onFishInspect = onFishInspect;

    this.initEnvironment();
    this.resize();
    this.bindListeners();
  }

  public setData(theme: AquariumThemeId, fish: AquariumFishEntry[]): void {
    this.theme = theme;

    const incomingUids = new Set<string>();
    const nextMap = new Map<string, TankFish>();

    for (let i = 0; i < fish.length; i++) {
      const entry = fish[i];
      incomingUids.add(entry.uid);
      getFishSpriteImage(entry.fishId);

      const existing = this.fishMap.get(entry.uid);
      if (existing) {
        existing.entry = entry;
        existing.species = FISH_MAP[entry.fishId];
        this.applyFishDimensions(existing);
        nextMap.set(entry.uid, existing);
      } else {
        const created = this.createTankFish(entry, i, fish.length);
        nextMap.set(entry.uid, created);
      }
    }

    this.fishMap = nextMap;
    this.fishList = Array.from(nextMap.values()).sort((a, b) => a.depth - b.depth);

    if (this.hoveredUid && !incomingUids.has(this.hoveredUid)) {
      this.hoveredUid = null;
    }
    if (this.inspectedUid && !incomingUids.has(this.inspectedUid)) {
      this.inspectedUid = null;
      this.inspectedTimer = 0;
    }

    // If not currently animating yet, draw an immediate fresh frame so first paint is never blank.
    if (this.rafId === null) {
      this.render();
    }
  }

  public dropFoodAt(
    clientX: number,
    clientY: number
  ): { fedFishCount: number; inspectedFish?: AquariumFishEntry } {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return { fedFishCount: 0 };
    }

    const lx = clamp(((clientX - rect.left) / rect.width) * this.width, 14, this.width - 14);
    const ly = clamp(((clientY - rect.top) / rect.height) * this.height, 14, this.height - 14);

    // 1. Direct fish tap/click -> inspect + happy wiggle
    const hitFish = this.hitTestFish(lx, ly);
    if (hitFish) {
      this.inspectedUid = hitFish.uid;
      this.inspectedTimer = 4.2;
      hitFish.wiggleTimer = 0.85;
      hitFish.happyTimer = 1.65;
      hitFish.vy -= 18;
      hitFish.vx += hitFish.facing * 24;

      const speciesAccent = hitFish.entry.starSerial
        ? '#f5a8c4'
        : hitFish.entry.isShiny
          ? '#ffe98a'
          : FISH_GRADES[hitFish.entry.grade].color;
      this.spawnBubbleBurst(hitFish.x + hitFish.facing * hitFish.drawW * 0.2, hitFish.y - 6, 7);
      this.spawnSparkleBurst(hitFish.x, hitFish.y, 7, speciesAccent, 'star');
      this.onFishInspect?.(hitFish.entry);
      return { fedFishCount: 0, inspectedFish: hitFish.entry };
    }

    // 2. Open-water tap/click -> drop 5 golden food pellets + splash bubbles + attract nearby fish
    const waterTop = this.getWaterTopY();
    const seabedY = this.getSeabedTopY();
    const dropY = clamp(ly, waterTop + 8, seabedY - 22);
    const spawnedIds: number[] = [];

    for (let i = 0; i < 5; i++) {
      const id = this.nextPelletId++;
      const spreadAngle = ((i - 2) / 2.2) * 0.8 + randRange(-0.25, 0.25);
      this.pellets.push({
        id,
        x: clamp(lx + (i - 2) * 7 + randRange(-5, 5), 18, this.width - 18),
        y: clamp(dropY + randRange(-6, 6), waterTop + 6, seabedY - 18),
        vx: Math.sin(spreadAngle) * randRange(12, 26),
        vy: randRange(24, 38),
        size: randRange(3.1, 4.3),
        phase: randRange(0, Math.PI * 2),
        age: 0,
        maxAge: randRange(10.5, 13.5),
        settled: false
      });
      spawnedIds.push(id);
    }

    // Cap total pellets to keep dense clicking silky-smooth
    if (this.pellets.length > 35) {
      this.pellets.splice(0, this.pellets.length - 35);
    }

    // Spawn delicate splash bubbles & expanding water ring
    this.spawnBubbleBurst(lx, dropY, 8);
    this.ripples.push({
      x: lx,
      y: dropY,
      radius: 4,
      maxRadius: 34,
      life: 0,
      maxLife: 0.65,
      color: 'rgba(232, 248, 255, 0.62)'
    });
    if (dropY < waterTop + 42) {
      this.ripples.push({
        x: lx,
        y: waterTop + 3,
        radius: 6,
        maxRadius: 48,
        life: 0,
        maxLife: 0.78,
        color: 'rgba(255, 240, 186, 0.58)'
      });
    }
    if (this.ripples.length > 16) {
      this.ripples.splice(0, this.ripples.length - 16);
    }

    // Direct nearby fish toward the freshly dropped pellets
    const awarenessRadius = Math.max(this.width * 0.62, 300);
    const ranked = this.fishList
      .map((f) => ({ fish: f, dist: Math.hypot(f.x - lx, f.y - dropY) }))
      .sort((a, b) => a.dist - b.dist);

    let fedFishCount = 0;
    for (let i = 0; i < ranked.length; i++) {
      const { fish, dist } = ranked[i];
      // Always alert nearby fish, and ensure at least the 2 closest fish notice food in wide tanks
      if (dist <= awarenessRadius || i < 2) {
        fish.targetPelletId = spawnedIds[i % spawnedIds.length];
        fish.glideTimer = 0;
        fedFishCount += 1;
      }
    }

    return { fedFishCount };
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.floor(rect.width || this.canvas.clientWidth || 640);
    const cssH = Math.floor(rect.height || this.canvas.clientHeight || 360);
    const nextW = Math.max(240, cssW);
    const nextH = Math.max(180, cssH);
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

    const prevW = this.width;
    const prevH = this.height;
    this.width = nextW;
    this.height = nextH;
    this.dpr = nextDpr;

    const targetPixelW = Math.floor(this.width * this.dpr);
    const targetPixelH = Math.floor(this.height * this.dpr);
    if (this.canvas.width !== targetPixelW || this.canvas.height !== targetPixelH) {
      this.canvas.width = targetPixelW;
      this.canvas.height = targetPixelH;
    }

    const scaleX = prevW > 0 ? this.width / prevW : 1;
    const scaleY = prevH > 0 ? this.height / prevH : 1;
    const waterTop = this.getWaterTopY();
    const seabedY = this.getSeabedTopY();

    for (const fish of this.fishList) {
      this.applyFishDimensions(fish);
      const marginX = Math.max(26, fish.drawW * 0.45);
      const minY = waterTop + fish.drawH * 0.5;
      const maxY = Math.max(minY + 12, seabedY - fish.drawH * 0.52);
      fish.x = clamp(fish.x * scaleX, marginX, Math.max(marginX, this.width - marginX));
      fish.y = clamp(fish.y * scaleY, minY, maxY);
      fish.targetX = clamp(fish.targetX * scaleX, marginX, Math.max(marginX, this.width - marginX));
      fish.targetY = clamp(fish.targetY * scaleY, minY, maxY);
    }

    if (this.rafId === null) {
      this.render();
    }
  }

  public start(): void {
    this.bindListeners();
    this.resize();
    if (this.rafId !== null) return;

    this.lastFrameMs = performance.now();
    const tick = (now: number): void => {
      if (this.rafId === null) return;
      const dt = clamp((now - this.lastFrameMs) / 1000, 0.001, 0.05);
      this.lastFrameMs = now;
      this.update(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindListeners();
    this.pellets.length = 0;
    this.bubbles.length = 0;
    this.sparkles.length = 0;
    this.ripples.length = 0;
    this.hoveredUid = null;
    this.inspectedUid = null;
    this.inspectedTimer = 0;
    this.canvas.style.cursor = '';
  }

  // ==================== Setup & Lifecycle Helpers ====================

  private bindListeners(): void {
    if (this.listenersBound) return;
    this.listenersBound = true;
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);
    window.addEventListener('resize', this.handleWindowResize);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.resize();
      });
      this.resizeObserver.observe(this.canvas);
    }
  }

  private unbindListeners(): void {
    if (!this.listenersBound) return;
    this.listenersBound = false;
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    window.removeEventListener('resize', this.handleWindowResize);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  private initEnvironment(): void {
    // 5 diagonal light shafts across the water column
    this.lightShafts = [
      { uTop: 0.14, widthTop: 0.06, widthBottom: 0.16, slant: 0.09, phase: 0.3, speed: 0.48, alpha: 0.13 },
      { uTop: 0.32, widthTop: 0.08, widthBottom: 0.21, slant: 0.11, phase: 1.5, speed: 0.38, alpha: 0.16 },
      { uTop: 0.52, widthTop: 0.07, widthBottom: 0.18, slant: 0.1, phase: 2.8, speed: 0.44, alpha: 0.14 },
      { uTop: 0.71, widthTop: 0.09, widthBottom: 0.22, slant: 0.12, phase: 4.1, speed: 0.35, alpha: 0.15 },
      { uTop: 0.87, widthTop: 0.05, widthBottom: 0.14, slant: 0.08, phase: 5.2, speed: 0.52, alpha: 0.11 }
    ];

    // Layered seagrass / kelp blades anchored along the floor
    this.kelpBlades = [];
    const kelpClusters = [0.05, 0.08, 0.11, 0.19, 0.22, 0.35, 0.64, 0.77, 0.8, 0.89, 0.92, 0.95];
    for (let i = 0; i < kelpClusters.length; i++) {
      const baseU = kelpClusters[i];
      const countInCluster = i % 3 === 0 ? 3 : 2;
      for (let j = 0; j < countInCluster; j++) {
        this.kelpBlades.push({
          u: clamp(baseU + (j - 1) * 0.014 + randRange(-0.005, 0.005), 0.02, 0.98),
          heightRatio: randRange(0.16, 0.34),
          width: randRange(4.5, 8.5),
          segments: 6,
          phase: randRange(0, Math.PI * 2),
          speed: randRange(0.9, 1.55),
          lean: randRange(-0.18, 0.22),
          foreground: j === 0 && (i < 3 || i >= kelpClusters.length - 3),
          toneIndex: (i + j) % 3
        });
      }
    }

    // Soft drifting plankton / bioluminescent motes
    this.motes = [];
    for (let i = 0; i < 42; i++) {
      this.motes.push({
        u: Math.random(),
        v: randRange(0.08, 0.86),
        vu: randRange(-0.009, 0.012),
        vv: randRange(-0.006, 0.005),
        size: randRange(1.2, 2.9),
        phase: randRange(0, Math.PI * 2),
        speed: randRange(0.8, 2.2),
        bright: i % 4 === 0
      });
    }

    // 3 gentle rising oxygen bubble vents
    this.bubbleVents = [
      { u: 0.14, vOffset: 0.04, cooldown: randRange(0.1, 0.6), minInterval: 0.32, maxInterval: 0.95 },
      { u: 0.56, vOffset: 0.03, cooldown: randRange(0.2, 0.8), minInterval: 0.45, maxInterval: 1.25 },
      { u: 0.84, vOffset: 0.05, cooldown: randRange(0.15, 0.7), minInterval: 0.34, maxInterval: 0.98 }
    ];

    // Seed a handful of bubbles already mid-rise so tank looks alive on frame 1
    for (let i = 0; i < 12; i++) {
      const vent = this.bubbleVents[i % this.bubbleVents.length];
      this.bubbles.push({
        x: vent.u * this.width + randRange(-14, 14),
        y: randRange(this.height * 0.14, this.height * 0.84),
        vx: randRange(-4, 4),
        vy: -randRange(26, 52),
        radius: randRange(1.8, 4.6),
        phase: randRange(0, Math.PI * 2),
        wobbleAmp: randRange(5, 13),
        alpha: randRange(0.32, 0.72),
        tint: THEME_PALETTES[this.theme].bubbleTint
      });
    }
  }

  private getWaterTopY(): number {
    return Math.max(14, this.height * 0.068);
  }

  private getSeabedTopY(): number {
    return this.height * 0.865;
  }

  private createTankFish(entry: AquariumFishEntry, index: number, total: number): TankFish {
    const species = FISH_MAP[entry.fishId];
    const depth = total <= 1 ? 0.58 : clamp(0.15 + (index / Math.max(1, total - 1)) * 0.78 + randRange(-0.08, 0.08), 0.12, 0.96);
    const facing: 1 | -1 = Math.random() < 0.5 ? 1 : -1;

    const behavior = species?.fightBehavior ?? 'agile';
    const baseSpeed =
      behavior === 'sprinter' || behavior === 'agile'
        ? randRange(36, 52)
        : behavior === 'jumper'
          ? randRange(32, 46)
          : behavior === 'leviathan'
            ? randRange(20, 30)
            : randRange(26, 38);

    const fish: TankFish = {
      uid: entry.uid,
      entry,
      species,
      x: this.width * 0.5,
      y: this.height * 0.5,
      vx: facing * baseSpeed * 0.7,
      vy: randRange(-6, 6),
      facing,
      pitch: 0,
      depth,
      drawW: 84,
      drawH: 56,
      cruiseSpeed: baseSpeed * (0.88 + depth * 0.2),
      swimPhase: randRange(0, Math.PI * 2),
      bobFreq: randRange(1.5, 2.5),
      bobAmp: randRange(2.2, 4.6),
      targetX: this.width * 0.5,
      targetY: this.height * 0.5,
      waypointTimer: randRange(1.5, 4.2),
      glideTimer: 0,
      wiggleTimer: 0,
      happyTimer: 0,
      targetPelletId: null,
      sparkleCooldown: randRange(0.12, 0.35)
    };

    this.applyFishDimensions(fish);

    // Spread newly added fish cleanly across horizontal slots & preferred depth band
    const marginX = Math.max(36, fish.drawW * 0.55);
    const slotU = total > 1 ? (index + 0.5) / total : 0.5;
    fish.x = clamp(
      slotU * this.width + randRange(-this.width * 0.14, this.width * 0.14),
      marginX,
      Math.max(marginX, this.width - marginX)
    );
    fish.y = this.pickPreferredY(fish);
    this.pickNewWaypoint(fish);
    return fish;
  }

  private applyFishDimensions(fish: TankFish): void {
    const species = fish.species;
    const rawLen = fish.entry.lengthCm || species?.minLengthCm || 42;
    // Logarithmic scaling so small coral fish stay vivid and giant pelagics feel majestic without filling the tank
    const logLen = Math.log10(Math.max(12, rawLen));
    const sizeNorm = clamp((logLen - 1.2) / 1.55, 0, 1);

    const crownBonus =
      fish.entry.crown === 'SSS'
        ? 0.08
        : fish.entry.crown === 'S+'
          ? 0.05
          : fish.entry.crown === 'S'
            ? 0.03
            : 0;
    const tankScale = clamp(this.height / 360, 0.74, 1.24);
    const depthScale = 0.88 + fish.depth * 0.18;
    const rawW = (62 + (sizeNorm + crownBonus) * 76) * tankScale * depthScale;

    fish.drawW = clamp(rawW, 56, 148);
    fish.drawH = fish.drawW * 0.68;
  }

  private pickPreferredY(fish: TankFish): number {
    const waterTop = this.getWaterTopY();
    const seabedY = this.getSeabedTopY();
    const minY = waterTop + fish.drawH * 0.54;
    const maxY = Math.max(minY + 18, seabedY - fish.drawH * 0.58);
    const span = maxY - minY;

    const layer = fish.species?.depthLayer ?? 'mid';
    if (layer === 'surface') {
      return minY + span * randRange(0.08, 0.52);
    }
    if (layer === 'deep') {
      return minY + span * randRange(0.42, 0.92);
    }
    return minY + span * randRange(0.18, 0.78);
  }

  private pickNewWaypoint(fish: TankFish): void {
    const marginX = Math.max(38, fish.drawW * 0.58);
    const usableW = Math.max(40, this.width - marginX * 2);

    // Bias waypoint toward opposite horizontal half so fish gracefully traverse the tank
    const preferRight = fish.x < this.width * 0.5 ? Math.random() < 0.78 : Math.random() < 0.22;
    fish.targetX = preferRight
      ? marginX + usableW * randRange(0.52, 0.96)
      : marginX + usableW * randRange(0.04, 0.48);
    fish.targetY = this.pickPreferredY(fish);
    fish.waypointTimer = randRange(3.4, 7.2);
  }

  private hitTestFish(lx: number, ly: number): TankFish | null {
    // Check front-to-back (reverse of depth-sorted render order)
    for (let i = this.fishList.length - 1; i >= 0; i--) {
      const f = this.fishList[i];
      const bobY = Math.sin(this.time * f.bobFreq + f.swimPhase) * f.bobAmp;
      const rx = Math.max(36, f.drawW * 0.56);
      const ry = Math.max(28, f.drawH * 0.62);
      const dx = (lx - f.x) / rx;
      const dy = (ly - (f.y + bobY)) / ry;
      if (dx * dx + dy * dy <= 1) {
        return f;
      }
    }
    return null;
  }

  private spawnBubbleBurst(x: number, y: number, count: number): void {
    const tint = THEME_PALETTES[this.theme].bubbleTint;
    for (let i = 0; i < count; i++) {
      this.bubbles.push({
        x: x + randRange(-10, 10),
        y: y + randRange(-8, 8),
        vx: randRange(-18, 18),
        vy: -randRange(32, 68),
        radius: randRange(1.8, 4.4),
        phase: randRange(0, Math.PI * 2),
        wobbleAmp: randRange(4, 11),
        alpha: randRange(0.45, 0.85),
        tint
      });
    }
    if (this.bubbles.length > 96) {
      this.bubbles.splice(0, this.bubbles.length - 96);
    }
  }

  private spawnSparkleBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    kind: 'star' | 'crumb'
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + randRange(-0.35, 0.35);
      const spd = kind === 'crumb' ? randRange(14, 38) : randRange(18, 48);
      this.sparkles.push({
        x: x + randRange(-6, 6),
        y: y + randRange(-6, 6),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'star' ? 10 : 4),
        size: kind === 'star' ? randRange(3.2, 5.8) : randRange(1.8, 3.2),
        life: 0,
        maxLife: kind === 'star' ? randRange(0.55, 0.95) : randRange(0.35, 0.65),
        color,
        kind
      });
    }
    if (this.sparkles.length > 90) {
      this.sparkles.splice(0, this.sparkles.length - 90);
    }
  }

  // ==================== Simulation Update (60fps) ====================

  private update(dt: number): void {
    this.time += dt;

    if (this.inspectedTimer > 0) {
      this.inspectedTimer = Math.max(0, this.inspectedTimer - dt);
      if (this.inspectedTimer === 0) {
        this.inspectedUid = null;
      }
    }

    this.updateAmbientMotes(dt);
    this.updateBubbleVents(dt);
    this.updateBubbles(dt);
    this.updatePellets(dt);
    this.updateFish(dt);
    this.updateSparkles(dt);
    this.updateRipples(dt);

    // Refresh hover highlight against moving fish while cursor is over canvas
    if (this.pointerX >= 0 && this.pointerY >= 0) {
      const hit = this.hitTestFish(this.pointerX, this.pointerY);
      const nextUid = hit ? hit.uid : null;
      if (nextUid !== this.hoveredUid) {
        this.hoveredUid = nextUid;
        this.canvas.style.cursor = nextUid ? 'pointer' : '';
      }
    }
  }

  private updateAmbientMotes(dt: number): void {
    for (const m of this.motes) {
      m.u += (m.vu + Math.sin(this.time * 0.4 + m.phase) * 0.004) * dt;
      m.v += (m.vv + Math.cos(this.time * 0.35 + m.phase) * 0.003) * dt;
      if (m.u < -0.02) m.u = 1.02;
      if (m.u > 1.02) m.u = -0.02;
      if (m.v < 0.08) m.v = 0.85;
      if (m.v > 0.86) m.v = 0.09;
    }
  }

  private updateBubbleVents(dt: number): void {
    const seabedY = this.getSeabedTopY();
    const tint = THEME_PALETTES[this.theme].bubbleTint;

    for (const vent of this.bubbleVents) {
      vent.cooldown -= dt;
      if (vent.cooldown <= 0) {
        vent.cooldown = randRange(vent.minInterval, vent.maxInterval);
        const burst = Math.random() < 0.32 ? 2 : 1;
        for (let i = 0; i < burst; i++) {
          this.bubbles.push({
            x: vent.u * this.width + randRange(-8, 8),
            y: seabedY - vent.vOffset * this.height + randRange(-4, 4),
            vx: randRange(-4, 4),
            vy: -randRange(26, 48),
            radius: randRange(1.6, 4.2),
            phase: randRange(0, Math.PI * 2),
            wobbleAmp: randRange(5, 14),
            alpha: randRange(0.32, 0.72),
            tint
          });
        }
      }
    }
  }

  private updateBubbles(dt: number): void {
    const waterTop = this.getWaterTopY();
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.vx *= Math.max(0, 1 - dt * 2.2);
      b.x += (b.vx + Math.sin(this.time * 2.4 + b.phase) * b.wobbleAmp) * dt;
      b.y += b.vy * dt;
      if (b.y <= waterTop + 2) {
        this.bubbles.splice(i, 1);
      }
    }
  }

  private updatePellets(dt: number): void {
    const seabedY = this.getSeabedTopY();
    for (let i = this.pellets.length - 1; i >= 0; i--) {
      const p = this.pellets[i];
      p.age += dt;
      if (!p.settled) {
        p.vx *= Math.max(0, 1 - dt * 2.4);
        p.x = clamp(
          p.x + (p.vx + Math.sin(this.time * 2.6 + p.phase) * 9) * dt,
          16,
          this.width - 16
        );
        p.y += p.vy * dt;
        if (p.y >= seabedY - 5) {
          p.y = seabedY - 5;
          p.settled = true;
          p.vx = 0;
          p.vy = 0;
        }
      }
      if (p.age >= p.maxAge) {
        this.pellets.splice(i, 1);
      }
    }
  }

  private updateFish(dt: number): void {
    const waterTop = this.getWaterTopY();
    const seabedY = this.getSeabedTopY();

    for (let i = 0; i < this.fishList.length; i++) {
      const f = this.fishList[i];
      const marginX = Math.max(30, f.drawW * 0.48);
      const minY = waterTop + f.drawH * 0.5;
      const maxY = Math.max(minY + 14, seabedY - f.drawH * 0.52);

      if (f.wiggleTimer > 0) f.wiggleTimer = Math.max(0, f.wiggleTimer - dt);
      if (f.happyTimer > 0) f.happyTimer = Math.max(0, f.happyTimer - dt);

      // Look for targeted or nearby food pellet
      let targetPellet: FoodPellet | null = null;
      if (f.targetPelletId !== null) {
        targetPellet = this.pellets.find((p) => p.id === f.targetPelletId) ?? null;
        if (!targetPellet) f.targetPelletId = null;
      }

      if (!targetPellet && this.pellets.length > 0) {
        let bestDist = Math.max(this.width * 0.55, 280);
        for (const p of this.pellets) {
          const d = Math.hypot(p.x - f.x, p.y - f.y);
          if (d < bestDist) {
            bestDist = d;
            targetPellet = p;
          }
        }
        if (targetPellet) {
          f.targetPelletId = targetPellet.id;
        }
      }

      let desiredVx = f.vx;
      let desiredVy = f.vy;

      if (targetPellet) {
        const dx = targetPellet.x - f.x;
        const dy = targetPellet.y - f.y;
        const dist = Math.hypot(dx, dy);
        const eatRadius = Math.max(20, f.drawW * 0.28);

        if (dist <= eatRadius) {
          // Consume pellet with cheerful bubble burst & golden crumbs!
          const pIdx = this.pellets.findIndex((p) => p.id === targetPellet!.id);
          if (pIdx !== -1) {
            const eaten = this.pellets[pIdx];
            this.pellets.splice(pIdx, 1);
            this.spawnBubbleBurst(eaten.x, eaten.y, 6);
            this.spawnSparkleBurst(eaten.x, eaten.y, 5, '#f8d675', 'crumb');
          }
          f.targetPelletId = null;
          f.wiggleTimer = 0.52;
          f.happyTimer = 1.25;
          f.waypointTimer = randRange(2.4, 4.8);
          this.pickNewWaypoint(f);
        } else {
          const chaseSpeed = f.cruiseSpeed * 1.9;
          desiredVx = (dx / dist) * chaseSpeed;
          desiredVy = (dy / dist) * chaseSpeed;
        }
      } else {
        f.waypointTimer -= dt;
        if (f.glideTimer > 0) {
          f.glideTimer = Math.max(0, f.glideTimer - dt);
          desiredVx = f.facing * f.cruiseSpeed * 0.42;
          desiredVy = Math.sin(this.time * 1.2 + f.swimPhase) * 6;
        } else {
          const dx = f.targetX - f.x;
          const dy = f.targetY - f.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 32 || f.waypointTimer <= 0) {
            if (Math.random() < 0.28) {
              f.glideTimer = randRange(0.9, 2.0);
            }
            this.pickNewWaypoint(f);
          }

          const nx = dist > 0.001 ? dx / dist : f.facing;
          const ny = dist > 0.001 ? dy / dist : 0;
          const speedEase = dist < 90 ? 0.55 + (dist / 90) * 0.45 : 1;
          desiredVx = nx * f.cruiseSpeed * speedEase;
          desiredVy = ny * f.cruiseSpeed * 0.65 * speedEase;
        }
      }

      // Gentle soft-separation so fish schools stay nicely readable
      let sepX = 0;
      let sepY = 0;
      for (let j = 0; j < this.fishList.length; j++) {
        if (i === j) continue;
        const other = this.fishList[j];
        const rx = f.x - other.x;
        const ry = f.y - other.y;
        const minSpace = (f.drawW + other.drawW) * 0.34;
        const dSq = rx * rx + ry * ry;
        if (dSq > 1 && dSq < minSpace * minSpace) {
          const d = Math.sqrt(dSq);
          const push = ((minSpace - d) / minSpace) * 24;
          sepX += (rx / d) * push;
          sepY += (ry / d) * push;
        }
      }

      // Smooth steering inertia
      const steerRate = targetPellet ? 4.4 : 2.1;
      const alpha = Math.min(1, dt * steerRate);
      f.vx += (desiredVx + sepX - f.vx) * alpha;
      f.vy += (desiredVy + sepY - f.vy) * alpha;

      // Soft boundary cushion
      if (f.x < marginX + 24) f.vx += 42 * dt;
      if (f.x > this.width - marginX - 24) f.vx -= 42 * dt;
      if (f.y < minY + 14) f.vy += 32 * dt;
      if (f.y > maxY - 14) f.vy -= 32 * dt;

      // Clamp max velocity
      const maxSpeed = f.cruiseSpeed * (targetPellet ? 2.25 : 1.45);
      const spd = Math.hypot(f.vx, f.vy);
      if (spd > maxSpeed) {
        f.vx = (f.vx / spd) * maxSpeed;
        f.vy = (f.vy / spd) * maxSpeed;
      }

      f.x = clamp(f.x + f.vx * dt, marginX * 0.8, Math.max(marginX * 0.8, this.width - marginX * 0.8));
      f.y = clamp(f.y + f.vy * dt, minY, maxY);

      // Hysteresis prevents rapid left-right flip jitter when velocity crosses zero
      if (f.vx > 6) {
        f.facing = 1;
      } else if (f.vx < -6) {
        f.facing = -1;
      }

      // Organic vertical pitch tilt matching climb/dive
      const targetPitch = clamp(Math.atan2(f.vy, Math.max(24, Math.abs(f.vx))) * 0.56, -0.34, 0.34);
      f.pitch += (targetPitch - f.pitch) * Math.min(1, dt * 7.5);

      // Gentle ambient shimmer trail for shiny & numbered star fish
      if (f.entry.isShiny || f.entry.starSerial) {
        f.sparkleCooldown -= dt;
        if (f.sparkleCooldown <= 0) {
          f.sparkleCooldown = randRange(0.28, 0.58);
          this.sparkles.push({
            x: f.x - f.facing * f.drawW * randRange(0.12, 0.38),
            y: f.y + randRange(-f.drawH * 0.25, f.drawH * 0.25),
            vx: -f.facing * randRange(4, 12),
            vy: -randRange(6, 16),
            size: randRange(2.4, 4.2),
            life: 0,
            maxLife: randRange(0.6, 1.0),
            color: f.entry.starSerial ? '#f7b2ca' : '#fff0a6',
            kind: 'star'
          });
        }
      }
    }
  }

  private updateSparkles(dt: number): void {
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life += dt;
      s.vx *= Math.max(0, 1 - dt * 1.8);
      s.vy *= Math.max(0, 1 - dt * 1.4);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life >= s.maxLife) {
        this.sparkles.splice(i, 1);
      }
    }
  }

  private updateRipples(dt: number): void {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.life += dt;
      const p = clamp(r.life / r.maxLife, 0, 1);
      r.radius = 4 + (r.maxRadius - 4) * (1 - (1 - p) * (1 - p));
      if (r.life >= r.maxLife) {
        this.ripples.splice(i, 1);
      }
    }
  }

  // ==================== Rendering (Layered Maritime Craft) ====================

  private render(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const pal = THEME_PALETTES[this.theme];

    this.drawWaterBackdrop(ctx, pal);
    if (this.theme === 'abyss_aurora') {
      this.drawAuroraRibbons(ctx);
    }
    this.drawLightShafts(ctx, pal);
    this.drawWaterSurface(ctx, pal);
    this.drawThemeSceneryBack(ctx, pal);
    this.drawKelpLayer(ctx, pal, false);
    this.drawAmbientMotes(ctx, pal);
    this.drawBubbles(ctx);
    this.drawFoodPellets(ctx);
    this.drawRipples(ctx);
    this.drawFishSchool(ctx);
    this.drawSparkles(ctx);
    this.drawSeabedFloor(ctx, pal);
    this.drawKelpLayer(ctx, pal, true);
    this.drawGlassTankOverlay(ctx, pal);
    this.drawActiveFishTag(ctx);

    ctx.restore();
  }

  private drawWaterBackdrop(ctx: CanvasRenderingContext2D, pal: ThemePalette): void {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    for (const [stop, color] of pal.waterStops) {
      grad.addColorStop(stop, color);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Theme-tuned radial depth bloom
    if (this.theme === 'coral_reef') {
      const bloom = ctx.createRadialGradient(
        this.width * 0.42,
        this.height * 0.04,
        10,
        this.width * 0.42,
        this.height * 0.14,
        this.width * 0.65
      );
      bloom.addColorStop(0, 'rgba(182, 252, 248, 0.34)');
      bloom.addColorStop(0.55, 'rgba(72, 212, 224, 0.1)');
      bloom.addColorStop(1, 'rgba(16, 108, 134, 0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, this.width, this.height);
    } else if (this.theme === 'wreck_grotto') {
      const mist = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.22,
        16,
        this.width * 0.5,
        this.height * 0.42,
        this.width * 0.62
      );
      mist.addColorStop(0, 'rgba(116, 198, 184, 0.15)');
      mist.addColorStop(1, 'rgba(8, 28, 34, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, this.width, this.height);
    } else {
      const abyssGlow = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.12,
        12,
        this.width * 0.5,
        this.height * 0.28,
        this.width * 0.68
      );
      abyssGlow.addColorStop(0, 'rgba(96, 168, 255, 0.18)');
      abyssGlow.addColorStop(0.6, 'rgba(116, 82, 210, 0.08)');
      abyssGlow.addColorStop(1, 'rgba(6, 10, 28, 0)');
      ctx.fillStyle = abyssGlow;
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  private drawAuroraRibbons(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const waterTop = this.getWaterTopY();
    const ribbons = [
      { yBase: waterTop + this.height * 0.06, amp: 14, freq: 2.3, speed: 0.45, color: '72, 244, 214', h: this.height * 0.22 },
      { yBase: waterTop + this.height * 0.11, amp: 18, freq: 1.7, speed: -0.34, color: '148, 118, 255', h: this.height * 0.24 },
      { yBase: waterTop + this.height * 0.03, amp: 10, freq: 3.1, speed: 0.58, color: '96, 224, 255', h: this.height * 0.16 }
    ];

    for (let rIdx = 0; rIdx < ribbons.length; rIdx++) {
      const r = ribbons[rIdx];
      const shimmer = 0.11 + 0.05 * Math.sin(this.time * 0.8 + rIdx * 1.9);
      const grad = ctx.createLinearGradient(0, r.yBase - 12, 0, r.yBase + r.h);
      grad.addColorStop(0, `rgba(${r.color}, 0)`);
      grad.addColorStop(0.28, `rgba(${r.color}, ${shimmer.toFixed(3)})`);
      grad.addColorStop(0.65, `rgba(${r.color}, ${(shimmer * 0.42).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${r.color}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      const steps = 22;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * this.width;
        const wave =
          Math.sin(u * Math.PI * r.freq + this.time * r.speed + rIdx) * r.amp +
          Math.cos(u * Math.PI * (r.freq * 1.6) - this.time * r.speed * 0.7) * (r.amp * 0.4);
        const y = r.yBase + wave;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = steps; i >= 0; i--) {
        const u = i / steps;
        const x = u * this.width;
        const wave =
          Math.sin(u * Math.PI * r.freq + this.time * r.speed + rIdx + 0.5) * (r.amp * 0.7);
        ctx.lineTo(x, r.yBase + r.h + wave);
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  private drawLightShafts(ctx: CanvasRenderingContext2D, pal: ThemePalette): void {
    const waterTop = this.getWaterTopY();
    const seabedY = this.getSeabedTopY();
    const themeIntensity =
      this.theme === 'coral_reef' ? 1.0 : this.theme === 'wreck_grotto' ? 0.55 : 0.42;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const shaft of this.lightShafts) {
      const sway = Math.sin(this.time * shaft.speed + shaft.phase) * 0.022;
      const pulse = 0.72 + 0.28 * Math.sin(this.time * (shaft.speed * 1.4) + shaft.phase * 1.3);
      const alpha = shaft.alpha * themeIntensity * pulse;

      const xTopLeft = (shaft.uTop + sway - shaft.widthTop * 0.5) * this.width;
      const xTopRight = (shaft.uTop + sway + shaft.widthTop * 0.5) * this.width;
      const xBotCenter = (shaft.uTop + shaft.slant + sway * 1.6) * this.width;
      const xBotLeft = xBotCenter - shaft.widthBottom * 0.5 * this.width;
      const xBotRight = xBotCenter + shaft.widthBottom * 0.5 * this.width;

      const grad = ctx.createLinearGradient(xTopLeft, waterTop, xBotCenter, seabedY);
      grad.addColorStop(0, `rgba(${pal.shaftRgb}, ${(alpha * 1.25).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${pal.shaftRgb}, ${(alpha * 0.48).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${pal.shaftRgb}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(xTopLeft, waterTop - 4);
      ctx.lineTo(xTopRight, waterTop - 4);
      ctx.lineTo(xBotRight, seabedY + 8);
      ctx.lineTo(xBotLeft, seabedY + 8);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  private drawWaterSurface(ctx: CanvasRenderingContext2D, pal: ThemePalette): void {
    const waterTop = this.getWaterTopY();
    ctx.save();

    // Translucent underside meniscus band
    ctx.fillStyle = pal.surfaceBand;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(this.width, 0);
    const steps = 28;
    for (let i = steps; i >= 0; i--) {
      const u = i / steps;
      const x = u * this.width;
      const y =
        waterTop +
        Math.sin(u * Math.PI * 5 + this.time * 1.6) * 2.8 +
        Math.cos(u * Math.PI * 9 - this.time * 2.1) * 1.2;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    // Crisp shimmering surface wave crest line
    ctx.strokeStyle = pal.surfaceHighlight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = u * this.width;
      const y =
        waterTop +
        Math.sin(u * Math.PI * 5 + this.time * 1.6) * 2.8 +
        Math.cos(u * Math.PI * 9 - this.time * 2.1) * 1.2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Subtle secondary caustic reflection dashes right below surface
    ctx.strokeStyle = pal.surfaceHighlight;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 9; i++) {
      const u = ((i * 0.125 + this.time * 0.018) % 1.06) - 0.03;
      const x = u * this.width;
      const len = 18 + (i % 3) * 12;
      const y = waterTop + 6 + Math.sin(this.time * 1.8 + i * 1.4) * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawThemeSceneryBack(ctx: CanvasRenderingContext2D, pal: ThemePalette): void {
    const seabedY = this.getSeabedTopY();
    const w = this.width;
    const h = this.height;

    ctx.save();

    // Distant silhouette reef / rocky shelf common base
    ctx.fillStyle = pal.seabedRidge;
    ctx.globalAlpha = 0.58;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, seabedY - h * 0.08);
    ctx.quadraticCurveTo(w * 0.18, seabedY - h * 0.21, w * 0.36, seabedY - h * 0.07);
    ctx.quadraticCurveTo(w * 0.56, seabedY - h * 0.16, w * 0.74, seabedY - h * 0.06);
    ctx.quadraticCurveTo(w * 0.89, seabedY - h * 0.2, w, seabedY - h * 0.09);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    if (this.theme === 'coral_reef') {
      // Pixel-styled layered staghorn & brain coral formations
      this.drawPixelCoralCluster(ctx, w * 0.12, seabedY + 4, h * 0.19, '#19697f', '#c87266');
      this.drawPixelCoralCluster(ctx, w * 0.27, seabedY + 6, h * 0.13, '#175d74', '#d89a64');
      this.drawPixelCoralCluster(ctx, w * 0.76, seabedY + 5, h * 0.18, '#19697f', '#cf7b78');
      this.drawPixelCoralCluster(ctx, w * 0.89, seabedY + 4, h * 0.15, '#15586f', '#c6945d');
    } else if (this.theme === 'wreck_grotto') {
      this.drawSunkenWreckScenery(ctx, seabedY);
    } else {
      this.drawAbyssThermalVents(ctx, seabedY);
    }

    ctx.restore();
  }

  private drawPixelCoralCluster(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    size: number,
    baseColor: string,
    tipColor: string
  ): void {
    const unit = Math.max(3, Math.round(size / 14));
    ctx.save();

    // Brain coral mound
    ctx.fillStyle = baseColor;
    ctx.globalAlpha = 0.78;
    const moundW = unit * 9;
    const moundH = unit * 4;
    ctx.fillRect(Math.round(cx - moundW * 0.5), Math.round(baseY - moundH), moundW, moundH);
    ctx.fillRect(
      Math.round(cx - moundW * 0.36),
      Math.round(baseY - moundH - unit * 1.4),
      Math.round(moundW * 0.72),
      Math.round(unit * 1.5)
    );

    // Branching pixel staghorn arms
    ctx.fillStyle = tipColor;
    ctx.globalAlpha = 0.52;
    const branches = [
      { ox: -3.2, h: 9.5, lean: -1.4 },
      { ox: -1.0, h: 12.2, lean: -0.3 },
      { ox: 1.5, h: 10.6, lean: 0.9 },
      { ox: 3.4, h: 7.8, lean: 1.6 }
    ];
    for (const b of branches) {
      const steps = Math.max(3, Math.floor(b.h * 0.6));
      for (let s = 0; s < steps; s++) {
        const frac = s / steps;
        const bx = cx + (b.ox + b.lean * frac) * unit;
        const by = baseY - moundH * 0.6 - frac * b.h * unit;
        const bw = Math.max(unit, Math.round(unit * (1.35 - frac * 0.45)));
        ctx.fillRect(Math.round(bx), Math.round(by), bw, Math.round(unit * 1.5));
      }
    }

    ctx.restore();
  }

  private drawSunkenWreckScenery(ctx: CanvasRenderingContext2D, seabedY: number): void {
    const w = this.width;
    const h = this.height;

    ctx.save();

    // Broken timber hull ribs rising from the left-back floor
    ctx.fillStyle = '#0d2329';
    ctx.strokeStyle = '#193940';
    ctx.lineWidth = Math.max(4, w * 0.01);
    ctx.lineCap = 'round';

    const ribAnchors = [0.08, 0.14, 0.21, 0.28, 0.35];
    for (let i = 0; i < ribAnchors.length; i++) {
      const rx = w * ribAnchors[i];
      const ribH = h * (0.31 - i * 0.036);
      ctx.beginPath();
      ctx.moveTo(rx, seabedY + 12);
      ctx.quadraticCurveTo(rx - 14 + i * 2, seabedY - ribH * 0.55, rx + 16 + i * 3, seabedY - ribH);
      ctx.stroke();
    }

    // Broken lower hull planking crossbeam
    ctx.fillStyle = 'rgba(14, 34, 40, 0.86)';
    ctx.beginPath();
    ctx.moveTo(w * 0.04, seabedY + 10);
    ctx.lineTo(w * 0.06, seabedY - h * 0.12);
    ctx.lineTo(w * 0.39, seabedY - h * 0.04);
    ctx.lineTo(w * 0.41, seabedY + 10);
    ctx.closePath();
    ctx.fill();

    // Faint tarnished brass porthole ring on the sunken hull
    const portX = w * 0.19;
    const portY = seabedY - h * 0.045;
    ctx.strokeStyle = 'rgba(166, 130, 64, 0.34)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(portX, portY, Math.max(6, h * 0.024), 0, Math.PI * 2);
    ctx.stroke();

    // Sunken anchor resting on right rocky floor
    const ax = w * 0.79;
    const ay = seabedY - h * 0.02;
    const aScale = clamp(h / 360, 0.72, 1.25);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(-0.34);
    ctx.strokeStyle = '#18343a';
    ctx.lineWidth = 5 * aScale;
    ctx.lineCap = 'round';
    // Shank
    ctx.beginPath();
    ctx.moveTo(0, -48 * aScale);
    ctx.lineTo(0, 6 * aScale);
    ctx.stroke();
    // Cross stock
    ctx.beginPath();
    ctx.moveTo(-16 * aScale, -36 * aScale);
    ctx.lineTo(16 * aScale, -36 * aScale);
    ctx.stroke();
    // Curved flukes
    ctx.beginPath();
    ctx.arc(0, -14 * aScale, 22 * aScale, 0.25 * Math.PI, 0.75 * Math.PI);
    ctx.stroke();
    // Ring
    ctx.lineWidth = 3 * aScale;
    ctx.beginPath();
    ctx.arc(0, -54 * aScale, 6 * aScale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  private drawAbyssThermalVents(ctx: CanvasRenderingContext2D, seabedY: number): void {
    const w = this.width;
    const h = this.height;
    const vents = [
      { u: 0.18, height: h * 0.17, width: w * 0.075, color: '86, 240, 228', core: '#7bf7ed' },
      { u: 0.56, height: h * 0.12, width: w * 0.06, color: '245, 198, 102', core: '#ffd984' },
      { u: 0.83, height: h * 0.19, width: w * 0.08, color: '146, 134, 255', core: '#b8a8ff' }
    ];

    ctx.save();
    for (let i = 0; i < vents.length; i++) {
      const v = vents[i];
      const cx = v.u * w;
      const topY = seabedY - v.height;
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 1.9 + i * 2.1);

      // Soft bioluminescent plume rising above chimney
      const plume = ctx.createRadialGradient(cx, topY, 2, cx, topY - 12, v.width * 1.45);
      plume.addColorStop(0, `rgba(${v.color}, ${(0.42 * pulse).toFixed(3)})`);
      plume.addColorStop(0.5, `rgba(${v.color}, ${(0.14 * pulse).toFixed(3)})`);
      plume.addColorStop(1, `rgba(${v.color}, 0)`);
      ctx.fillStyle = plume;
      ctx.beginPath();
      ctx.arc(cx, topY - 8, v.width * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Basalt thermal chimney silhouette
      ctx.fillStyle = '#0c1024';
      ctx.beginPath();
      ctx.moveTo(cx - v.width * 0.62, seabedY + 14);
      ctx.lineTo(cx - v.width * 0.24, topY);
      ctx.lineTo(cx + v.width * 0.22, topY + 2);
      ctx.lineTo(cx + v.width * 0.68, seabedY + 14);
      ctx.closePath();
      ctx.fill();

      // Glowing mineral vent lip
      ctx.fillStyle = v.core;
      ctx.globalAlpha = 0.55 + 0.3 * pulse;
      ctx.beginPath();
      ctx.ellipse(cx, topY + 2, v.width * 0.2, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  private drawKelpLayer(
    ctx: CanvasRenderingContext2D,
    pal: ThemePalette,
    foregroundOnly: boolean
  ): void {
    const seabedY = this.getSeabedTopY();
    ctx.save();

    for (const blade of this.kelpBlades) {
      if (blade.foreground !== foregroundOnly) continue;

      const baseX = blade.u * this.width;
      const baseY = seabedY + (foregroundOnly ? 12 : 5);
      const bladeH = this.height * blade.heightRatio * (foregroundOnly ? 0.85 : 1.0);
      const segH = bladeH / blade.segments;

      ctx.strokeStyle = pal.kelpTones[blade.toneIndex];
      ctx.lineCap = 'round';
      ctx.globalAlpha = foregroundOnly ? 0.78 : 0.62;

      let prevX = baseX;
      let prevY = baseY;
      for (let s = 1; s <= blade.segments; s++) {
        const frac = s / blade.segments;
        const sway =
          Math.sin(this.time * blade.speed + blade.phase + frac * 1.9) * (9 + frac * 14) * frac +
          blade.lean * bladeH * 0.32 * frac;
        const nx = baseX + sway;
        const ny = baseY - s * segH;

        ctx.lineWidth = Math.max(1.6, blade.width * (1 - frac * 0.72));
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        // Bioluminescent tips in abyss_aurora theme
        if (this.theme === 'abyss_aurora' && s === blade.segments) {
          const glow = 0.5 + 0.35 * Math.sin(this.time * 2.4 + blade.phase);
          ctx.fillStyle = blade.toneIndex === 1 ? '#b794ff' : '#74f5e8';
          ctx.globalAlpha = glow;
          ctx.beginPath();
          ctx.arc(nx, ny, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = foregroundOnly ? 0.78 : 0.62;
        }

        prevX = nx;
        prevY = ny;
      }
    }

    ctx.restore();
  }

  private drawAmbientMotes(ctx: CanvasRenderingContext2D, pal: ThemePalette): void {
    ctx.save();
    for (const m of this.motes) {
      const x = m.u * this.width;
      const y = m.v * this.height;
      const twinkle = 0.32 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * m.speed + m.phase));
      ctx.fillStyle = m.bright ? pal.moteSecondary : pal.motePrimary;
      ctx.globalAlpha = this.theme === 'coral_reef' ? twinkle * 0.45 : twinkle * 0.72;

      ctx.beginPath();
      ctx.arc(x, y, m.size, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glow halo on bright bioluminescent plankton/motes in deeper themes
      if (m.bright && this.theme !== 'coral_reef') {
        ctx.globalAlpha = twinkle * 0.22;
        ctx.beginPath();
        ctx.arc(x, y, m.size * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawBubbles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const b of this.bubbles) {
      ctx.strokeStyle = b.tint;
      ctx.globalAlpha = b.alpha;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny crisp specular highlight dot on upper-left of each bubble
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = b.alpha * 0.85;
      ctx.beginPath();
      ctx.arc(b.x - b.radius * 0.32, b.y - b.radius * 0.32, Math.max(0.7, b.radius * 0.28), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawFoodPellets(ctx: CanvasRenderingContext2D): void {
    if (this.pellets.length === 0) return;
    ctx.save();
    for (const p of this.pellets) {
      const fade = p.age > p.maxAge - 1.5 ? clamp((p.maxAge - p.age) / 1.5, 0, 1) : 1;
      ctx.globalAlpha = fade;

      // Soft golden halo
      const halo = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, p.size * 2.4);
      halo.addColorStop(0, 'rgba(255, 228, 134, 0.55)');
      halo.addColorStop(1, 'rgba(255, 210, 96, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Pellet core
      ctx.fillStyle = '#e8b954';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff4c2';
      ctx.beginPath();
      ctx.arc(p.x - p.size * 0.28, p.y - p.size * 0.28, p.size * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawRipples(ctx: CanvasRenderingContext2D): void {
    if (this.ripples.length === 0) return;
    ctx.save();
    for (const r of this.ripples) {
      const p = clamp(r.life / r.maxLife, 0, 1);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.lineWidth = Math.max(0.8, 2 * (1 - p));
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.44, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawFishSchool(ctx: CanvasRenderingContext2D): void {
    const seabedY = this.getSeabedTopY();

    for (const f of this.fishList) {
      const bobY = Math.sin(this.time * f.bobFreq + f.swimPhase) * f.bobAmp;
      const drawY = f.y + bobY;
      const isHighlighted = f.uid === this.hoveredUid || f.uid === this.inspectedUid;
      const wiggleOsc =
        f.wiggleTimer > 0 ? Math.sin(this.time * 30) * 0.16 * clamp(f.wiggleTimer / 0.85, 0, 1) : 0;
      const totalPitch = f.pitch + wiggleOsc;

      // Grounding shadow projected gently onto seabed below the fish
      const heightAboveFloor = Math.max(0, seabedY - drawY);
      const shadowFade = clamp(1 - heightAboveFloor / (this.height * 0.65), 0.08, 0.55);
      ctx.save();
      ctx.fillStyle = `rgba(3, 14, 22, ${(shadowFade * 0.36).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(
        f.x,
        seabedY + 5,
        f.drawW * (0.34 + (1 - shadowFade) * 0.12),
        Math.max(4, f.drawH * 0.11),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      // Sparkling aura behind shiny / numbered star fish (and subtle brass halo when highlighted)
      if (f.entry.isShiny || f.entry.starSerial || isHighlighted) {
        ctx.save();
        const auraR = Math.max(f.drawW, f.drawH) * 0.66;
        const aura = ctx.createRadialGradient(f.x, drawY, auraR * 0.1, f.x, drawY, auraR);
        if (f.entry.starSerial) {
          aura.addColorStop(0, 'rgba(246, 152, 188, 0.32)');
          aura.addColorStop(0.55, 'rgba(240, 202, 104, 0.14)');
          aura.addColorStop(1, 'rgba(240, 202, 104, 0)');
        } else if (f.entry.isShiny) {
          aura.addColorStop(0, 'rgba(255, 238, 146, 0.3)');
          aura.addColorStop(0.55, 'rgba(130, 240, 232, 0.13)');
          aura.addColorStop(1, 'rgba(130, 240, 232, 0)');
        } else {
          aura.addColorStop(0, 'rgba(232, 203, 136, 0.24)');
          aura.addColorStop(1, 'rgba(232, 203, 136, 0)');
        }
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(f.x, drawY, auraR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Note: drawFishSpriteOnCanvas applies rotate(rotation) BEFORE scale(-1, 1),
      // so flipping left negates pitch sign to keep dives nose-down and climbs nose-up.
      const flipX = f.facing < 0;
      const rotation = flipX ? -totalPitch : totalPitch;
      const depthAlpha = 0.88 + f.depth * 0.12;
      const glowColor = f.entry.starSerial
        ? '#f29cb8'
        : f.entry.isShiny
          ? '#ffe98a'
          : isHighlighted
            ? '#e8cb88'
            : undefined;

      drawFishSpriteOnCanvas(ctx, f.entry.fishId, f.x, drawY, f.drawW, f.drawH, {
        isShiny: f.entry.isShiny,
        flipX,
        rotation,
        glowColor,
        alpha: depthAlpha
      });

      // Orbiting astral 4-point sparkles for numbered star fish
      if (f.entry.starSerial) {
        ctx.save();
        for (let k = 0; k < 4; k++) {
          const ang = this.time * 2.1 + k * (Math.PI * 0.5) + f.swimPhase;
          const sx = f.x + Math.cos(ang) * f.drawW * 0.42;
          const sy = drawY + Math.sin(ang * 1.2) * f.drawH * 0.36;
          const sz = 3 + (k % 2) * 1.6;
          ctx.fillStyle = k % 2 === 0 ? '#ffe79c' : '#f69cbb';
          ctx.globalAlpha = 0.65 + 0.3 * Math.sin(this.time * 5 + k);
          this.drawFourPointStar(ctx, sx, sy, sz);
        }
        ctx.restore();
      }
    }
  }

  private drawSparkles(ctx: CanvasRenderingContext2D): void {
    if (this.sparkles.length === 0) return;
    ctx.save();
    for (const s of this.sparkles) {
      const p = clamp(s.life / s.maxLife, 0, 1);
      ctx.fillStyle = s.color;
      ctx.globalAlpha = (1 - p) * 0.92;
      if (s.kind === 'star') {
        this.drawFourPointStar(ctx, s.x, s.y, s.size * (1 - p * 0.35));
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (1 - p * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawFourPointStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
    const inner = r * 0.28;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + inner, cy - inner);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx + inner, cy + inner);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - inner, cy + inner);
    ctx.lineTo(cx - r, cy);
    ctx.lineTo(cx - inner, cy - inner);
    ctx.closePath();
    ctx.fill();
  }

  private drawSeabedFloor(ctx: CanvasRenderingContext2D, pal: ThemePalette): void {
    const seabedY = this.getSeabedTopY();
    const w = this.width;
    const h = this.height;

    ctx.save();

    const floorGrad = ctx.createLinearGradient(0, seabedY - 6, 0, h);
    floorGrad.addColorStop(0, pal.seabedTop);
    floorGrad.addColorStop(1, pal.seabedBottom);
    ctx.fillStyle = floorGrad;

    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, seabedY + 4);
    ctx.bezierCurveTo(w * 0.26, seabedY - 7, w * 0.48, seabedY + 10, w * 0.72, seabedY - 4);
    ctx.quadraticCurveTo(w * 0.88, seabedY - 10, w, seabedY + 3);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Soft dancing caustic ribbons projected on sandy coral_reef floor
    if (this.theme === 'coral_reef') {
      ctx.strokeStyle = 'rgba(210, 252, 246, 0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 0.18 + 0.06 + Math.sin(this.time * 0.55 + i) * 0.025) % 1) * w;
        const cy = seabedY + 8 + (i % 2) * 8;
        const rx = 20 + (i % 3) * 11;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, 3.2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Small pixel-styled seabed pebbles / mineral accents
    const pebbles = [0.09, 0.23, 0.38, 0.52, 0.67, 0.81, 0.93];
    for (let i = 0; i < pebbles.length; i++) {
      const px = pebbles[i] * w;
      const py = seabedY + 8 + (i % 3) * 7;
      ctx.fillStyle =
        this.theme === 'abyss_aurora' && i % 2 === 0
          ? 'rgba(122, 240, 232, 0.35)'
          : 'rgba(10, 24, 30, 0.34)';
      ctx.fillRect(Math.round(px), Math.round(py), 6 + (i % 3) * 3, 3 + (i % 2) * 2);
    }

    ctx.restore();
  }

  private drawGlassTankOverlay(ctx: CanvasRenderingContext2D, pal: ThemePalette): void {
    const w = this.width;
    const h = this.height;

    ctx.save();

    // Subtle glass-tank corner vignette
    const vignette = ctx.createRadialGradient(
      w * 0.5,
      h * 0.48,
      Math.min(w, h) * 0.34,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, pal.vignetteColor);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    // Delicate diagonal museum-glass sheen near upper-left corner
    const sheen = ctx.createLinearGradient(0, 0, w * 0.34, h * 0.36);
    sheen.addColorStop(0, 'rgba(232, 250, 255, 0.08)');
    sheen.addColorStop(0.5, 'rgba(232, 250, 255, 0.025)');
    sheen.addColorStop(1, 'rgba(232, 250, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.32, 0);
    ctx.lineTo(w * 0.14, h * 0.42);
    ctx.lineTo(0, h * 0.42);
    ctx.closePath();
    ctx.fill();

    // Subtle inner antique-brass frame rim
    ctx.strokeStyle = 'rgba(201, 164, 92, 0.24)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

    ctx.restore();
  }

  private drawActiveFishTag(ctx: CanvasRenderingContext2D): void {
    const targetUid = this.hoveredUid ?? this.inspectedUid;
    if (!targetUid) return;

    const fish = this.fishMap.get(targetUid);
    if (!fish) return;

    const isHovered = this.hoveredUid === targetUid;
    const tagAlpha = isHovered ? 1 : clamp(this.inspectedTimer / 0.65, 0, 1);
    if (tagAlpha <= 0.02) return;

    const speciesName = fish.species?.name ?? fish.entry.fishId;
    const gradeMeta = FISH_GRADES[fish.entry.grade] ?? FISH_GRADES.N;
    const badgeGlyph = fish.entry.starSerial ? ' ★' : fish.entry.isShiny ? ' ✦' : '';
    const titleText = `${speciesName}${badgeGlyph}`;
    const metaText = fish.entry.starSerial
      ? `${fish.entry.weightKg.toFixed(2)}kg · ${fish.entry.starSerial}`
      : `${fish.entry.weightKg.toFixed(2)}kg · ${fish.entry.grade} · ${fish.entry.crown}冠`;

    ctx.save();
    ctx.globalAlpha = tagAlpha;

    const titleFont = '600 12px "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    const metaFont = '500 10.5px "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

    ctx.font = titleFont;
    const titleW = ctx.measureText(titleText).width;
    ctx.font = metaFont;
    const metaW = ctx.measureText(metaText).width;

    const padX = 11;
    const dotSpace = 11;
    const boxW = Math.ceil(Math.max(titleW + dotSpace, metaW) + padX * 2);
    const boxH = 38;

    const bobY = Math.sin(this.time * fish.bobFreq + fish.swimPhase) * fish.bobAmp;
    const fishTopY = fish.y + bobY - fish.drawH * 0.54;
    const placeBelow = fishTopY - boxH - 12 < 8;

    const boxX = clamp(Math.round(fish.x - boxW * 0.5), 10, Math.max(10, this.width - boxW - 10));
    const boxY = placeBelow
      ? clamp(Math.round(fish.y + bobY + fish.drawH * 0.52 + 8), 10, this.height - boxH - 10)
      : clamp(Math.round(fishTopY - boxH - 8), 10, this.height - boxH - 10);

    // Vintage maritime slate plaque with antique satin brass border
    ctx.shadowColor = 'rgba(4, 10, 14, 0.55)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = 'rgba(13, 23, 30, 0.9)';
    drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 7);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(201, 164, 92, 0.72)';
    ctx.lineWidth = 1.1;
    drawRoundedRectPath(ctx, boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1, 7);
    ctx.stroke();

    // Subtle brass bevel inner top hairline
    ctx.strokeStyle = 'rgba(232, 203, 136, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(boxX + 7, boxY + 2);
    ctx.lineTo(boxX + boxW - 7, boxY + 2);
    ctx.stroke();

    // Small brass pointer notch toward the fish
    const notchX = clamp(fish.x, boxX + 12, boxX + boxW - 12);
    ctx.fillStyle = 'rgba(13, 23, 30, 0.92)';
    ctx.beginPath();
    if (placeBelow) {
      ctx.moveTo(notchX - 5, boxY + 1);
      ctx.lineTo(notchX, boxY - 5);
      ctx.lineTo(notchX + 5, boxY + 1);
    } else {
      ctx.moveTo(notchX - 5, boxY + boxH - 1);
      ctx.lineTo(notchX, boxY + boxH + 5);
      ctx.lineTo(notchX + 5, boxY + boxH - 1);
    }
    ctx.closePath();
    ctx.fill();

    // Grade color pip
    ctx.fillStyle = gradeMeta.color;
    ctx.beginPath();
    ctx.arc(boxX + padX + 3, boxY + 13.5, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Title text (parchment cream)
    ctx.font = titleFont;
    ctx.fillStyle = '#f3ead8';
    ctx.textBaseline = 'middle';
    ctx.fillText(titleText, boxX + padX + dotSpace, boxY + 14);

    // Metadata text (antique brass-gold)
    ctx.font = metaFont;
    ctx.fillStyle = '#d8bc7e';
    ctx.fillText(metaText, boxX + padX, boxY + 28.5);

    ctx.restore();
  }
}
