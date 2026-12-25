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
  x: number;
  y: number;
  vx: number;
  size: number;
  tierColor: string;
  phase: number;
  isGiant: boolean;
}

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
  private particles: Particle[] = [];
  private ripples: Ripple[] = [];
  private ambient: AmbientSpec[] = [];
  private shadows: SwimShadow[] = [];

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

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.preloadBackgrounds();
    this.initAmbient();
    this.initShadows();
    this.resize();
  }

  private preloadBackgrounds(): void {
    (Object.keys(SEA_MAP) as SeaId[]).forEach((id) => {
      const img = new Image();
      img.src = SEA_MAP[id].bgAsset;
      this.bgImages.set(id, img);
    });
  }

  private initAmbient(): void {
    this.ambient = [];
    for (let i = 0; i < 42; i++) {
      this.ambient.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.04,
        vy: 0.02 + Math.random() * 0.06,
        size: 2 + Math.floor(Math.random() * 4),
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  private initShadows(): void {
    this.shadows = [];
    for (let i = 0; i < 6; i++) {
      this.shadows.push({
        x: 0.16 + Math.random() * 0.68,
        y: 0.48 + Math.random() * 0.19,
        vx: (Math.random() > 0.5 ? 1 : -1) * (0.018 + Math.random() * 0.025),
        size: 16 + Math.random() * 20,
        tierColor: i % 3 === 0 ? '#ffd866' : '#53d8fb',
        phase: Math.random() * Math.PI * 2,
        isGiant: i === 0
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
    this.flashAlpha = 0.55;
    this.flashColor = flashColor;
  }

  triggerRodWhip(): void {
    this.rodWhip = 1.0;
  }

  spawnSplash(normX: number, normY: number, count = 16, color = '#d6f7ff', power = 1): void {
    const x = normX * this.width;
    const y = normY * this.height;
    this.ripples.push({
      x,
      y,
      radius: 6,
      maxRadius: 48 * power + 24,
      color,
      alpha: 0.9,
      speed: 72 * power
    });
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * (0.12 + Math.random() * 0.76);
      const spd = (70 + Math.random() * 170) * power;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.floor(Math.random() * 4),
        color: i % 3 === 0 ? '#ffffff' : color,
        alpha: 1,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        gravity: 420,
        glow: power > 1.2
      });
    }
  }

  spawnChumBurst(normX: number, normY: number, color: string): void {
    const x = normX * this.width;
    const y = normY * this.height;
    for (let k = 0; k < 3; k++) {
      this.ripples.push({
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 14,
        radius: 6 + k * 8,
        maxRadius: 85 + k * 24,
        color,
        alpha: 0.85,
        speed: 55
      });
    }
    for (let i = 0; i < 34; i++) {
      const ang = -Math.PI * (0.15 + Math.random() * 0.7);
      const spd = 65 + Math.random() * 160;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 42,
        y: y - 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 4 + Math.floor(Math.random() * 4),
        color: i % 3 === 0 ? '#fff6bd' : color,
        alpha: 1,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.5,
        gravity: 340,
        glow: true
      });
    }
  }

  spawnFuryLightning(normX: number, normY: number): void {
    const x = normX * this.width;
    const y = normY * this.height;
    this.triggerHitstop(0.11, '#ffd857');
    this.triggerShake(14, 0.42);
    this.spawnSplash(normX, normY, 36, '#ffe066', 1.85);
    for (let i = 0; i < 40; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 280;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        size: 4 + Math.floor(Math.random() * 5),
        color: i % 2 === 0 ? '#ffea75' : '#63f5ff',
        alpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        gravity: 220,
        glow: true
      });
    }
  }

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

    this.updateParticles(dt, snap);

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.imageSmoothingEnabled = false;

    // Screen shake transform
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

    // Subtle sea swell camera bob
    const swellX = Math.sin(this.time * 0.9) * 3.5;
    const swellY = Math.cos(this.time * 1.25) * 3.0;
    ctx.translate(sx, sy);

    // 1. Background pixel-realistic sea view
    this.drawBackground(ctx, snap.seaId, swellX, swellY);

    // 2. Ambient sea atmosphere (rain/embers/aurora/sun glints)
    this.drawAmbient(ctx, snap.seaId);

    // 3. Underwater fish shadows & chum aura
    this.drawShadowsAndChum(ctx, snap);

    // 4. Target ring (float perfect cast ring)
    if (snap.phase === 'idle' || snap.phase === 'charging' || snap.phase === 'casting') {
      this.drawTargetRing(ctx, snap);
    }

    // 5. Water ripples
    this.drawRipples(ctx);

    // 6. Compute rod tip position in screen space so line connects seamlessly
    const rodGeom = this.computeRodGeometry(snap, swellX, swellY);

    // 7. Fishing line, bobber / lure / sinker & fighting fish
    this.drawWaterLineAndFish(ctx, snap, rodGeom.tipX, rodGeom.tipY);

    // 8. Foreground pixel-art First-Person Fishing Rod & Reel (Dynamic by tier!)
    this.drawFirstPersonRod(ctx, snap, rodGeom);

    // 9. Particles (water splashes, chum, sparks, lightning)
    this.drawParticles(ctx);

    // 10. Fury lightning pillars during burst
    if (snap.fight && snap.fight.furyBurstTimer > 0) {
      this.drawFuryArcs(ctx, snap.fight, rodGeom.tipX, rodGeom.tipY);
    }

    // 11. Pixel vignette & hit flash
    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(-20, -20, this.width + 40, this.height + 40);
      ctx.globalAlpha = 1;
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.4);
    }

    // 12. Action callout banner (FISH ON! / 完美落点! / 爆气狂拉!)
    if (snap.bannerAlpha > 0.02 && snap.bannerText) {
      this.drawCalloutBanner(ctx, snap.bannerText, snap.bannerColor, snap.bannerAlpha);
    }

    ctx.restore();
  }

  private drawBackground(
    ctx: CanvasRenderingContext2D,
    seaId: SeaId,
    swellX: number,
    swellY: number
  ): void {
    const sea = SEA_MAP[seaId];
    const img = this.bgImages.get(seaId);

    ctx.fillStyle = '#070b14';
    ctx.fillRect(-20, -20, this.width + 40, this.height + 40);

    if (img && img.complete && img.naturalWidth > 0) {
      // Cover scaling with gentle overscan for wave bob
      const overscan = 24;
      const targetW = this.width + overscan * 2;
      const targetH = this.height + overscan * 2;
      const scale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (this.width - dw) * 0.5 + swellX;
      const dy = (this.height - dh) * 0.46 + swellY;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
    }

    // Water tint + top/bottom dark vignette for luxury HUD readability
    ctx.fillStyle = sea.waterTint;
    ctx.fillRect(0, 0, this.width, this.height);

    const topGrad = ctx.createLinearGradient(0, 0, 0, this.height * 0.26);
    topGrad.addColorStop(0, 'rgba(5, 8, 15, 0.72)');
    topGrad.addColorStop(1, 'rgba(5, 8, 15, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, this.width, this.height * 0.26);

    const botGrad = ctx.createLinearGradient(0, this.height * 0.68, 0, this.height);
    botGrad.addColorStop(0, 'rgba(5, 8, 15, 0)');
    botGrad.addColorStop(1, 'rgba(5, 8, 15, 0.82)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, this.height * 0.68, this.width, this.height * 0.32);

    // Animated pixel water shimmer strips across mid-lower ocean
    const waterTop = this.height * 0.42;
    ctx.fillStyle = sea.highlightColor;
    for (let i = 0; i < 18; i++) {
      const y = waterTop + ((i * 23) % (this.height * 0.36));
      const x =
        ((Math.sin(this.time * 0.7 + i * 1.7) * 0.5 + 0.5) * this.width * 0.86) +
        this.width * 0.07;
      const w = 18 + (i % 4) * 14 + Math.sin(this.time * 2.2 + i) * 6;
      ctx.globalAlpha = 0.09 + 0.08 * Math.sin(this.time * 3 + i * 2);
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), 3);
    }
    ctx.globalAlpha = 1;
  }

  private drawAmbient(ctx: CanvasRenderingContext2D, seaId: SeaId): void {
    const theme = SEA_MAP[seaId].ambientTheme;
    for (const p of this.ambient) {
      const px = ((p.x + this.time * p.vx) % 1 + 1) % 1;
      const py = ((p.y + this.time * p.vy) % 1 + 1) % 1;
      const x = Math.round(px * this.width);
      const y = Math.round(py * this.height);

      if (theme === 'storm') {
        ctx.fillStyle = 'rgba(210, 230, 255, 0.26)';
        ctx.fillRect(x, y, 2, 16);
      } else if (theme === 'abyss') {
        const ay = Math.round((1 - py) * this.height);
        ctx.fillStyle = p.size > 3 ? 'rgba(255, 110, 40, 0.55)' : 'rgba(90, 230, 255, 0.42)';
        ctx.fillRect(x, ay, p.size, p.size);
      } else if (theme === 'aurora') {
        ctx.fillStyle = p.size > 3 ? 'rgba(130, 255, 220, 0.5)' : 'rgba(210, 170, 255, 0.45)';
        ctx.fillRect(x, y, p.size, p.size);
      } else {
        // Sunny sparkles on water
        if (py > 0.42 && py < 0.76) {
          const alpha = Math.max(0, Math.sin(this.time * 4 + p.phase)) * 0.45;
          ctx.fillStyle = `rgba(255, 250, 200, ${alpha.toFixed(2)})`;
          ctx.fillRect(x, y, p.size, p.size);
        }
      }
    }
  }

  private drawShadowsAndChum(ctx: CanvasRenderingContext2D, snap: CanvasRenderSnapshot): void {
    const hasChum = Boolean(snap.activeChum);
    const chumCfg = snap.activeChum ? CHUM_MAP[snap.activeChum.id] : null;
    const isGoldChum = snap.activeChum?.id === 'goldfoil';

    // Chum bubble vortex zone on water
    if (hasChum && chumCfg) {
      const cx = this.width * 0.5;
      const cy = this.height * 0.55;
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 130);
      grad.addColorStop(0, `${chumCfg.particleColor}44`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 145, 44, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rising pixel bubbles
      for (let i = 0; i < 10; i++) {
        const bx = cx + Math.sin(this.time * 1.4 + i * 1.9) * 90;
        const by = cy + Math.cos(this.time * 2.1 + i * 1.3) * 22 - ((this.time * 24 + i * 11) % 24);
        ctx.fillStyle = i % 2 === 0 ? '#ffffffaa' : `${chumCfg.particleColor}cc`;
        ctx.fillRect(Math.round(bx), Math.round(by), 4, 4);
      }
    }

    // Swimming fish silhouettes under surface
    for (const sh of this.shadows) {
      const sx = sh.x * this.width;
      const sy = sh.y * this.height + Math.sin(this.time * 2 + sh.phase) * 4;
      const dir = sh.vx >= 0 ? 1 : -1;
      const scale = sh.isGiant || isGoldChum ? 1.45 : 1;
      const w = sh.size * scale;
      const h = sh.size * 0.36 * scale;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(dir, 1);

      ctx.fillStyle = isGoldChum && sh.isGiant ? 'rgba(255, 208, 70, 0.32)' : 'rgba(6, 16, 30, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tail wag
      const wag = Math.sin(this.time * 8 + sh.phase) * 4;
      ctx.beginPath();
      ctx.moveTo(-w * 0.85, 0);
      ctx.lineTo(-w * 1.35, -h + wag);
      ctx.lineTo(-w * 1.35, h + wag);
      ctx.closePath();
      ctx.fill();

      if (isGoldChum || snap.activeChum?.id === 'fluorescent') {
        ctx.strokeStyle = isGoldChum ? 'rgba(255, 214, 79, 0.55)' : 'rgba(72, 245, 255, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, w + 4, h + 3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawTargetRing(ctx: CanvasRenderingContext2D, snap: CanvasRenderSnapshot): void {
    const tx = snap.targetRingX * this.width;
    const ty = snap.targetRingY * this.height;
    const pulse = 1 + Math.sin(this.time * 4.5) * 0.08;
    const rx = 44 * pulse;
    const ry = 16 * pulse;

    ctx.save();
    // Outer golden ripple ring
    ctx.strokeStyle = snap.style === 'float' ? '#ffd54f' : snap.style === 'lure' ? '#58e2ff' : '#c77dff';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(tx, ty, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Inner bright core
    ctx.fillStyle = snap.style === 'float' ? 'rgba(255, 213, 79, 0.22)' : 'rgba(88, 226, 255, 0.18)';
    ctx.beginPath();
    ctx.ellipse(tx, ty, rx * 0.56, ry * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    // Charge landing indicator dot moving through the ring
    if (snap.phase === 'charging') {
      const castY = this.height * (0.68 - snap.chargeRatio * 0.24);
      const dist = Math.abs(castY - ty);
      const inSweet = dist < 24;
      ctx.fillStyle = inSweet ? '#5effa8' : '#ffd866';
      ctx.beginPath();
      ctx.ellipse(tx, castY, inSweet ? 14 : 9, inSweet ? 6 : 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = inSweet ? '#6effb0' : '#ffe494';
      ctx.fillText(inSweet ? '★ 完美落点区' : '蓄力松手抛竿', tx, ty - 24);
    } else {
      ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 232, 150, 0.9)';
      ctx.fillText(snap.style === 'float' ? '金圈落点 +25% 稀有' : snap.style === 'lure' ? '掠食鱼影活跃区' : '深海沉底寻宝点', tx, ty - 22);
    }

    ctx.restore();
  }

  private drawRipples(ctx: CanvasRenderingContext2D): void {
    for (const r of this.ripples) {
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = r.alpha;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private computeRodGeometry(snap: CanvasRenderSnapshot, swellX: number, swellY: number) {
    const isMobile = this.width < 680;
    const baseX = isMobile ? this.width * 0.78 : this.width * 0.74;
    const baseY = this.height + 16 + swellY * 0.6;

    // Rod angle & bend depend on fishing phase
    let tipOffsetX = isMobile ? -this.width * 0.26 : -this.width * 0.22;
    let tipOffsetY = isMobile ? -this.height * 0.36 : -this.height * 0.44;
    let bendX = 0;
    let bendY = 0;
    let tremble = 0;

    if (snap.phase === 'idle') {
      tipOffsetY += Math.sin(this.time * 1.6) * 7;
      tipOffsetX += Math.cos(this.time * 1.1) * 5 + swellX * 0.5;
    } else if (snap.phase === 'charging') {
      // Pull rod back & arch up
      const c = snap.chargeRatio;
      tipOffsetX += c * 110;
      tipOffsetY += c * 35;
      bendX = 48 * c;
      bendY = -28 * c;
    } else if (snap.phase === 'casting') {
      // Whip forward
      const p = snap.castProgress;
      tipOffsetX -= Math.sin(p * Math.PI) * 95;
      tipOffsetY += Math.sin(p * Math.PI) * 55;
      bendX = -45 * Math.sin(p * Math.PI);
    } else if (snap.phase === 'waiting' || snap.phase === 'biting') {
      const dip = snap.phase === 'biting' ? 24 + Math.sin(this.time * 32) * 14 : snap.bobberDip * 14;
      tipOffsetY += dip + this.rodWhip * -34;
      bendY = dip * 0.6;
    } else if (snap.phase === 'fighting' && snap.fight) {
      const tensionNorm = snap.fight.tension / 100;
      const fishPullX = (snap.fight.fishX - 0.5) * this.width * 0.24;
      tremble = (Math.sin(this.time * 48) * 4 + Math.cos(this.time * 37) * 3) * (0.4 + tensionNorm);
      tipOffsetX += fishPullX * 0.55 + tremble;
      tipOffsetY += 42 + tensionNorm * 95 + (snap.isReeling ? -18 : 12);
      bendX = -55 - tensionNorm * 45 + fishPullX * 0.2;
      bendY = -68 - tensionNorm * 48;
      if (snap.fight.furyBurstTimer > 0) {
        tipOffsetY -= 42;
        bendY -= 32;
      }
    }

    const tipX = baseX + tipOffsetX;
    const tipY = baseY + tipOffsetY;
    const ctrlX = (baseX + tipX) * 0.5 + bendX;
    const ctrlY = (baseY + tipY) * 0.5 + bendY;

    return { baseX, baseY, ctrlX, ctrlY, tipX, tipY, tremble };
  }

  private drawWaterLineAndFish(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    tipX: number,
    tipY: number
  ): void {
    if (snap.phase === 'idle' || snap.phase === 'charging') return;

    let endX = snap.bobberX * this.width;
    let endY = snap.bobberY * this.height;

    if (snap.phase === 'casting') {
      const t = snap.castProgress;
      const sx = tipX;
      const sy = tipY;
      const tx = snap.targetRingX * this.width;
      const ty = snap.targetRingY * this.height;
      endX = sx + (tx - sx) * t;
      endY = sy + (ty - sy) * t - Math.sin(t * Math.PI) * 145;
    } else if (snap.phase === 'fighting' && snap.fight) {
      endX = snap.fight.fishX * this.width;
      endY = snap.fight.fishY * this.height;
    }

    // Draw fishing line with dynamic sag or taut tension glow
    ctx.save();
    const isFighting = snap.phase === 'fighting' && snap.fight;
    const tension = isFighting ? snap.fight!.tension : 15;
    let lineColor = 'rgba(235, 245, 255, 0.85)';
    if (isFighting) {
      if (snap.fight!.furyBurstTimer > 0) {
        lineColor = '#ffe45e';
      } else if (tension > 80) {
        lineColor = '#ff4d5e';
      } else if (tension >= snap.fight!.sweetMin && tension <= snap.fight!.sweetMax) {
        lineColor = '#5effa8';
      } else {
        lineColor = '#ffd866';
      }
    }
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = isFighting ? (tension > 78 ? 3 : 2.2) : 1.6;
    if (isFighting && tension > 72) {
      ctx.shadowColor = lineColor;
      ctx.shadowBlur = 10;
    }

    const sag = isFighting ? Math.max(0, (60 - tension) * 0.7) : 28;
    const midX = (tipX + endX) * 0.5;
    const midY = (tipY + endY) * 0.5 + sag;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.stroke();
    ctx.restore();

    // Draw bobber / lure / sinker during waiting & biting
    if (snap.phase === 'waiting' || snap.phase === 'biting' || snap.phase === 'casting') {
      const dipPx = snap.phase === 'biting' ? 12 + Math.sin(this.time * 28) * 4 : snap.bobberDip * 10;
      const by = endY + dipPx;

      ctx.save();
      if (snap.style === 'float') {
        // Pixel red-white-gold float bobber
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(endX - 5), Math.round(by - 4), 10, 8);
        ctx.fillStyle = snap.phase === 'biting' ? '#ffeb3b' : '#ff3b4e';
        ctx.fillRect(Math.round(endX - 5), Math.round(by - 12), 10, 8);
        ctx.fillStyle = '#ffd147';
        ctx.fillRect(Math.round(endX - 2), Math.round(by - 20), 4, 8);
      } else if (snap.style === 'lure') {
        // Gleaming metallic lure spoon
        ctx.translate(endX, by);
        ctx.rotate(Math.sin(this.time * 12) * 0.35);
        ctx.fillStyle = '#7ef9ff';
        ctx.fillRect(-10, -4, 20, 8);
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(-13, -3, 5, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-4, -2, 8, 3);
      } else {
        // Deep bottom sonar beacon
        ctx.strokeStyle = '#c77dff';
        ctx.lineWidth = 2.5;
        const sonarR = 8 + ((this.time * 36) % 28);
        ctx.globalAlpha = Math.max(0, 1 - sonarR / 36);
        ctx.beginPath();
        ctx.ellipse(endX, endY, sonarR, sonarR * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#e0aaff';
        ctx.fillRect(Math.round(endX - 4), Math.round(by - 4), 8, 8);
      }
      ctx.restore();

      // Exclamation alert above bobber when biting!
      if (snap.phase === 'biting') {
        const bounce = Math.sin(this.time * 26) * 6;
        ctx.save();
        ctx.font = 'bold 34px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ff384c';
        ctx.shadowColor = '#ffd84d';
        ctx.shadowBlur = 16;
        ctx.fillText('⚡ 咬钩！快刺鱼！', endX, endY - 38 + bounce);
        ctx.restore();
      }
    }

    // Fighting fish silhouette & dramatic leaping sprite!
    if (isFighting && snap.fight) {
      const f = snap.fight;
      const rarityMeta = RARITIES[f.rarity];
      const fx = endX;
      const fy = endY;

      // Water churn foam beneath fish
      ctx.save();
      ctx.fillStyle = f.furyBurstTimer > 0 ? 'rgba(255, 224, 92, 0.5)' : 'rgba(220, 248, 255, 0.42)';
      const foamR = 34 + Math.sin(this.time * 22) * 8;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 8, foamR, foamR * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rarity energy ring around big fish
      ctx.strokeStyle = rarityMeta.color;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 6, foamR + 10, (foamR + 10) * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Leaping fish sprite when jumping or stamina low!
      const isLeaping = f.jumpTimer > 0;
      const leapArc = isLeaping ? Math.sin((1 - f.jumpTimer / 0.75) * Math.PI) * 95 : 0;
      const progressRatio = 1 - f.stamina / Math.max(1, f.maxStamina);
      const spriteScale = (isLeaping ? 1.15 : 0.65 + progressRatio * 0.35) * (this.width < 680 ? 0.78 : 1.0);

      drawFishSpriteOnCanvas(
        ctx,
        f.species.id,
        fx,
        fy - 16 - leapArc,
        170 * spriteScale,
        115 * spriteScale,
        {
          isShiny: f.isShiny,
          flipX: f.fishX > 0.52,
          rotation: isLeaping ? Math.sin(this.time * 12) * 0.28 : Math.sin(this.time * 14) * 0.1,
          glowColor: rarityMeta.color,
          alpha: isLeaping ? 1 : 0.78
        }
      );
    }
  }

  private drawFirstPersonRod(
    ctx: CanvasRenderingContext2D,
    snap: CanvasRenderSnapshot,
    geom: { baseX: number; baseY: number; ctrlX: number; ctrlY: number; tipX: number; tipY: number }
  ): void {
    const rod = ROD_MAP[snap.rodId];
    const pal = rod.rodPalette!;

    ctx.save();
    // Outer aura for higher tier rods (gilded / magma / astral)
    if (rod.tier >= 1) {
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 10 + rod.tier * 6;
    }

    // Draw pixelated segmented rod shaft from base -> ctrl -> tip
    const segments = 24;
    for (let i = 0; i < segments; i++) {
      const t0 = i / segments;
      const t1 = (i + 1) / segments;
      const p0 = this.quadPoint(geom.baseX, geom.baseY, geom.ctrlX, geom.ctrlY, geom.tipX, geom.tipY, t0);
      const p1 = this.quadPoint(geom.baseX, geom.baseY, geom.ctrlX, geom.ctrlY, geom.tipX, geom.tipY, t1);

      const thickness = Math.max(3, (1 - t0) * 18 + 3);
      ctx.strokeStyle = i < 5 ? pal.grip : pal.shaft;
      ctx.lineWidth = thickness;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(Math.round(p0.x), Math.round(p0.y));
      ctx.lineTo(Math.round(p1.x), Math.round(p1.y));
      ctx.stroke();

      // Highlight edge strip on shaft
      if (i >= 5) {
        ctx.strokeStyle = pal.shaftHighlight;
        ctx.lineWidth = Math.max(1.5, thickness * 0.34);
        ctx.beginPath();
        ctx.moveTo(Math.round(p0.x - 2), Math.round(p0.y - 2));
        ctx.lineTo(Math.round(p1.x - 2), Math.round(p1.y - 2));
        ctx.stroke();
      }

      // Metallic guide rings
      if (i === 9 || i === 14 || i === 19 || i === 23) {
        ctx.fillStyle = pal.ring;
        const rSize = Math.max(4, Math.round(thickness * 0.72));
        ctx.fillRect(Math.round(p1.x - rSize * 0.5), Math.round(p1.y - rSize * 0.5), rSize, rSize);
      }
    }

    // First-person pixel reel mounted near lower handle
    const reelPos = this.quadPoint(
      geom.baseX,
      geom.baseY,
      geom.ctrlX,
      geom.ctrlY,
      geom.tipX,
      geom.tipY,
      0.21
    );
    ctx.save();
    ctx.translate(Math.round(reelPos.x - 16), Math.round(reelPos.y + 8));

    // Reel housing
    ctx.fillStyle = '#181e2c';
    ctx.fillRect(-16, -14, 30, 26);
    ctx.fillStyle = pal.shaftHighlight;
    ctx.fillRect(-14, -12, 26, 5);
    ctx.fillStyle = pal.ring;
    ctx.fillRect(-10, -4, 18, 12);

    // Spinning crank handle
    const hx = Math.cos(this.reelSpin) * 14;
    const hy = Math.sin(this.reelSpin) * 14;
    ctx.strokeStyle = '#f5d26b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(Math.round(hx - 4), Math.round(hy - 4), 8, 8);
    ctx.restore();

    // High-tier rod ambient particles (gold sparks / magma embers / starlight)
    if (pal.particle && Math.random() < (snap.phase === 'fighting' ? 0.65 : 0.25)) {
      const rt = 0.35 + Math.random() * 0.65;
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
        vx: (Math.random() - 0.5) * 30,
        vy: -20 - Math.random() * 40,
        size: 3 + Math.floor(Math.random() * 3),
        color: pal.particle,
        alpha: 0.9,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        gravity: -15,
        glow: true
      });
    }

    ctx.restore();
  }

  private drawFuryArcs(
    ctx: CanvasRenderingContext2D,
    fight: ActiveFishFight,
    tipX: number,
    tipY: number
  ): void {
    const fx = fight.fishX * this.width;
    const fy = fight.fishY * this.height;

    ctx.save();
    // Golden water pillar behind fish
    const pillarGrad = ctx.createLinearGradient(fx, fy - 240, fx, fy + 20);
    pillarGrad.addColorStop(0, 'rgba(255, 224, 92, 0)');
    pillarGrad.addColorStop(0.5, 'rgba(255, 212, 71, 0.48)');
    pillarGrad.addColorStop(1, 'rgba(94, 242, 255, 0.72)');
    ctx.fillStyle = pillarGrad;
    ctx.fillRect(fx - 38, fy - 240, 76, 260);

    // Jagged electric arcs from rod tip to fish
    for (let bolt = 0; bolt < 3; bolt++) {
      ctx.strokeStyle = bolt === 0 ? '#ffffff' : bolt === 1 ? '#ffe066' : '#63f5ff';
      ctx.lineWidth = bolt === 0 ? 3.5 : 2.2;
      ctx.shadowColor = '#ffd84d';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      const steps = 8;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const lx = tipX + (fx - tipX) * t + (Math.random() - 0.5) * 34;
        const ly = tipY + (fy - tipY) * t + (Math.random() - 0.5) * 28;
        ctx.lineTo(lx, ly);
      }
      ctx.lineTo(fx, fy);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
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
    const y = this.height * 0.29;
    ctx.font = `900 ${this.width < 680 ? 30 : 44}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(7, 10, 18, 0.92)';
    ctx.strokeText(text, this.width * 0.5, y);
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
    ctx.fillStyle = color;
    ctx.fillText(text, this.width * 0.5, y);
    ctx.restore();
  }

  private updateParticles(dt: number, snap: CanvasRenderSnapshot): void {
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

    // Move underwater shadows
    for (const sh of this.shadows) {
      sh.x += sh.vx * dt;
      if (sh.x < 0.12 || sh.x > 0.88) {
        sh.vx *= -1;
      }
      // Subtle attraction toward bobber during waiting
      if (snap.phase === 'waiting' || snap.phase === 'biting') {
        const dx = snap.bobberX - sh.x;
        sh.x += dx * dt * 0.25;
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
