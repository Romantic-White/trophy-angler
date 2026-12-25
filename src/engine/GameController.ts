import {
  BAIT_MAP,
  CHARM_MAP,
  CHARMS,
  CHEST_MAP,
  CHUM_MAP,
  CROWN_ORDER,
  FISH_GRADES,
  FISH_SPECIES,
  LINE_MAP,
  LINES,
  PITY_MAX,
  POTION_MAP,
  RARITIES,
  RARITY_ORDER,
  REEL_MAP,
  REELS,
  ROD_MAP,
  RODS,
  SEA_MAP,
  STAR_FISH_PREFIXES,
  WEATHER_EVENTS,
  WEATHER_MAP,
  getStarScoreTier
} from '../data/gameData';
import {
  ActiveFishFight,
  BaitId,
  CatchRecord,
  CharmTierId,
  ChestReward,
  ChestTier,
  ChumId,
  CrownGrade,
  FishGrade,
  FishingPhase,
  FishingStyle,
  FishSpecies,
  LineTierId,
  LiveGradeRates,
  PotionId,
  RarityId,
  ReelTierId,
  RodTierId,
  SaveState,
  SeaId,
  StarFishCatch
} from '../types';
import { soundEngine } from '../utils/audio';
import { computeGearPower, createEmptyLivewell, persistLocalSave } from '../utils/storage';
import { CanvasRenderSnapshot, FishingCanvas } from './FishingCanvas';

export interface ActiveBuffTag {
  id: string;
  icon: string;
  label: string;
  detail: string;
  accent: string;
}

export interface OfflineSummary {
  elapsedSec: number;
  caughtCount: number;
  totalValue: number;
  starFishCount: number;
  chestsFound: number;
}

export interface GameEvents {
  onStateChange: () => void;
  onBuffTick?: () => void;
  onToast: (message: string, tone?: 'gold' | 'info' | 'danger' | 'epic') => void;
  onCatchAppraisal: (record: CatchRecord, bonusChest: ChestTier | null) => void;
  onAutoEpicAlert: (fight: ActiveFishFight) => void;
  onOfflineCatchReport: (summary: OfflineSummary) => void;
}

export class GameController {
  public state: SaveState;
  private canvas: FishingCanvas;
  private events: GameEvents;

  public phase: FishingPhase = 'idle';
  public chargeRatio = 0;
  private chargeDir = 1;
  private castProgress = 0;

  public targetRingX = 0.5;
  public targetRingY = 0.55;
  public bobberX = 0.5;
  public bobberY = 0.55;
  public bobberDip = 0;

  private waitTimer = 0;
  private nibbleTimer = 0;
  private biteTimer = 0;
  private biteWindow = 1.65;
  private perfectCast = false;

  public lureCombo = 0;
  private lureCooldown = 0;

  public fight: ActiveFishFight | null = null;
  public isReeling = false;
  private isHoldingAction = false;

  private bannerText = '';
  private bannerColor = '#ffd866';
  private bannerAlpha = 0;

  private autoCooldown = 0;
  private autoAlertedCurrentFish = false;
  private weatherCheckTimer = 14;
  private uiTickTimer = 0;
  public lastCaughtRecord: CatchRecord | null = null;

  constructor(initialState: SaveState, canvas: FishingCanvas, events: GameEvents) {
    this.state = initialState;
    this.canvas = canvas;
    this.events = events;
    soundEngine.setEnabled(this.state.soundEnabled);
    this.rollTargetRing();
  }

  public runStartupChecks(): void {
    this.cleanupExpiredBuffs();
    // Spawn an initial ambient weather event if none active and player has started
    if (!this.state.activeWeather && Math.random() < 0.45) {
      this.spawnRandomWeather(false);
    }
    this.settleOfflineAutoFishing();
  }

  private settleOfflineAutoFishing(): void {
    if (!this.state.autoFishing) return;
    const now = Date.now();
    const rawElapsedSec = Math.floor((now - (this.state.lastSavedAt || now)) / 1000);
    if (rawElapsedSec < 30) return;

    // Cap offline earnings to 12 hours (43200s)
    const cappedSec = Math.min(12 * 3600, rawElapsedSec);
    const intervalSec = 18; // ~1 fish per 18 seconds in offline idle mode
    const catchCount = Math.min(2400, Math.floor(cappedSec / intervalSec));
    if (catchCount <= 0) return;

    let totalValue = 0;
    let starFishCount = 0;
    let chestsFound = 0;

    // Reset previous recentAdded badges so offline additions stand out cleanly as (+N)
    for (const st of Object.values(this.state.livewell.stacks)) {
      st.recentAdded = 0;
    }

    for (let i = 0; i < catchCount; i++) {
      const sim = this.generateFishEncounter(false, false, true);
      const valueCoins = this.computeCatchValue(sim.species, sim.rarity, sim.grade, sim.crown, sim.isShiny, sim.weightKg);
      this.recordCodex(sim.species.id, sim.weightKg, sim.lengthCm, sim.crown, sim.isShiny);
      this.addToLivewell(sim.species.id, sim.grade, valueCoins, sim.weightKg, sim.isShiny, sim.starFish ?? null);
      this.state.totalCatches += 1;
      totalValue += valueCoins;
      if (sim.starFish) {
        starFishCount += 1;
        totalValue += sim.starFish.valueCoins;
      }
      if (sim.isTreasureChest) {
        chestsFound += 1;
        this.state.inventory.chests[sim.isTreasureChest] =
          (this.state.inventory.chests[sim.isTreasureChest] || 0) + 1;
        this.state.livewell.chestDrops[sim.isTreasureChest] =
          (this.state.livewell.chestDrops[sim.isTreasureChest] || 0) + 1;
      }
      this.advancePityCounters(sim.rarity, sim.grade, Boolean(sim.isTreasureChest), Boolean(sim.starFish));
    }

    this.saveAndNotify();
    this.events.onOfflineCatchReport({
      elapsedSec: cappedSec,
      caughtCount: catchCount,
      totalValue,
      starFishCount,
      chestsFound
    });
  }

  private rollTargetRing(): void {
    this.targetRingX = 0.34 + Math.random() * 0.32;
    this.targetRingY = 0.5 + Math.random() * 0.11;
  }

  public showBanner(text: string, color = '#ffd866'): void {
    this.bannerText = text;
    this.bannerColor = color;
    this.bannerAlpha = 1.45;
  }

  public isPotionActive(id: PotionId): boolean {
    return (this.state.activePotions[id] || 0) > Date.now();
  }

  public getPotionRemainingSec(id: PotionId): number {
    return Math.max(0, Math.ceil(((this.state.activePotions[id] || 0) - Date.now()) / 1000));
  }

  public getActiveWeather() {
    if (!this.state.activeWeather) return null;
    if (this.state.activeWeather.expiresAt <= Date.now()) {
      this.state.activeWeather = null;
      return null;
    }
    return {
      cfg: WEATHER_MAP[this.state.activeWeather.id],
      remainingSec: Math.max(0, Math.ceil((this.state.activeWeather.expiresAt - Date.now()) / 1000))
    };
  }

  private cleanupExpiredBuffs(): boolean {
    let changed = false;
    const now = Date.now();
    for (const pid of ['luck_potion', 'speed_potion'] as PotionId[]) {
      if (this.state.activePotions[pid] > 0 && this.state.activePotions[pid] <= now) {
        this.state.activePotions[pid] = 0;
        changed = true;
      }
    }
    if (this.state.activeWeather && this.state.activeWeather.expiresAt <= now) {
      this.state.activeWeather = null;
      changed = true;
    }
    return changed;
  }

  private spawnRandomWeather(notify = true): void {
    const picked = WEATHER_EVENTS[Math.floor(Math.random() * WEATHER_EVENTS.length)];
    this.state.activeWeather = {
      id: picked.id,
      expiresAt: Date.now() + 180_000 // 3 minutes
    };
    if (notify) {
      this.showBanner(`${picked.icon} 天象降临：${picked.name}！`, picked.accent);
      this.events.onToast(`${picked.icon} 海域天象「${picked.name}」生效 3 分钟：${picked.description}`, 'epic');
      this.saveAndNotify();
    }
  }

  public getActiveBuffs(): ActiveBuffTag[] {
    const list: ActiveBuffTag[] = [];
    const weather = this.getActiveWeather();
    if (weather) {
      const m = Math.floor(weather.remainingSec / 60);
      const s = weather.remainingSec % 60;
      list.push({
        id: `weather_${weather.cfg.id}`,
        icon: weather.cfg.icon,
        label: weather.cfg.name,
        detail: `${m}:${String(s).padStart(2, '0')}`,
        accent: weather.cfg.accent
      });
    }
    if (this.state.activeChum) {
      const c = CHUM_MAP[this.state.activeChum.id];
      list.push({
        id: `chum_${c.id}`,
        icon: '🫧',
        label: c.name,
        detail: `剩 ${this.state.activeChum.remainingCasts} 杆`,
        accent: c.particleColor
      });
    }
    if (this.isPotionActive('luck_potion')) {
      const rem = this.getPotionRemainingSec('luck_potion');
      list.push({
        id: 'luck_potion',
        icon: '🧪',
        label: '海神幸运药',
        detail: `${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}`,
        accent: POTION_MAP.luck_potion.accent
      });
    }
    if (this.isPotionActive('speed_potion')) {
      const rem = this.getPotionRemainingSec('speed_potion');
      list.push({
        id: 'speed_potion',
        icon: '⚡',
        label: '极速狂钓药',
        detail: `${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}`,
        accent: POTION_MAP.speed_potion.accent
      });
    }
    return list;
  }

