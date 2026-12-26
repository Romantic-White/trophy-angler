import { CHUM_MAP, RARITIES, ROD_MAP, SEA_MAP } from '../data/gameData';
import {
  ActiveChumState,
  ActiveFishFight,
  FishingPhase,
  FishingStyle,
  RodTierId,
  SeaId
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

interface AmbientSpec {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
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
  foamColor: string;
  deckV: (u: number) => number;
}

const SEA_WATER_PALETTES: Record<SeaId, SeaWaterPalette> = {
  coral: {
    horizonV: 0.425,
    shadowMultiply: 'rgba(10, 74, 96, 0.34)',
    shadowSoft: 'rgba(12, 92, 114, 0.16)',
    refractTint: 'rgba(34, 158, 178, 0.34)',
    glintColor: '#fffbe0',
    foamColor: '#e9fbff',
    deckV: (u) => 0.835 + Math.pow((u - 0.5) * 2, 2) * 0.105
  },
  storm: {
    horizonV: 0.43,
    shadowMultiply: 'rgba(8, 36, 52, 0.38)',
    shadowSoft: 'rgba(14, 52, 70, 0.18)',
    refractTint: 'rgba(26, 74, 92, 0.42)',
    glintColor: '#ffe4a3',
    foamColor: '#ddeef7',
    deckV: (u) => 0.685 + Math.pow(Math.abs(u - 0.5) * 2, 1.48) * 0.28
  },
  abyss: {
    horizonV: 0.365,
    shadowMultiply: 'rgba(5, 16, 36, 0.42)',
    shadowSoft: 'rgba(12, 42, 78, 0.2)',
    refractTint: 'rgba(22, 82, 118, 0.44)',
    glintColor: '#88e8ff',
    foamColor: '#b7dced',
    deckV: (u) => 0.695 + Math.max(0, Math.abs(u - 0.5) - 0.34) * 0.36
  },
  aurora: {
    horizonV: 0.425,
    shadowMultiply: 'rgba(10, 32, 64, 0.38)',
    shadowSoft: 'rgba(22, 64, 102, 0.18)',
    refractTint: 'rgba(42, 116, 158, 0.38)',
    glintColor: '#a6ffec',
    foamColor: '#e2f5ff',
    deckV: (u) => 0.728 + Math.pow(Math.abs(u - 0.5) * 2, 1.5) * 0.255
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
}

export class FishingCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImages = new Map<SeaId, HTMLImageElement>();
  private rodImages = new Map<'bamboo' | 'carbon' | 'gilded' | 'abyssal', HTMLImageElement>();
  private particles: Particle[] = [];
  private ripples: Ripple[] = [];
  private ambient: AmbientSpec[] = [];
  private shadows: SwimShadow[] = [];
  private shimmers: WaterShimmer[] = [];

  private width = 1280;
  private height = 800;
  private dpr = 1;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private hitstopTimer = 0;
  private flashAlpha = 0;
  private flashColor = '#ffd866';
  private time = 0;
  private rodWhip = 0;
  private reelSpin = 0;
  private lastSeaId: SeaId = 'coral';
  private lastBgRect: BgRect = { dx: 0, dy: 0, dw: 1280, dh: 800 };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.preloadBackgrounds();
    this.initAmbient();
    this.initShadows();
    this.initShimmers();
    this.resize();
  }

  private preloadBackgrounds(): void {
    (Object.keys(SEA_MAP) as SeaId[]).forEach((id) => {
      const img = new Image();
      img.src = SEA_MAP[id].bgAsset;
      this.bgImages.set(id, img);
    });
    (['bamboo', 'carbon', 'gilded', 'abyssal'] as const).forEach((rk) => {
      const img = new Image();
      img.src = `./assets/rods/${rk}.png`;
      this.rodImages.set(rk, img);
    });
  }

  private initAmbient(): void {
    this.ambient = [];
    for (let i = 0; i < 40; i++) {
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
    for (let i = 0; i < 34; i++) {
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

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(480, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
  }

  triggerShake(intensity: number, duration = 0.28): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  triggerHitstop(duration = 0.09, flashColor = '#ffe484'): void {
    this.hitstopTimer = Math.max(this.hitstopTimer, duration);
    this.flashAlpha = 0.48;
    this.flashColor = flashColor;
  }

  triggerRodWhip(): void {
    this.rodWhip = 1.0;
  }

  private mapWaterPoint(normX: number, normY: number): { x: number; y: number; depth: number } {
    const x = Math.max(24, Math.min(this.width - 24, normX * this.width));
    const hY = this.getHorizonY(this.lastSeaId, this.lastBgRect);
    const dY = this.getDeckArcY(x, this.lastSeaId, this.lastBgRect);
    // Remap gameplay normY (0.45..0.68) cleanly into visible water band (16%..82% between horizon and boat deck)
    const depth = Math.max(0.14, Math.min(0.84, (normY - 0.42) / 0.28));
    const y = hY + (dY - hY) * depth;
    return { x, y, depth };
  }

  spawnSplash(normX: number, normY: number, count = 16, color = '#e4f9ff', power = 1): void {
    const pt = this.mapWaterPoint(normX, normY);
    this.ripples.push({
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
      this.particles.push({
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

  spawnChumBurst(normX: number, normY: number, color: string): void {
    const pt = this.mapWaterPoint(normX, normY);
    for (let k = 0; k < 3; k++) {
      this.ripples.push({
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
      this.particles.push({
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

  spawnFuryLightning(normX: number, normY: number): void {
    const pt = this.mapWaterPoint(normX, normY);
    this.triggerHitstop(0.11, '#ffd857');
    this.triggerShake(13, 0.42);
    this.spawnSplash(normX, normY, 34, '#ffe066', 1.75);
    for (let i = 0; i < 36; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 115 + Math.random() * 250;
      this.particles.push({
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
    const overscan = 20;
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
    return Math.max(this.height * 0.25, Math.min(this.height * 0.55, bg.dy + bg.dh * pal.horizonV));
  }

  private getDeckArcY(screenX: number, seaId: SeaId, bg: BgRect): number {
    const pal = SEA_WATER_PALETTES[seaId];
    const u = Math.max(0, Math.min(1, (screenX - bg.dx) / Math.max(1, bg.dw)));
    const rawY = bg.dy + bg.dh * pal.deckV(u);
    return Math.max(this.height * 0.62, Math.min(this.height + 16, rawY));
  }

  private buildWaterClipPath(ctx: CanvasRenderingContext2D, seaId: SeaId, bg: BgRect): void {
    const hY = this.getHorizonY(seaId, bg);
    const steps = 28;
    ctx.beginPath();
    ctx.moveTo(-24, hY);
    ctx.lineTo(this.width + 24, hY);
    for (let i = steps; i >= 0; i--) {
      const sx = -24 + ((this.width + 48) * i) / steps;
      ctx.lineTo(sx, this.getDeckArcY(sx, seaId, bg));
    }
    ctx.closePath();
  }

  private buildDeckClipPath(ctx: CanvasRenderingContext2D, seaId: SeaId, bg: BgRect): void {
    const steps = 28;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const sx = -24 + ((this.width + 48) * i) / steps;
      const sy = this.getDeckArcY(sx, seaId, bg);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.lineTo(this.width + 24, this.height + 32);
    ctx.lineTo(-24, this.height + 32);
    ctx.closePath();
  }

  // ===== Main 6-Layer Physically Correct Render Pipeline =====

  render(dt: number, snap: CanvasRenderSnapshot): void {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      dt *= 0.15;
    }

    this.time += dt;
    this.rodWhip = Math.max(0, this.rodWhip - dt * 3.8);
    if (snap.isReeling && snap.phase === 'fighting') {
      this.reelSpin += dt * 20;
    } else if (snap.phase === 'casting') {
      this.reelSpin -= dt * 26;
    }

    const swellX = Math.sin(this.time * 0.85) * 3.0;
    const swellY = Math.cos(this.time * 1.15) * 2.5;
    this.lastSeaId = snap.seaId;
    const bgRect = this.computeBgRect(snap.seaId, swellX, swellY);
    this.lastBgRect = bgRect;

    this.updateParticlesAndWorld(dt, snap, bgRect);

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.imageSmoothingEnabled = false;

    // Screen shake
    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const mag = this.shakeIntensity * (0.4 + 0.6 * (this.shakeTime / 0.35));
      sx = (Math.random() - 0.5) * mag * 2;
      sy = (Math.random() - 0.5) * mag * 2;
    } else {
      this.shakeIntensity = 0;
    }
    ctx.translate(sx, sy);

    const rodGeom = this.computeRodGeometry(snap, swellX, swellY);

    // ------------------------------------------------------------------
    // LAYER 0: Background Pixel-Realistic Sea Painting + Sky Atmosphere
    // ------------------------------------------------------------------
    this.drawLayer0Background(ctx, snap.seaId, bgRect);
    this.drawSkyAndRainAmbient(ctx, snap.seaId, bgRect);

    // ------------------------------------------------------------------
    // LAYER 1: Underwater Depth Layer (STRICTLY clipped inside ocean band)
    // Organic S-curve perspective-flattened fish shadows in MULTIPLY blend
    // + Fighting underwater struggling shadow!
    // ------------------------------------------------------------------
    ctx.save();
    this.buildWaterClipPath(ctx, snap.seaId, bgRect);
    ctx.clip();
    this.drawLayer1UnderwaterShadows(ctx, snap, bgRect);
    ctx.restore();

    // ------------------------------------------------------------------
    // LAYER 2: Water Surface Optical Reflections, Wave Glints, Chum & Ripples
    // Drawn OVER Layer 1 fish shadows so highlights break across submerged fish!
    // ------------------------------------------------------------------
    ctx.save();
    this.buildWaterClipPath(ctx, snap.seaId, bgRect);
    ctx.clip();
    this.drawLayer2SurfaceOpticsAndRipples(ctx, snap, bgRect);
    ctx.restore();

    // ------------------------------------------------------------------
    // LAYER 3: Fishing Line, Refracted Bobber & Waterline-Clipped Breaching Fish
    // Regular fight keeps fish SUBMERGED; only leaps/fury breach above waterline!
    // ------------------------------------------------------------------
    this.drawLayer3LineBobberAndFish(ctx, snap, bgRect, rodGeom.tipX, rodGeom.tipY);

    // ------------------------------------------------------------------
    // LAYER 4: Foreground Splash Collars, Spray Droplets & Fury Water Pillars
    // Drawn OVER Layer 3 entry/breach seams so water piercing looks seamless!
    // ------------------------------------------------------------------
    this.drawLayer4SplashCollarsAndParticles(ctx, snap, bgRect, rodGeom.tipX, rodGeom.tipY);

    // ------------------------------------------------------------------
    // LAYER 5: Boat Bow Rail Foreground Occlusion + Volumetric First-Person Rod
    // Re-stamps original boat rail above water effects, then renders pixel rod!
    // ------------------------------------------------------------------
    this.drawLayer5BoatOcclusionAndRod(ctx, snap, bgRect, rodGeom);

    // Over-layer particles (rod sparks / fury lightning) & Hit Flash / Callouts
    this.drawParticles(ctx, 'over');

    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(-24, -24, this.width + 48, this.height + 48);
      ctx.globalAlpha = 1;
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.5);
    }

    if (snap.bannerAlpha > 0.02 && snap.bannerText) {
      this.drawCalloutBanner(ctx, snap.bannerText, snap.bannerColor, snap.bannerAlpha);
    }

    ctx.restore();
  }

  // ===== LAYER 0 =====

  private drawLayer0Background(
    ctx: CanvasRenderingContext2D,
    seaId: SeaId,
    bg: BgRect
  ): void {
    const img = this.bgImages.get(seaId);
    ctx.fillStyle = '#070b14';
    ctx.fillRect(-24, -24, this.width + 48, this.height + 48);

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        img,
        Math.round(bg.dx),
        Math.round(bg.dy),
        Math.round(bg.dw),
        Math.round(bg.dh)
      );
    }

    // Gentle top HUD contrast scrim only (leave water crystal clear!)
    const topGrad = ctx.createLinearGradient(0, 0, 0, this.height * 0.22);
    topGrad.addColorStop(0, 'rgba(5, 8, 15, 0.68)');
    topGrad.addColorStop(1, 'rgba(5, 8, 15, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, this.width, this.height * 0.22);
  }

  private drawSkyAndRainAmbient(
    ctx: CanvasRenderingContext2D,
    seaId: SeaId,
    bg: BgRect
  ): void {
    const theme = SEA_MAP[seaId].ambientTheme;
    const hY = this.getHorizonY(seaId, bg);
    for (const p of this.ambient) {
      const px = ((p.x + this.time * p.vx) % 1 + 1) % 1;
      const py = ((p.y + this.time * p.vy) % 1 + 1) % 1;
      const x = Math.round(px * this.width);
      const y = Math.round(py * this.height);

      if (theme === 'storm') {
        ctx.fillStyle = 'rgba(215, 234, 255, 0.22)';
        ctx.fillRect(x, y, 2, 15);
      } else if (theme === 'abyss') {
        const ay = Math.round((1 - py) * this.height);
        ctx.fillStyle = p.size > 3 ? 'rgba(255, 110, 42, 0.48)' : 'rgba(90, 230, 255, 0.34)';
        ctx.fillRect(x, ay, p.size, p.size);
      } else if (theme === 'aurora') {
        if (y < hY + 60) {
          ctx.fillStyle = p.size > 3 ? 'rgba(130, 255, 220, 0.42)' : 'rgba(210, 170, 255, 0.38)';
          ctx.fillRect(x, y, p.size, p.size);
        }
      }
    }
  }

  // ===== LAYER 1: Underwater Organic Fish Shadows (Multiply + Perspective Flattened) =====

  private drawLayer1UnderwaterShadows(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect
  ): void {
    const pal = SEA_WATER_PALETTES[snap.seaId];
    const hY = this.getHorizonY(snap.seaId, bg);
    const isGoldChum = snap.activeChum?.id === 'goldfoil';
    const isFluorChum = snap.activeChum?.id === 'fluorescent';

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

    // Draw ambient submerged swimming fish shadows
    for (const sh of this.shadows) {
      const sx = sh.u * this.width;
      const deckY = this.getDeckArcY(sx, snap.seaId, bg);
      const sy = hY + (deckY - hY) * sh.depth;
      const persp = 0.44 + sh.depth * 0.72;
      const flattenY = 0.42 + sh.depth * 0.11; // Oblique ocean perspective compression
      const dir = sh.vu >= 0 ? 1 : -1;
      const length = sh.baseLen * persp * (isGoldChum && sh.isGiant ? 1.28 : 1);
      const depthFade = 0.48 + sh.depth * 0.52;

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
        alphaScale: depthFade,
        submergedGlow:
          (isGoldChum && sh.isGiant)
            ? 'rgba(255, 206, 78, 0.16)'
            : isFluorChum
              ? 'rgba(72, 245, 255, 0.14)'
              : null
      });
    }

    // Active Fighting Fish: Submerged large thrashing shadow ONLY while submerged!
    // When the fish leaps above waterline (jumpTimer > 0 or furyBurstTimer > 0),
    // hide the independent submerged shadow to prevent misaligned double-shadows;
    // Layer 3 draws the physically aligned mirror water reflection directly beneath the airborne fish.
    if (snap.phase === 'fighting' && snap.fight) {
      const f = snap.fight;
      const isAirborne = f.jumpTimer > 0 || f.furyBurstTimer > 0;
      if (!isAirborne) {
        const pt = this.mapWaterPoint(f.fishX, f.fishY);
        const dir = Math.cos(f.fishPullPhase * 0.85) >= 0 ? 1 : -1;
        const fishLen = (72 + Math.min(48, f.species.fightPower * 12)) * (0.68 + pt.depth * 0.52);

        this.drawOrganicFishShadow(ctx, {
          x: pt.x,
          y: pt.y + 8, // Clearly below waterline
          length: fishLen,
          flattenY: 0.48,
          dir,
          swimPhase: this.time * 13.5,
          tailAmp: 0.42,
          multiplyColor: 'rgba(4, 24, 42, 0.46)',
          softColor: 'rgba(8, 42, 68, 0.22)',
          alphaScale: 0.92,
          submergedGlow: `${RARITIES[f.rarity].color}20`
        });
      }
    }
  }

  /**
   * Draws an organic S-curved swimming fish silhouette with pectoral/dorsal fins,
   * perspective-flattened & blended via `multiply` so it sinks authentically under water.
   */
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
      // Nose
      ctx.moveTo(sL * 0.5, 0);
      // Upper sleek back to peduncle
      ctx.bezierCurveTo(
        sL * 0.34,
        -sW * 0.95,
        -sL * 0.04,
        -sW * 0.88 + wag1 * 0.45,
        -sL * 0.34,
        -sW * 0.22 + wag1
      );
      // Forked crescent tail top lobe
      ctx.quadraticCurveTo(
        -sL * 0.48,
        -sW * 0.78 + wag2,
        -sL * 0.62,
        -sW * 0.85 + wag2
      );
      // Tail notch
      ctx.quadraticCurveTo(
        -sL * 0.48,
        wag2 * 0.85,
        -sL * 0.62,
        sW * 0.85 + wag2
      );
      // Forked tail bottom lobe back to peduncle
      ctx.quadraticCurveTo(
        -sL * 0.48,
        sW * 0.78 + wag2,
        -sL * 0.34,
        sW * 0.22 + wag1
      );
      // Lower belly back to nose
      ctx.bezierCurveTo(
        -sL * 0.04,
        sW * 0.82 + wag1 * 0.45,
        sL * 0.34,
        sW * 0.9,
        sL * 0.5,
        0
      );
      ctx.closePath();

      // Pectoral fins swept backward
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
    ctx.globalAlpha = Math.max(0.12, Math.min(0.75, opt.alphaScale * 0.72));
    // Soft underwater depth diffusion so submerged shadows blend organically into the sea
    ctx.filter = 'blur(2.5px)';

    // Multiply blend sinks shadow naturally into water depth color
    ctx.globalCompositeOperation = 'multiply';

    // Outer water-diffused soft penumbra
    ctx.fillStyle = opt.softColor;
    traceBody(1.22);
    ctx.fill();

    // Inner core submerged shadow
    ctx.fillStyle = opt.multiplyColor;
    traceBody(0.98);
    ctx.fill();

    // Restrained underwater bioluminescent / gold pulse for rare shadows
    if (opt.submergedGlow) {
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = opt.submergedGlow;
      traceBody(0.84);
      ctx.fill();
    }
    ctx.filter = 'none';

    ctx.restore();
  }

  // ===== LAYER 2: Water Surface Optical Reflections, Wave Glints & Ripples =====

  private drawLayer2SurfaceOpticsAndRipples(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect
  ): void {
    const pal = SEA_WATER_PALETTES[snap.seaId];
    const hY = this.getHorizonY(snap.seaId, bg);

    // 1. Dynamic sunlit wave highlights & foam streaks drawn OVER Layer 1 fish shadows!
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const sh of this.shimmers) {
      const sx = (((sh.u + this.time * sh.speed) % 1.12) - 0.06) * this.width;
      const dY = this.getDeckArcY(sx, snap.seaId, bg);
      const sy = hY + (dY - hY) * sh.depth;
      const pulse = Math.sin(this.time * 2.8 + sh.phase) * 0.5 + 0.5;
      const h = sh.depth > 0.55 ? 3 : 2;

      if (sh.kind === 'glint') {
        ctx.fillStyle = pal.glintColor;
        ctx.globalAlpha = 0.08 + pulse * 0.24;
        ctx.fillRect(Math.round(sx), Math.round(sy), Math.round(sh.len * 0.55), h);
        // Specular sparkle pixel dot
        if (pulse > 0.72) {
          ctx.globalAlpha = 0.42;
          ctx.fillRect(Math.round(sx + sh.len * 0.22), Math.round(sy - 1), 3, 3);
        }
      } else if (sh.kind === 'foam') {
        ctx.fillStyle = pal.foamColor;
        ctx.globalAlpha = 0.09 + pulse * 0.14;
        ctx.fillRect(Math.round(sx), Math.round(sy), Math.round(sh.len * 0.85), h);
      } else {
        ctx.fillStyle = SEA_MAP[snap.seaId].highlightColor;
        ctx.globalAlpha = 0.06 + pulse * 0.11;
        ctx.fillRect(Math.round(sx), Math.round(sy), Math.round(sh.len), h);
      }
    }
    ctx.restore();

    // 2. Chum rising surface bubbles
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

    // 3. Target golden cast ring (perspective-flattened tight on sea surface)
    if (snap.phase === 'idle' || snap.phase === 'charging' || snap.phase === 'casting') {
      this.drawTargetRing(ctx, snap);
    }

    // 4. Perspective-flattened concentric water ripples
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

    // 5. Fighting water churn vortex on surface above submerged fish (natural white sea-foam only)
    if (snap.phase === 'fighting' && snap.fight) {
      const f = snap.fight;
      const pt = this.mapWaterPoint(f.fishX, f.fishY);
      const rx = (28 + Math.sin(this.time * 16) * 5) * (0.68 + pt.depth * 0.42);
      const ry = rx * 0.34;
      ctx.save();
      ctx.strokeStyle = f.furyBurstTimer > 0 ? 'rgba(255, 224, 112, 0.72)' : 'rgba(235, 248, 255, 0.52)';
      ctx.lineWidth = 2;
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
      snap.style === 'float' ? '#ffd54f' : snap.style === 'lure' ? '#58e2ff' : '#c77dff';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle =
      snap.style === 'float' ? 'rgba(255, 213, 79, 0.16)' : 'rgba(88, 226, 255, 0.14)';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, rx * 0.56, ry * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    if (snap.phase === 'charging') {
      const castNormY = 0.68 - snap.chargeRatio * 0.24;
      const castPt = this.mapWaterPoint(snap.targetRingX, castNormY);
      const inSweet = Math.abs(castNormY - snap.targetRingY) < 0.045;
      ctx.fillStyle = inSweet ? '#5effa8' : '#ffd866';
      ctx.beginPath();
      ctx.ellipse(castPt.x, castPt.y, inSweet ? 13 : 8, inSweet ? 4.5 : 3, 0, 0, Math.PI * 2);
      ctx.fill();

      this.drawCanvasPill(
        ctx,
        inSweet ? '★ 完美落点区' : '蓄力松手抛竿',
        pt.x,
        pt.y - 24,
        inSweet ? '#7bffb8' : '#ffe699',
        12
      );
    } else {
      const label =
        snap.style === 'float'
          ? '金圈落点 +25% 稀有'
          : snap.style === 'lure'
            ? '掠食鱼影活跃区'
            : '深海沉底寻宝点';
      const color =
        snap.style === 'float' ? '#ffe89e' : snap.style === 'lure' ? '#9bf4ff' : '#e4bfff';
      this.drawCanvasPill(ctx, label, pt.x, pt.y - 22, color, 12);
    }
    ctx.restore();
  }

  private drawCanvasPill(
    ctx: CanvasRenderingContext2D,
    text: string,
    cx: number,
    cy: number,
    textColor: string,
    fontSize: number,
    padX = 12,
    padY = 5
  ): void {
    ctx.save();
    ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    const metrics = ctx.measureText(text);
    const w = Math.ceil(metrics.width + padX * 2);
    const h = Math.ceil(fontSize + padY * 2 + 2);
    const x = Math.round(cx - w / 2);
    const y = Math.round(cy - h / 2);
    const r = Math.min(h / 2, 14);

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

    ctx.fillStyle = 'rgba(10, 18, 28, 0.58)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = textColor;
    ctx.fillText(text, Math.round(cx), Math.round(cy + 0.5));
    ctx.restore();
  }

  // ===== LAYER 3: Fishing Line, Waterline-Refracted Bobber & Breaching Fish =====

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

    // 1. Fishing line from rod tip down to water entry point
    ctx.save();
    let lineEndX = entryPt.x;
    let lineEndY = entryPt.y;
    if (isFighting && f && f.jumpTimer > 0) {
      const leapSin = Math.sin((1 - f.jumpTimer / 0.75) * Math.PI);
      lineEndY = entryPt.y - leapSin * 82;
    }

    const tension = isFighting && f ? f.tension : 14;
    let lineColor = 'rgba(235, 246, 255, 0.85)';
    if (isFighting && f) {
      if (f.furyBurstTimer > 0) lineColor = '#ffe45e';
      else if (tension > 80) lineColor = '#ff4d5e';
      else if (tension >= f.sweetMin && tension <= f.sweetMax) lineColor = '#5effa8';
      else lineColor = '#ffd866';
    }

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = isFighting ? (tension > 78 ? 2.8 : 2.1) : 1.5;
    if (isFighting && tension > 74) {
      ctx.shadowColor = lineColor;
      ctx.shadowBlur = 9;
    }
    const sag = isFighting ? Math.max(0, (58 - tension) * 0.62) : 26;
    const midX = (tipX + lineEndX) * 0.5;
    const midY = (tipY + lineEndY) * 0.5 + sag;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(midX, midY, lineEndX, lineEndY);
    ctx.stroke();

    // Subtle underwater refracted leader line piercing down below entry point
    if (snap.phase !== 'casting' && (!f || f.jumpTimer <= 0)) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(130, 225, 255, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(entryPt.x, entryPt.y);
      ctx.lineTo(entryPt.x + (isFighting ? Math.sin(this.time * 12) * 8 : 0), entryPt.y + 18);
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
        // Submerged half below waterlineY (refracted cyan fade)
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

        // Exposed top half above waterlineY (crisp)
        ctx.save();
        ctx.beginPath();
        ctx.rect(entryPt.x - 40, waterlineY - 60, 80, 60);
        ctx.clip();
        this.drawBobberShape(ctx, snap.style, entryPt.x, bodyY, snap.phase === 'biting');
        ctx.restore();
      }

      // Bite alert callout above bobber
      if (snap.phase === 'biting') {
        const bounce = Math.sin(this.time * 26) * 5;
        ctx.save();
        ctx.font = 'bold 30px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(7, 10, 18, 0.9)';
        ctx.strokeText('⚡ 咬钩！快刺鱼！', entryPt.x, waterlineY - 34 + bounce);
        ctx.fillStyle = '#ff485c';
        ctx.shadowColor = '#ffd84d';
        ctx.shadowBlur = 14;
        ctx.fillText('⚡ 咬钩！快刺鱼！', entryPt.x, waterlineY - 34 + bounce);
        ctx.restore();
      }
    }

    // 3. Fighting Fish: STRICTLY submerged during normal tug; ONLY breaches through waterline on jump / fury / near-land!
    if (isFighting && f) {
      const waterlineY = entryPt.y;
      const isLeaping = f.jumpTimer > 0;
      const isFury = f.furyBurstTimer > 0;
      const progressRatio = 1 - f.stamina / Math.max(1, f.maxStamina);
      const dorsalPeek = !isLeaping && !isFury && progressRatio > 0.65 && Math.sin(this.time * 8) > 0.35;

      if (isLeaping || isFury || dorsalPeek) {
        const rarityMeta = RARITIES[f.rarity];
        const persp = (0.68 + entryPt.depth * 0.48) * (this.width < 680 ? 0.8 : 1.0);
        const spriteW = 168 * persp;
        const spriteH = 112 * persp;

        // Calculate vertical crossing of waterlineY so fish emerges from underwater and dives back in!
        let centerY = waterlineY + spriteH * 0.28;
        let rot = Math.sin(this.time * 12) * 0.14;
        if (isLeaping) {
          const t = 1 - f.jumpTimer / 0.75; // 0 -> 1
          const arc = Math.sin(t * Math.PI);
          centerY = waterlineY + spriteH * 0.34 - arc * (spriteH * 1.15);
          rot = (0.5 - t) * -0.75 * (f.fishX > 0.52 ? -1 : 1);
        } else if (isFury) {
          centerY = waterlineY - spriteH * 0.42 + Math.sin(this.time * 24) * 6;
          rot = Math.sin(this.time * 20) * 0.22;
        } else if (dorsalPeek) {
          // Only top dorsal fin peeks slightly above waterline!
          centerY = waterlineY + spriteH * 0.32;
        }

        const flipX = f.fishX > 0.52;

        // Pass A1: Clean, physically aligned cast drop-shadow & splash ring directly at (fishX, waterlineY) beneath the airborne fish
        if (isLeaping || isFury) {
          const airHeight = Math.max(0, waterlineY - centerY);
          const heightFade = Math.max(0, 1 - airHeight / (spriteH * 1.35));

          ctx.save();
          this.buildWaterClipPath(ctx, snap.seaId, bg);
          ctx.clip();

          // Soft foreshortened surface shadow directly vertically beneath the leaping fish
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

          // Clean white splash foam ring at exact breach point (fishX, waterlineY)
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

        // Pass A2: Submerged portion BELOW waterlineY only when body actually intersects the waterline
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

        // Pass B: Breaching portion ABOVE waterlineY (crisp pixel sprite!)
        ctx.save();
        ctx.beginPath();
        ctx.rect(entryPt.x - spriteW, waterlineY - spriteH * 2.2, spriteW * 2, spriteH * 2.2);
        ctx.clip();
        drawFishSpriteOnCanvas(ctx, f.species.id, entryPt.x, centerY, spriteW, spriteH, {
          isShiny: f.isShiny,
          flipX,
          rotation: rot,
          glowColor: isFury ? '#ffe066' : rarityMeta.color,
          alpha: 1.0
        });
        ctx.restore();
      }
    }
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

  // ===== LAYER 4: Foreground Splash Collars, Spray Droplets & Fury Water Pillars =====

  private drawLayer4SplashCollarsAndParticles(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect,
    tipX: number,
    tipY: number
  ): void {
    const pal = SEA_WATER_PALETTES[snap.seaId];

    // Clip water-surface collars cleanly above boat rail
    ctx.save();
    this.buildWaterClipPath(ctx, snap.seaId, bg);
    ctx.clip();

    // Splash collar around bobber entry point
    if (snap.phase === 'waiting' || snap.phase === 'biting') {
      const pt = this.mapWaterPoint(snap.bobberX, snap.bobberY);
      const r = snap.phase === 'biting' ? 14 + Math.sin(this.time * 24) * 4 : 8 + Math.sin(this.time * 6) * 1.5;
      this.drawSplashCollar(ctx, pt.x, pt.y, r, pal.foamColor, snap.phase === 'biting' ? 1.0 : 0.72);
    }

    // Active fighting splash collar covering waterline seam
    if (snap.phase === 'fighting' && snap.fight) {
      const f = snap.fight;
      const pt = this.mapWaterPoint(f.fishX, f.fishY);
      const isLeaping = f.jumpTimer > 0 || f.furyBurstTimer > 0;
      const collarW = (isLeaping ? 38 : 26) * (0.68 + pt.depth * 0.45);
      this.drawSplashCollar(
        ctx,
        pt.x,
        pt.y,
        collarW,
        f.furyBurstTimer > 0 ? '#fff0a8' : pal.foamColor,
        0.94
      );

      // Continuous churning white spray droplets while fish fights underwater
      if (Math.random() < (isLeaping ? 0.85 : 0.42)) {
        const ang = -Math.PI * (0.18 + Math.random() * 0.64);
        const spd = 45 + Math.random() * (isLeaping ? 150 : 95);
        this.particles.push({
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

    ctx.restore();

    // Water splash droplets (allowed to fly above horizon, occluded by boat rail in Layer 5!)
    this.drawParticles(ctx, 'water');

    // Fury golden water pillar & lightning arcs
    if (snap.fight && snap.fight.furyBurstTimer > 0) {
      this.drawFuryArcs(ctx, snap.fight, tipX, tipY);
    }
  }

  /**
   * Draws a pixelated crescent white foam collar right over the water entry seam.
   */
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
    // Lower front arc of white foam overlapping the submerged fish/bobber seam
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, radius, radius * 0.32, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.stroke();

    // Pixel foam crown droplets sitting right on waterline
    const dots = Math.max(5, Math.floor(radius * 0.32));
    for (let i = 0; i < dots; i++) {
      const t = i / Math.max(1, dots - 1);
      const ang = 0.1 * Math.PI + t * 0.8 * Math.PI;
      const px = x + Math.cos(ang) * (radius * (0.72 + ((i * 37) % 10) * 0.04));
      const py = y + Math.sin(ang) * (radius * 0.32) - Math.abs(Math.sin(this.time * 14 + i * 2.1)) * 4;
      const sz = i % 2 === 0 ? 4 : 3;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : foamColor;
      ctx.fillRect(Math.round(px - sz / 2), Math.round(py - sz / 2), sz, sz);
    }
    ctx.restore();
  }

  // ===== LAYER 5: Boat Bow Rail Foreground Occlusion + Volumetric First-Person Pixel Rod =====

  private drawLayer5BoatOcclusionAndRod(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    bg: BgRect,
    geom: { baseX: number; baseY: number; ctrlX: number; ctrlY: number; tipX: number; tipY: number }
  ): void {
    // 1. Re-stamp boat rail & bow deck from original sea painting so water/splashes NEVER bleed onto the boat!
    const img = this.bgImages.get(snap.seaId);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      this.buildDeckClipPath(ctx, snap.seaId, bg);
      ctx.clip();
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

    // Subtle bottom HUD readability gradient over lower deck
    const botGrad = ctx.createLinearGradient(0, this.height * 0.78, 0, this.height);
    botGrad.addColorStop(0, 'rgba(5, 8, 15, 0)');
    botGrad.addColorStop(1, 'rgba(5, 8, 15, 0.78)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, this.height * 0.78, this.width, this.height * 0.22);

    // 2. Volumetric First-Person Pixel Sea Fishing Rod & Spinning Reel
    this.drawFirstPersonRod(ctx, snap, geom);
  }

  private computeRodGeometry(snap: CanvasRenderSnapshot, swellX: number, swellY: number) {
    const isNarrowPortrait = this.width < 640;
    const isMobile = this.width < 680;
    const baseX = isNarrowPortrait ? this.width * 0.78 : isMobile ? this.width * 0.8 : this.width * 0.75;
    // Raise rod baseline ~105px above bottom dock on narrow portrait screens so reel & shaft stay visible
    const baseY = isNarrowPortrait
      ? this.height - 105 + swellY * 0.5
      : this.height + 20 + swellY * 0.5;

    let tipOffsetX = isNarrowPortrait ? -this.width * 0.27 : isMobile ? -this.width * 0.28 : -this.width * 0.23;
    let tipOffsetY = isNarrowPortrait ? -this.height * 0.34 : isMobile ? -this.height * 0.36 : -this.height * 0.45;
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
      tipOffsetX += fishPullX * 0.56 + tremble;
      tipOffsetY += 44 + tensionNorm * 98 + (snap.isReeling ? -18 : 12);
      bendX = -58 - tensionNorm * 46 + fishPullX * 0.22;
      bendY = -72 - tensionNorm * 52;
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
    const pal = rod.rodPalette!;
    const spriteKey = rod.rodSpriteKey || 'bamboo';
    const rodImg = this.rodImages.get(spriteKey);

    ctx.save();
    if (rod.tier >= 2) {
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 8 + rod.tier * 4;
    }

    if (rodImg && rodImg.complete && rodImg.naturalWidth > 0 && rodImg.naturalHeight > 0) {
      // Segmented Strip Bending using the real pixel-art sea fishing rod PNG!
      // Lower 36% of the rod image contains the ergonomic grip + metallic spinning reel
      // -> rendered rigidly along the base tangent so the reel never distorts!
      // Upper 64% (guides + flexible shaft) -> sliced into 22 overlapping strips following the exact quadratic Bezier bend!
      const imgW = rodImg.naturalWidth;
      const imgH = rodImg.naturalHeight;
      const curveLen = this.estimateQuadLength(geom);
      const drawW = Math.max(54, Math.min(110, curveLen * (imgW / imgH) * 1.12));
      const shaftAxisRatio = 0.24; // Shaft centerline sits at ~24% of PNG width (reel extends right)
      const pivotOffsetX = drawW * shaftAxisRatio;

      ctx.imageSmoothingEnabled = false;

      // Subtle fiery tint for magma rod sharing the abyssal silhouette
      if (snap.rodId === 'magma') {
        ctx.filter = 'hue-rotate(155deg) saturate(1.45) brightness(1.06)';
      }

      // 1. Rigid Handle + Spinning Reel Section (curve t: 0.0 -> 0.36, image bottom y: 64% -> 100%)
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

      // 2. Flexible Bent Upper Shaft (curve t: 0.36 -> 1.0, image top y: 0% -> 64%)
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
        // Overlap 2px vertically so strip seams stay completely invisible even under deep fight bend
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

      ctx.filter = 'none';
    } else {
      // Soft realistic metallic/wood fallback (no heavy cartoon black outline)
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

    // Restrained high-tier rod aura motes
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
      this.particles.push({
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

  private drawCalloutBanner(
    ctx: CanvasRenderingContext2D,
    text: string,
    color: string,
    alpha: number
  ): void {
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    const isNarrow = this.width < 680;
    const y = this.height * (isNarrow ? 0.26 : 0.27);
    const fontSize = isNarrow ? 20 : 28;
    this.drawCanvasPill(ctx, text, this.width * 0.5, y, color, fontSize, isNarrow ? 16 : 24, isNarrow ? 8 : 11);
    ctx.restore();
  }

  private updateParticlesAndWorld(dt: number, snap: CanvasRenderSnapshot, _bg: BgRect): void {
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