  public getGearStats() {
    const rod = ROD_MAP[this.state.gear.equippedRod];
    const reel = REEL_MAP[this.state.gear.equippedReel];
    const line = LINE_MAP[this.state.gear.equippedLine];
    const charm = CHARM_MAP[this.state.gear.equippedCharm] || CHARM_MAP.reed_float;
    const rodLv = Math.max(1, this.state.gear.rods[this.state.gear.equippedRod] || 1);
    const reelLv = Math.max(1, this.state.gear.reels[this.state.gear.equippedReel] || 1);
    const lineLv = Math.max(1, this.state.gear.lines[this.state.gear.equippedLine] || 1);
    const charmLv = Math.max(1, this.state.gear.charms?.[this.state.gear.equippedCharm] || 1);

    const power = computeGearPower(this.state);
    const tensionBonus =
      rod.tensionBonus +
      reel.tensionBonus +
      line.tensionBonus +
      charm.tensionBonus +
      (rodLv - 1) * 1.4 +
      (lineLv - 1) * 1.8 +
      (charmLv - 1) * 0.8;
    const reelSpeed =
      rod.reelSpeedBonus *
      reel.reelSpeedBonus *
      line.reelSpeedBonus *
      charm.reelSpeedBonus *
      (1 + (rodLv - 1) * 0.08 + (reelLv - 1) * 0.09);
    const rarityLuck =
      rod.rarityLuck *
      reel.rarityLuck *
      line.rarityLuck *
      charm.rarityLuck *
      (1 + (rodLv - 1) * 0.04 + (charmLv - 1) * 0.03);
    const furyGain =
      rod.furyGainBonus *
      reel.furyGainBonus *
      line.furyGainBonus *
      charm.furyGainBonus *
      (1 + (reelLv - 1) * 0.05);

    const lureBonus = (rod.lureBonus || 0) + (reel.lureBonus || 0) + (line.lureBonus || 0) + (charm.lureBonus || 0);
    const deepBonus = (rod.deepBonus || 0) + (reel.deepBonus || 0) + (line.deepBonus || 0) + (charm.deepBonus || 0);
    const coinBonus = (rod.coinBonus || 0) + (reel.coinBonus || 0) + (line.coinBonus || 0) + (charm.coinBonus || 0);
    const starShinyBonus =
      (rod.starShinyBonus || 0) +
      (reel.starShinyBonus || 0) +
      (line.starShinyBonus || 0) +
      (charm.starShinyBonus || 0);
    const perfectHookBonus = charm.perfectHookBonus || 0;

    return {
      power,
      tensionBonus,
      reelSpeed,
      rarityLuck,
      furyGain,
      lureBonus,
      deepBonus,
      coinBonus,
      starShinyBonus,
      perfectHookBonus
    };
  }

  /**
   * Real-time transparent probability distribution (N / R / SR / SSR / UR & StarFish)
   * Updates immediately when changing gear, bait, chum, potion, style, or weather!
   */
  public getLiveGradeRates(): LiveGradeRates {
    const stats = this.getGearStats();
    const bait = BAIT_MAP[this.state.currentBait];
    const chum = this.state.activeChum ? CHUM_MAP[this.state.activeChum.id] : null;
    const weather = this.getActiveWeather();
    const luckPotionMult = this.isPotionActive('luck_potion') ? POTION_MAP.luck_potion.rarityBoost : 1;
    const speedPotionLuck = this.isPotionActive('speed_potion') ? POTION_MAP.speed_potion.rarityBoost : 1;
    const styleLuck = this.state.currentStyle === 'bottom' ? 1.24 : 1.0;

    const totalLuck =
      stats.rarityLuck *
      bait.rarityBonus *
      (chum ? chum.highRarityMult : 1) *
      (weather ? weather.cfg.rarityMult : 1) *
      luckPotionMult *
      speedPotionLuck *
      styleLuck;

    // Base weights scaled dynamically by luck
    const wN = Math.max(4, 44 / Math.pow(totalLuck, 0.72));
    const wR = 34 / Math.pow(totalLuck, 0.16);
    const wSR = 15.5 * Math.pow(totalLuck, 0.45);
    const wSSR = 5.4 * Math.pow(totalLuck, 0.85);
    const wUR = 1.1 * Math.pow(totalLuck, 1.08);
    const sum = wN + wR + wSR + wSSR + wUR;

    const starBase =
      2.4 *
      Math.pow(stats.rarityLuck, 0.5) *
      (1 + stats.starShinyBonus) *
      (bait.shinyBonus > 1 ? 1 + (bait.shinyBonus - 1) * 0.6 : 1) *
      (chum ? Math.max(1, chum.shinyCrownMult * 0.7) : 1) *
      (weather ? weather.cfg.starFishMult : 1) *
      (this.isPotionActive('luck_potion') ? 1.75 : 1);

    return {
      N: Number(((wN / sum) * 100).toFixed(1)),
      R: Number(((wR / sum) * 100).toFixed(1)),
      SR: Number(((wSR / sum) * 100).toFixed(1)),
      SSR: Number(((wSSR / sum) * 100).toFixed(1)),
      UR: Number(((wUR / sum) * 100).toFixed(1)),
      starFishPct: Number(Math.min(35, starBase).toFixed(1))
    };
  }

  public saveAndNotify(): void {
    persistLocalSave(this.state);
    this.events.onStateChange();
  }

  // ===== User Controls =====

  public setStyle(style: FishingStyle): void {
    if (this.phase === 'fighting') {
      this.events.onToast('搏鱼中无法切换钓法，先拿下这条巨物！', 'info');
      return;
    }
    this.state.currentStyle = style;
    if (this.phase !== 'idle') this.resetToIdle();
    soundEngine.playClick();
    this.rollTargetRing();
    this.saveAndNotify();
  }

  public setBait(baitId: BaitId): void {
    const bait = BAIT_MAP[baitId];
    if (!bait.infinite && (this.state.inventory.baits[baitId] || 0) <= 0) {
      this.events.onToast(`${bait.name} 已耗尽，可在工坊快速补给！`, 'info');
      return;
    }
    this.state.currentBait = baitId;
    soundEngine.playClick();
    this.saveAndNotify();
  }

  public toggleAutoFishing(): void {
    this.state.autoFishing = !this.state.autoFishing;
    soundEngine.playClick();
    if (this.state.autoFishing) {
      this.autoCooldown = 0.4;
      this.events.onToast('已开启「悠闲守竿」自动挂机（支持离线 12h 累积进入本轮渔护）！', 'gold');
    } else {
      this.isReeling = false;
      this.events.onToast('已切换回手动精钓模式。', 'info');
    }
    this.saveAndNotify();
  }

  public toggleAutoPauseOnEpic(): void {
    this.state.autoPauseOnEpic = !this.state.autoPauseOnEpic;
    soundEngine.playClick();
    this.saveAndNotify();
  }

  public toggleSound(): void {
    this.state.soundEnabled = !this.state.soundEnabled;
    soundEngine.setEnabled(this.state.soundEnabled);
    if (this.state.soundEnabled) soundEngine.playClick();
    this.saveAndNotify();
  }

  public throwChum(chumId: ChumId): void {
    const cfg = CHUM_MAP[chumId];
    const owned = this.state.inventory.chums[chumId] || 0;
    if (owned <= 0) {
      if (this.state.coins < cfg.cost) {
        this.events.onToast(`渔币不足（需 ${cfg.cost} 渔币购买 ${cfg.name}）。`, 'danger');
        return;
      }
      this.state.coins -= cfg.cost;
    } else {
      this.state.inventory.chums[chumId] = owned - 1;
    }

    this.state.activeChum = {
      id: chumId,
      remainingCasts: cfg.casts
    };
    soundEngine.playChum();
    this.canvas.spawnChumBurst(0.5, 0.55, cfg.particleColor);
    this.showBanner(`已撒下 ${cfg.name}！`, cfg.particleColor);
    this.events.onToast(`${cfg.name} 生效（持续 ${cfg.casts} 杆）：${cfg.shortTag}`, 'gold');
    this.saveAndNotify();
  }

  public useOrBuyPotion(potionId: PotionId): void {
    const cfg = POTION_MAP[potionId];
    const owned = this.state.inventory.potions[potionId] || 0;
    if (owned > 0) {
      this.state.inventory.potions[potionId] = owned - 1;
    } else {
      if (this.state.coins < cfg.cost) {
        this.events.onToast(`渔币不足（需 ${cfg.cost} 渔币购买 ${cfg.name}）。`, 'danger');
        return;
      }
      this.state.coins -= cfg.cost;
    }

    const baseTime = Math.max(Date.now(), this.state.activePotions[potionId] || 0);
    this.state.activePotions[potionId] = baseTime + cfg.durationSec * 1000;
    soundEngine.playChestOpen();
    this.showBanner(`🧪 ${cfg.name}生效！`, cfg.accent);
    this.events.onToast(`${cfg.name} 已激活！实时出货概率与速率已飙升！`, 'epic');
    this.saveAndNotify();
  }

  public buyPotion(potionId: PotionId): void {
    const cfg = POTION_MAP[potionId];
    if (this.state.coins < cfg.cost) {
      this.events.onToast(`渔币不足（需要 ${cfg.cost} 渔币）。`, 'danger');
      return;
    }
    this.state.coins -= cfg.cost;
    this.state.inventory.potions[potionId] = (this.state.inventory.potions[potionId] || 0) + 1;
    soundEngine.playClick();
    this.events.onToast(`已购入 ${cfg.name} ×1`, 'gold');
    this.saveAndNotify();
  }

  public switchSea(seaId: SeaId): void {
    if (this.phase === 'fighting') {
      this.events.onToast('正在搏鱼，请完成本次垂钓再更换海域！', 'info');
      return;
    }
    const sea = SEA_MAP[seaId];
    if (!this.state.unlockedSeas.includes(seaId)) {
      const power = computeGearPower(this.state);
      if (power < sea.unlockPower && this.state.coins < sea.unlockCoins) {
        this.events.onToast(
          `解锁「${sea.name}」需渔具战力 ≥ ${sea.unlockPower} 或支付 ${sea.unlockCoins} 渔币通行证。`,
          'danger'
        );
        return;
      }
      if (power >= sea.unlockPower) {
        this.state.unlockedSeas.push(seaId);
        this.events.onToast(`战力达标！免费解锁新海域「${sea.name}」！`, 'epic');
      } else {
        this.state.coins -= sea.unlockCoins;
        this.state.unlockedSeas.push(seaId);
        this.events.onToast(`已支付 ${sea.unlockCoins} 渔币，解锁新海域「${sea.name}」！`, 'gold');
      }
    }
    this.state.currentSea = seaId;
    this.resetToIdle();
    soundEngine.playClick();
    this.showBanner(sea.name, sea.highlightColor);
    this.saveAndNotify();
  }

  public handleActionDown(): void {
    this.isHoldingAction = true;

    if (this.phase === 'fighting') {
      this.isReeling = true;
      return;
    }

    if (this.phase === 'idle') {
      this.phase = 'charging';
      this.chargeRatio = 0.08;
      this.chargeDir = 1;
      soundEngine.playClick();
      this.events.onStateChange();
      return;
    }

    if (this.phase === 'biting') {
      this.attemptHookSet(true);
      return;
    }

    if (this.phase === 'waiting') {
      if (this.state.currentStyle === 'lure') {
        this.performLureTwitch();
      } else {
        this.events.onToast('浮漂尚未黑漂，稳住耐心等待顿口！', 'info');
      }
    }
  }

  public handleActionUp(): void {
    this.isHoldingAction = false;
    if (this.phase === 'charging') {
      this.releaseCast();
    } else if (this.phase === 'fighting') {
      this.isReeling = false;
    }
  }

  public triggerLureTwitchOrAction(): void {
    if (this.phase === 'waiting' && this.state.currentStyle === 'lure') {
      this.performLureTwitch();
    } else if (this.phase === 'biting') {
      this.attemptHookSet(true);
    }
  }

  public triggerFuryBurst(): void {
    if (this.phase !== 'fighting' || !this.fight) return;
    if (this.fight.fury < 100) {
      this.events.onToast(`爆气值尚需蓄满（当前 ${Math.floor(this.fight.fury)}%）。`, 'info');
      return;
    }
    const f = this.fight;
    f.fury = 0;
    f.furyBurstTimer = 1.05;
    const burstDmg = f.maxStamina * 0.34;
    f.stamina = Math.max(0, f.stamina - burstDmg);
    f.tension = (f.sweetMin + f.sweetMax) * 0.5;
    f.breakProgress = Math.max(0, f.breakProgress - 35);
    f.escapeProgress = Math.max(0, f.escapeProgress - 35);
    f.jumpTimer = 0.72;

    soundEngine.playFuryBurst();
    this.canvas.spawnFuryLightning(f.fishX, f.fishY);
    this.showBanner('🔥 爆气发力！', '#ffe066');
    this.events.onStateChange();

    if (f.stamina <= 0) {
      this.completeCatch();
    }
  }

  public cancelCast(): void {
    if (this.phase === 'waiting' || this.phase === 'charging') {
      this.resetToIdle();
      this.events.onStateChange();
    }
  }

  private resetToIdle(): void {
    this.phase = 'idle';
    this.chargeRatio = 0;
    this.castProgress = 0;
    this.bobberDip = 0;
    this.lureCombo = 0;
    this.fight = null;
    this.isReeling = false;
    this.autoAlertedCurrentFish = false;
  }

  private releaseCast(autoCast = false): void {
    const bait = BAIT_MAP[this.state.currentBait];
    if (!bait.infinite) {
      const count = this.state.inventory.baits[this.state.currentBait] || 0;
      if (count <= 0) {
        this.state.currentBait = 'krill';
        this.events.onToast(`${bait.name} 已用完，已自动切回「鲜活南极虾」。`, 'info');
      } else {
        this.state.inventory.baits[this.state.currentBait] = count - 1;
      }
    }

    const landY = autoCast ? this.targetRingY : 0.68 - this.chargeRatio * 0.24;
    const dist = Math.abs(landY - this.targetRingY);
    this.perfectCast = autoCast ? Math.random() < 0.45 : dist < 0.045;

    this.bobberX = this.targetRingX + (Math.random() - 0.5) * 0.04;
    this.bobberY = Math.max(0.45, Math.min(0.67, landY));
    this.phase = 'casting';
    this.castProgress = 0;
    this.lureCombo = 0;
    this.canvas.triggerRodWhip();
    soundEngine.playCast();
    this.saveAndNotify();
  }

  private onCastLanded(): void {
    this.phase = 'waiting';
    this.canvas.spawnSplash(
      this.bobberX,
      this.bobberY,
      this.perfectCast ? 24 : 14,
      this.perfectCast ? '#ffe484' : '#c9f6ff',
      this.perfectCast ? 1.25 : 0.95
    );
    soundEngine.playSplash(this.perfectCast);

    if (this.perfectCast && this.state.currentStyle === 'float') {
      this.showBanner('✨ 完美落点！稀有度 +25%', '#ffe484');
    } else if (this.state.currentStyle === 'lure') {
      this.showBanner('点按「抽竿收线」诱捕巨物！', '#6ef0ff');
    } else if (this.state.currentStyle === 'bottom') {
      this.showBanner('沉底探测深海古鱼与秘箱…', '#d29bff');
    }

    const chumMult = this.state.activeChum ? CHUM_MAP[this.state.activeChum.id].biteSpeedMult : 1;
    const speedPotionMult = this.isPotionActive('speed_potion')
      ? POTION_MAP.speed_potion.speedBoost
      : 1;
    const weather = this.getActiveWeather();
    const weatherSpeed = weather ? weather.cfg.speedMult : 1;

    const baseWait =
      this.state.currentStyle === 'lure'
        ? 4.4
        : this.state.currentStyle === 'bottom'
          ? 4.0
          : 3.0;
    this.waitTimer = Math.max(
      0.85,
      (baseWait + Math.random() * 1.7) / (chumMult * speedPotionMult * weatherSpeed)
    );
    this.nibbleTimer = 0.55 + Math.random() * 0.7;
    this.events.onStateChange();
  }

  private performLureTwitch(): void {
    if (this.lureCooldown > 0) return;
    this.lureCooldown = 0.32;
    this.lureCombo = Math.min(8, this.lureCombo + 1);
    this.bobberY = Math.min(0.69, this.bobberY + 0.018);
    this.bobberX += (Math.random() - 0.5) * 0.035;
    this.canvas.triggerRodWhip();
    this.canvas.spawnSplash(this.bobberX, this.bobberY, 10, '#7ef9ff', 0.8);
    soundEngine.playLureTwitch(this.lureCombo);

    this.waitTimer = Math.max(0.15, this.waitTimer - 0.78);
    this.showBanner(`路亚抽停 ×${this.lureCombo}！掠食巨物靠近`, '#66f0ff');
    this.events.onStateChange();
  }

  private triggerBite(): void {
    this.phase = 'biting';
    this.biteWindow = this.state.currentStyle === 'float' ? 1.75 : 1.9;
    this.biteTimer = this.biteWindow;
    this.bobberDip = 1;
    this.canvas.spawnSplash(this.bobberX, this.bobberY, 18, '#ffd866', 1.15);
    soundEngine.playBiteAlert();
    this.events.onStateChange();
  }

  private attemptHookSet(manual: boolean): void {
    const perfectHook = manual && this.biteTimer > this.biteWindow * 0.42;
    const fight = this.generateFishEncounter(this.perfectCast, perfectHook, false);
    this.fight = fight;
    this.phase = 'fighting';
    this.isReeling = this.isHoldingAction;
    this.autoAlertedCurrentFish = false;

    if (this.state.activeChum) {
      this.state.activeChum.remainingCasts -= 1;
      if (this.state.activeChum.remainingCasts <= 0) {
        this.state.activeChum = null;
      }
    }

    this.canvas.triggerRodWhip();
    this.canvas.triggerShake(8, 0.28);
    this.canvas.spawnSplash(fight.fishX, fight.fishY, 28, FISH_GRADES[fight.grade].color, 1.35);
    soundEngine.playFishOn(perfectHook);

    if (fight.starFish) {
      this.showBanner(`✨ 奇珍编号星鱼上钩！${fight.starFish.serial}`, '#ff66aa');
    } else if (perfectHook && this.state.currentStyle === 'float') {
      this.showBanner('⚡ FISH ON! 完美刺鱼 -25% 耐力！', '#6effb0');
    } else {
      const gm = FISH_GRADES[fight.grade];
      this.showBanner(
        fight.grade === 'UR' || fight.grade === 'SSR'
          ? `🔥 巨物中钩！[${gm.label}] 强烈鱼讯！`
          : '⚡ FISH ON! 控线收鱼！',
        gm.color
      );
    }

    const rIdx = RARITY_ORDER.indexOf(fight.rarity);
    if (
      this.state.autoFishing &&
      this.state.autoPauseOnEpic &&
      (rIdx >= 3 || fight.grade === 'SSR' || fight.grade === 'UR' || Boolean(fight.starFish))
    ) {
      this.autoAlertedCurrentFish = true;
      this.events.onAutoEpicAlert(fight);
    }

    this.saveAndNotify();
  }

  private rollGrade(rates: LiveGradeRates, forceSsr: boolean, forceUr: boolean): FishGrade {
    if (forceUr) return 'UR';
    if (forceSsr) return Math.random() < 0.22 ? 'UR' : 'SSR';

    const roll = Math.random() * 100;
    let acc = rates.UR;
    if (roll < acc) return 'UR';
    acc += rates.SSR;
    if (roll < acc) return 'SSR';
    acc += rates.SR;
    if (roll < acc) return 'SR';
    acc += rates.R;
    if (roll < acc) return 'R';
    return 'N';
  }

  private generateStarFish(species: FishSpecies, weightKg: number, lengthCm: number): StarFishCatch {
    // 0..12 score with exciting weighted distribution (high scores feel thrilling!)
    const r = Math.random();
    let score = 0;
    if (r > 0.96) score = 12;
    else if (r > 0.9) score = 11;
    else if (r > 0.82) score = 10;
    else if (r > 0.65) score = 7 + Math.floor(Math.random() * 3);
    else if (r > 0.36) score = 4 + Math.floor(Math.random() * 3);
    else score = Math.floor(Math.random() * 4);

    const serialNum = 100000 + Math.floor(Math.random() * 900000);
    const prefix = STAR_FISH_PREFIXES[Math.floor(Math.random() * STAR_FISH_PREFIXES.length)];
    const tier = getStarScoreTier(score);
    const valueCoins = Math.round(species.basePrice * 2.2 * tier.priceMult);

    return {
      serial: `#${serialNum}`,
      name: `${prefix}·${species.name}`,
      baseFishId: species.id,
      score,
      weightKg,
      lengthCm,
      valueCoins,
      seaId: this.state.currentSea,
      caughtAt: Date.now()
    };
  }

  private generateFishEncounter(
    perfectCast: boolean,
    perfectHook: boolean,
    offlineSim: boolean
  ): ActiveFishFight {
    const seaSpecies = FISH_SPECIES.filter((f) => f.seaId === this.state.currentSea);
    const bait = BAIT_MAP[this.state.currentBait];
    const chum = !offlineSim && this.state.activeChum ? CHUM_MAP[this.state.activeChum.id] : null;
    const stats = this.getGearStats();
    const rates = this.getLiveGradeRates();

    // Triple Pity checks
    const pityChest = this.state.pity.chest + 1 >= PITY_MAX.chest;
    const pitySsr = this.state.pity.ssr + 1 >= PITY_MAX.ssr || this.state.pityGauge >= 100;
    const pityUrStar = this.state.pity.urStar + 1 >= PITY_MAX.urStar;

    const grade = this.rollGrade(rates, pitySsr, pityUrStar && Math.random() < 0.65);

    const weighted = seaSpecies.map((sp) => {
      let w = sp.baseDropRate;
      const rIdx = RARITY_ORDER.indexOf(sp.baseRarity);

      if (this.state.currentStyle === 'lure' && sp.isPredator) {
        w *= (1.9 + this.lureCombo * 0.22) * (1 + stats.lureBonus);
      } else if (sp.isPredator && stats.lureBonus > 0) {
        w *= 1 + stats.lureBonus * 0.5;
      }
      if (this.state.currentStyle === 'bottom' && sp.isDeepSea) {
        w *= 2.25 * (1 + stats.deepBonus);
      } else if (sp.isDeepSea && stats.deepBonus > 0) {
        w *= 1 + stats.deepBonus * 0.6;
      }
      if (sp.preferredStyle === this.state.currentStyle) {
        w *= 1.35;
      }
      if (sp.isPredator) w *= bait.predatorBonus;
      if (sp.isDeepSea) w *= bait.deepSeaBonus;

      if (rIdx >= 2) {
        let luck = stats.rarityLuck * bait.rarityBonus;
        if (perfectCast && this.state.currentStyle === 'float') luck *= 1.25;
        if (this.state.currentStyle === 'bottom') luck *= 1.28;
        if (chum && rIdx >= 3) luck *= chum.highRarityMult;
        if (this.isPotionActive('luck_potion')) luck *= 1.5;
        w *= Math.pow(luck, rIdx >= 4 ? 1.25 : 0.85);
      }

      if (pitySsr || pityUrStar) {
        const maxIdx = Math.max(...seaSpecies.map((s) => RARITY_ORDER.indexOf(s.baseRarity)));
        w = rIdx >= Math.max(4, maxIdx) ? 100 : 0;
      }

      return { sp, w };
    });

    const totalW = weighted.reduce((sum, item) => sum + item.w, 0);
    let roll = Math.random() * totalW;
    let chosen: FishSpecies = weighted[0].sp;
    for (const item of weighted) {
      roll -= item.w;
      if (roll <= 0) {
        chosen = item.sp;
        break;
      }
    }

    let rarity: RarityId = chosen.baseRarity;
    let rIdx = RARITY_ORDER.indexOf(rarity);
    if (grade === 'UR' && rIdx < 5) {
      rarity = 'mythic';
      rIdx = 5;
    } else if (grade === 'SSR' && rIdx < 4) {
      rarity = 'legendary';
      rIdx = 4;
    } else if (rIdx >= 4 && (grade === 'UR' || Math.random() < 0.08 * stats.rarityLuck)) {
      rarity = RARITY_ORDER[Math.min(RARITY_ORDER.length - 1, rIdx + 1)];
      rIdx = RARITY_ORDER.indexOf(rarity);
    }

    const baseShinyChance = 0.055;
    const shinyChance = Math.min(
      0.52,
      baseShinyChance *
        (1 + stats.starShinyBonus) *
        bait.shinyBonus *
        (chum ? chum.shinyCrownMult : 1) *
        (this.isPotionActive('luck_potion') ? 1.45 : 1) *
        (pitySsr ? 1.5 : 1)
    );
    const isShiny = Math.random() < shinyChance;

    const sizeBoost =
      (chum ? chum.weightMult : 1) *
      bait.weightBonus *
      (grade === 'UR' ? 1.35 : grade === 'SSR' ? 1.2 : 1);
    let sizeFactor = Math.pow(Math.random(), 1 / Math.max(0.95, sizeBoost * 0.92));
    if (chum && chum.shinyCrownMult >= 2.5 && Math.random() < 0.35) {
      sizeFactor = Math.max(sizeFactor, 0.84 + Math.random() * 0.16);
    }
    if (pitySsr || grade === 'UR') {
      sizeFactor = Math.max(sizeFactor, 0.72 + Math.random() * 0.28);
    }

    const weightKg = Number(
      (
        chosen.minWeightKg +
        (chosen.maxWeightKg - chosen.minWeightKg) * (0.15 + sizeFactor * 0.95)
      ).toFixed(1)
    );
    const lengthCm = Number(
      (
        chosen.minLengthCm +
        (chosen.maxLengthCm - chosen.minLengthCm) * (0.18 + sizeFactor * 0.9)
      ).toFixed(1)
    );

    let crown: CrownGrade = 'C';
    if (sizeFactor >= 0.96) crown = 'SSS';
    else if (sizeFactor >= 0.88) crown = 'S+';
    else if (sizeFactor >= 0.76) crown = 'S';
    else if (sizeFactor >= 0.56) crown = 'A';
    else if (sizeFactor >= 0.32) crown = 'B';

    // Unique 6-digit Numbered Star Fish roll (or UR/Star Pity trigger)
    const starFishHit = pityUrStar || Math.random() * 100 < rates.starFishPct;
    const starFish = starFishHit ? this.generateStarFish(chosen, weightKg, lengthCm) : null;

    let dropRatePct = chosen.baseDropRate;
    if (grade === 'UR') dropRatePct *= 0.22;
    else if (grade === 'SSR') dropRatePct *= 0.45;
    if (rarity === 'ancient') dropRatePct *= 0.18;
    if (isShiny) dropRatePct *= 0.22;
    if (crown === 'SSS') dropRatePct *= 0.28;
    else if (crown === 'S+') dropRatePct *= 0.45;
    dropRatePct = Math.max(0.02, Number(dropRatePct.toFixed(2)));

    const sea = SEA_MAP[this.state.currentSea];
    const powerRatio = Math.max(0.45, Math.min(2.6, stats.power / (95 * sea.difficulty)));
    let maxStamina = Math.round(
      (68 + chosen.fightPower * 42 * RARITIES[rarity].staminaMult) / Math.pow(powerRatio, 0.42)
    );
    maxStamina = Math.max(55, Math.min(340, maxStamina));
    const hookCut = 0.25 + stats.perfectHookBonus;
    const initialStamina =
      perfectHook && this.state.currentStyle === 'float'
        ? Math.round(maxStamina * Math.max(0.55, 1 - hookCut))
        : maxStamina;

    const sweetHalf = Math.min(28, 15 + stats.tensionBonus * 0.32);
    const sweetCenter = 54;

    let isTreasureChest: ChestTier | null = null;
    const chestChance = (this.state.currentStyle === 'bottom' ? 0.3 : 0.12) * (1 + stats.deepBonus);
    if (pityChest || Math.random() < chestChance) {
      if (rIdx >= 4 || grade === 'UR' || Math.random() < 0.14) isTreasureChest = 'legendary';
      else if (rIdx >= 2 || grade === 'SSR' || Math.random() < 0.42) isTreasureChest = 'gold';
      else isTreasureChest = 'silver';
    }

    return {
      species: chosen,
      rarity,
      grade,
      isShiny,
      crown,
      weightKg,
      lengthCm,
      dropRatePct,
      maxStamina,
      stamina: initialStamina,
      tension: sweetCenter - 6,
      sweetMin: Math.max(20, Math.round(sweetCenter - sweetHalf)),
      sweetMax: Math.min(86, Math.round(sweetCenter + sweetHalf)),
      escapeProgress: 0,
      breakProgress: 0,
      fury: perfectHook ? 28 : 12,
      fishPullPhase: Math.random() * Math.PI * 2,
      fishAggro: 0.45,
      fishX: this.bobberX,
      fishY: this.bobberY,
      jumpTimer: 0.65,
      perfectCast,
      perfectHook,
      furyBurstTimer: 0,
      isTreasureChest,
      starFish
    };
  }

  private computeCatchValue(
    species: FishSpecies,
    rarity: RarityId,
    grade: FishGrade,
    crown: CrownGrade,
    isShiny: boolean,
    weightKg: number
  ): number {
    const sea = SEA_MAP[this.state.currentSea];
    const rMeta = RARITIES[rarity];
    const gMeta = FISH_GRADES[grade];
    const weather = this.getActiveWeather();
    const weatherVal = weather ? weather.cfg.valueMult : 1;
    const gearCoinMult = 1 + this.getGearStats().coinBonus;

    const crownMult =
      crown === 'SSS' ? 2.1 : crown === 'S+' ? 1.65 : crown === 'S' ? 1.35 : crown === 'A' ? 1.15 : 1;
    const shinyMult = isShiny ? 2.2 : 1;
    const weightRatio = weightKg / Math.max(1, species.minWeightKg);

    return Math.round(
      species.basePrice *
        Math.pow(rMeta.priceMult, 0.55) *
        gMeta.priceMult *
        crownMult *
        shinyMult *
        weatherVal *
        gearCoinMult *
        (0.75 + Math.min(2.0, weightRatio * 0.22)) *
        (0.85 + sea.rewardMult * 0.15)
    );
  }

  private recordCodex(
    fishId: string,
    weightKg: number,
    lengthCm: number,
    crown: CrownGrade,
    isShiny: boolean
  ): { isNewSpecies: boolean; isNewRecord: boolean } {
    const prevCodex = this.state.codex[fishId];
    const isNewSpecies = !prevCodex;
    const isNewRecord = !prevCodex || weightKg > prevCodex.bestWeightKg;
    const bestCrown = prevCodex
      ? CROWN_ORDER[Math.max(CROWN_ORDER.indexOf(prevCodex.bestCrown), CROWN_ORDER.indexOf(crown))]
      : crown;

    this.state.codex[fishId] = {
      caughtCount: (prevCodex?.caughtCount || 0) + 1,
      shinyCount: (prevCodex?.shinyCount || 0) + (isShiny ? 1 : 0),
      bestWeightKg: Math.max(prevCodex?.bestWeightKg || 0, weightKg),
      bestLengthCm: Math.max(prevCodex?.bestLengthCm || 0, lengthCm),
      bestCrown,
      firstCaughtAt: prevCodex?.firstCaughtAt || Date.now()
    };
    return { isNewSpecies, isNewRecord };
  }

  private addToLivewell(
    fishId: string,
    grade: FishGrade,
    valueCoins: number,
    weightKg: number,
    isShiny: boolean,
    starFish: StarFishCatch | null
  ): void {
    const lw = this.state.livewell;
    if (lw.totalCaught === 0) {
      lw.startedAt = Date.now();
    }
    const key = `${fishId}:${grade}`;
    const existing = lw.stacks[key];
    if (existing) {
      existing.count += 1;
      existing.recentAdded += 1;
      existing.totalValue += valueCoins;
      existing.unitPrice = Math.round(existing.totalValue / existing.count);
      existing.bestWeightKg = Math.max(existing.bestWeightKg, weightKg);
      if (isShiny) existing.shinyCount += 1;
    } else {
      lw.stacks[key] = {
        key,
        fishId,
        grade,
        count: 1,
        recentAdded: 1,
        unitPrice: valueCoins,
        totalValue: valueCoins,
        bestWeightKg: weightKg,
        shinyCount: isShiny ? 1 : 0
      };
    }

    lw.totalCaught += 1;
    lw.totalValue += valueCoins;

    if (starFish) {
      lw.starFishes.unshift(starFish);
      lw.totalValue += starFish.valueCoins;
      this.state.starVault.unshift(starFish);
      this.state.starVault.sort((a, b) => b.score - a.score || b.caughtAt - a.caughtAt);
      if (this.state.starVault.length > 60) {
        this.state.starVault = this.state.starVault.slice(0, 60);
      }
    }
  }

  private advancePityCounters(
    rarity: RarityId,
    grade: FishGrade,
    gotChest: boolean,
    gotStarFish: boolean
  ): void {
    const rIdx = RARITY_ORDER.indexOf(rarity);
    this.state.pity.chest = gotChest ? 0 : Math.min(PITY_MAX.chest, this.state.pity.chest + 1);
    this.state.pity.ssr =
      grade === 'SSR' || grade === 'UR' || rIdx >= 4
        ? 0
        : Math.min(PITY_MAX.ssr, this.state.pity.ssr + 1);
    this.state.pity.urStar =
      grade === 'UR' || gotStarFish
        ? 0
        : Math.min(PITY_MAX.urStar, this.state.pity.urStar + 1);

    if (rIdx >= 4 || grade === 'SSR' || grade === 'UR') {
      this.state.pityGauge = 0;
    } else {
      this.state.pityGauge = Math.min(100, this.state.pityGauge + 14);
    }
  }

  public update(dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    if (this.bannerAlpha > 0) {
      this.bannerAlpha = Math.max(0, this.bannerAlpha - safeDt * 0.9);
    }
    if (this.lureCooldown > 0) {
      this.lureCooldown = Math.max(0, this.lureCooldown - safeDt);
    }

    // Periodic buff expiry & weather event spawn check (lightweight tick without resetting modals)
    this.uiTickTimer += safeDt;
    if (this.uiTickTimer >= 1.0) {
      this.uiTickTimer = 0;
      const expired = this.cleanupExpiredBuffs();
      if (expired) {
        this.events.onStateChange();
      } else if (this.getActiveBuffs().length > 0) {
        this.events.onBuffTick?.();
      }
    }

    if (!this.state.activeWeather) {
      this.weatherCheckTimer -= safeDt;
      if (this.weatherCheckTimer <= 0) {
        this.weatherCheckTimer = 75 + Math.random() * 50;
        if (Math.random() < 0.72) {
          this.spawnRandomWeather(true);
        }
      }
    }

    if (this.phase === 'idle') {
      if (this.state.autoFishing) {
        const speedMult = this.isPotionActive('speed_potion') ? 1.7 : 1;
        this.autoCooldown -= safeDt * speedMult;
        if (this.autoCooldown <= 0) {
          this.rollTargetRing();
          this.releaseCast(true);
        }
      }
    } else if (this.phase === 'charging') {
      this.chargeRatio += this.chargeDir * safeDt * 1.15;
      if (this.chargeRatio >= 1) {
        this.chargeRatio = 1;
        this.chargeDir = -1;
      } else if (this.chargeRatio <= 0.05) {
        this.chargeRatio = 0.05;
        this.chargeDir = 1;
      }
    } else if (this.phase === 'casting') {
      this.castProgress += safeDt * 2.55;
      if (this.castProgress >= 1) {
        this.castProgress = 1;
        this.onCastLanded();
      }
    } else if (this.phase === 'waiting') {
      this.waitTimer -= safeDt;
      this.nibbleTimer -= safeDt;
      this.bobberDip = Math.max(0, this.bobberDip - safeDt * 3.5);

      if (this.state.autoFishing && this.state.currentStyle === 'lure' && this.lureCooldown <= 0) {
        if (Math.random() < safeDt * 1.35) {
          this.performLureTwitch();
        }
      }

      if (this.nibbleTimer <= 0 && this.waitTimer > 0.45) {
        this.nibbleTimer = 0.7 + Math.random() * 1.1;
        this.bobberDip = 0.75;
        this.canvas.spawnSplash(this.bobberX, this.bobberY, 6, '#e0faff', 0.55);
        soundEngine.playNibble();
      }

      if (this.waitTimer <= 0) {
        this.triggerBite();
      }
    } else if (this.phase === 'biting') {
      this.biteTimer -= safeDt;
      if (this.state.autoFishing && this.biteTimer < this.biteWindow * 0.72) {
        this.attemptHookSet(false);
      } else if (this.biteTimer <= 0) {
        soundEngine.playFail();
        this.showBanner('鱼儿松口游走了，再试一杆', '#ffd0a6');
        this.events.onToast('鱼儿松口游走了，下次浮漂下沉时轻点提竿即可。', 'info');
        this.resetToIdle();
        this.rollTargetRing();
        this.events.onStateChange();
      }
    } else if (this.phase === 'fighting' && this.fight) {
      this.updateFight(safeDt);
    }

    const snap: CanvasRenderSnapshot = {
      seaId: this.state.currentSea,
      rodId: this.state.gear.equippedRod,
      style: this.state.currentStyle,
      phase: this.phase,
      chargeRatio: this.chargeRatio,
      castProgress: this.castProgress,
      targetRingX: this.targetRingX,
      targetRingY: this.targetRingY,
      bobberX: this.bobberX,
      bobberY: this.bobberY,
      bobberDip: this.bobberDip,
      biteUrgency: this.phase === 'biting' ? this.biteTimer / this.biteWindow : 0,
      lureCombo: this.lureCombo,
      activeChum: this.state.activeChum,
      fight: this.fight,
      isReeling: this.isReeling,
      autoFishing: this.state.autoFishing,
      bannerText: this.bannerText,
      bannerColor: this.bannerColor,
      bannerAlpha: this.bannerAlpha
    };
    this.canvas.render(safeDt, snap);
  }

  private updateFight(dt: number): void {
    const f = this.fight!;
    const stats = this.getGearStats();

    f.fishPullPhase += dt * (2.2 + f.species.fightPower * 0.55);
    f.fishAggro = 0.35 + 0.5 * (Math.sin(f.fishPullPhase) * 0.5 + 0.5);
    if (f.jumpTimer > 0) f.jumpTimer = Math.max(0, f.jumpTimer - dt);
    if (f.furyBurstTimer > 0) f.furyBurstTimer = Math.max(0, f.furyBurstTimer - dt);

    if (f.jumpTimer <= 0 && Math.random() < dt * 0.38) {
      f.jumpTimer = 0.74;
      this.canvas.spawnSplash(f.fishX, f.fishY, 20, '#dcf8ff', 1.25);
      soundEngine.playSplash(false);
    }

    f.fishX = Math.max(
      0.16,
      Math.min(0.84, f.fishX + Math.cos(f.fishPullPhase * 0.85) * dt * 0.24)
    );
    const prog = 1 - f.stamina / Math.max(1, f.maxStamina);
    f.fishY = 0.5 + prog * 0.14 + Math.sin(f.fishPullPhase * 1.4) * 0.02;

    const rIdx = RARITY_ORDER.indexOf(f.rarity);
    const autoControlled =
      this.state.autoFishing &&
      !this.isHoldingAction &&
      !(
        this.state.autoPauseOnEpic &&
        (rIdx >= 3 || f.grade === 'SSR' || f.grade === 'UR' || Boolean(f.starFish)) &&
        this.autoAlertedCurrentFish
      );

    if (autoControlled) {
      const sweetMid = (f.sweetMin + f.sweetMax) * 0.5;
      if (f.tension < sweetMid - 5) this.isReeling = true;
      else if (f.tension > f.sweetMax - 6) this.isReeling = false;
      if (f.fury >= 100) {
        this.triggerFuryBurst();
        if (!this.fight) return;
      }
    }

    const pullForce = (18 + f.species.fightPower * 9.5) * f.fishAggro;
    const reelForce = this.isReeling ? 58 + f.species.fightPower * 5 : -42;
    const deltaT = (reelForce + (this.isReeling ? pullForce * 0.45 : -pullForce * 0.18)) * dt;
    f.tension = Math.max(0, Math.min(100, f.tension + deltaT));

    if (this.isReeling) {
      soundEngine.playReelTick(f.tension);
    }

    const inSweet = f.tension >= f.sweetMin && f.tension <= f.sweetMax;
    const speedPotionMult = this.isPotionActive('speed_potion') ? 1.35 : 1;
    const speedFactor = (autoControlled ? 0.72 : 1.0) * speedPotionMult;

    if (inSweet) {
      const dmg = (28 + stats.reelSpeed * 14) * speedFactor * dt;
      f.stamina = Math.max(0, f.stamina - dmg);
      f.fury = Math.min(100, f.fury + 24 * stats.furyGain * dt);
      f.breakProgress = Math.max(0, f.breakProgress - 32 * dt);
      f.escapeProgress = Math.max(0, f.escapeProgress - 32 * dt);
    } else if (f.tension > f.sweetMax) {
      if (this.isReeling) {
        f.stamina = Math.max(0, f.stamina - (14 + stats.reelSpeed * 6) * speedFactor * dt);
        f.fury = Math.min(100, f.fury + 12 * dt);
      }
      const overload = (f.tension - f.sweetMax) / Math.max(10, 100 - f.sweetMax);
      f.breakProgress += (26 + overload * 48) * dt;
      if (f.tension > 86) this.canvas.triggerShake(4, 0.08);
    } else {
      const slack = (f.sweetMin - f.tension) / Math.max(10, f.sweetMin);
      f.escapeProgress += (18 + slack * 30) * dt;
    }

    if (f.stamina <= 0) {
      this.completeCatch();
      return;
    }

    if (f.breakProgress >= 100 || f.escapeProgress >= 100) {
      const overTension = f.breakProgress >= 100;
      const reason = overTension
        ? '鱼线拉力过高，稍松手稳住即可'
        : '鱼儿挣脱游走了，再抛一杆试试';
      soundEngine.playFail();
      this.canvas.triggerShake(8, 0.25);
      this.showBanner(overTension ? '拉力偏高，稍松手稳住即可' : '鱼儿游走了，再试一杆', '#ffd0a6');
      this.events.onToast(reason, 'info');
      this.resetToIdle();
      this.rollTargetRing();
      this.autoCooldown = 1.4;
      this.events.onStateChange();
    }
  }

  private completeCatch(): void {
    const f = this.fight!;
    const rIdx = RARITY_ORDER.indexOf(f.rarity);
    const valueCoins = this.computeCatchValue(
      f.species,
      f.rarity,
      f.grade,
      f.crown,
      f.isShiny,
      f.weightKg
    );

    const { isNewSpecies, isNewRecord } = this.recordCodex(
      f.species.id,
      f.weightKg,
      f.lengthCm,
      f.crown,
      f.isShiny
    );

    const record: CatchRecord = {
      uid: `catch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      fishId: f.species.id,
      seaId: this.state.currentSea,
      rarity: f.rarity,
      grade: f.grade,
      weightKg: f.weightKg,
      lengthCm: f.lengthCm,
      crown: f.crown,
      isShiny: f.isShiny,
      valueCoins,
      dropRatePct: f.dropRatePct,
      style: this.state.currentStyle,
      caughtAt: Date.now(),
      isNewRecord,
      isNewSpecies,
      sold: false,
      inLivewell: false,
      starFish: f.starFish ?? null
    };

    this.state.totalCatches += 1;
    this.advancePityCounters(f.rarity, f.grade, Boolean(f.isTreasureChest), Boolean(f.starFish));

    this.state.topRecords.push(record);
    this.state.topRecords.sort((a, b) => b.weightKg - a.weightKg);
    if (this.state.topRecords.length > 50) {
      this.state.topRecords = this.state.topRecords.slice(0, 50);
    }

    const bonusChest = f.isTreasureChest ?? null;
    if (bonusChest) {
      this.state.inventory.chests[bonusChest] = (this.state.inventory.chests[bonusChest] || 0) + 1;
      this.state.livewell.chestDrops[bonusChest] =
        (this.state.livewell.chestDrops[bonusChest] || 0) + 1;
    }

    soundEngine.playCatchFanfare(f.grade === 'UR' || f.starFish ? 6 : rIdx);
    this.canvas.spawnSplash(f.fishX, f.fishY, 32, FISH_GRADES[f.grade].color, 1.5);
    this.lastCaughtRecord = record;

    // Auto-fishing deposits into Livewell automatically (so player builds a massive Livewell burst!)
    const shouldAutoDeposit =
      this.state.autoFishing &&
      rIdx < 3 &&
      f.grade !== 'SSR' &&
      f.grade !== 'UR' &&
      !f.isShiny &&
      f.crown !== 'SSS' &&
      !f.starFish;

    this.resetToIdle();
    this.rollTargetRing();

    if (shouldAutoDeposit) {
      record.inLivewell = true;
      this.addToLivewell(f.species.id, f.grade, valueCoins, f.weightKg, f.isShiny, f.starFish ?? null);
      this.autoCooldown = 1.1;
      this.showBanner(`入护 [${f.grade}] +${valueCoins} 💰`, FISH_GRADES[f.grade].color);
      this.events.onToast(
        `守竿入护「${f.species.name}」[${f.grade}] ${f.weightKg}kg（渔护累计 💰 ${this.state.livewell.totalValue.toLocaleString()}）${
          bonusChest ? ` · 掉落 ${CHEST_MAP[bonusChest].name}！` : ''
        }`,
        'gold'
      );
      this.saveAndNotify();
    } else {
      this.autoCooldown = 1.8;
      this.saveAndNotify();
      this.events.onCatchAppraisal(record, bonusChest);
    }
  }

  // ===== Catch Appraisal & Livewell Actions =====

  public storeCatchToLivewell(record: CatchRecord): void {
    if (record.sold || record.inLivewell) return;
    record.inLivewell = true;
    this.addToLivewell(
      record.fishId,
      record.grade,
      record.valueCoins,
      record.weightKg,
      record.isShiny,
      record.starFish ?? null
    );
    soundEngine.playClick();
    this.events.onToast(
      `已收入本轮渔护（当前总估值 💰 ${this.state.livewell.totalValue.toLocaleString()}）！`,
      'gold'
    );
    this.saveAndNotify();
  }

  public sellCatchRecord(record: CatchRecord): void {
    if (record.sold || record.inLivewell) return;
    record.sold = true;
    const starBonus = record.starFish ? record.starFish.valueCoins : 0;
    const total = record.valueCoins + starBonus;
    this.state.coins += total;
    this.state.totalCoinsEarned += total;
    if (record.starFish) {
      this.state.starVault.unshift(record.starFish);
      this.state.starVault.sort((a, b) => b.score - a.score || b.caughtAt - a.caughtAt);
      if (this.state.starVault.length > 60) this.state.starVault = this.state.starVault.slice(0, 60);
    }
    soundEngine.playClick();
    this.events.onToast(`售卖成功！获得 +${total.toLocaleString()} 渔币`, 'gold');
    this.saveAndNotify();
  }

  public settleLivewell(): number {
    const val = this.state.livewell.totalValue;
    const cnt = this.state.livewell.totalCaught;
    if (cnt <= 0 && val <= 0) {
      this.events.onToast('当前渔护为空，快去抛竿或开启守竿攒鱼吧！', 'info');
      return 0;
    }
    this.state.coins += val;
    this.state.totalCoinsEarned += val;
    this.state.livewell = createEmptyLivewell();
    soundEngine.playChestOpen();
    this.showBanner(`💰 收杆结算 +${val.toLocaleString()} 渔币`, '#ffe066');
    this.events.onToast(`收杆结算完成，共售出 ${cnt} 条渔获，入账 +${val.toLocaleString()} 渔币。`, 'gold');
    this.saveAndNotify();
    return val;
  }

  public mountToTrophyWall(record: CatchRecord): boolean {
    if (this.state.trophyWall.some((r) => r.uid === record.uid)) {
      this.events.onToast('该巨物已经陈列在标本墙上了！', 'info');
      return true;
    }
    if (this.state.trophyWall.length >= 8) {
      this.events.onToast('标本墙已满（最多 8 条），请先在「标本展厅」撤下旧标本。', 'danger');
      return false;
    }
    this.state.trophyWall.unshift({ ...record });
    if (record.starFish) {
      this.state.starVault.unshift(record.starFish);
      this.state.starVault.sort((a, b) => b.score - a.score || b.caughtAt - a.caughtAt);
      if (this.state.starVault.length > 60) this.state.starVault = this.state.starVault.slice(0, 60);
    }
    if (!record.sold && !record.inLivewell) {
      const bounty = Math.round(record.valueCoins * 0.5);
      record.sold = true;
      this.state.coins += bounty;
      this.state.totalCoinsEarned += bounty;
      this.events.onToast(`已挂上标本墙，获赠收藏奖励 +${bounty} 渔币。`, 'gold');
    } else {
      this.events.onToast('已荣登黑金标本墙！', 'epic');
    }
    soundEngine.playChestOpen();
    this.saveAndNotify();
    return true;
  }

  public removeFromTrophyWall(uid: string): void {
    this.state.trophyWall = this.state.trophyWall.filter((r) => r.uid !== uid);
    soundEngine.playClick();
    this.saveAndNotify();
  }

  // ===== Shop, Gear & Chests =====

  public buyChum(chumId: ChumId): void {
    const cfg = CHUM_MAP[chumId];
    if (this.state.coins < cfg.cost) {
      this.events.onToast(`渔币不足（需要 ${cfg.cost} 渔币）。`, 'danger');
      return;
    }
    this.state.coins -= cfg.cost;
    this.state.inventory.chums[chumId] = (this.state.inventory.chums[chumId] || 0) + 1;
    soundEngine.playClick();
    this.events.onToast(`已购入 ${cfg.name} ×1`, 'gold');
    this.saveAndNotify();
  }

  public buyBaitPack(baitId: BaitId): void {
    const cfg = BAIT_MAP[baitId];
    if (cfg.infinite) return;
    if (this.state.coins < cfg.cost) {
      this.events.onToast(`渔币不足（需要 ${cfg.cost} 渔币）。`, 'danger');
      return;
    }
    this.state.coins -= cfg.cost;
    this.state.inventory.baits[baitId] = (this.state.inventory.baits[baitId] || 0) + cfg.packSize;
    soundEngine.playClick();
    this.events.onToast(`已补给 ${cfg.name} ×${cfg.packSize}`, 'gold');
    this.saveAndNotify();
  }

  public getGearUpgradeCost(slot: 'rod' | 'reel' | 'line' | 'charm', id: string): number {
    const cfg =
      slot === 'rod'
        ? ROD_MAP[id as RodTierId]
        : slot === 'reel'
          ? REEL_MAP[id as ReelTierId]
          : slot === 'line'
            ? LINE_MAP[id as LineTierId]
            : CHARM_MAP[id as CharmTierId];
    const lv =
      slot === 'rod'
        ? this.state.gear.rods[id as RodTierId]
        : slot === 'reel'
          ? this.state.gear.reels[id as ReelTierId]
          : slot === 'line'
            ? this.state.gear.lines[id as LineTierId]
            : this.state.gear.charms[id as CharmTierId];
    if (lv <= 0) return cfg.unlockCoins;
    return Math.round(cfg.upgradeCostBase * Math.pow(1.42, lv - 1));
  }

  public unlockOrUpgradeGear(slot: 'rod' | 'reel' | 'line' | 'charm', id: string): void {
    const cost = this.getGearUpgradeCost(slot, id);
    if (this.state.coins < cost) {
      this.events.onToast(`渔币不足（需要 ${cost.toLocaleString()} 渔币）。`, 'danger');
      return;
    }
    this.state.coins -= cost;

    if (slot === 'rod') {
      const rid = id as RodTierId;
      const wasLocked = this.state.gear.rods[rid] <= 0;
      this.state.gear.rods[rid] = (this.state.gear.rods[rid] || 0) + 1;
      if (wasLocked) this.state.gear.equippedRod = rid;
      this.events.onToast(
        wasLocked
          ? `已解锁「${ROD_MAP[rid].name}」并已装备持竿。`
          : `「${ROD_MAP[rid].name}」强化至 Lv.${this.state.gear.rods[rid]}。`,
        'gold'
      );
    } else if (slot === 'reel') {
      const rid = id as ReelTierId;
      const wasLocked = this.state.gear.reels[rid] <= 0;
      this.state.gear.reels[rid] = (this.state.gear.reels[rid] || 0) + 1;
      if (wasLocked) this.state.gear.equippedReel = rid;
      this.events.onToast(
        wasLocked
          ? `已解锁「${REEL_MAP[rid].name}」并已装配。`
          : `「${REEL_MAP[rid].name}」强化至 Lv.${this.state.gear.reels[rid]}。`,
        'gold'
      );
    } else if (slot === 'line') {
      const lid = id as LineTierId;
      const wasLocked = this.state.gear.lines[lid] <= 0;
      this.state.gear.lines[lid] = (this.state.gear.lines[lid] || 0) + 1;
      if (wasLocked) this.state.gear.equippedLine = lid;
      this.events.onToast(
        wasLocked
          ? `已解锁「${LINE_MAP[lid].name}」并已上槽。`
          : `「${LINE_MAP[lid].name}」强化至 Lv.${this.state.gear.lines[lid]}。`,
        'gold'
      );
    } else {
      const cid = id as CharmTierId;
      const wasLocked = this.state.gear.charms[cid] <= 0;
      this.state.gear.charms[cid] = (this.state.gear.charms[cid] || 0) + 1;
      if (wasLocked) this.state.gear.equippedCharm = cid;
      this.events.onToast(
        wasLocked
          ? `已解锁「${CHARM_MAP[cid].name}」并已佩戴。`
          : `「${CHARM_MAP[cid].name}」强化至 Lv.${this.state.gear.charms[cid]}。`,
        'gold'
      );
    }

    soundEngine.playChestOpen();
    this.saveAndNotify();
  }

  public equipGear(slot: 'rod' | 'reel' | 'line' | 'charm', id: string): void {
    if (slot === 'rod' && this.state.gear.rods[id as RodTierId] > 0) {
      this.state.gear.equippedRod = id as RodTierId;
    } else if (slot === 'reel' && this.state.gear.reels[id as ReelTierId] > 0) {
      this.state.gear.equippedReel = id as ReelTierId;
    } else if (slot === 'line' && this.state.gear.lines[id as LineTierId] > 0) {
      this.state.gear.equippedLine = id as LineTierId;
    } else if (slot === 'charm' && this.state.gear.charms[id as CharmTierId] > 0) {
      this.state.gear.equippedCharm = id as CharmTierId;
    } else {
      return;
    }
    soundEngine.playClick();
    this.saveAndNotify();
  }

  public openChests(tier: ChestTier, count: 1 | 5, buyIfEmpty = true): ChestReward[] | null {
    const cfg = CHEST_MAP[tier];
    const owned = this.state.inventory.chests[tier] || 0;
    const needToBuy = Math.max(0, count - owned);
    const totalCost = needToBuy * cfg.cost;

    if (needToBuy > 0 && (!buyIfEmpty || this.state.coins < totalCost)) {
      this.events.onToast(`渔币不足（还差 ${totalCost.toLocaleString()} 渔币购买 ${cfg.name}）。`, 'danger');
      return null;
    }

    this.state.inventory.chests[tier] = Math.max(0, owned - count);
    this.state.coins -= totalCost;

    const rewards: ChestReward[] = [];
    for (let i = 0; i < count; i++) {
      rewards.push(this.rollSingleChestReward(tier));
    }

    soundEngine.playChestOpen();
    this.saveAndNotify();
    return rewards;
  }

  private rollSingleChestReward(tier: ChestTier): ChestReward {
    const r = Math.random();
    const gearChance = tier === 'legendary' ? 0.82 : tier === 'gold' ? 0.58 : 0.4;

    if (r < gearChance) {
      const slotRoll = Math.random();
      const slot: 'rod' | 'reel' | 'line' | 'charm' =
        slotRoll < 0.34 ? 'rod' : slotRoll < 0.58 ? 'reel' : slotRoll < 0.82 ? 'line' : 'charm';

      let tierIdx = 1;
      const tr = Math.random();
      if (tier === 'legendary') {
        tierIdx = tr < 0.24 ? 4 : tr < 0.68 ? 3 : 2;
      } else if (tier === 'gold') {
        tierIdx = tr < 0.06 ? 4 : tr < 0.34 ? 3 : tr < 0.8 ? 2 : 1;
      } else {
        tierIdx = tr < 0.14 ? 2 : tr < 0.7 ? 1 : 0;
      }

      const pool = slot === 'rod' ? RODS : slot === 'reel' ? REELS : slot === 'line' ? LINES : CHARMS;
      const safeTierIdx = Math.min(pool.length - 1, tierIdx);
      const item = pool[safeTierIdx];

      let wasLocked = false;
      let newLv = 1;
      if (slot === 'rod') {
        const rid = item.id as RodTierId;
        wasLocked = this.state.gear.rods[rid] <= 0;
        this.state.gear.rods[rid] = (this.state.gear.rods[rid] || 0) + 1;
        newLv = this.state.gear.rods[rid];
        if (wasLocked && ROD_MAP[rid].tier > ROD_MAP[this.state.gear.equippedRod].tier) {
          this.state.gear.equippedRod = rid;
        }
      } else if (slot === 'reel') {
        const rid = item.id as ReelTierId;
        wasLocked = this.state.gear.reels[rid] <= 0;
        this.state.gear.reels[rid] = (this.state.gear.reels[rid] || 0) + 1;
        newLv = this.state.gear.reels[rid];
        if (wasLocked && REEL_MAP[rid].tier > REEL_MAP[this.state.gear.equippedReel].tier) {
          this.state.gear.equippedReel = rid;
        }
      } else if (slot === 'line') {
        const lid = item.id as LineTierId;
        wasLocked = this.state.gear.lines[lid] <= 0;
        this.state.gear.lines[lid] = (this.state.gear.lines[lid] || 0) + 1;
        newLv = this.state.gear.lines[lid];
        if (wasLocked && LINE_MAP[lid].tier > LINE_MAP[this.state.gear.equippedLine].tier) {
          this.state.gear.equippedLine = lid;
        }
      } else {
        const cid = item.id as CharmTierId;
        wasLocked = this.state.gear.charms[cid] <= 0;
        this.state.gear.charms[cid] = (this.state.gear.charms[cid] || 0) + 1;
        newLv = this.state.gear.charms[cid];
        if (wasLocked && CHARM_MAP[cid].tier > CHARM_MAP[this.state.gear.equippedCharm].tier) {
          this.state.gear.equippedCharm = cid;
        }
      }

      const rarityMap: RarityId[] = ['uncommon', 'rare', 'epic', 'legendary', 'mythic'];
      const rewRarity = rarityMap[Math.min(4, safeTierIdx)];
      return {
        kind: wasLocked ? 'gear_unlock' : 'gear_upgrade',
        title: `${wasLocked ? '解锁！' : '升阶！'}${item.name}`,
        subtitle: wasLocked ? `已入库 · Lv.1（${item.perkTag}）` : `强化至 Lv.${newLv}`,
        rarity: rewRarity,
        accent: RARITIES[rewRarity].color
      };
    }

    if (r < gearChance + 0.16) {
      const pid: PotionId = Math.random() < 0.55 ? 'luck_potion' : 'speed_potion';
      const amt = tier === 'legendary' ? 2 : 1;
      this.state.inventory.potions[pid] = (this.state.inventory.potions[pid] || 0) + amt;
      return {
        kind: 'potion',
        title: `${POTION_MAP[pid].name} ×${amt}`,
        subtitle: POTION_MAP[pid].shortTag,
        rarity: 'epic',
        accent: POTION_MAP[pid].accent
      };
    }

    if (r < gearChance + 0.36) {
      if (tier === 'legendary' || (tier === 'gold' && Math.random() < 0.55)) {
        const amt = tier === 'legendary' ? 4 : 2;
        this.state.inventory.baits.golden_bait = (this.state.inventory.baits.golden_bait || 0) + amt;
        return {
          kind: 'bait',
          title: `至尊黄金神饵 ×${amt}`,
          subtitle: '高倍传说/神话与巨型体重加成',
          rarity: 'legendary',
          accent: '#ffd147'
        };
      }
      const chumId: ChumId = Math.random() < 0.5 ? 'goldfoil' : 'fluorescent';
      const amt = tier === 'gold' ? 2 : 1;
      this.state.inventory.chums[chumId] = (this.state.inventory.chums[chumId] || 0) + amt;
      return {
        kind: 'chum',
        title: `${CHUM_MAP[chumId].name} ×${amt}`,
        subtitle: CHUM_MAP[chumId].shortTag,
        rarity: 'epic',
        accent: CHUM_MAP[chumId].particleColor
      };
    }

    const coinBase = tier === 'legendary' ? 1400 : tier === 'gold' ? 480 : 190;
    const coins = Math.round(coinBase * (0.85 + Math.random() * 0.65));
    this.state.coins += coins;
    this.state.totalCoinsEarned += coins;
    return {
      kind: 'coins',
      title: `深海金币袋 +${coins.toLocaleString()}`,
      subtitle: '已入账渔币余额',
      rarity: tier === 'legendary' ? 'epic' : 'rare',
      accent: '#ffe066'
    };
  }

  public replaceSaveState(newState: SaveState): void {
    this.state = newState;
    this.resetToIdle();
    soundEngine.setEnabled(this.state.soundEnabled);
    this.rollTargetRing();
    this.saveAndNotify();
  }
}
