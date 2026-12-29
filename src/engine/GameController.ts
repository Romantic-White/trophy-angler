import {
  ACHIEVEMENT_MAP,
  ACHIEVEMENTS,
  ANGLER_RANKS,
  AQUARIUM_THEME_MAP,
  BAIT_MAP,
  BOAT_UPGRADE_MAP,
  CHARM_MAP,
  CHARMS,
  CHEF_RANKS,
  CHEST_MAP,
  CHUM_MAP,
  CONTRACT_TEMPLATES,
  CROWN_ORDER,
  DRIFT_BOTTLE_MAP,
  DRIFT_BOTTLES,
  FISH_GRADES,
  FISH_MAP,
  FISH_SPECIES,
  FISHING_STYLE_META,
  GALLEY_RECIPE_MAP,
  GALLEY_RECIPES,
  GEAR_SYNERGY_MAP,
  GRADE_ORDER,
  LINE_MAP,
  LINES,
  MARKET_TREND_TEMPLATES,
  MASTERY_PERK_MAP,
  PITY_MAX,
  POTION_MAP,
  RARITIES,
  RARITY_ORDER,
  REEL_MAP,
  REELS,
  ROD_MAP,
  RODS,
  SEA_BOSS_BY_SEA,
  SEA_BOSS_MAP,
  SEA_MAP,
  STANCE_META,
  STAR_FISH_PREFIXES,
  TACKLE_TUNINGS,
  TIDE_PHASE_META,
  TIME_OF_DAY_META,
  TOURNAMENT_MAP,
  WEATHER_EVENTS,
  WEATHER_MAP,
  getStarScoreTier,
  type MarketTrendTemplate
} from '../data/gameData';
import {
  ActiveContract,
  ActiveFishFight,
  ActiveTournamentState,
  AquariumFishEntry,
  AquariumThemeId,
  BaitId,
  BoatUpgradeId,
  BossRecord,
  CatchRecord,
  CharmTierId,
  ChestReward,
  ChestTier,
  ChumId,
  ContractTemplate,
  CrownGrade,
  DriftBottleEntry,
  FishBehavior,
  FishGrade,
  FishingPhase,
  FishingStyle,
  FishSpecies,
  FishStance,
  FloatingBottle,
  FrenzySpot,
  GalleyRecipeConfig,
  GameSettings,
  GearSynergyConfig,
  GearSynergyId,
  LineTierId,
  LiveGradeRates,
  MarketTrend,
  MasteryPerkId,
  PotionId,
  RarityId,
  ReelTierId,
  RodTierId,
  SaveState,
  SeaBossConfig,
  SeaBossId,
  SeaId,
  SonarBlip,
  StarFishCatch,
  TackleTuningConfig,
  TidePhase,
  TimeOfDay,
  TournamentConfig
} from '../types';
import { soundEngine } from '../utils/audio';
import {
  computeGearPower,
  createEmptyLivewell,
  getAvailableMasteryPoints,
  persistLocalSave
} from '../utils/storage';
import { CanvasRenderSnapshot, FishingCanvas } from './FishingCanvas';

export interface ActiveBuffTag {
  id: string;
  iconKey: string;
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

export interface GearStats {
  power: number;
  tensionBonus: number;
  reelSpeed: number;
  rarityLuck: number;
  furyGain: number;
  lureBonus: number;
  deepBonus: number;
  coinBonus: number;
  starShinyBonus: number;
  perfectHookBonus: number;
  counterBonus: number;
  biteSpeedMult: number;
  weightMult: number;
  chestDropMult: number;
  tensionCalm: number;
  castPrecisionWindow: number;
  castPrecisionLuck: number;
  overloadDecayMult: number;
  marketBonus: number;
  nightRarityMult: number;
  nightShinyMult: number;
  offlineCapHours: number;
  offlineYieldMult: number;
  potionDurationBonusSec: number;
  potionDurationMult: number;
}

export interface MarketMatch {
  trend: MarketTrend;
  multiplier: number;
  label: string;
}

export interface FlowStreakInfo {
  streak: number;
  tierLabel: string;
  biteSpeedMult: number;
  rarityMult: number;
  xpMult: number;
}

export interface SeaBossStatus {
  boss: SeaBossConfig;
  record: BossRecord | null;
  conditionsMet: number;
  totalConditions: number;
  chancePct: number;
  guaranteedActive: boolean;
  hintChecklist: { label: string; met: boolean }[];
}

export interface ChefRankInfo {
  level: number;
  title: string;
  xp: number;
  nextXp: number;
  profitMult: number;
  perkSummary: string;
}

export interface RecipeAvailability {
  recipe: GalleyRecipeConfig;
  unlocked: boolean;
  canCook: boolean;
  availableCount: number;
  requiredCount: number;
  estimatedServeCoins: number;
  matchedStackKeys: string[];
}

export interface GameEvents {
  onStateChange: () => void;
  onBuffTick?: () => void;
  onToast: (message: string, tone?: 'gold' | 'info' | 'danger' | 'epic') => void;
  onCatchAppraisal: (record: CatchRecord, bonusChest: ChestTier | null) => void;
  onAutoEpicAlert: (fight: ActiveFishFight) => void;
  onOfflineCatchReport: (summary: OfflineSummary) => void;
  onBottleFound?: (entry: DriftBottleEntry, rewardCoins: number, isNew: boolean) => void;
  onTournamentFinished?: (
    config: TournamentConfig,
    result: ActiveTournamentState,
    prizeCoins: number
  ) => void;
}

const ALL_POTION_IDS: PotionId[] = [
  'luck_potion',
  'speed_potion',
  'giant_brew',
  'calm_tonic',
  'market_pass'
];

const POTION_ICON_KEYS: Record<PotionId, string> = {
  luck_potion: 'brew',
  speed_potion: 'bolt',
  giant_brew: 'flame',
  calm_tonic: 'shield',
  market_pass: 'market'
};

const TIME_ORDER: TimeOfDay[] = ['dawn', 'day', 'dusk', 'night'];
const TIDE_ORDER: TidePhase[] = ['rising', 'high', 'falling', 'spring'];

const WORLD_CYCLE_SEC = 210;
const MARKET_DURATION_MS = 10 * 60 * 1000;
const MARKET_REFRESH_COST = 60;
const CONTRACT_REFRESH_COST = 80;
const ACTIVE_CONTRACT_SLOTS = 3;
const ACTIVE_MARKET_TRENDS = 2;
const TROPHY_WALL_CAPACITY = 12;
const AQUARIUM_CAPACITY = 12;
const FRENZY_DURATION_MS = 30_000;
const FRENZY_HIT_DIST = 0.085;
const SONAR_PING_BOOST_MS = 22_000;
const BOSS_BAIT_COINS = 120;
const BOSS_BAIT_ESSENCE = 12;
const TACKLE_TUNING_COINS = 120;
const TACKLE_TUNING_ESSENCE = 10;

const BEHAVIOR_STANCE_WEIGHTS: Record<FishBehavior, Record<FishStance, number>> = {
  agile: { steady: 34, sprint: 36, dive: 0, breach: 16, exhausted: 14 },
  sprinter: { steady: 24, sprint: 48, dive: 0, breach: 13, exhausted: 15 },
  diver: { steady: 24, sprint: 13, dive: 48, breach: 0, exhausted: 15 },
  jumper: { steady: 18, sprint: 22, dive: 0, breach: 46, exhausted: 14 },
  leviathan: { steady: 12, sprint: 28, dive: 28, breach: 18, exhausted: 14 }
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function depthLayerToNorm(layer: FishSpecies['depthLayer']): number {
  if (layer === 'surface') return 0.2 + Math.random() * 0.14;
  if (layer === 'mid') return 0.44 + Math.random() * 0.18;
  return 0.68 + Math.random() * 0.18;
}

function rarityToBlipStrength(rarity: RarityId, grade?: FishGrade): SonarBlip['strength'] {
  if (grade === 'UR' || grade === 'SSR') return 'rare';
  const idx = RARITY_ORDER.indexOf(rarity);
  if (idx >= 4) return 'rare';
  if (idx >= 3 || grade === 'SR') return 'large';
  if (idx >= 1 || grade === 'R') return 'medium';
  return 'small';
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
  private castFrenzyBonus = false;

  public lureCombo = 0;
  private lureCooldown = 0;

  public fight: ActiveFishFight | null = null;
  public isReeling = false;
  private isHoldingAction = false;
  private autoCounterAttempted = false;

  // Living world state
  public frenzySpot: FrenzySpot | null = null;
  public floatingBottle: FloatingBottle | null = null;
  public sonarBlips: SonarBlip[] = [];

  private worldCycleTimer = WORLD_CYCLE_SEC;
  private frenzySpawnTimer = 28 + Math.random() * 24;
  private bottleSpawnTimer = 42 + Math.random() * 30;
  private sonarDriftVels: number[] = [];
  private sonarBaseStrengths: SonarBlip['strength'][] = [];

  private bannerText = '';
  private bannerColor = '#e8c468';
  private bannerAlpha = 0;

  private autoCooldown = 0;
  private autoAlertedCurrentFish = false;
  private weatherCheckTimer = 14;
  private uiTickTimer = 0;
  private freeContractRefreshUsed = false;
  private tournamentRivalTargets: number[] = [];
  private livewellUnboostedValue = 0;
  private sonarCooldownUntil = 0;
  private sonarCooldownDurationMs = 25_000;
  private sonarPingBoostUntil = 0;
  private bossGuaranteeSea: SeaId | null = null;
  private bossGuaranteeCasts = 0;
  public lastCaughtRecord: CatchRecord | null = null;

  constructor(initialState: SaveState, canvas: FishingCanvas, events: GameEvents) {
    this.state = initialState;
    this.canvas = canvas;
    this.events = events;
    this.syncAudioSettings();
    this.rollTargetRing();
    this.initSonarBlips();
  }

  private syncAudioSettings(): void {
    soundEngine.setEnabled(this.state.soundEnabled);
    soundEngine.setAmbienceVolume(this.state.settings.ambienceVolume);
    soundEngine.setSfxVolume(this.state.settings.sfxVolume);
    soundEngine.setSeaAmbience(this.state.currentSea, this.state.timeOfDay);
  }

  public markSoundUnlocked(): void {
    soundEngine.unlock();
    soundEngine.setSeaAmbience(this.state.currentSea, this.state.timeOfDay);
  }

  public dismissIntro(): void {
    if (this.state.seenIntro) return;
    this.state.seenIntro = true;
    this.markSoundUnlocked();
    this.saveAndNotify();
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    const merged: GameSettings = {
      ...this.state.settings,
      ...partial
    };
    merged.ambienceVolume = clamp(merged.ambienceVolume, 0, 1);
    merged.sfxVolume = clamp(merged.sfxVolume, 0, 1);
    this.state.settings = merged;
    soundEngine.setAmbienceVolume(merged.ambienceVolume);
    soundEngine.setSfxVolume(merged.sfxVolume);
    this.saveAndNotify();
  }

  public runStartupChecks(): void {
    let dirty = false;
    if (this.cleanupExpiredBuffs()) dirty = true;
    if (this.ensureContracts()) dirty = true;
    if (this.refreshMarketTrendsIfNeeded()) dirty = true;

    // Backfill heaviestCatchKg from existing codex / top records for migrated saves
    let maxKg = this.state.stats.heaviestCatchKg || 0;
    for (const rec of this.state.topRecords) {
      if (rec.weightKg > maxKg) maxKg = rec.weightKg;
    }
    for (const entry of Object.values(this.state.codex)) {
      if (entry.bestWeightKg > maxKg) maxKg = entry.bestWeightKg;
    }
    if (maxKg > this.state.stats.heaviestCatchKg) {
      this.state.stats.heaviestCatchKg = maxKg;
      dirty = true;
    }

    // Reconstruct hidden rival targets if resuming an active tournament
    if (this.state.activeTournament && !this.state.activeTournament.finished) {
      this.ensureTournamentTargets(this.state.activeTournament);
    }

    if (this.checkAchievements(true).length > 0) dirty = true;

    if (!this.state.activeWeather && Math.random() < 0.45) {
      this.spawnRandomWeather(false);
      dirty = true;
    }

    this.initSonarBlips();
    this.settleOfflineAutoFishing();
    if (dirty) {
      this.saveAndNotify();
    }
  }

  private settleOfflineAutoFishing(): void {
    if (!this.state.autoFishing) return;
    const now = Date.now();
    const rawElapsedSec = Math.floor((now - (this.state.lastSavedAt || now)) / 1000);
    if (rawElapsedSec < 30) return;

    const stats = this.getGearStats();
    const capSec = Math.round(stats.offlineCapHours * 3600);
    const cappedSec = Math.min(capSec, rawElapsedSec);
    const intervalSec = Math.max(10, Math.round(18 / stats.offlineYieldMult));
    const catchCount = Math.min(3600, Math.floor(cappedSec / intervalSec));
    if (catchCount <= 0) return;

    let totalValue = 0;
    let starFishCount = 0;
    let chestsFound = 0;

    for (const st of Object.values(this.state.livewell.stacks)) {
      st.recentAdded = 0;
    }

    for (let i = 0; i < catchCount; i++) {
      const sim = this.generateFishEncounter(false, false, true, false);
      const valueCoins = this.computeCatchValue(
        sim.species,
        sim.rarity,
        sim.grade,
        sim.crown,
        sim.isShiny,
        sim.weightKg
      );
      this.recordCodex(sim.species.id, sim.weightKg, sim.lengthCm, sim.crown, sim.isShiny);
      this.addToLivewell(
        sim.species.id,
        sim.grade,
        valueCoins,
        sim.weightKg,
        sim.isShiny,
        sim.starFish ?? null
      );
      this.state.totalCatches += 1;
      if (sim.weightKg > this.state.stats.heaviestCatchKg) {
        this.state.stats.heaviestCatchKg = sim.weightKg;
      }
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
      this.advancePityCounters(
        sim.rarity,
        sim.grade,
        Boolean(sim.isTreasureChest),
        Boolean(sim.starFish)
      );
    }

    const offlineXp = Math.min(320, Math.round(catchCount * 2.5));
    if (offlineXp > 0) {
      this.addAnglerXp(offlineXp);
    }
    this.checkAchievements(true);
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
    if (this.frenzySpot && this.frenzySpot.active && this.frenzySpot.seaId === this.state.currentSea) {
      this.targetRingX = clamp(this.frenzySpot.x + (Math.random() - 0.5) * 0.02, 0.22, 0.54);
      this.targetRingY = clamp(this.frenzySpot.y + (Math.random() - 0.5) * 0.02, 0.48, 0.62);
      return;
    }
    this.targetRingX = 0.24 + Math.random() * 0.28;
    this.targetRingY = 0.49 + Math.random() * 0.11;
  }

  public showBanner(text: string, color = '#e8c468'): void {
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
    for (const pid of ALL_POTION_IDS) {
      if (this.state.activePotions[pid] > 0 && this.state.activePotions[pid] <= now) {
        this.state.activePotions[pid] = 0;
        changed = true;
      }
    }
    if (this.state.activeWeather && this.state.activeWeather.expiresAt <= now) {
      this.state.activeWeather = null;
      changed = true;
    }
    if (this.frenzySpot && this.frenzySpot.expiresAt <= now) {
      this.frenzySpot = null;
      this.resetFrenzySpawnTimer();
      changed = true;
    }
    if (this.sonarPingBoostUntil > 0 && this.sonarPingBoostUntil <= now) {
      this.sonarPingBoostUntil = 0;
      changed = true;
    }
    if (this.sonarCooldownUntil > 0 && this.sonarCooldownUntil <= now) {
      this.sonarCooldownUntil = 0;
      changed = true;
    }
    return changed;
  }

  private spawnRandomWeather(notify = true): void {
    const picked = WEATHER_EVENTS[Math.floor(Math.random() * WEATHER_EVENTS.length)];
    this.state.activeWeather = {
      id: picked.id,
      expiresAt: Date.now() + 180_000
    };
    if (notify) {
      this.showBanner(`天象降临：${picked.name}`, picked.accent);
      this.events.onToast(
        `海域天象「${picked.name}」生效 3 分钟：${picked.description}`,
        'epic'
      );
      this.saveAndNotify();
    }
  }

  public getActiveBuffs(): ActiveBuffTag[] {
    const list: ActiveBuffTag[] = [];
    const now = Date.now();
    const weather = this.getActiveWeather();
    if (weather) {
      list.push({
        id: `weather_${weather.cfg.id}`,
        iconKey: weather.cfg.iconKey,
        label: weather.cfg.name,
        detail: formatCountdown(weather.remainingSec),
        accent: weather.cfg.accent
      });
    }
    if (this.frenzySpot && this.frenzySpot.active && this.frenzySpot.expiresAt > now) {
      const rem = Math.max(1, Math.ceil((this.frenzySpot.expiresAt - now) / 1000));
      list.push({
        id: 'frenzy_spot',
        iconKey: 'fish',
        label: '沸腾鱼潮',
        detail: `${rem}s`,
        accent: '#63d4a8'
      });
    }
    if (this.isSonarPingBoostActive()) {
      const rem = Math.max(1, Math.ceil((this.sonarPingBoostUntil - now) / 1000));
      list.push({
        id: 'sonar_ping',
        iconKey: 'sonar',
        label: '声呐强回波',
        detail: `${rem}s`,
        accent: '#5ce8c6'
      });
    }
    if (this.bossGuaranteeSea === this.state.currentSea && this.bossGuaranteeCasts > 0) {
      list.push({
        id: 'boss_bait',
        iconKey: 'boss',
        label: '霸主引诱',
        detail: `剩 ${this.bossGuaranteeCasts} 竿`,
        accent: '#e66e7e'
      });
    }
    if (this.state.galley.activeMeal && this.state.galley.activeMeal.remainingCasts > 0) {
      const meal = this.state.galley.activeMeal;
      list.push({
        id: `meal_${meal.recipeId}`,
        iconKey: 'chef',
        label: meal.name,
        detail: `剩 ${meal.remainingCasts} 竿`,
        accent: '#f0b878'
      });
    }
    if (this.state.activeChum) {
      const c = CHUM_MAP[this.state.activeChum.id];
      list.push({
        id: `chum_${c.id}`,
        iconKey: 'chum',
        label: c.name,
        detail: `剩 ${this.state.activeChum.remainingCasts} 竿`,
        accent: c.particleColor
      });
    }
    for (const pid of ALL_POTION_IDS) {
      if (this.isPotionActive(pid)) {
        const cfg = POTION_MAP[pid];
        list.push({
          id: pid,
          iconKey: POTION_ICON_KEYS[pid],
          label: cfg.name,
          detail: formatCountdown(this.getPotionRemainingSec(pid)),
          accent: cfg.accent
        });
      }
    }
    return list;
  }

  // ===== Living World: Time, Tide, Frenzy, Drift Bottles, Sonar =====

  private advanceWorldClock(manual: boolean): void {
    const nextTimeIdx = (TIME_ORDER.indexOf(this.state.timeOfDay) + 1) % TIME_ORDER.length;
    const nextTideIdx = (TIDE_ORDER.indexOf(this.state.tidePhase) + 1) % TIDE_ORDER.length;
    this.state.timeOfDay = TIME_ORDER[nextTimeIdx];
    this.state.tidePhase = TIDE_ORDER[nextTideIdx];
    this.worldCycleTimer = WORLD_CYCLE_SEC;

    soundEngine.setSeaAmbience(this.state.currentSea, this.state.timeOfDay);
    this.initSonarBlips();

    const todMeta = TIME_OF_DAY_META[this.state.timeOfDay];
    const tideMeta = TIDE_PHASE_META[this.state.tidePhase];
    this.showBanner(`${todMeta.name} · ${tideMeta.name}`, todMeta.accent);
    this.events.onToast(
      manual
        ? `候潮换时：${todMeta.name} / ${tideMeta.name}。${tideMeta.description}`
        : `潮汐流转：进入${todMeta.name}（${tideMeta.name}）。`,
      'info'
    );
    this.saveAndNotify();
  }

  public advanceTimeAndTide(): void {
    if (this.phase === 'fighting') {
      this.events.onToast('正在搏鱼中，请先起鱼再静候下一轮潮汐。', 'info');
      return;
    }
    if (this.phase !== 'idle') {
      this.resetToIdle();
    }
    soundEngine.playClick();
    this.advanceWorldClock(true);
  }

  private resetFrenzySpawnTimer(): void {
    const sonarEyeRank = this.state.masteryPerks.sonar_eye || 0;
    const speedFactor = 1 + sonarEyeRank * 0.08;
    this.frenzySpawnTimer = (45 + Math.random() * 35) / speedFactor;
  }

  private spawnFrenzySpot(): void {
    const x = 0.24 + Math.random() * 0.32;
    const y = 0.49 + Math.random() * 0.11;
    this.frenzySpot = {
      active: true,
      x,
      y,
      expiresAt: Date.now() + FRENZY_DURATION_MS,
      seaId: this.state.currentSea
    };
    if (this.phase === 'idle') {
      this.targetRingX = x;
      this.targetRingY = y;
    }
    this.canvas.spawnSplash(x, y, 16, '#84f0ce', 1.0);
    this.showBanner('前方水面鱼潮涌动 · 瞄准水花抛竿', '#63d4a8');
    this.events.onToast('海面出现沸腾鱼潮，投点靠近水花可获提速、增重与稀有加成。', 'info');
    this.events.onStateChange();
  }

  private resetBottleSpawnTimer(): void {
    const hunterRank = this.state.masteryPerks.treasure_hunter || 0;
    const speedFactor = 1 + hunterRank * 0.1;
    this.bottleSpawnTimer = (55 + Math.random() * 40) / speedFactor;
  }

  private pickDriftBottleId(): string {
    const seaBottles = DRIFT_BOTTLES.filter((b) => b.seaId === this.state.currentSea);
    const uncollectedLocal = seaBottles.filter((b) => !this.state.collectedBottles.includes(b.id));
    if (uncollectedLocal.length > 0) {
      return uncollectedLocal[Math.floor(Math.random() * uncollectedLocal.length)].id;
    }
    const uncollectedUnlocked = DRIFT_BOTTLES.filter(
      (b) =>
        this.state.unlockedSeas.includes(b.seaId) && !this.state.collectedBottles.includes(b.id)
    );
    if (uncollectedUnlocked.length > 0 && Math.random() < 0.45) {
      return uncollectedUnlocked[Math.floor(Math.random() * uncollectedUnlocked.length)].id;
    }
    const pool = seaBottles.length > 0 ? seaBottles : DRIFT_BOTTLES;
    return pool[Math.floor(Math.random() * pool.length)].id;
  }

  private spawnFloatingBottle(): void {
    const fromLeft = Math.random() < 0.5;
    const speed = 0.017 + Math.random() * 0.009;
    this.floatingBottle = {
      active: true,
      x: fromLeft ? 0.08 : 0.92,
      y: 0.49 + Math.random() * 0.14,
      vx: fromLeft ? speed : -speed,
      bobPhase: Math.random() * Math.PI * 2,
      bottleId: this.pickDriftBottleId()
    };
  }

  public tryCollectFloatingBottle(clientX: number, clientY: number): boolean {
    if (!this.floatingBottle || !this.floatingBottle.active) return false;
    if (!this.canvas.hitTestBottle(clientX, clientY, this.floatingBottle)) return false;

    const bottle = this.floatingBottle;
    const entry = DRIFT_BOTTLE_MAP[bottle.bottleId] || DRIFT_BOTTLES[0];
    this.canvas.spawnSplash(bottle.x, bottle.y, 14, '#f0d890', 0.9);
    this.floatingBottle = null;
    this.resetBottleSpawnTimer();

    soundEngine.playBottlePickup();
    const sea = SEA_MAP[this.state.currentSea];
    const baseCoins = 120 + Math.random() * 260;
    const rewardCoins = Math.round(baseCoins * Math.sqrt(sea.rewardMult));
    this.state.coins += rewardCoins;
    this.state.totalCoinsEarned += rewardCoins;

    const isNew = !this.state.collectedBottles.includes(entry.id);
    if (isNew) {
      this.state.collectedBottles.push(entry.id);
    }
    this.state.stats.bottlesFound += 1;

    this.addAnglerXp(35);
    this.checkAchievements();
    this.showBanner(isNew ? '拾获新漂流瓶海记' : '打捞海上漂流瓶', '#f0ce78');
    this.events.onToast(
      isNew
        ? `拾获新漂流瓶「${entry.title}」，获 +${rewardCoins.toLocaleString()} 渔币与 +35 经验。`
        : `捞起漂流瓶「${entry.title}」，获 +${rewardCoins.toLocaleString()} 渔币与 +35 经验。`,
      'gold'
    );
    this.saveAndNotify();
    this.events.onBottleFound?.(entry, rewardCoins, isNew);
    return true;
  }

  private initSonarBlips(): void {
    const seaSpecies = FISH_SPECIES.filter((f) => f.seaId === this.state.currentSea);
    const activeSpecies = seaSpecies.filter((f) => f.activeTimes.includes(this.state.timeOfDay));
    const pool = activeSpecies.length >= 3 ? activeSpecies : seaSpecies;
    const count = 5;

    this.sonarBlips = [];
    this.sonarDriftVels = [];
    this.sonarBaseStrengths = [];

    for (let i = 0; i < count; i++) {
      const sp = pool[Math.floor(Math.random() * pool.length)] || seaSpecies[0];
      const strength = sp ? rarityToBlipStrength(sp.baseRarity) : 'medium';
      const depth = sp ? depthLayerToNorm(sp.depthLayer) : 0.25 + i * 0.14;
      const angle = -0.78 + (i / Math.max(1, count - 1)) * 1.56 + (Math.random() - 0.5) * 0.18;
      this.sonarBlips.push({
        depth: clamp(depth, 0.15, 0.88),
        angle: clamp(angle, -0.9, 0.9),
        strength,
        phase: Math.random() * Math.PI * 2
      });
      this.sonarDriftVels.push((Math.random() < 0.5 ? -1 : 1) * (0.09 + Math.random() * 0.12));
      this.sonarBaseStrengths.push(strength);
    }
  }

  private updateSonarBlips(dt: number): void {
    if (this.sonarBlips.length === 0) {
      this.initSonarBlips();
    }

    const lampBoost =
      (this.state.boatUpgrades.deck_lamp || 0) > 0 &&
      (this.state.timeOfDay === 'night' ||
        this.state.currentSea === 'abyss' ||
        this.state.currentSea === 'celestial');
    const attractActive =
      Boolean(this.frenzySpot && this.frenzySpot.active) ||
      Boolean(this.state.activeChum) ||
      this.isSonarPingBoostActive() ||
      lampBoost;

    for (let i = 0; i < this.sonarBlips.length; i++) {
      const blip = this.sonarBlips[i];
      blip.phase += dt * (attractActive ? 2.8 : 2.0);

      if (i === 0 && (this.phase === 'fighting' || this.phase === 'biting')) {
        // Center blip locks on to the active/incoming fish
        blip.angle += (0 - blip.angle) * Math.min(1, dt * 6);
        if (this.phase === 'fighting' && this.fight) {
          const targetDepth =
            this.fight.species.depthLayer === 'surface'
              ? 0.26
              : this.fight.species.depthLayer === 'mid'
                ? 0.52
                : 0.76;
          blip.depth += (targetDepth - blip.depth) * Math.min(1, dt * 4);
          blip.strength = rarityToBlipStrength(this.fight.rarity, this.fight.grade);
        } else {
          // Biting: brighten center blip according to current attract/pity hints
          const highTierHint =
            this.castFrenzyBonus ||
            Boolean(this.state.activeChum) ||
            this.state.pity.ssr + 1 >= PITY_MAX.ssr ||
            this.state.pity.urStar + 1 >= PITY_MAX.urStar;
          blip.strength = highTierHint ? 'rare' : 'large';
        }
        continue;
      }

      if (i === 0 && this.phase === 'waiting' && this.bobberDip > 0.15) {
        blip.angle += (0 - blip.angle) * Math.min(1, dt * 3.5);
        blip.strength = attractActive ? 'rare' : 'large';
        continue;
      }

      // Restore base strength (boosted slightly when frenzy/chum/lamp attracts bigger fish)
      const base = this.sonarBaseStrengths[i] || 'medium';
      if (attractActive && i <= 1) {
        blip.strength = base === 'small' ? 'medium' : base === 'medium' ? 'large' : 'rare';
      } else {
        blip.strength = base;
      }

      let vel = this.sonarDriftVels[i] ?? 0.1;
      if (attractActive) {
        // Gentle drift toward center cone
        blip.angle += (-blip.angle * 0.28 + vel * 0.65) * dt;
      } else {
        blip.angle += vel * dt;
      }

      if (blip.angle > 0.88) {
        blip.angle = 0.88;
        vel = -Math.abs(vel);
        this.sonarDriftVels[i] = vel;
      } else if (blip.angle < -0.88) {
        blip.angle = -0.88;
        vel = Math.abs(vel);
        this.sonarDriftVels[i] = vel;
      }

      blip.depth = clamp(blip.depth + Math.sin(blip.phase * 0.7) * dt * 0.025, 0.15, 0.88);
    }
  }

  // ===== Gear, Boat, Mastery, Potion, Time & Tide Synergies =====

  public getGearStats(): GearStats {
    const rod = ROD_MAP[this.state.gear.equippedRod] || ROD_MAP.bamboo;
    const reel = REEL_MAP[this.state.gear.equippedReel] || REEL_MAP.wood_reel;
    const line = LINE_MAP[this.state.gear.equippedLine] || LINE_MAP.nylon;
    const charm = CHARM_MAP[this.state.gear.equippedCharm] || CHARM_MAP.reed_float;

    const rodLv = Math.max(1, this.state.gear.rods[this.state.gear.equippedRod] || 1);
    const reelLv = Math.max(1, this.state.gear.reels[this.state.gear.equippedReel] || 1);
    const lineLv = Math.max(1, this.state.gear.lines[this.state.gear.equippedLine] || 1);
    const charmLv = Math.max(1, this.state.gear.charms?.[this.state.gear.equippedCharm] || 1);

    const boat = this.state.boatUpgrades;
    const livewellLv = boat.livewell_tank || 0;
    const sonarLv = boat.sonar_finder || 0;
    const lampLv = boat.deck_lamp || 0;
    const galleyLv = boat.galley_ice || 0;

    const perks = this.state.masteryPerks;
    const castPrecisionRank = perks.cast_precision || 0;
    const counterMasteryRank = perks.counter_mastery || 0;
    const dragControlRank = perks.drag_control || 0;
    const sonarEyeRank = perks.sonar_eye || 0;
    const treasureHunterRank = perks.treasure_hunter || 0;
    const starWhispererRank = perks.star_whisperer || 0;
    const harborBrokerRank = perks.harbor_broker || 0;
    const longVoyageRank = perks.long_voyage || 0;

    const tide = TIDE_PHASE_META[this.state.tidePhase];
    const isNight = this.state.timeOfDay === 'night';
    const isDeepSeaZone =
      this.state.currentSea === 'abyss' || this.state.currentSea === 'celestial';

    const luckPotionMult = this.isPotionActive('luck_potion')
      ? POTION_MAP.luck_potion.rarityBoost
      : 1;
    const speedPotionMult = this.isPotionActive('speed_potion')
      ? POTION_MAP.speed_potion.speedBoost
      : 1;
    const speedPotionLuck = this.isPotionActive('speed_potion')
      ? POTION_MAP.speed_potion.rarityBoost
      : 1;
    const giantBrewWeight = this.isPotionActive('giant_brew')
      ? POTION_MAP.giant_brew.weightBoost ?? 1.38
      : 1;
    const giantBrewLuck = this.isPotionActive('giant_brew')
      ? POTION_MAP.giant_brew.rarityBoost
      : 1;
    const giantBrewSpeed = this.isPotionActive('giant_brew')
      ? POTION_MAP.giant_brew.speedBoost
      : 1;
    const calmTonicCalm = this.isPotionActive('calm_tonic')
      ? POTION_MAP.calm_tonic.tensionCalm ?? 0.28
      : 0;
    const calmTonicLuck = this.isPotionActive('calm_tonic')
      ? POTION_MAP.calm_tonic.rarityBoost
      : 1;

    const power = computeGearPower(this.state);

    let tensionBonus =
      rod.tensionBonus +
      reel.tensionBonus +
      line.tensionBonus +
      charm.tensionBonus +
      (rodLv - 1) * 1.4 +
      (lineLv - 1) * 1.8 +
      (charmLv - 1) * 0.8 +
      dragControlRank * 4;

    let reelSpeed =
      rod.reelSpeedBonus *
      reel.reelSpeedBonus *
      line.reelSpeedBonus *
      charm.reelSpeedBonus *
      (1 + (rodLv - 1) * 0.08 + (reelLv - 1) * 0.09);

    const nightRarityMult = isNight
      ? 1 + lampLv * 0.12
      : isDeepSeaZone
        ? 1 + lampLv * 0.06
        : 1;
    const nightShinyMult =
      isNight || isDeepSeaZone ? 1 + lampLv * 0.08 : 1;

    let rarityLuck =
      rod.rarityLuck *
      reel.rarityLuck *
      line.rarityLuck *
      charm.rarityLuck *
      (1 + (rodLv - 1) * 0.04 + (charmLv - 1) * 0.03) *
      (1 + sonarLv * 0.06) *
      nightRarityMult *
      tide.rarityMult *
      luckPotionMult *
      speedPotionLuck *
      giantBrewLuck *
      calmTonicLuck;

    let furyGain =
      rod.furyGainBonus *
      reel.furyGainBonus *
      line.furyGainBonus *
      charm.furyGainBonus *
      (1 + (reelLv - 1) * 0.05);

    let lureBonus =
      (rod.lureBonus || 0) +
      (reel.lureBonus || 0) +
      (line.lureBonus || 0) +
      (charm.lureBonus || 0);
    let deepBonus =
      (rod.deepBonus || 0) +
      (reel.deepBonus || 0) +
      (line.deepBonus || 0) +
      (charm.deepBonus || 0);
    let coinBonus =
      (rod.coinBonus || 0) +
      (reel.coinBonus || 0) +
      (line.coinBonus || 0) +
      (charm.coinBonus || 0) +
      livewellLv * 0.08 +
      harborBrokerRank * 0.06;
    let starShinyBonus =
      (rod.starShinyBonus || 0) +
      (reel.starShinyBonus || 0) +
      (line.starShinyBonus || 0) +
      (charm.starShinyBonus || 0) +
      starWhispererRank * 0.1;
    let perfectHookBonus =
      (rod.perfectHookBonus || 0) +
      (reel.perfectHookBonus || 0) +
      (line.perfectHookBonus || 0) +
      (charm.perfectHookBonus || 0);
    let counterBonus =
      (rod.counterBonus || 0) +
      (reel.counterBonus || 0) +
      (line.counterBonus || 0) +
      (charm.counterBonus || 0) +
      counterMasteryRank * 0.12;

    let biteSpeedMult =
      tide.biteSpeedMult *
      (1 + sonarLv * 0.08) *
      (1 + sonarEyeRank * 0.08) *
      (isNight ? 1 + lampLv * 0.1 : 1) *
      speedPotionMult *
      giantBrewSpeed;

    let weightMult = tide.weightMult * giantBrewWeight;
    let chestDropMult = (1 + galleyLv * 0.08) * (1 + treasureHunterRank * 0.1);
    let marketBonus = galleyLv * 0.06 + harborBrokerRank * 0.06;
    let tensionCalm = calmTonicCalm;
    let castPrecisionWindow = 0.045 + castPrecisionRank * 0.006;
    let overloadDecayMult = Math.max(0.55, 1 - dragControlRank * 0.06);

    // 1. Flow Streak bonuses
    const flow = this.getFlowStreakBonus();
    biteSpeedMult *= flow.biteSpeedMult;
    rarityLuck *= flow.rarityMult;

    // 2. Active Sonar Ping boost (22s heightened deep-water echoes)
    if (this.isSonarPingBoostActive()) {
      biteSpeedMult *= 1.15;
      rarityLuck *= 1.18;
      weightMult *= 1.12;
    }

    // 3. Defeated Sea Sovereign Relic passive effects (allPower already included via computeGearPower)
    let relicBiteSpeed = 0;
    let relicRarityBonus = 0;
    for (const [bossId, rec] of Object.entries(this.state.bossRecords)) {
      if (!rec || rec.defeatedCount <= 0) continue;
      const bossCfg = SEA_BOSS_MAP[bossId as SeaBossId];
      if (!bossCfg) continue;
      const eff = bossCfg.relicEffect;
      if (eff.biteSpeed) relicBiteSpeed += eff.biteSpeed;
      if (eff.tensionBonus) tensionBonus += eff.tensionBonus;
      if (eff.counterBonus) counterBonus += eff.counterBonus;
      if (eff.valueBonus) coinBonus += eff.valueBonus;
      if (eff.rarityBonus) relicRarityBonus += eff.rarityBonus;
      if (eff.starBonus) starShinyBonus += eff.starBonus;
    }
    if (relicBiteSpeed > 0) biteSpeedMult *= 1 + relicBiteSpeed;
    if (relicRarityBonus > 0) rarityLuck *= 1 + relicRarityBonus;

    // 4. Active Harbor Galley meal buff
    const activeMeal = this.state.galley.activeMeal;
    if (activeMeal && activeMeal.remainingCasts > 0) {
      rarityLuck *= activeMeal.rarityMult;
      weightMult *= activeMeal.weightMult;
      biteSpeedMult *= activeMeal.biteSpeedMult;
      tensionBonus += activeMeal.tensionBonus;
      counterBonus += activeMeal.counterBonus;
      if (activeMeal.valueMult > 1) {
        coinBonus += activeMeal.valueMult - 1;
      }
    }

    // 5. Active Gear Synergies
    const synergies = this.getActiveSynergies();
    for (const syn of synergies) {
      switch (syn.id) {
        case 'iso_precision':
          perfectHookBonus += 0.18;
          tensionBonus += 8;
          biteSpeedMult *= 1.12;
          break;
        case 'storm_lure':
          lureBonus += 0.25;
          furyGain *= 1.2;
          counterBonus += 0.15;
          break;
        case 'abyss_treasure':
          deepBonus += 0.28;
          chestDropMult *= 1.28;
          counterBonus += 0.18;
          weightMult *= 1.15;
          break;
        case 'star_night':
          starShinyBonus += 0.32;
          if (
            isNight ||
            this.state.currentSea === 'aurora' ||
            this.state.activeWeather?.id === 'aurora_surge'
          ) {
            rarityLuck *= 1.22;
          }
          break;
        case 'golden_merchant':
          coinBonus += 0.24;
          weightMult *= 1.16;
          marketBonus += 0.12;
          break;
        case 'sovereign_hunter':
          counterBonus += 0.1;
          break;
      }
    }

    // 6. Master Chen's Tackle Tuning
    switch (this.state.tackleTuning) {
      case 'wind_cast':
        biteSpeedMult *= 1.16;
        castPrecisionWindow += 0.012;
        break;
      case 'silk_drag':
        tensionBonus += 10;
        tensionCalm = Math.min(0.65, tensionCalm + 0.1);
        break;
      case 'quick_strike':
        perfectHookBonus += 0.14;
        break;
      case 'steady_hand':
        reelSpeed *= 1.12;
        overloadDecayMult *= 0.82;
        break;
      case 'iron_hook':
        counterBonus += 0.24;
        break;
      case 'brass_fortune':
        coinBonus += 0.18;
        break;
      case 'deep_sense':
        deepBonus += 0.24;
        chestDropMult *= 1.24;
        break;
      case 'giant_lure':
        weightMult *= 1.22;
        break;
      case 'star_resonance':
        starShinyBonus += 0.36;
        rarityLuck *= 1.16;
        break;
      case 'boss_breaker':
        counterBonus += 0.1;
        break;
      default:
        break;
    }

    overloadDecayMult = Math.max(0.35, overloadDecayMult * (1 - tensionCalm));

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
      perfectHookBonus,
      counterBonus,
      biteSpeedMult,
      weightMult,
      chestDropMult,
      tensionCalm,
      castPrecisionWindow,
      castPrecisionLuck: 1.25 + castPrecisionRank * 0.08,
      overloadDecayMult,
      marketBonus,
      nightRarityMult,
      nightShinyMult,
      offlineCapHours: Math.min(30, 12 + livewellLv * 2.4 + longVoyageRank * 1.2),
      offlineYieldMult: 1 + livewellLv * 0.1 + longVoyageRank * 0.12,
      potionDurationBonusSec: galleyLv * 20,
      potionDurationMult: 1 + longVoyageRank * 0.12
    };
  }

  // ===== V2.0 Core Systems: Flow Streak, Sonar Ping, Sea Sovereigns, Galley, Aquarium, Synergies, Tuning & Titles =====

  public getFlowStreakBonus(): FlowStreakInfo {
    const streak = Math.max(0, Math.floor(this.state.flowStreak || 0));
    if (streak >= 10) {
      return { streak, tierLabel: '人竿合一', biteSpeedMult: 1.22, rarityMult: 1.25, xpMult: 1.5 };
    }
    if (streak >= 6) {
      return { streak, tierLabel: '手感火热', biteSpeedMult: 1.15, rarityMult: 1.16, xpMult: 1.3 };
    }
    if (streak >= 3) {
      return { streak, tierLabel: '顺手', biteSpeedMult: 1.08, rarityMult: 1.08, xpMult: 1.15 };
    }
    return { streak, tierLabel: '', biteSpeedMult: 1, rarityMult: 1, xpMult: 1 };
  }

  private isSonarPingBoostActive(): boolean {
    return this.sonarPingBoostUntil > Date.now();
  }

  public getSonarCooldownSec(): number {
    return Math.max(0, Math.ceil((this.sonarCooldownUntil - Date.now()) / 1000));
  }

  public getSonarCooldownRatio(): number {
    const remMs = Math.max(0, this.sonarCooldownUntil - Date.now());
    if (remMs <= 0 || this.sonarCooldownDurationMs <= 0) return 0;
    return clamp(remMs / this.sonarCooldownDurationMs, 0, 1);
  }

  public triggerSonarPing(): boolean {
    const sonarLevel = this.state.boatUpgrades.sonar_finder || 0;
    if (sonarLevel < 1) {
      this.events.onToast('需先在海港船坞加装「声呐鱼探仪」方可执行主动扫描。', 'info');
      return false;
    }
    const cdRem = this.getSonarCooldownSec();
    if (cdRem > 0) {
      this.events.onToast(`声呐正在蓄能，还需 ${cdRem} 秒可再次扫描。`, 'info');
      return false;
    }

    const preBossStatus = this.getSeaBossStatus(this.state.currentSea);
    const hasBossEcho = preBossStatus.chancePct >= 10 || this.bossGuaranteeCasts > 0;

    const cooldownSec = Math.max(15, 27 - sonarLevel * 2);
    this.sonarCooldownDurationMs = cooldownSec * 1000;
    this.sonarCooldownUntil = Date.now() + this.sonarCooldownDurationMs;
    this.sonarPingBoostUntil = Date.now() + SONAR_PING_BOOST_MS;
    this.state.stats.sonarPings = (this.state.stats.sonarPings || 0) + 1;

    this.canvas.triggerSonarPing(hasBossEcho);
    soundEngine.playSonarPing();

    // Refresh sonar blips with heightened deep-water echo visibility
    this.initSonarBlips();
    for (let i = 0; i < this.sonarBlips.length; i++) {
      if (i === 0) {
        this.sonarBlips[i].strength = 'rare';
      } else if (i <= 2 && this.sonarBlips[i].strength !== 'rare') {
        this.sonarBlips[i].strength = 'large';
      }
      this.sonarBaseStrengths[i] = this.sonarBlips[i].strength;
    }

    this.showBanner(
      hasBossEcho ? '声呐强回波 · 锁定深水霸主踪迹' : '声呐扫描完成 · 鱼群分布已标定',
      hasBossEcho ? '#f0ce78' : '#5ce8c6'
    );
    this.events.onToast(
      '声呐扫描完成：发现深水强回波，下几竿巨物与霸主遇口显著提高。',
      hasBossEcho ? 'epic' : 'gold'
    );
    this.saveAndNotify();
    return true;
  }

  public tryClickSonar(clientX: number, clientY: number): boolean {
    if (
      this.canvas.hitTestSonar(
        clientX,
        clientY,
        this.state.boatUpgrades.sonar_finder || 0,
        this.state.settings.showSonar
      )
    ) {
      this.triggerSonarPing();
      return true;
    }
    return false;
  }

  public getSeaBossStatus(seaId: SeaId = this.state.currentSea): SeaBossStatus {
    const boss = SEA_BOSS_BY_SEA[seaId];
    const record = this.state.bossRecords[boss.id] ?? null;

    const timeMet = boss.preferredTimes.includes(this.state.timeOfDay);
    const timeLabel =
      boss.preferredTimes.length >= 4
        ? '时段：全天候'
        : `时段：${boss.preferredTimes.map((t) => TIME_OF_DAY_META[t].shortLabel).join(' / ')}`;

    const styleMet = !boss.preferredStyle || this.state.currentStyle === boss.preferredStyle;
    const styleLabel = `钓法：${
      boss.preferredStyle ? FISHING_STYLE_META[boss.preferredStyle].name : '任意钓法'
    }`;

    const chumMatched = Boolean(
      boss.preferredChum && this.state.activeChum?.id === boss.preferredChum
    );
    const sonarActive = this.isSonarPingBoostActive();
    const mealBossMult = this.state.galley.activeMeal?.bossChanceMult ?? 1;
    const streakBoost = (this.state.flowStreak || 0) >= 3;
    const attractMet =
      !boss.preferredChum || chumMatched || sonarActive || mealBossMult > 1 || streakBoost;
    const attractLabel = boss.preferredChum
      ? `引诱：${CHUM_MAP[boss.preferredChum].name} / 声呐 / 厨坊加成 / 连钓`
      : '引诱：声呐 / 厨坊加成 / 连钓';

    const hintChecklist = [
      { label: timeLabel, met: timeMet },
      { label: styleLabel, met: styleMet },
      { label: attractLabel, met: attractMet }
    ];
    const conditionsMet = hintChecklist.filter((item) => item.met).length;
    const guaranteedActive = this.bossGuaranteeSea === seaId && this.bossGuaranteeCasts > 0;

    let chancePct: number;
    if (guaranteedActive) {
      chancePct = 85;
    } else {
      const sonarBonus = sonarActive ? 8 : 0;
      const synergyMult = this.hasActiveSynergy('sovereign_hunter') ? 1.35 : 1;
      const tuningMult = this.state.tackleTuning === 'boss_breaker' ? 1.55 : 1;
      const raw = (3 + conditionsMet * 5 + sonarBonus) * mealBossMult * synergyMult * tuningMult;
      chancePct = Math.min(65, Number(raw.toFixed(1)));
    }

    return {
      boss,
      record,
      conditionsMet,
      totalConditions: hintChecklist.length,
      chancePct,
      guaranteedActive,
      hintChecklist
    };
  }

  public deployBossBait(seaId: SeaId): boolean {
    if (this.phase === 'fighting') {
      this.events.onToast('正在搏鱼中，请先起鱼再投放霸主引诱信号。', 'info');
      return false;
    }
    if (!this.state.unlockedSeas.includes(seaId)) {
      this.events.onToast(`需先解锁「${SEA_MAP[seaId].name}」，才能投放该海域的霸主引诱信号。`, 'danger');
      return false;
    }
    if (this.state.coins < BOSS_BAIT_COINS || (this.state.essence || 0) < BOSS_BAIT_ESSENCE) {
      this.events.onToast(
        `资源不足（投放霸主引诱信号需 ${BOSS_BAIT_COINS} 渔币与 ${BOSS_BAIT_ESSENCE} 海钓精粹）。`,
        'danger'
      );
      return false;
    }

    this.state.coins -= BOSS_BAIT_COINS;
    this.state.essence -= BOSS_BAIT_ESSENCE;

    const seaChanged = this.state.currentSea !== seaId;
    this.state.currentSea = seaId;
    this.resetToIdle();
    if (seaChanged) {
      this.frenzySpot = null;
      this.floatingBottle = null;
      this.initSonarBlips();
      soundEngine.setSeaAmbience(seaId, this.state.timeOfDay);
    }
    this.rollTargetRing();

    this.bossGuaranteeSea = seaId;
    this.bossGuaranteeCasts = 2;

    const boss = SEA_BOSS_BY_SEA[seaId];
    soundEngine.playBossHorn();
    const notice = `已投放霸主引诱信号，下一竿准备迎战「${boss.name}」！`;
    this.showBanner(notice, '#e66e7e');
    this.events.onToast(notice, 'epic');
    this.saveAndNotify();
    return true;
  }

  public getChefRankInfo(): ChefRankInfo {
    const xp = Math.max(0, Math.floor(this.state.galley.chefXp || 0));
    let current = CHEF_RANKS[0];
    for (const rank of CHEF_RANKS) {
      if (xp >= rank.xpRequired || this.state.galley.chefLevel >= rank.level) {
        current = rank;
      }
    }
    const next = CHEF_RANKS.find((r) => r.level === current.level + 1);
    return {
      level: current.level,
      title: current.title,
      xp,
      nextXp: next ? next.xpRequired : current.xpRequired,
      profitMult: current.dinerProfitMult,
      perkSummary: current.perkSummary
    };
  }

  private getSortedMatchingLivewellStacks(recipe: GalleyRecipeConfig) {
    const stacks = Object.values(this.state.livewell.stacks).filter((st) => {
      if (st.count <= 0) return false;
      if (recipe.requiredFishIds.length > 0) {
        return recipe.requiredFishIds.includes(st.fishId);
      }
      const targetSea = recipe.requiredAnyFromSea ?? recipe.seaId;
      return FISH_MAP[st.fishId]?.seaId === targetSea;
    });

    // Sort lowest grade first (N -> R -> SR -> SSR -> UR), then lowest unit price first
    stacks.sort((a, b) => {
      const gradeDiff = GRADE_ORDER.indexOf(a.grade) - GRADE_ORDER.indexOf(b.grade);
      if (gradeDiff !== 0) return gradeDiff;
      return a.unitPrice - b.unitPrice;
    });
    return stacks;
  }

  public getRecipeAvailability(recipeId: string): RecipeAvailability {
    const recipe = GALLEY_RECIPE_MAP[recipeId] ?? GALLEY_RECIPES[0];
    const chefInfo = this.getChefRankInfo();
    const unlocked = chefInfo.level >= recipe.minChefLevel;
    const matching = this.getSortedMatchingLivewellStacks(recipe);

    const availableCount = matching.reduce((sum, st) => sum + st.count, 0);
    const matchedStackKeys = matching.map((st) => st.key);

    let remaining = recipe.requiredCount;
    let consumedBaseValue = 0;
    for (const st of matching) {
      if (remaining <= 0) break;
      const take = Math.min(st.count, remaining);
      consumedBaseValue += st.unitPrice * take;
      remaining -= take;
    }

    if (remaining > 0) {
      let fallbackUnit = 40;
      if (recipe.requiredFishIds.length > 0) {
        const sp = FISH_MAP[recipe.requiredFishIds[0]];
        if (sp) fallbackUnit = sp.basePrice;
      } else {
        const targetSea = recipe.requiredAnyFromSea ?? recipe.seaId;
        const seaFish = FISH_SPECIES.filter((f) => f.seaId === targetSea);
        if (seaFish.length > 0) {
          fallbackUnit = Math.round(
            seaFish.reduce((sum, f) => sum + f.basePrice, 0) / seaFish.length
          );
        }
      }
      consumedBaseValue += fallbackUnit * remaining;
    }

    const tuningMult = this.state.tackleTuning === 'brass_fortune' ? 1.18 : 1;
    const estimatedServeCoins = Math.round(
      (consumedBaseValue * recipe.servePriceMult * chefInfo.profitMult + recipe.baseServeBonus) *
        tuningMult
    );

    return {
      recipe,
      unlocked,
      canCook: unlocked && availableCount >= recipe.requiredCount,
      availableCount,
      requiredCount: recipe.requiredCount,
      estimatedServeCoins,
      matchedStackKeys
    };
  }

  private consumeFishForRecipe(
    recipe: GalleyRecipeConfig
  ): { ok: boolean; consumedBaseValue: number } {
    const matching = this.getSortedMatchingLivewellStacks(recipe);
    const availableCount = matching.reduce((sum, st) => sum + st.count, 0);
    if (availableCount < recipe.requiredCount) {
      return { ok: false, consumedBaseValue: 0 };
    }

    let remaining = recipe.requiredCount;
    let consumedBaseValue = 0;
    const lw = this.state.livewell;

    for (const st of matching) {
      if (remaining <= 0) break;
      const take = Math.min(st.count, remaining);
      let removedValue = 0;
      if (take >= st.count) {
        removedValue = st.totalValue;
        delete lw.stacks[st.key];
      } else {
        removedValue = Math.min(st.totalValue, st.unitPrice * take);
        st.count -= take;
        st.recentAdded = Math.min(st.recentAdded, st.count);
        st.totalValue = Math.max(0, st.totalValue - removedValue);
        st.unitPrice = Math.max(1, Math.round(st.totalValue / st.count));
        st.shinyCount = Math.min(st.shinyCount, st.count);
      }

      consumedBaseValue += removedValue;
      lw.totalCaught = Math.max(0, lw.totalCaught - take);
      lw.totalValue = Math.max(0, lw.totalValue - removedValue);
      this.livewellUnboostedValue = Math.max(0, this.livewellUnboostedValue - removedValue);
      remaining -= take;
    }

    return { ok: true, consumedBaseValue };
  }

  private addChefXp(amount: number): void {
    const gained = Math.max(0, Math.round(amount));
    if (gained <= 0) return;
    this.state.galley.chefXp = Math.max(0, Math.floor(this.state.galley.chefXp || 0)) + gained;

    let targetLevel = this.state.galley.chefLevel || 1;
    for (const rank of CHEF_RANKS) {
      if (this.state.galley.chefXp >= rank.xpRequired && rank.level > targetLevel) {
        targetLevel = rank.level;
      }
    }

    if (targetLevel > this.state.galley.chefLevel) {
      this.state.galley.chefLevel = targetLevel;
      const cfg = CHEF_RANKS.find((r) => r.level === targetLevel);
      soundEngine.playRankUp();
      this.showBanner(`厨艺晋升 Lv.${targetLevel} · ${cfg?.title ?? ''}`, '#f0ce78');
      this.events.onToast(
        `海港厨房厨艺晋升至 Lv.${targetLevel}「${cfg?.title ?? ''}」！${cfg?.perkSummary ?? ''}`,
        'epic'
      );
    }
  }

  public cookAndServeDish(recipeId: string): boolean {
    const recipe = GALLEY_RECIPE_MAP[recipeId];
    if (!recipe) return false;
    const avail = this.getRecipeAvailability(recipeId);
    if (!avail.unlocked) {
      this.events.onToast(
        `厨艺等级不足（烹制「${recipe.name}」需厨艺 Lv.${recipe.minChefLevel}）。`,
        'info'
      );
      return false;
    }
    if (!avail.canCook) {
      this.events.onToast(
        `活水渔护食材不足（需要 ${recipe.requiredCount} 尾，当前 ${avail.availableCount} 尾）。`,
        'danger'
      );
      return false;
    }

    const consumed = this.consumeFishForRecipe(recipe);
    if (!consumed.ok) return false;

    const chefInfo = this.getChefRankInfo();
    const tuningMult = this.state.tackleTuning === 'brass_fortune' ? 1.18 : 1;
    const serveCoins = Math.round(
      (consumed.consumedBaseValue * recipe.servePriceMult * chefInfo.profitMult +
        recipe.baseServeBonus) *
        tuningMult
    );

    this.state.coins += serveCoins;
    this.state.totalCoinsEarned += serveCoins;
    this.state.galley.dishesServed += 1;
    this.state.galley.totalDinerCoins += serveCoins;
    this.state.stats.dishesCooked = (this.state.stats.dishesCooked || 0) + 1;

    this.addChefXp(recipe.chefXp);
    this.addAnglerXp(20);
    this.awardEssence(3);

    soundEngine.playCookSizzle();
    this.showBanner(`出菜「${recipe.name}」+${serveCoins.toLocaleString()} 渔币`, '#f0ce78');
    this.events.onToast(
      `堂食出菜「${recipe.name}」广受好评：入账 +${serveCoins.toLocaleString()} 渔币、+20 经验、+3 海钓精粹。`,
      'gold'
    );
    this.checkAchievements();
    this.saveAndNotify();
    return true;
  }

  public cookAndEatMeal(recipeId: string): boolean {
    const recipe = GALLEY_RECIPE_MAP[recipeId];
    if (!recipe) return false;
    const avail = this.getRecipeAvailability(recipeId);
    if (!avail.unlocked) {
      this.events.onToast(
        `厨艺等级不足（烹制「${recipe.name}」需厨艺 Lv.${recipe.minChefLevel}）。`,
        'info'
      );
      return false;
    }
    if (!avail.canCook) {
      this.events.onToast(
        `活水渔护食材不足（需要 ${recipe.requiredCount} 尾，当前 ${avail.availableCount} 尾）。`,
        'danger'
      );
      return false;
    }

    const consumed = this.consumeFishForRecipe(recipe);
    if (!consumed.ok) return false;

    const mb = recipe.mealBuff;
    this.state.galley.activeMeal = {
      recipeId: recipe.id,
      name: recipe.name,
      remainingCasts: mb.casts,
      summary: mb.summary,
      rarityMult: mb.rarityMult ?? 1,
      weightMult: mb.weightMult ?? 1,
      biteSpeedMult: mb.biteSpeedMult ?? 1,
      tensionBonus: mb.tensionBonus ?? 0,
      counterBonus: mb.counterBonus ?? 0,
      valueMult: mb.valueMult ?? 1,
      bossChanceMult: mb.bossChanceMult ?? 1
    };

    this.state.stats.dishesCooked = (this.state.stats.dishesCooked || 0) + 1;
    this.addChefXp(recipe.chefXp);
    this.awardEssence(3);

    soundEngine.playCookSizzle();
    this.showBanner(`船舱开饭 · ${recipe.name}`, '#f0b878');
    this.events.onToast(
      `已享用「${recipe.name}」，接下来 ${mb.casts} 竿生效：${mb.summary}`,
      'gold'
    );
    this.checkAchievements();
    this.saveAndNotify();
    return true;
  }

  public addCatchToAquarium(record: CatchRecord): boolean {
    if (this.state.aquarium.tankFish.some((f) => f.uid === record.uid)) {
      this.events.onToast('这尾渔获已经放养在水族馆展缸中了。', 'info');
      return true;
    }
    if (this.state.aquarium.tankFish.length >= AQUARIUM_CAPACITY) {
      this.events.onToast(
        `水族馆展缸已满（最多 ${AQUARIUM_CAPACITY} 尾），请先移出旧展鱼再放养。`,
        'danger'
      );
      return false;
    }

    if (this.state.aquarium.tankFish.length === 0) {
      this.state.aquarium.lastCollectedAt = Date.now();
    }

    const entry: AquariumFishEntry = {
      uid: record.uid,
      fishId: record.fishId,
      grade: record.grade,
      weightKg: record.weightKg,
      lengthCm: record.lengthCm,
      crown: record.crown,
      isShiny: record.isShiny,
      seaId: record.seaId,
      starSerial: record.starFish?.serial,
      addedAt: Date.now()
    };
    this.state.aquarium.tankFish.push(entry);
    record.inAquarium = true;

    if (
      record.starFish &&
      !this.state.starVault.some((sf) => sf.serial === record.starFish!.serial)
    ) {
      this.state.starVault.unshift(record.starFish);
      this.state.starVault.sort((a, b) => b.score - a.score || b.caughtAt - a.caughtAt);
      if (this.state.starVault.length > 60) {
        this.state.starVault = this.state.starVault.slice(0, 60);
      }
    }

    if (!record.sold && !record.inLivewell) {
      const curatorBonus = Math.round(record.valueCoins * 0.4);
      record.sold = true;
      this.state.coins += curatorBonus;
      this.state.totalCoinsEarned += curatorBonus;
      this.events.onToast(
        `已放养入海港水族馆，获赠馆长养护津贴 +${curatorBonus.toLocaleString()} 渔币。`,
        'gold'
      );
    } else {
      this.events.onToast('已放养入海港水族馆，将持续产出游览门票收益。', 'epic');
    }

    soundEngine.playFeedSplash();
    this.checkAchievements();
    this.saveAndNotify();
    return true;
  }

  public removeFishFromAquarium(uid: string): void {
    this.state.aquarium.tankFish = this.state.aquarium.tankFish.filter((f) => f.uid !== uid);
    if (this.state.aquarium.tankFish.length === 0) {
      this.state.aquarium.lastCollectedAt = Date.now();
    }
    soundEngine.playClick();
    this.saveAndNotify();
  }

  public setAquariumTheme(theme: AquariumThemeId): void {
    if (!(theme in AQUARIUM_THEME_MAP)) return;
    this.state.aquarium.theme = theme;
    soundEngine.playClick();
    this.events.onToast(`水族馆展缸造景已切换为「${AQUARIUM_THEME_MAP[theme].name}」。`, 'info');
    this.saveAndNotify();
  }

  public getAquariumHourlyRevenue(): number {
    let total = 0;
    for (const f of this.state.aquarium.tankFish) {
      const species = FISH_MAP[f.fishId];
      if (!species) continue;
      const gradeMult = FISH_GRADES[f.grade]?.priceMult ?? 1;
      const shinyMult = f.isShiny ? 1.85 : 1;
      const starMult = f.starSerial ? 2.2 : 1;
      const crownMult =
        f.crown === 'SSS' ? 1.45 : f.crown === 'S+' ? 1.25 : f.crown === 'S' ? 1.15 : 1;
      const yieldPerHr = Math.max(
        15,
        Math.round(species.basePrice * 0.25 * gradeMult * shinyMult * starMult * crownMult)
      );
      total += yieldPerHr;
    }
    return total;
  }

  public getPendingAquariumRevenue(): number {
    const hourly = this.getAquariumHourlyRevenue();
    if (hourly <= 0) return 0;
    const now = Date.now();
    const elapsedMs = Math.max(0, now - (this.state.aquarium.lastCollectedAt || now));
    const elapsedHours = Math.min(24, elapsedMs / 3_600_000);
    const pending = Math.floor(elapsedHours * hourly);
    if (pending <= 0 && elapsedMs >= 60_000) {
      return 1;
    }
    return pending;
  }

  public collectAquariumRevenue(): number {
    const pending = this.getPendingAquariumRevenue();
    if (pending <= 0) {
      this.events.onToast('水族馆暂无可领取门票收益，待展鱼招揽访客后再来查收。', 'info');
      return 0;
    }
    this.state.coins += pending;
    this.state.totalCoinsEarned += pending;
    this.state.aquarium.lastCollectedAt = Date.now();
    this.state.aquarium.totalRevenueEarned =
      (this.state.aquarium.totalRevenueEarned || 0) + pending;

    soundEngine.playCoinChime();
    this.showBanner(`水族馆门票 +${pending.toLocaleString()} 渔币`, '#f0ce78');
    this.events.onToast(`已领取水族馆门票收益 +${pending.toLocaleString()} 渔币。`, 'gold');
    this.checkAchievements();
    this.saveAndNotify();
    return pending;
  }

  public getActiveSynergies(): GearSynergyConfig[] {
    const active: GearSynergyConfig[] = [];
    const { equippedRod, equippedReel, equippedLine, equippedCharm } = this.state.gear;
    const style = this.state.currentStyle;
    const boat = this.state.boatUpgrades;

    if (
      style === 'float' &&
      (equippedRod === 'bamboo' ||
        equippedRod === 'reed_iso' ||
        equippedReel === 'fine_reel' ||
        equippedCharm === 'reed_float' ||
        equippedCharm === 'feather_float')
    ) {
      active.push(GEAR_SYNERGY_MAP.iso_precision);
    }

    if (
      style === 'lure' &&
      (equippedRod === 'carbon' ||
        equippedRod === 'wreck_troll' ||
        equippedReel === 'alloy_reel' ||
        equippedReel === 'turbo_reel')
    ) {
      active.push(GEAR_SYNERGY_MAP.storm_lure);
    }

    if (
      style === 'bottom' &&
      (equippedRod === 'magma' ||
        equippedRod === 'astral' ||
        equippedRod === 'celestial_rod' ||
        equippedLine === 'steel_trace' ||
        equippedLine === 'kevlar' ||
        equippedCharm === 'lume_float')
    ) {
      active.push(GEAR_SYNERGY_MAP.abyss_treasure);
    }

    if (
      (this.state.timeOfDay === 'night' || (boat.deck_lamp || 0) >= 1) &&
      (equippedLine === 'starthread' ||
        equippedLine === 'celestial_line' ||
        equippedCharm === 'star_pendant' ||
        equippedCharm === 'abyss_heart' ||
        equippedRod === 'astral' ||
        equippedRod === 'celestial_rod')
    ) {
      active.push(GEAR_SYNERGY_MAP.star_night);
    }

    if (
      equippedRod === 'gilded' ||
      equippedCharm === 'lucky_bell' ||
      ((boat.livewell_tank || 0) >= 1 && (boat.galley_ice || 0) >= 1)
    ) {
      active.push(GEAR_SYNERGY_MAP.golden_merchant);
    }

    const hasDefeatedBoss = Object.values(this.state.bossRecords).some(
      (rec) => Boolean(rec && rec.defeatedCount > 0)
    );
    if (
      hasDefeatedBoss ||
      equippedCharm === 'brass_compass' ||
      this.state.tackleTuning === 'boss_breaker'
    ) {
      active.push(GEAR_SYNERGY_MAP.sovereign_hunter);
    }

    return active;
  }

  private hasActiveSynergy(id: GearSynergyId): boolean {
    return this.getActiveSynergies().some((syn) => syn.id === id);
  }

  public getTackleTuningCost(): { coins: number; essence: number } {
    return { coins: TACKLE_TUNING_COINS, essence: TACKLE_TUNING_ESSENCE };
  }

  public rollTackleTuning(): TackleTuningConfig | null {
    const cost = this.getTackleTuningCost();
    if (this.state.coins < cost.coins || (this.state.essence || 0) < cost.essence) {
      this.events.onToast(
        `调校资源不足（需 ${cost.coins} 渔币与 ${cost.essence} 海钓精粹）。`,
        'danger'
      );
      return null;
    }

    this.state.coins -= cost.coins;
    this.state.essence -= cost.essence;

    const pool = TACKLE_TUNINGS.filter((t) => t.id !== this.state.tackleTuning);
    const candidates = pool.length > 0 ? pool : TACKLE_TUNINGS;
    const weighted = candidates.map((item) => ({
      item,
      w: item.rarity === 'legendary' ? 0.7 : item.rarity === 'epic' ? 1.0 : 1.2
    }));
    const totalW = weighted.reduce((sum, entry) => sum + entry.w, 0);
    let roll = Math.random() * totalW;
    let picked = weighted[0].item;
    for (const entry of weighted) {
      roll -= entry.w;
      if (roll <= 0) {
        picked = entry.item;
        break;
      }
    }

    this.state.tackleTuning = picked.id;
    soundEngine.playChestOpen();
    this.showBanner(`陈师傅调校：${picked.name}`, picked.accent);
    this.events.onToast(
      `渔具调校完成「${picked.name}」：${picked.effectDesc}`,
      picked.rarity === 'legendary' ? 'epic' : 'gold'
    );
    this.saveAndNotify();
    return picked;
  }

  private awardEssence(amount: number): number {
    const gained = Math.max(0, Math.floor(amount));
    if (gained > 0) {
      this.state.essence = Math.max(0, Math.floor(this.state.essence || 0)) + gained;
    }
    return gained;
  }

  public equipTitle(achievementId: string | null): void {
    if (achievementId === null) {
      this.state.equippedTitleId = null;
      soundEngine.playClick();
      this.events.onToast('已卸下当前佩戴称号。', 'info');
      this.saveAndNotify();
      return;
    }
    const ach = ACHIEVEMENT_MAP[achievementId];
    if (!ach || !this.state.unlockedAchievements.includes(achievementId)) {
      this.events.onToast('尚未达成该成就，无法佩戴此称号。', 'info');
      return;
    }
    this.state.equippedTitleId = achievementId;
    soundEngine.playClick();
    this.events.onToast(`已佩戴成就称号「${ach.badgeTitle}」。`, 'gold');
    this.saveAndNotify();
  }

  public getEquippedTitleLabel(): string | null {
    if (!this.state.equippedTitleId) return null;
    return ACHIEVEMENT_MAP[this.state.equippedTitleId]?.badgeTitle ?? null;
  }

  /**
   * Real-time transparent probability distribution (N / R / SR / SSR / UR & StarFish)
   */
  public getLiveGradeRates(): LiveGradeRates {
    const stats = this.getGearStats();
    const bait = BAIT_MAP[this.state.currentBait];
    const chum = this.state.activeChum ? CHUM_MAP[this.state.activeChum.id] : null;
    const weather = this.getActiveWeather();
    const styleLuck = this.state.currentStyle === 'bottom' ? 1.24 : 1.0;
    const nightBaitMult =
      this.state.timeOfDay === 'night' && bait.nightBonus ? 1 + (bait.nightBonus - 1) * 0.5 : 1;

    const totalLuck =
      stats.rarityLuck *
      bait.rarityBonus *
      nightBaitMult *
      (chum ? chum.highRarityMult : 1) *
      (weather ? weather.cfg.rarityMult : 1) *
      styleLuck;

    const wN = Math.max(4, 44 / Math.pow(totalLuck, 0.72));
    const wR = 34 / Math.pow(totalLuck, 0.16);
    const wSR = 15.5 * Math.pow(totalLuck, 0.45);
    const wSSR = 5.4 * Math.pow(totalLuck, 0.85);
    const wUR = 1.1 * Math.pow(totalLuck, 1.08);
    const sum = wN + wR + wSR + wSSR + wUR;

    const starBase =
      2.4 *
      Math.pow(stats.rarityLuck, 0.42) *
      (1 + stats.starShinyBonus) *
      stats.nightShinyMult *
      (bait.shinyBonus > 1 ? 1 + (bait.shinyBonus - 1) * 0.6 : 1) *
      (chum ? Math.max(1, chum.shinyCrownMult * 0.7) : 1) *
      (weather ? weather.cfg.starFishMult : 1) *
      (this.isPotionActive('luck_potion') ? 1.55 : 1);

    return {
      N: Number(((wN / sum) * 100).toFixed(1)),
      R: Number(((wR / sum) * 100).toFixed(1)),
      SR: Number(((wSR / sum) * 100).toFixed(1)),
      SSR: Number(((wSSR / sum) * 100).toFixed(1)),
      UR: Number(((wUR / sum) * 100).toFixed(1)),
      starFishPct: Number(Math.min(35, starBase).toFixed(1))
    };
  }

  // ===== Dynamic Harbor Market =====

  private doesTrendMatchFish(
    trend: MarketTrend,
    species: FishSpecies,
    isShiny: boolean,
    weightKg: number,
    timeOfDay: TimeOfDay
  ): boolean {
    if (trend.speciesId && trend.speciesId !== species.id) return false;
    if (trend.seaId && trend.seaId !== species.seaId) return false;
    if (trend.trait) {
      if (trend.trait === 'predator' && !species.isPredator) return false;
      if (trend.trait === 'deep' && !species.isDeepSea) return false;
      if (trend.trait === 'night' && timeOfDay !== 'night') return false;
      if (trend.trait === 'shiny' && !isShiny) return false;
      if (trend.trait === 'giant') {
        const giantThreshold =
          species.minWeightKg + (species.maxWeightKg - species.minWeightKg) * 0.72;
        if (weightKg < giantThreshold) return false;
      }
    }
    return Boolean(trend.speciesId || trend.seaId || trend.trait);
  }

  private pickMarketTrendTemplates(excludeIds: Set<string>): MarketTrendTemplate[] {
    const unlocked = new Set(this.state.unlockedSeas);
    const eligible = MARKET_TREND_TEMPLATES.filter((t) => {
      if (t.seaId && !unlocked.has(t.seaId)) return false;
      if (t.speciesId) {
        const sp = FISH_MAP[t.speciesId];
        if (sp && !unlocked.has(sp.seaId)) return false;
      }
      return true;
    });

    const freshPool = eligible.filter((t) => !excludeIds.has(t.id));
    const pool = freshPool.length >= ACTIVE_MARKET_TRENDS ? freshPool : eligible;

    const picked: MarketTrendTemplate[] = [];
    const seaOrSpecies = pool.filter((t) => Boolean(t.seaId || t.speciesId));
    const traits = pool.filter((t) => Boolean(t.trait));

    if (seaOrSpecies.length > 0) {
      picked.push(seaOrSpecies[Math.floor(Math.random() * seaOrSpecies.length)]);
    }
    if (traits.length > 0 && picked.length < ACTIVE_MARKET_TRENDS) {
      picked.push(traits[Math.floor(Math.random() * traits.length)]);
    }

    const remaining = pool.filter((t) => !picked.some((p) => p.id === t.id));
    while (picked.length < ACTIVE_MARKET_TRENDS && remaining.length > 0) {
      const idx = Math.floor(Math.random() * remaining.length);
      picked.push(remaining.splice(idx, 1)[0]);
    }

    return picked;
  }

  public refreshMarketTrendsIfNeeded(): boolean {
    const now = Date.now();
    const valid = this.state.marketTrends.filter((t) => t.expiresAt > now);
    if (valid.length >= ACTIVE_MARKET_TRENDS) {
      if (valid.length !== this.state.marketTrends.length) {
        this.state.marketTrends = valid.slice(0, ACTIVE_MARKET_TRENDS);
        return true;
      }
      return false;
    }

    const oldIds = new Set(this.state.marketTrends.map((t) => t.id));
    const chosen = this.pickMarketTrendTemplates(oldIds);
    const expiresAt = now + MARKET_DURATION_MS;
    this.state.marketTrends = chosen.map((tpl) => ({
      ...tpl,
      expiresAt
    }));
    return true;
  }

  public refreshMarketTrends(free = false): boolean {
    if (!free && this.state.coins < MARKET_REFRESH_COST) {
      this.events.onToast(`渔币不足（刷新行情需 ${MARKET_REFRESH_COST} 渔币）。`, 'danger');
      return false;
    }
    if (!free) {
      this.state.coins -= MARKET_REFRESH_COST;
    }
    const oldIds = new Set(this.state.marketTrends.map((t) => t.id));
    const chosen = this.pickMarketTrendTemplates(oldIds);
    const expiresAt = Date.now() + MARKET_DURATION_MS;
    this.state.marketTrends = chosen.map((tpl) => ({
      ...tpl,
      expiresAt
    }));
    soundEngine.playClick();
    this.events.onToast('港市收购风向已更新，对口鱼获可享溢价。', 'gold');
    this.saveAndNotify();
    return true;
  }

  public getActiveMarketMatch(
    species: FishSpecies,
    isShiny: boolean,
    weightKg: number,
    timeOfDay: TimeOfDay = this.state.timeOfDay
  ): MarketMatch | null {
    this.refreshMarketTrendsIfNeeded();
    const stats = this.getGearStats();
    let best: MarketMatch | null = null;

    for (const trend of this.state.marketTrends) {
      if (trend.expiresAt <= Date.now()) continue;
      if (!this.doesTrendMatchFish(trend, species, isShiny, weightKg, timeOfDay)) continue;
      const effectiveMult = 1 + (trend.priceMult - 1) * (1 + stats.marketBonus);
      if (!best || effectiveMult > best.multiplier) {
        best = {
          trend,
          multiplier: Number(effectiveMult.toFixed(2)),
          label: trend.headline
        };
      }
    }
    return best;
  }

  public getMarketMultiplierForFish(
    species: FishSpecies,
    grade: FishGrade,
    isShiny: boolean,
    weightKg: number,
    timeOfDay: TimeOfDay = this.state.timeOfDay
  ): number {
    this.refreshMarketTrendsIfNeeded();
    const stats = this.getGearStats();
    let mult = 1;

    for (const trend of this.state.marketTrends) {
      if (trend.expiresAt <= Date.now()) continue;
      if (this.doesTrendMatchFish(trend, species, isShiny, weightKg, timeOfDay)) {
        const boosted = 1 + (trend.priceMult - 1) * (1 + stats.marketBonus);
        mult *= boosted;
      }
    }

    // Galley ice cabin preserves high-grade market freshness
    const galleyLv = this.state.boatUpgrades.galley_ice || 0;
    if (galleyLv > 0) {
      const gradeFreshBonus = grade === 'UR' || grade === 'SSR' ? 0.015 * galleyLv : 0;
      mult *= 1 + galleyLv * 0.06 + gradeFreshBonus;
    }

    // Active Market Pass potion boosts all fish sale prices
    if (this.isPotionActive('market_pass')) {
      const passBoost = POTION_MAP.market_pass.marketBoost ?? 0.25;
      mult *= 1 + passBoost;
    }

    return Math.min(3.2, Number(mult.toFixed(3)));
  }

  // ===== Harbor Contracts =====

  private createContractFromTemplate(tpl: ContractTemplate): ActiveContract {
    return {
      id: `ct_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      templateId: tpl.id,
      npcId: tpl.npcId,
      title: tpl.title,
      description: tpl.description,
      goalKind: tpl.goalKind,
      targetParam: tpl.targetParam,
      targetCount: tpl.targetCount,
      progress: 0,
      rewardCoins: tpl.rewardCoins,
      rewardXp: tpl.rewardXp,
      rewardChest: tpl.rewardChest,
      rewardBait: tpl.rewardBait ? { ...tpl.rewardBait } : undefined,
      claimed: false
    };
  }

  public ensureContracts(excludeTemplateIds?: Set<string>): boolean {
    const beforeLen = this.state.activeContracts.length;
    this.state.activeContracts = this.state.activeContracts.filter((c) => !c.claimed);
    let changed = this.state.activeContracts.length !== beforeLen;

    const unlocked = new Set(this.state.unlockedSeas);
    const activeTplIds = new Set(this.state.activeContracts.map((c) => c.templateId));

    const eligible = CONTRACT_TEMPLATES.filter((tpl) => {
      if (tpl.minRank > this.state.anglerRank) return false;
      if (tpl.requiredSea && !unlocked.has(tpl.requiredSea)) return false;
      return true;
    });

    while (this.state.activeContracts.length < ACTIVE_CONTRACT_SLOTS) {
      let candidates = eligible.filter(
        (tpl) => !activeTplIds.has(tpl.id) && (!excludeTemplateIds || !excludeTemplateIds.has(tpl.id))
      );
      if (candidates.length === 0) {
        candidates = eligible.filter((tpl) => !activeTplIds.has(tpl.id));
      }
      if (candidates.length === 0) {
        candidates = CONTRACT_TEMPLATES.filter(
          (tpl) => (!tpl.requiredSea || unlocked.has(tpl.requiredSea)) && !activeTplIds.has(tpl.id)
        );
      }
      if (candidates.length === 0) break;

      // Weight templates closer to the player's current rank higher for relevant progression
      const weighted = candidates.map((tpl) => ({
        tpl,
        w: 1 + Math.max(0, tpl.minRank) * 0.65 + (tpl.requiredSea === this.state.currentSea ? 1.5 : 0)
      }));
      const totalW = weighted.reduce((s, item) => s + item.w, 0);
      let roll = Math.random() * totalW;
      let picked = weighted[0].tpl;
      for (const item of weighted) {
        roll -= item.w;
        if (roll <= 0) {
          picked = item.tpl;
          break;
        }
      }

      this.state.activeContracts.push(this.createContractFromTemplate(picked));
      activeTplIds.add(picked.id);
      changed = true;
    }

    return changed;
  }

  public getContractRefreshCost(): number {
    return this.freeContractRefreshUsed ? CONTRACT_REFRESH_COST : 0;
  }

  public refreshContracts(): boolean {
    const completed = this.state.activeContracts.filter(
      (c) => !c.claimed && c.progress >= c.targetCount
    );
    const incomplete = this.state.activeContracts.filter(
      (c) => !c.claimed && c.progress < c.targetCount
    );

    if (incomplete.length === 0) {
      this.events.onToast('当前委托均已完成，请先领取报酬后再刷新。', 'info');
      return false;
    }

    const cost = this.getContractRefreshCost();
    if (cost > 0 && this.state.coins < cost) {
      this.events.onToast(`渔币不足（刷新委托需 ${cost} 渔币）。`, 'danger');
      return false;
    }
    if (cost > 0) {
      this.state.coins -= cost;
    } else {
      this.freeContractRefreshUsed = true;
    }

    const oldIds = new Set(incomplete.map((c) => c.templateId));
    this.state.activeContracts = completed;
    this.ensureContracts(oldIds);
    soundEngine.playClick();
    this.events.onToast('码头委托布告栏已刷新。', 'info');
    this.saveAndNotify();
    return true;
  }

  private updateContractsOnCatch(record: CatchRecord, species: FishSpecies): void {
    const tod = record.timeOfDay ?? this.state.timeOfDay;
    for (const c of this.state.activeContracts) {
      if (c.claimed || c.progress >= c.targetCount) continue;

      let delta = 0;
      switch (c.goalKind) {
        case 'catch_any':
          delta = 1;
          break;
        case 'catch_sea':
          if (record.seaId === c.targetParam) delta = 1;
          break;
        case 'catch_species':
          if (record.fishId === c.targetParam) delta = 1;
          break;
        case 'catch_style':
          if (record.style === c.targetParam) delta = 1;
          break;
        case 'catch_weight':
          delta = record.weightKg;
          break;
        case 'catch_grade': {
          const reqIdx = GRADE_ORDER.indexOf((c.targetParam as FishGrade) || 'R');
          if (GRADE_ORDER.indexOf(record.grade) >= reqIdx) delta = 1;
          break;
        }
        case 'catch_night':
          if (tod === 'night') delta = 1;
          break;
        case 'catch_predator':
          if (species.isPredator) delta = 1;
          break;
        case 'catch_deep':
          if (species.isDeepSea) delta = 1;
          break;
        case 'perfect_counter':
          // Updated immediately on counter pull success
          break;
      }

      if (delta > 0) {
        const prev = c.progress;
        c.progress =
          c.goalKind === 'catch_weight'
            ? Math.min(c.targetCount, Number((c.progress + delta).toFixed(1)))
            : Math.min(c.targetCount, c.progress + delta);
        if (prev < c.targetCount && c.progress >= c.targetCount) {
          this.events.onToast(`码头委托「${c.title}」已完成，可前往海港领取报酬。`, 'gold');
        }
      }
    }
  }

  private updateCounterContracts(): void {
    for (const c of this.state.activeContracts) {
      if (c.claimed || c.goalKind !== 'perfect_counter' || c.progress >= c.targetCount) continue;
      const prev = c.progress;
      c.progress = Math.min(c.targetCount, c.progress + 1);
      if (prev < c.targetCount && c.progress >= c.targetCount) {
        this.events.onToast(`码头委托「${c.title}」已完成，可前往海港领取报酬。`, 'gold');
      }
    }
  }

  public claimContract(contractId: string): boolean {
    const idx = this.state.activeContracts.findIndex(
      (c) => c.id === contractId && !c.claimed && c.progress >= c.targetCount
    );
    if (idx === -1) return false;

    const c = this.state.activeContracts[idx];
    this.state.coins += c.rewardCoins;
    this.state.totalCoinsEarned += c.rewardCoins;
    this.state.stats.contractsCompleted += 1;
    this.awardEssence(6);

    const rewardParts: string[] = [`+${c.rewardCoins.toLocaleString()} 渔币`, '+6 海钓精粹'];
    if (c.rewardXp > 0) {
      rewardParts.push(`+${c.rewardXp} 经验`);
    }
    if (c.rewardChest) {
      this.state.inventory.chests[c.rewardChest] =
        (this.state.inventory.chests[c.rewardChest] || 0) + 1;
      rewardParts.push(`${CHEST_MAP[c.rewardChest].name} ×1`);
    }
    if (c.rewardBait) {
      this.state.inventory.baits[c.rewardBait.id] =
        (this.state.inventory.baits[c.rewardBait.id] || 0) + c.rewardBait.amount;
      rewardParts.push(`${BAIT_MAP[c.rewardBait.id].name} ×${c.rewardBait.amount}`);
    }

    // Remove claimed contract and populate a fresh replacement
    this.state.activeContracts.splice(idx, 1);
    this.addAnglerXp(c.rewardXp);
    this.ensureContracts(new Set([c.templateId]));
    this.checkAchievements();

    soundEngine.playCoinChime();
    this.events.onToast(`委托「${c.title}」已交付：${rewardParts.join('、')}。`, 'gold');
    this.saveAndNotify();
    return true;
  }

  // ===== Angler Rank & Mastery =====

  public addAnglerXp(amount: number): void {
    const gained = Math.round(amount);
    if (gained <= 0) return;
    this.state.anglerXp += gained;

    let targetRank = this.state.anglerRank;
    for (const r of ANGLER_RANKS) {
      if (this.state.anglerXp >= r.xpRequired && r.rank > targetRank) {
        targetRank = r.rank;
      }
    }

    if (targetRank > this.state.anglerRank) {
      this.state.anglerRank = targetRank;
      const cfg = ANGLER_RANKS.find((r) => r.rank === targetRank);
      soundEngine.playRankUp();
      this.showBanner(`晋升 Lv.${targetRank} · ${cfg?.title ?? ''}`, '#f0ce78');
      this.events.onToast(
        `钓手等级晋升至 Lv.${targetRank}「${cfg?.title ?? ''}」！${cfg?.perkSummary ?? ''}`,
        'epic'
      );
      this.ensureContracts();
    }
  }

  public getAvailableMasteryPoints(): number {
    return getAvailableMasteryPoints(this.state);
  }

  public allocateMasteryPerk(perkId: MasteryPerkId): boolean {
    const cfg = MASTERY_PERK_MAP[perkId];
    if (!cfg) return false;
    const current = this.state.masteryPerks[perkId] || 0;
    if (current >= cfg.maxRank) {
      this.events.onToast(`「${cfg.name}」已达最高等级。`, 'info');
      return false;
    }
    if (this.getAvailableMasteryPoints() <= 0) {
      this.events.onToast('暂无可用专精点数，提升钓手等级可继续获得。', 'info');
      return false;
    }

    this.state.masteryPerks[perkId] = current + 1;
    soundEngine.playClick();
    this.events.onToast(`专精「${cfg.name}」升至 ${current + 1}/${cfg.maxRank} 级。`, 'gold');
    this.saveAndNotify();
    return true;
  }

  // ===== Achievements =====

  private isAchievementSatisfied(id: string): boolean {
    const s = this.state;
    const codexCount = Object.keys(s.codex).length;
    switch (id) {
      case 'first_catch':
        return s.totalCatches >= 1;
      case 'catch_50':
        return s.totalCatches >= 50;
      case 'catch_250':
        return s.totalCatches >= 250;
      case 'catch_1000':
        return s.totalCatches >= 1000;
      case 'giant_100kg':
        return s.stats.heaviestCatchKg >= 100;
      case 'giant_500kg':
        return s.stats.heaviestCatchKg >= 500;
      case 'giant_2000kg':
        return s.stats.heaviestCatchKg >= 2000;

      case 'unlock_mangrove':
        return s.unlockedSeas.includes('mangrove');
      case 'unlock_storm':
        return s.unlockedSeas.includes('storm');
      case 'unlock_wreck':
        return s.unlockedSeas.includes('wreck');
      case 'unlock_abyss':
        return s.unlockedSeas.includes('abyss');
      case 'unlock_aurora':
        return s.unlockedSeas.includes('aurora');
      case 'unlock_celestial':
        return s.unlockedSeas.includes('celestial');
      case 'night_angler_30':
        return s.stats.nightCatches >= 30;

      case 'perfect_cast_25':
        return s.stats.perfectCasts >= 25;
      case 'perfect_hook_30':
        return s.stats.perfectHooks >= 30;
      case 'counter_master_20':
        return s.stats.perfectCounters >= 20;
      case 'clean_fight_15':
        return s.stats.cleanFights >= 15;
      case 'frenzy_hunter_15':
        return s.stats.frenzyCatches >= 15;
      case 'tournament_champion':
        return (
          s.stats.tournamentsWon >= 1 ||
          Object.values(s.tournamentWins).some((wins) => wins >= 1)
        );

      case 'codex_12':
        return codexCount >= 12;
      case 'codex_24':
        return codexCount >= 24;
      case 'codex_36':
        return codexCount >= 36;
      case 'codex_48':
        return codexCount >= 48;
      case 'shiny_collector_5': {
        let shinyTotal = 0;
        for (const e of Object.values(s.codex)) {
          shinyTotal += e.shinyCount;
        }
        return shinyTotal >= 5;
      }
      case 'star_vault_3':
        return s.starVault.length >= 3;
      case 'bottle_collector_12':
        return s.collectedBottles.length >= 12;

      case 'coins_10k':
        return s.totalCoinsEarned >= 10_000;
      case 'coins_50k':
        return s.totalCoinsEarned >= 50_000;
      case 'coins_200k':
        return s.totalCoinsEarned >= 200_000;
      case 'contracts_15':
        return s.stats.contractsCompleted >= 15;
      case 'gear_master':
        return (
          (s.gear.equippedRod === 'celestial_rod' && s.gear.rods.celestial_rod > 0) ||
          (s.gear.equippedReel === 'celestial_reel' && s.gear.reels.celestial_reel > 0) ||
          (s.gear.equippedLine === 'celestial_line' && s.gear.lines.celestial_line > 0) ||
          (s.gear.equippedCharm === 'abyss_heart' && s.gear.charms.abyss_heart > 0)
        );
      default:
        return false;
    }
  }

  public checkAchievements(silent = false): string[] {
    const unlockedSet = new Set(this.state.unlockedAchievements);
    const newlyUnlocked: string[] = [];

    for (const ach of ACHIEVEMENTS) {
      if (unlockedSet.has(ach.id)) continue;
      if (this.isAchievementSatisfied(ach.id)) {
        this.state.unlockedAchievements.push(ach.id);
        unlockedSet.add(ach.id);
        newlyUnlocked.push(ach.id);
        if (!silent) {
          this.events.onToast(
            `达成海港成就「${ach.title}」（称号：${ach.badgeTitle}），可前往海港领奖。`,
            'epic'
          );
        }
      }
    }
    return newlyUnlocked;
  }

  public claimAchievement(id: string): boolean {
    if (!this.state.unlockedAchievements.includes(id)) return false;
    if (this.state.claimedAchievements.includes(id)) return false;
    const ach = ACHIEVEMENT_MAP[id];
    if (!ach) return false;

    this.state.claimedAchievements.push(id);
    this.state.coins += ach.rewardCoins;
    this.state.totalCoinsEarned += ach.rewardCoins;

    const parts: string[] = [`+${ach.rewardCoins.toLocaleString()} 渔币`];
    if (ach.rewardXp > 0) parts.push(`+${ach.rewardXp} 经验`);
    if (ach.rewardChest) {
      this.state.inventory.chests[ach.rewardChest] =
        (this.state.inventory.chests[ach.rewardChest] || 0) + 1;
      parts.push(`${CHEST_MAP[ach.rewardChest].name} ×1`);
    }

    this.addAnglerXp(ach.rewardXp);
    this.checkAchievements();
    soundEngine.playCoinChime();
    this.events.onToast(`领取成就「${ach.title}」奖赏：${parts.join('、')}。`, 'gold');
    this.saveAndNotify();
    return true;
  }

  public getUnclaimedHarborCount(): number {
    const unclaimedContracts = this.state.activeContracts.filter(
      (c) => !c.claimed && c.progress >= c.targetCount
    ).length;
    const claimedAch = new Set(this.state.claimedAchievements);
    const unclaimedAch = this.state.unlockedAchievements.filter((id) => !claimedAch.has(id)).length;
    return unclaimedContracts + unclaimedAch;
  }

  // ===== Boat Upgrades =====

  public getBoatUpgradeCost(id: BoatUpgradeId): number {
    const cfg = BOAT_UPGRADE_MAP[id];
    const lv = this.state.boatUpgrades[id] || 0;
    if (lv >= cfg.maxLevel) return 0;
    return Math.round(cfg.baseCost * Math.pow(cfg.costMult, lv));
  }

  public upgradeBoat(id: BoatUpgradeId): boolean {
    const cfg = BOAT_UPGRADE_MAP[id];
    if (!cfg) return false;
    const lv = this.state.boatUpgrades[id] || 0;
    if (lv >= cfg.maxLevel) {
      this.events.onToast(`「${cfg.name}」已升至满级。`, 'info');
      return false;
    }
    const cost = this.getBoatUpgradeCost(id);
    if (this.state.coins < cost) {
      this.events.onToast(`渔币不足（升级 ${cfg.name} 需 ${cost.toLocaleString()} 渔币）。`, 'danger');
      return false;
    }

    this.state.coins -= cost;
    this.state.boatUpgrades[id] = lv + 1;
    if (id === 'sonar_finder') {
      this.initSonarBlips();
    }
    soundEngine.playChestOpen();
    this.events.onToast(
      `船只改装完成：「${cfg.name}」提升至 Lv.${lv + 1}/${cfg.maxLevel}。`,
      'gold'
    );
    this.checkAchievements();
    this.saveAndNotify();
    return true;
  }

  // ===== Harbor Cup Tournaments =====

  private ensureTournamentTargets(t: ActiveTournamentState): void {
    const cfg = TOURNAMENT_MAP[t.configId];
    if (!cfg) return;
    if (this.tournamentRivalTargets.length === cfg.rivals.length) return;
    this.tournamentRivalTargets = cfg.rivals.map((r, idx) => {
      const rolled = Math.max(1, r.baseScore + (Math.random() * 2 - 1) * r.variance);
      const current = t.rivalScores[idx]?.score || 0;
      return Math.max(current, rolled);
    });
  }

  public startTournament(configId: string): boolean {
    if (this.phase === 'fighting') {
      this.events.onToast('正在搏鱼，请起鱼后再报名参加海港杯。', 'info');
      return false;
    }
    if (this.state.activeTournament && !this.state.activeTournament.finished) {
      this.events.onToast('当前已有进行中的海港杯赛程，请先完成或退赛。', 'info');
      return false;
    }
    const cfg = TOURNAMENT_MAP[configId];
    if (!cfg) return false;
    if (!this.state.unlockedSeas.includes(cfg.seaId)) {
      this.events.onToast(`需先解锁「${SEA_MAP[cfg.seaId].name}」才可参加本场赛事。`, 'danger');
      return false;
    }
    if (this.state.coins < cfg.entryFee) {
      this.events.onToast(
        `报名费不足（参加「${cfg.name}」需 ${cfg.entryFee.toLocaleString()} 渔币）。`,
        'danger'
      );
      return false;
    }

    this.state.coins -= cfg.entryFee;
    const seaChanged = this.state.currentSea !== cfg.seaId;
    this.state.currentSea = cfg.seaId;
    this.resetToIdle();
    if (seaChanged) {
      this.frenzySpot = null;
      this.floatingBottle = null;
      this.initSonarBlips();
      soundEngine.setSeaAmbience(this.state.currentSea, this.state.timeOfDay);
    }

    this.tournamentRivalTargets = cfg.rivals.map((r) =>
      Math.max(1, r.baseScore + (Math.random() * 2 - 1) * r.variance)
    );

    this.state.activeTournament = {
      configId: cfg.id,
      castsLeft: cfg.durationCasts,
      playerScore: 0,
      bestFishName: '',
      rivalScores: cfg.rivals.map((r) => ({
        name: r.name,
        title: r.title,
        score: 0
      })),
      finished: false
    };

    this.rollTargetRing();
    soundEngine.playChestOpen();
    this.showBanner(`海港杯开赛：${cfg.name}`, '#e8b64f');
    this.events.onToast(
      `已报名「${cfg.name}」（共 ${cfg.durationCasts} 竿，海域：${SEA_MAP[cfg.seaId].name}）。`,
      'epic'
    );
    this.saveAndNotify();
    return true;
  }

  public abandonTournament(): void {
    if (!this.state.activeTournament) return;
    const wasFinished = this.state.activeTournament.finished;
    this.state.activeTournament = null;
    this.tournamentRivalTargets = [];
    soundEngine.playClick();
    if (!wasFinished) {
      this.events.onToast('已退出当前海港杯赛程。', 'info');
    }
    this.saveAndNotify();
  }

  private advanceTournamentOnCatch(
    record: CatchRecord,
    species: FishSpecies
  ): { config: TournamentConfig; result: ActiveTournamentState; prizeCoins: number } | null {
    const t = this.state.activeTournament;
    if (!t || t.finished) return null;
    const cfg = TOURNAMENT_MAP[t.configId];
    if (!cfg || record.seaId !== cfg.seaId) return null;

    this.ensureTournamentTargets(t);

    if (cfg.metric === 'total_weight') {
      t.playerScore = Number((t.playerScore + record.weightKg).toFixed(1));
      if (!t.bestFishName || record.weightKg >= species.minWeightKg) {
        t.bestFishName = species.name;
      }
    } else if (cfg.metric === 'heaviest_single') {
      if (record.weightKg > t.playerScore) {
        t.playerScore = Number(record.weightKg.toFixed(1));
        t.bestFishName = species.name;
      }
    } else {
      t.playerScore = Math.round(t.playerScore + record.valueCoins);
      if (!t.bestFishName || record.valueCoins >= species.basePrice * 2) {
        t.bestFishName = species.name;
      }
    }

    t.castsLeft = Math.max(0, t.castsLeft - 1);
    const castsDone = cfg.durationCasts - t.castsLeft;
    const progress = castsDone / Math.max(1, cfg.durationCasts);

    for (let i = 0; i < t.rivalScores.length; i++) {
      const target = this.tournamentRivalTargets[i] ?? cfg.rivals[i]?.baseScore ?? 100;
      const r = t.rivalScores[i];
      if (cfg.metric === 'heaviest_single') {
        if (t.castsLeft === 0) {
          r.score = Number(Math.max(r.score, target).toFixed(1));
        } else {
          const sample = target * (0.35 + progress * 0.65) * (0.72 + Math.random() * 0.42);
          r.score = Number(Math.min(target, Math.max(r.score, sample)).toFixed(1));
        }
      } else {
        const expected = target * progress;
        const step = (target / Math.max(1, cfg.durationCasts)) * (0.72 + Math.random() * 0.56);
        const nextVal =
          t.castsLeft === 0
            ? target * (0.96 + Math.random() * 0.08)
            : Math.max(r.score + step * 0.65, expected * (0.85 + Math.random() * 0.25));
        r.score =
          cfg.metric === 'total_weight' ? Number(nextVal.toFixed(1)) : Math.round(nextVal);
      }
    }

    if (t.castsLeft <= 0) {
      t.finished = true;
      const betterRivals = t.rivalScores.filter((r) => r.score > t.playerScore).length;
      const placement = betterRivals + 1;
      t.placement = placement;

      let prizeCoins = 0;
      if (placement === 1) prizeCoins = cfg.prizeGold;
      else if (placement === 2) prizeCoins = cfg.prizeSilver;
      else if (placement === 3) prizeCoins = cfg.prizeBronze;

      if (prizeCoins > 0) {
        this.state.coins += prizeCoins;
        this.state.totalCoinsEarned += prizeCoins;
      }

      const sea = SEA_MAP[cfg.seaId];
      const baseXp = placement === 1 ? 180 : placement === 2 ? 110 : placement === 3 ? 65 : 25;
      this.addAnglerXp(Math.round(baseXp * Math.sqrt(sea.difficulty)));

      if (placement === 1) {
        this.state.inventory.chests[cfg.rewardChest] =
          (this.state.inventory.chests[cfg.rewardChest] || 0) + 1;
        this.state.tournamentWins[cfg.id] = (this.state.tournamentWins[cfg.id] || 0) + 1;
        this.state.stats.tournamentsWon += 1;
        soundEngine.playRankUp();
        this.showBanner(`海港杯夺魁 · ${cfg.name}`, '#f0ce78');
      } else if (placement <= 3) {
        soundEngine.playCoinChime();
        this.showBanner(`海港杯第 ${placement} 名`, '#e8b64f');
      } else {
        this.showBanner(`赛程结束 · 第 ${placement} 名`, '#b8cad8');
      }

      this.checkAchievements();
      const resultSnapshot: ActiveTournamentState = {
        ...t,
        rivalScores: t.rivalScores.map((r) => ({ ...r }))
      };
      return { config: cfg, result: resultSnapshot, prizeCoins };
    }
    return null;
  }

  public saveAndNotify(): void {
    persistLocalSave(this.state);
    this.events.onStateChange();
  }

  // ===== User Controls =====

  public setStyle(style: FishingStyle): void {
    if (this.phase === 'fighting') {
      this.events.onToast('搏鱼中无法切换钓法，先拿下这条鱼。', 'info');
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
      this.events.onToast(`${bait.name} 已耗尽，可在工坊补给。`, 'info');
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
      const capHours = Number(this.getGearStats().offlineCapHours.toFixed(1));
      this.events.onToast(
        `已开启「悠闲守竿」自动垂钓（离线最长累积 ${capHours} 小时鱼获）。`,
        'gold'
      );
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
    if (this.state.soundEnabled) {
      this.markSoundUnlocked();
      soundEngine.playClick();
    }
    this.saveAndNotify();
  }

  public throwChum(chumId: ChumId): void {
    const cfg = CHUM_MAP[chumId];
    const owned = this.state.inventory.chums[chumId] || 0;
    const chumCraftRank = this.state.masteryPerks.chum_craft || 0;
    const extraCasts =
      chumCraftRank >= 5 ? 3 : chumCraftRank >= 3 ? 2 : chumCraftRank >= 1 ? 1 : 0;

    let savedPack = false;
    if (owned <= 0) {
      if (this.state.coins < cfg.cost) {
        this.events.onToast(`渔币不足（需 ${cfg.cost} 渔币购买 ${cfg.name}）。`, 'danger');
        return;
      }
      this.state.coins -= cfg.cost;
    } else {
      if (chumCraftRank > 0 && Math.random() < chumCraftRank * 0.08) {
        savedPack = true;
      } else {
        this.state.inventory.chums[chumId] = owned - 1;
      }
    }

    const totalCasts = cfg.casts + extraCasts;
    this.state.activeChum = {
      id: chumId,
      remainingCasts: totalCasts
    };
    soundEngine.playChum();
    this.canvas.spawnChumBurst(0.5, 0.55, cfg.particleColor);
    this.showBanner(`已撒下 ${cfg.name}`, cfg.particleColor);
    this.events.onToast(
      `${cfg.name} 生效（持续 ${totalCasts} 竿${savedPack ? ' · 省窝巧配未耗库存' : ''}）：${cfg.shortTag}`,
      'gold'
    );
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

    const stats = this.getGearStats();
    const durationSec = Math.round(
      (cfg.durationSec + stats.potionDurationBonusSec) * stats.potionDurationMult
    );
    const baseTime = Math.max(Date.now(), this.state.activePotions[potionId] || 0);
    this.state.activePotions[potionId] = baseTime + durationSec * 1000;
    soundEngine.playChestOpen();
    this.showBanner(`${cfg.name} 生效`, cfg.accent);
    this.events.onToast(`${cfg.name} 已激活（持续 ${formatCountdown(durationSec)}）：${cfg.shortTag}`, 'epic');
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
      this.events.onToast('正在搏鱼，请完成本次垂钓再更换海域。', 'info');
      return;
    }
    const sea = SEA_MAP[seaId];
    if (!this.state.unlockedSeas.includes(seaId)) {
      const power = computeGearPower(this.state);
      if (power < sea.unlockPower && this.state.coins < sea.unlockCoins) {
        this.events.onToast(
          `解锁「${sea.name}」需渔具战力 ≥ ${sea.unlockPower} 或支付 ${sea.unlockCoins.toLocaleString()} 渔币通行证。`,
          'danger'
        );
        return;
      }
      if (power >= sea.unlockPower) {
        this.state.unlockedSeas.push(seaId);
        this.events.onToast(`战力达标，已开辟新海域「${sea.name}」。`, 'epic');
      } else {
        this.state.coins -= sea.unlockCoins;
        this.state.unlockedSeas.push(seaId);
        this.events.onToast(
          `已支付 ${sea.unlockCoins.toLocaleString()} 渔币，开辟新海域「${sea.name}」。`,
          'gold'
        );
      }
      this.ensureContracts();
      this.checkAchievements();
    }

    const changed = this.state.currentSea !== seaId;
    this.state.currentSea = seaId;
    this.resetToIdle();
    if (changed) {
      this.frenzySpot = null;
      this.floatingBottle = null;
      this.initSonarBlips();
      soundEngine.setSeaAmbience(seaId, this.state.timeOfDay);
    }

    if (this.state.activeTournament && !this.state.activeTournament.finished) {
      const cfg = TOURNAMENT_MAP[this.state.activeTournament.configId];
      if (cfg && cfg.seaId !== seaId) {
        this.events.onToast(
          `提示：当前海港杯仅统计「${SEA_MAP[cfg.seaId].name}」的渔获。`,
          'info'
        );
      }
    }

    soundEngine.playClick();
    this.rollTargetRing();
    this.showBanner(sea.name, sea.highlightColor);
    this.saveAndNotify();
  }

  public handleActionDown(): void {
    this.markSoundUnlocked();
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
        this.events.onToast('浮漂尚未黑漂，稳住耐心等待顿口。', 'info');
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

  public triggerCounterPull(): boolean {
    if (this.phase !== 'fighting' || !this.fight || this.fight.counterWindow <= 0) {
      return false;
    }
    const f = this.fight;
    const stats = this.getGearStats();
    const counterRank = this.state.masteryPerks.counter_mastery || 0;

    f.counterWindow = 0;
    f.counterPrompt = '';
    f.counterSuccessCount += 1;
    this.state.stats.perfectCounters += 1;

    let extraCounterBonus = 0;
    const isBossOrLegendary =
      Boolean(f.bossId) ||
      f.grade === 'SSR' ||
      f.grade === 'UR' ||
      RARITY_ORDER.indexOf(f.rarity) >= 4;
    if (isBossOrLegendary && this.hasActiveSynergy('sovereign_hunter')) {
      extraCounterBonus += 0.15;
    }
    if (f.bossId && this.state.tackleTuning === 'boss_breaker') {
      extraCounterBonus += 0.2;
    }

    const cutRatio = Math.min(0.6, 0.18 * (1 + stats.counterBonus + extraCounterBonus));
    const dmg = f.maxStamina * cutRatio;
    f.stamina = Math.max(0, f.stamina - dmg);
    f.fury = Math.min(100, f.fury + 26 + counterRank * 3);
    f.tension = (f.sweetMin + f.sweetMax) * 0.5;
    f.breakProgress = Math.max(0, f.breakProgress - 28);
    f.escapeProgress = Math.max(0, f.escapeProgress - 28);
    f.stance = 'steady';
    f.stanceTimer = 1.9;
    f.jumpTimer = 0;

    this.canvas.spawnCounterImpact(f.fishX, f.fishY);
    soundEngine.playCounterSuccess();
    if (f.bossId) {
      f.staggerTimer = 3.2;
      this.showBanner('霸主破防虚弱！趁势猛收线！', '#f5d273');
    } else {
      this.showBanner('压竿反制命中！', '#f5d273');
    }

    this.updateCounterContracts();
    this.checkAchievements();
    this.saveAndNotify();

    if (f.stamina <= 0) {
      this.completeCatch();
    } else {
      this.checkBossPhaseShift(f);
    }
    return true;
  }

  public triggerFuryBurst(): void {
    if (this.phase !== 'fighting' || !this.fight) return;
    if (this.fight.fury < 100) {
      this.events.onToast(`爆气值尚未蓄满（当前 ${Math.floor(this.fight.fury)}%）。`, 'info');
      return;
    }
    const f = this.fight;
    f.fury = 0;
    f.furyBurstTimer = 1.05;
    let burstRatio = 0.34;
    if (this.hasActiveSynergy('sovereign_hunter')) {
      burstRatio *= 1.18;
    }
    if (f.bossId && this.state.tackleTuning === 'boss_breaker') {
      burstRatio *= 1.3;
    }
    const burstDmg = f.maxStamina * Math.min(0.62, burstRatio);
    f.stamina = Math.max(0, f.stamina - burstDmg);
    f.tension = (f.sweetMin + f.sweetMax) * 0.5;
    f.breakProgress = Math.max(0, f.breakProgress - 35);
    f.escapeProgress = Math.max(0, f.escapeProgress - 35);
    f.jumpTimer = 0.72;
    f.counterWindow = 0;
    f.counterPrompt = '';

    soundEngine.playFuryBurst();
    this.canvas.spawnFuryLightning(f.fishX, f.fishY);
    this.showBanner('爆气发力！', '#f0ce68');
    this.events.onStateChange();

    if (f.stamina <= 0) {
      this.completeCatch();
    } else {
      this.checkBossPhaseShift(f);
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
    this.castFrenzyBonus = false;
    this.fight = null;
    this.isReeling = false;
    this.autoAlertedCurrentFish = false;
    this.autoCounterAttempted = false;
  }

  private releaseCast(autoCast = false): void {
    const bait = BAIT_MAP[this.state.currentBait];
    const chumCraftRank = this.state.masteryPerks.chum_craft || 0;
    if (!bait.infinite) {
      const count = this.state.inventory.baits[this.state.currentBait] || 0;
      if (count <= 0) {
        this.state.currentBait = 'krill';
        this.events.onToast(`${bait.name} 已用完，已自动切回「${BAIT_MAP.krill.name}」。`, 'info');
      } else if (!(chumCraftRank > 0 && Math.random() < chumCraftRank * 0.08)) {
        this.state.inventory.baits[this.state.currentBait] = count - 1;
      }
    }

    const stats = this.getGearStats();
    const landY = autoCast ? this.targetRingY : 0.68 - this.chargeRatio * 0.24;
    const dist = Math.abs(landY - this.targetRingY);
    this.perfectCast = autoCast ? Math.random() < 0.45 : dist < stats.castPrecisionWindow;
    if (this.perfectCast) {
      this.state.stats.perfectCasts += 1;
    }

    this.bobberX = clamp(this.targetRingX + (Math.random() - 0.5) * 0.032, 0.2, 0.8);
    this.bobberY = clamp(landY, 0.45, 0.67);

    // Check if landing close to active feeding frenzy spot
    this.castFrenzyBonus = false;
    if (
      this.frenzySpot &&
      this.frenzySpot.active &&
      this.frenzySpot.seaId === this.state.currentSea &&
      this.frenzySpot.expiresAt > Date.now()
    ) {
      const fDist = Math.hypot(this.bobberX - this.frenzySpot.x, this.bobberY - this.frenzySpot.y);
      if (fDist < FRENZY_HIT_DIST) {
        this.castFrenzyBonus = true;
      }
    }

    this.phase = 'casting';
    this.castProgress = 0;
    this.lureCombo = 0;
    this.canvas.triggerRodWhip();
    soundEngine.playCast();
    this.saveAndNotify();
  }

  private onCastLanded(): void {
    this.phase = 'waiting';
    const highlight = this.castFrenzyBonus || this.perfectCast;
    this.canvas.spawnSplash(
      this.bobberX,
      this.bobberY,
      highlight ? 24 : 14,
      this.castFrenzyBonus ? '#7ef2c8' : this.perfectCast ? '#f0d884' : '#c9f0f8',
      highlight ? 1.25 : 0.95
    );
    soundEngine.playSplash(highlight);

    const stats = this.getGearStats();
    if (this.castFrenzyBonus) {
      this.showBanner('命中沸腾鱼潮 · 咬口提速与稀有加成', '#63d4a8');
    } else if (this.perfectCast && this.state.currentStyle === 'float') {
      const pct = Math.round((stats.castPrecisionLuck - 1) * 100);
      this.showBanner(`精准落点 · 稀有遇口 +${pct}%`, '#f0d884');
    } else if (this.state.currentStyle === 'lure') {
      this.showBanner('点按「抽竿诱鱼」吸引掠食巨物', '#6fd6e8');
    } else if (this.state.currentStyle === 'bottom') {
      this.showBanner('沉铅探底 · 搜索深水古鱼与沉箱', '#c29ce8');
    }

    const chumMult = this.state.activeChum ? CHUM_MAP[this.state.activeChum.id].biteSpeedMult : 1;
    const weather = this.getActiveWeather();
    const weatherSpeed = weather ? weather.cfg.speedMult : 1;
    const frenzySpeed = this.castFrenzyBonus ? 1 / 0.6 : 1; // 40% faster bite

    const baseWait =
      this.state.currentStyle === 'lure'
        ? 4.4
        : this.state.currentStyle === 'bottom'
          ? 4.0
          : 3.0;
    this.waitTimer = Math.max(
      0.75,
      (baseWait + Math.random() * 1.7) /
        (chumMult * stats.biteSpeedMult * weatherSpeed * frenzySpeed)
    );
    this.nibbleTimer = 0.55 + Math.random() * 0.7;
    this.events.onStateChange();
  }

  private performLureTwitch(): void {
    if (this.lureCooldown > 0) return;
    this.lureCooldown = 0.32;
    this.lureCombo = Math.min(8, this.lureCombo + 1);
    this.bobberY = Math.min(0.69, this.bobberY + 0.018);
    this.bobberX = clamp(this.bobberX + (Math.random() - 0.5) * 0.035, 0.2, 0.8);
    this.canvas.triggerRodWhip();
    this.canvas.spawnSplash(this.bobberX, this.bobberY, 10, '#7de4f2', 0.8);
    soundEngine.playLureTwitch(this.lureCombo);

    this.waitTimer = Math.max(0.15, this.waitTimer - 0.78);
    this.showBanner(`路亚抽停 ×${this.lureCombo} · 掠食鱼靠近`, '#6fd6e8');
    this.events.onStateChange();
  }

  private triggerBite(): void {
    this.phase = 'biting';
    this.biteWindow = this.state.currentStyle === 'float' ? 1.75 : 1.9;
    this.biteTimer = this.biteWindow;
    this.bobberDip = 1;
    this.canvas.spawnSplash(this.bobberX, this.bobberY, 18, '#e8c468', 1.15);
    soundEngine.playBiteAlert();
    this.events.onStateChange();
  }

  private attemptHookSet(manual: boolean): void {
    const hookThreshold = this.state.tackleTuning === 'quick_strike' ? 0.28 : 0.42;
    const perfectHook = manual && this.biteTimer > this.biteWindow * hookThreshold;
    if (perfectHook) {
      this.state.stats.perfectHooks += 1;
    }

    const fight = this.generateFishEncounter(
      this.perfectCast,
      perfectHook,
      false,
      this.castFrenzyBonus
    );
    this.fight = fight;
    this.phase = 'fighting';
    this.isReeling = this.isHoldingAction;
    this.autoAlertedCurrentFish = false;
    this.autoCounterAttempted = false;

    if (this.state.activeChum) {
      this.state.activeChum.remainingCasts -= 1;
      if (this.state.activeChum.remainingCasts <= 0) {
        this.state.activeChum = null;
      }
    }

    this.canvas.triggerRodWhip();
    this.canvas.triggerShake(fight.bossId ? 11 : 8, fight.bossId ? 0.4 : 0.28);
    this.canvas.spawnSplash(
      fight.fishX,
      fight.fishY,
      fight.bossId ? 38 : 28,
      fight.bossId ? '#e66e7e' : FISH_GRADES[fight.grade].color,
      fight.bossId ? 1.65 : 1.35
    );
    soundEngine.playFishOn(perfectHook);

    if (fight.bossId) {
      const boss = SEA_BOSS_MAP[fight.bossId];
      soundEngine.playBossHorn();
      this.showBanner(`【${boss.epithet}】${boss.name} 现身！`, '#e66e7e');
      this.events.onToast(boss.phase1Callout, 'epic');
    } else if (fight.starFish) {
      this.showBanner(`奇珍编号星鱼上钩 ${fight.starFish.serial}`, '#e66e7e');
    } else if (perfectHook && this.state.currentStyle === 'float') {
      const pct = Math.round((0.25 + this.getGearStats().perfectHookBonus) * 100);
      this.showBanner(`完美刺鱼 · 先手削减 ${pct}% 耐力`, '#63d6a4');
    } else {
      const gm = FISH_GRADES[fight.grade];
      this.showBanner(
        fight.grade === 'UR' || fight.grade === 'SSR'
          ? `大物中钩 [${gm.label}] · 稳住泄力控线`
          : '中鱼！稳住张力节奏收线',
        gm.color
      );
    }

    const rIdx = RARITY_ORDER.indexOf(fight.rarity);
    if (
      this.state.autoFishing &&
      this.state.autoPauseOnEpic &&
      (Boolean(fight.bossId) ||
        rIdx >= 3 ||
        fight.grade === 'SSR' ||
        fight.grade === 'UR' ||
        Boolean(fight.starFish))
    ) {
      this.autoAlertedCurrentFish = true;
      this.events.onAutoEpicAlert(fight);
    }

    this.saveAndNotify();
  }

  private rollGrade(
    rates: LiveGradeRates,
    forceSsr: boolean,
    forceUr: boolean,
    frenzyBonus: boolean
  ): FishGrade {
    if (forceUr) return 'UR';
    if (forceSsr) return Math.random() < 0.22 ? 'UR' : 'SSR';

    const urBoost = frenzyBonus ? 1.45 : 1;
    const ssrBoost = frenzyBonus ? 1.45 : 1;
    const srBoost = frenzyBonus ? 1.25 : 1;

    const wUR = rates.UR * urBoost;
    const wSSR = rates.SSR * ssrBoost;
    const wSR = rates.SR * srBoost;
    const wR = rates.R;
    const wN = Math.max(2, rates.N * (frenzyBonus ? 0.65 : 1));
    const sum = wUR + wSSR + wSR + wR + wN;

    let roll = Math.random() * sum;
    if (roll < wUR) return 'UR';
    roll -= wUR;
    if (roll < wSSR) return 'SSR';
    roll -= wSSR;
    if (roll < wSR) return 'SR';
    roll -= wSR;
    if (roll < wR) return 'R';
    return 'N';
  }

  private generateStarFish(species: FishSpecies, weightKg: number, lengthCm: number): StarFishCatch {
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
    offlineSim: boolean,
    frenzyBonus: boolean
  ): ActiveFishFight {
    const seaSpecies = FISH_SPECIES.filter((f) => f.seaId === this.state.currentSea);
    const bait = BAIT_MAP[this.state.currentBait];
    const chum = !offlineSim && this.state.activeChum ? CHUM_MAP[this.state.activeChum.id] : null;
    const stats = this.getGearStats();
    const rates = this.getLiveGradeRates();
    const weather = this.getActiveWeather();
    const isNight = this.state.timeOfDay === 'night';

    const pityChest = this.state.pity.chest + 1 >= PITY_MAX.chest;
    const pitySsr = this.state.pity.ssr + 1 >= PITY_MAX.ssr || this.state.pityGauge >= 100;
    const pityUrStar = this.state.pity.urStar + 1 >= PITY_MAX.urStar;

    // Roll Sea Sovereign Boss encounter (live fishing only)
    let activeBoss: SeaBossConfig | null = null;
    if (!offlineSim) {
      const bossStatus = this.getSeaBossStatus(this.state.currentSea);
      if (this.bossGuaranteeSea === this.state.currentSea && this.bossGuaranteeCasts > 0) {
        activeBoss = bossStatus.boss;
        this.bossGuaranteeCasts = Math.max(0, this.bossGuaranteeCasts - 1);
        if (this.bossGuaranteeCasts <= 0) {
          this.bossGuaranteeSea = null;
        }
      } else if (Math.random() * 100 < bossStatus.chancePct) {
        activeBoss = bossStatus.boss;
      }
    }

    let grade = this.rollGrade(rates, pitySsr, pityUrStar && Math.random() < 0.65, frenzyBonus);
    if (activeBoss && grade !== 'UR') {
      grade = 'SSR';
    }

    const weighted = seaSpecies.map((sp) => {
      let w = sp.baseDropRate;
      const rIdx = RARITY_ORDER.indexOf(sp.baseRarity);

      // Active time-of-day match grants +55% encounter weight
      if (sp.activeTimes.includes(this.state.timeOfDay)) {
        w *= 1.55;
      }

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
      if (sp.isDeepSea) {
        w *= bait.deepSeaBonus;
        const lampLv = this.state.boatUpgrades.deck_lamp || 0;
        if (lampLv > 0) w *= 1 + lampLv * 0.06;
      }
      if (isNight && bait.nightBonus) {
        w *= 1 + (bait.nightBonus - 1) * 0.45;
      }

      if (rIdx >= 2) {
        let luck = stats.rarityLuck * bait.rarityBonus;
        if (perfectCast && this.state.currentStyle === 'float') {
          luck *= stats.castPrecisionLuck;
        }
        if (this.state.currentStyle === 'bottom') luck *= 1.24;
        if (frenzyBonus) luck *= 1.45;
        if (chum && rIdx >= 3) luck *= chum.highRarityMult;
        if (weather) luck *= weather.cfg.rarityMult;
        w *= Math.pow(luck, rIdx >= 4 ? 1.12 : 0.8);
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
    if (activeBoss) {
      chosen = FISH_MAP[activeBoss.speciesId] || chosen;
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
        stats.nightShinyMult *
        bait.shinyBonus *
        (chum ? chum.shinyCrownMult : 1) *
        (this.isPotionActive('luck_potion') ? 1.4 : 1) *
        (frenzyBonus ? 1.25 : 1) *
        (pitySsr ? 1.5 : 1)
    );
    const isShiny = Math.random() < shinyChance;

    const activeTimeWeightMult = chosen.activeTimes.includes(this.state.timeOfDay) ? 1.12 : 1;
    const weatherWeightMult = weather?.cfg.weightMult ?? 1;
    const frenzyWeightMult = frenzyBonus ? 1.2 : 1;
    const giantBrewDirect = this.isPotionActive('giant_brew') ? 1.22 : 1;
    const tuningGiantDirect = this.state.tackleTuning === 'giant_lure' ? 1.12 : 1;
    const bossWeightScale = activeBoss ? activeBoss.weightMult : 1;
    const sizeBoost =
      (chum ? chum.weightMult : 1) *
      bait.weightBonus *
      stats.weightMult *
      weatherWeightMult *
      (grade === 'UR' ? 1.35 : grade === 'SSR' ? 1.2 : 1);

    let sizeFactor = Math.pow(Math.random(), 1 / Math.max(0.95, sizeBoost * 0.92));
    if (chum && chum.shinyCrownMult >= 2.5 && Math.random() < 0.35) {
      sizeFactor = Math.max(sizeFactor, 0.84 + Math.random() * 0.16);
    }
    if (pitySsr || grade === 'UR' || activeBoss) {
      sizeFactor = Math.max(sizeFactor, 0.72 + Math.random() * 0.28);
    }

    const weightKg = Number(
      (
        (chosen.minWeightKg +
          (chosen.maxWeightKg - chosen.minWeightKg) * (0.15 + sizeFactor * 0.95)) *
        activeTimeWeightMult *
        frenzyWeightMult *
        giantBrewDirect *
        tuningGiantDirect *
        bossWeightScale
      ).toFixed(1)
    );
    const lengthCm = Number(
      (
        (chosen.minLengthCm +
          (chosen.maxLengthCm - chosen.minLengthCm) * (0.18 + sizeFactor * 0.9)) *
        Math.sqrt(giantBrewDirect * tuningGiantDirect * bossWeightScale)
      ).toFixed(1)
    );

    let crown: CrownGrade = 'C';
    if (sizeFactor >= 0.96) crown = 'SSS';
    else if (sizeFactor >= 0.88) crown = 'S+';
    else if (sizeFactor >= 0.76) crown = 'S';
    else if (sizeFactor >= 0.56) crown = 'A';
    else if (sizeFactor >= 0.32) crown = 'B';

    const starChance = Math.min(40, rates.starFishPct * (frenzyBonus ? 1.25 : 1));
    const starFishHit = pityUrStar || Math.random() * 100 < starChance;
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
    maxStamina = Math.max(55, Math.min(360, maxStamina));
    if (activeBoss) {
      maxStamina = Math.min(900, Math.round(maxStamina * activeBoss.staminaMult));
    }
    const hookCut = 0.25 + stats.perfectHookBonus;
    const initialStamina =
      perfectHook && this.state.currentStyle === 'float'
        ? Math.round(maxStamina * Math.max(0.5, 1 - hookCut))
        : maxStamina;

    const sweetHalf = Math.min(30, 15 + stats.tensionBonus * 0.3);
    const sweetCenter = 54;

    let isTreasureChest: ChestTier | null = null;
    const chestChance =
      (this.state.currentStyle === 'bottom' ? 0.28 : 0.11) *
      (1 + stats.deepBonus) *
      stats.chestDropMult;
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
      sweetMin: Math.max(18, Math.round(sweetCenter - sweetHalf)),
      sweetMax: Math.min(88, Math.round(sweetCenter + sweetHalf)),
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
      stance: 'steady',
      stanceTimer: 2.0 + Math.random() * 1.1,
      counterWindow: 0,
      counterPrompt: '',
      counterSuccessCount: 0,
      zeroOverload: true,
      frenzyBonus,
      bossId: activeBoss ? activeBoss.id : null,
      bossPhase: activeBoss ? 1 : undefined,
      bossEpithet: activeBoss ? activeBoss.epithet : undefined,
      staggerTimer: 0,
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
    const marketMult = this.getMarketMultiplierForFish(
      species,
      grade,
      isShiny,
      weightKg,
      this.state.timeOfDay
    );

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
        marketMult *
        (0.75 + Math.min(2.0, weightRatio * 0.22)) *
        (0.85 + sea.rewardMult * 0.15)
    );
  }

  private computeCatchXp(
    rarity: RarityId,
    grade: FishGrade,
    isNewSpecies: boolean,
    isShiny: boolean,
    frenzyBonus: boolean
  ): number {
    const rarityXp: Record<RarityId, number> = {
      common: 8,
      uncommon: 12,
      rare: 18,
      epic: 28,
      legendary: 45,
      mythic: 75,
      ancient: 120
    };
    const gradeXp: Record<FishGrade, number> = {
      N: 0,
      R: 4,
      SR: 10,
      SSR: 24,
      UR: 48
    };
    return (
      rarityXp[rarity] +
      gradeXp[grade] +
      (isNewSpecies ? 15 : 0) +
      (isShiny ? 10 : 0) +
      (frenzyBonus ? 8 : 0)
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
    if (!this.isPotionActive('market_pass')) {
      this.livewellUnboostedValue += valueCoins;
    }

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

  // ===== Frame Loop =====

  public update(dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    if (this.bannerAlpha > 0) {
      this.bannerAlpha = Math.max(0, this.bannerAlpha - safeDt * 0.9);
    }
    if (this.lureCooldown > 0) {
      this.lureCooldown = Math.max(0, this.lureCooldown - safeDt);
    }

    // Periodic 1s tick for buffs, market rotation, and world cycle
    this.uiTickTimer += safeDt;
    if (this.uiTickTimer >= 1.0) {
      this.uiTickTimer = 0;
      const expired = this.cleanupExpiredBuffs();
      const marketRotated = this.refreshMarketTrendsIfNeeded();
      if (expired || marketRotated) {
        this.events.onStateChange();
      } else if (this.getActiveBuffs().length > 0) {
        this.events.onBuffTick?.();
      }
    }

    // Auto time-of-day & tide progression every ~210s
    this.worldCycleTimer -= safeDt;
    if (this.worldCycleTimer <= 0 && this.phase !== 'fighting') {
      this.advanceWorldClock(false);
    }

    // Periodic weather event spawn
    if (!this.state.activeWeather) {
      this.weatherCheckTimer -= safeDt;
      if (this.weatherCheckTimer <= 0) {
        this.weatherCheckTimer = 75 + Math.random() * 50;
        if (Math.random() < 0.72) {
          this.spawnRandomWeather(true);
        }
      }
    }

    // Feeding frenzy lifecycle
    if (this.frenzySpot && this.frenzySpot.active) {
      if (this.frenzySpot.expiresAt <= Date.now()) {
        this.frenzySpot = null;
        this.resetFrenzySpawnTimer();
        this.events.onStateChange();
      }
    } else {
      this.frenzySpawnTimer -= safeDt;
      if (this.frenzySpawnTimer <= 0 && this.phase !== 'fighting') {
        this.spawnFrenzySpot();
      }
    }

    // Floating drift bottle lifecycle
    if (this.floatingBottle && this.floatingBottle.active) {
      this.floatingBottle.x += this.floatingBottle.vx * safeDt;
      if (this.floatingBottle.x < 0.04 || this.floatingBottle.x > 0.96) {
        this.floatingBottle = null;
        this.resetBottleSpawnTimer();
      }
    } else {
      this.bottleSpawnTimer -= safeDt;
      if (this.bottleSpawnTimer <= 0) {
        this.spawnFloatingBottle();
      }
    }

    // Sonar blips smooth animation
    this.updateSonarBlips(safeDt);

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
        this.state.flowStreak = 0;
        soundEngine.playFail();
        this.showBanner('鱼儿松口游走了，再抛一竿', '#e0b892');
        this.events.onToast('鱼儿松口游走了，下次浮漂下沉时轻点提竿即可。', 'info');
        this.resetToIdle();
        this.rollTargetRing();
        this.saveAndNotify();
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
      bannerAlpha: this.bannerAlpha,
      timeOfDay: this.state.timeOfDay,
      tidePhase: this.state.tidePhase,
      frenzySpot: this.frenzySpot,
      floatingBottle: this.floatingBottle,
      sonarLevel: this.state.boatUpgrades.sonar_finder || 0,
      showSonar: this.state.settings.showSonar,
      sonarBlips: this.sonarBlips,
      deckLampLevel: this.state.boatUpgrades.deck_lamp || 0,
      reduceShake: this.state.settings.reduceShake,
      reduceFlash: this.state.settings.reduceFlash,
      sonarCooldownRatio: this.getSonarCooldownRatio(),
      flowStreak: this.state.flowStreak,
      isBossFight: Boolean(this.fight?.bossId)
    };
    this.canvas.render(safeDt, snap);
  }

  // ===== Tactical Fish Fight AI =====

  private transitionFishStance(f: ActiveFishFight): void {
    const baseWeights = BEHAVIOR_STANCE_WEIGHTS[f.species.fightBehavior] || BEHAVIOR_STANCE_WEIGHTS.agile;
    const staminaPct = f.stamina / Math.max(1, f.maxStamina);
    const stances: FishStance[] = ['steady', 'sprint', 'dive', 'breach', 'exhausted'];

    const weighted = stances.map((st) => {
      let w = baseWeights[st];
      // Avoid repeating the same active stance consecutively
      if (st === f.stance && st !== 'steady') w *= 0.2;
      // More likely to tire out when stamina drops low or right after intense exertion
      if (st === 'exhausted') {
        if (staminaPct < 0.42) w *= 1.85;
        if (f.stance === 'sprint' || f.stance === 'dive' || f.stance === 'breach') w *= 1.35;
      }
      return { st, w };
    });

    const total = weighted.reduce((s, item) => s + item.w, 0);
    let roll = Math.random() * total;
    let next: FishStance = 'steady';
    for (const item of weighted) {
      roll -= item.w;
      if (roll <= 0) {
        next = item.st;
        break;
      }
    }

    f.stance = next;
    this.autoCounterAttempted = false;

    if (next === 'steady') {
      f.stanceTimer = 2.2 + Math.random() * 1.4;
      f.counterWindow = 0;
      f.counterPrompt = '';
    } else if (next === 'sprint') {
      f.stanceTimer = 2.3 + Math.random() * 1.6;
      f.counterWindow = 0;
      f.counterPrompt = '';
      this.canvas.spawnSplash(f.fishX, f.fishY, 14, '#f0d8a0', 1.1);
      this.showBanner('鱼群疾速猛冲 · 适度缓收护线', STANCE_META.sprint.accent);
    } else if (next === 'dive') {
      f.stanceTimer = 2.5 + Math.random() * 1.6;
      f.counterWindow = 1.15;
      f.counterPrompt = '深潜拉锯 · 压竿挑起';
      this.showBanner('沉头深潜 · 抓紧压竿挑起', STANCE_META.dive.accent);
    } else if (next === 'breach') {
      f.stanceTimer = 2.2 + Math.random() * 0.9;
      f.jumpTimer = 0.85;
      f.counterWindow = 1.05;
      f.counterPrompt = '跃水洗鳃 · 压竿反制';
      this.canvas.spawnSplash(f.fishX, f.fishY, 22, '#e4f6ff', 1.35);
      soundEngine.playSplash(false);
      this.showBanner('跃水洗鳃 · 抓住窗口反制', STANCE_META.breach.accent);
    } else {
      f.stanceTimer = 2.3 + Math.random() * 1.4;
      f.counterWindow = 0;
      f.counterPrompt = '';
      this.showBanner('鱼体力竭翻白 · 全力收线', STANCE_META.exhausted.accent);
    }

    this.events.onStateChange();
  }

  private checkBossPhaseShift(f: ActiveFishFight): void {
    if (!f.bossId || f.stamina <= 0) return;
    const boss = SEA_BOSS_MAP[f.bossId];
    if (!boss) return;
    const staminaPct = f.stamina / Math.max(1, f.maxStamina);
    const currentPhase = f.bossPhase ?? 1;

    if (staminaPct <= 0.66 && currentPhase === 1) {
      f.bossPhase = 2;
      const nextStance: FishStance = f.species.fightBehavior === 'diver' ? 'dive' : 'breach';
      f.stance = nextStance;
      f.stanceTimer = 2.6;
      f.jumpTimer = nextStance === 'breach' ? 0.95 : 0;
      f.counterWindow = 1.25;
      f.counterPrompt =
        nextStance === 'dive' ? '霸主狂潜 · 压竿反制破防' : '霸主跃水 · 压竿反制破防';
      this.autoCounterAttempted = false;
      this.canvas.spawnBossPhaseBurst(f.fishX, f.fishY);
      soundEngine.playBossPhaseShift();
      this.showBanner(boss.phase2Callout, '#e66e7e');
      this.events.onStateChange();
    } else if (staminaPct <= 0.33 && currentPhase === 2) {
      f.bossPhase = 3;
      const nextStance: FishStance = f.stance === 'breach' ? 'dive' : 'breach';
      f.stance = nextStance;
      f.stanceTimer = 2.8;
      f.jumpTimer = nextStance === 'breach' ? 0.95 : 0;
      f.counterWindow = 1.25;
      f.counterPrompt =
        nextStance === 'dive' ? '终段沉压 · 压竿反制破防' : '终段洗鳃 · 压竿反制破防';
      this.autoCounterAttempted = false;
      this.canvas.spawnBossPhaseBurst(f.fishX, f.fishY);
      soundEngine.playBossPhaseShift();
      this.showBanner(boss.phase3Callout, '#f5c062');
      this.events.onStateChange();
    }
  }

  private updateFight(dt: number): void {
    const f = this.fight!;
    const stats = this.getGearStats();

    f.fishPullPhase += dt * (2.2 + f.species.fightPower * 0.55);
    f.fishAggro = 0.35 + 0.5 * (Math.sin(f.fishPullPhase) * 0.5 + 0.5);
    if (f.jumpTimer > 0) f.jumpTimer = Math.max(0, f.jumpTimer - dt);
    if (f.furyBurstTimer > 0) f.furyBurstTimer = Math.max(0, f.furyBurstTimer - dt);
    if (f.staggerTimer && f.staggerTimer > 0) {
      f.staggerTimer = Math.max(0, f.staggerTimer - dt);
    }
    const isStaggered = (f.staggerTimer ?? 0) > 0;

    // Stance timer & transitions
    f.stanceTimer -= dt;
    if (f.stanceTimer <= 0) {
      this.transitionFishStance(f);
    }

    // Counter window countdown
    if (f.counterWindow > 0) {
      f.counterWindow = Math.max(0, f.counterWindow - dt);
      if (f.counterWindow === 0) {
        f.counterPrompt = '';
        this.events.onStateChange();
      }
    }

    const horizMult = isStaggered
      ? 0.4
      : f.stance === 'sprint'
        ? 1.45
        : f.stance === 'exhausted'
          ? 0.45
          : f.stance === 'dive'
            ? 0.55
            : 1.0;
    f.fishX = clamp(
      f.fishX + Math.cos(f.fishPullPhase * 0.85) * dt * 0.24 * horizMult,
      0.16,
      0.84
    );
    const prog = 1 - f.stamina / Math.max(1, f.maxStamina);
    f.fishY = 0.5 + prog * 0.14 + Math.sin(f.fishPullPhase * 1.4) * 0.02;

    const rIdx = RARITY_ORDER.indexOf(f.rarity);
    const autoControlled =
      this.state.autoFishing &&
      !this.isHoldingAction &&
      !(
        this.state.autoPauseOnEpic &&
        (Boolean(f.bossId) ||
          rIdx >= 3 ||
          f.grade === 'SSR' ||
          f.grade === 'UR' ||
          Boolean(f.starFish)) &&
        this.autoAlertedCurrentFish
      );

    if (autoControlled) {
      // Auto-fishing has a 45% chance to execute counter-pull smoothly once per window
      if (f.counterWindow > 0 && f.counterWindow <= 0.72 && !this.autoCounterAttempted) {
        this.autoCounterAttempted = true;
        if (Math.random() < 0.45) {
          this.triggerCounterPull();
          if (!this.fight) return;
        }
      }

      const sweetMid = (f.sweetMin + f.sweetMax) * 0.5;
      if (f.stance === 'sprint' && f.tension > sweetMid + 4) {
        this.isReeling = false;
      } else if (f.tension < sweetMid - 5) {
        this.isReeling = true;
      } else if (f.tension > f.sweetMax - 6) {
        this.isReeling = false;
      }
      if (f.fury >= 100) {
        this.triggerFuryBurst();
        if (!this.fight) return;
      }
    }

    const stancePullMult =
      f.stance === 'sprint'
        ? 1.42
        : f.stance === 'exhausted'
          ? 0.45
          : f.stance === 'dive'
            ? 1.12
            : 1.0;
    const calmFactor = 1 - stats.tensionCalm;

    let pullForce = (18 + f.species.fightPower * 9.5) * f.fishAggro * stancePullMult * calmFactor;
    if (isStaggered) {
      pullForce *= 0.45;
    }
    const reelForce = this.isReeling ? 58 + f.species.fightPower * 5 : -42;
    const sprintRecklessPenalty = f.stance === 'sprint' && this.isReeling ? pullForce * 0.34 : 0;
    const deltaT =
      (reelForce +
        sprintRecklessPenalty +
        (this.isReeling ? pullForce * 0.45 : -pullForce * 0.18)) *
      dt;
    f.tension = clamp(f.tension + deltaT, 0, 100);

    if (f.stance === 'sprint' && f.tension >= f.sweetMax - 12) {
      soundEngine.playReelTick(f.tension, true);
    } else if (this.isReeling) {
      soundEngine.playReelTick(f.tension, f.stance === 'sprint');
    }

    const inSweet = f.tension >= f.sweetMin && f.tension <= f.sweetMax;
    const speedPotionMult = this.isPotionActive('speed_potion') ? 1.35 : 1;
    const speedFactor = (autoControlled ? 0.72 : 1.0) * speedPotionMult;
    const stanceDmgMult =
      f.stance === 'dive' ? 0.65 : f.stance === 'exhausted' ? 1.45 : 1.0;
    const staggerDmgMult = isStaggered ? 1.65 : 1.0;

    if (inSweet) {
      const dmg = (28 + stats.reelSpeed * 14) * speedFactor * stanceDmgMult * staggerDmgMult * dt;
      f.stamina = Math.max(0, f.stamina - dmg);
      f.fury = Math.min(100, f.fury + 24 * stats.furyGain * dt);
      f.breakProgress = Math.max(0, f.breakProgress - 32 * dt);
      f.escapeProgress = Math.max(0, f.escapeProgress - 32 * dt);
    } else if (f.tension > f.sweetMax) {
      if (this.isReeling) {
        f.stamina = Math.max(
          0,
          f.stamina - (14 + stats.reelSpeed * 6) * speedFactor * stanceDmgMult * staggerDmgMult * dt
        );
        f.fury = Math.min(100, f.fury + 12 * dt);
      }
      const overload = (f.tension - f.sweetMax) / Math.max(10, 100 - f.sweetMax);
      f.breakProgress += (26 + overload * 48) * stats.overloadDecayMult * dt;
      if (f.breakProgress > 18) {
        f.zeroOverload = false;
      }
      if (f.tension > 86) this.canvas.triggerShake(4, 0.08);
    } else {
      const slack = (f.sweetMin - f.tension) / Math.max(10, f.sweetMin);
      const escapeMult = this.state.tackleTuning === 'iron_hook' ? 0.8 : 1.0;
      f.escapeProgress += (11 + slack * 18) * escapeMult * dt;
    }

    if (f.stamina <= 0) {
      this.completeCatch();
      return;
    }

    this.checkBossPhaseShift(f);

    if (f.breakProgress >= 100 || f.escapeProgress >= 100) {
      const overTension = f.breakProgress >= 100;
      const reason = overTension
        ? '鱼线拉力过高，冲刺时稍松手卸力即可稳住。'
        : '鱼儿挣脱游走了，再抛一竿试试。';
      this.state.flowStreak = 0;
      soundEngine.playFail();
      this.canvas.triggerShake(8, 0.25);
      this.showBanner(
        overTension ? '拉力偏高，稍松手稳住即可' : '鱼儿游走了，再试一竿',
        '#e0b892'
      );
      this.events.onToast(reason, 'info');
      this.resetToIdle();
      this.rollTargetRing();
      this.autoCooldown = 1.4;
      this.saveAndNotify();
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
      timeOfDay: this.state.timeOfDay,
      isNewRecord,
      isNewSpecies,
      sold: false,
      inLivewell: false,
      starFish: f.starFish ?? null
    };

    this.state.totalCatches += 1;
    this.state.flowStreak = Math.max(0, Math.floor(this.state.flowStreak || 0)) + 1;
    this.state.stats.bestStreak = Math.max(
      this.state.stats.bestStreak || 0,
      this.state.flowStreak
    );
    const flowBonus = this.getFlowStreakBonus();
    if (this.state.flowStreak >= 2) {
      soundEngine.playStreakChime(this.state.flowStreak);
    }

    // Consume 1 cast of active Harbor Galley meal buff
    if (this.state.galley.activeMeal) {
      this.state.galley.activeMeal.remainingCasts -= 1;
      if (this.state.galley.activeMeal.remainingCasts <= 0) {
        this.state.galley.activeMeal = null;
      }
    }

    // Award Sea Essence for high grades, shiny variants, and numbered Star Fish
    let essenceGained = 0;
    if (f.grade === 'SR') essenceGained += 2;
    else if (f.grade === 'SSR') essenceGained += 5;
    else if (f.grade === 'UR') essenceGained += 12;
    if (f.starFish) essenceGained += 10;
    if (f.isShiny) essenceGained += 3;
    if (essenceGained > 0) {
      this.awardEssence(essenceGained);
    }

    // Record Sea Sovereign Boss victory, rewards & Relic unlock
    if (f.bossId) {
      const boss = SEA_BOSS_MAP[f.bossId];
      if (boss) {
        const prevBossRec = this.state.bossRecords[boss.id];
        const isFirstDefeat = !prevBossRec || prevBossRec.defeatedCount <= 0;
        this.state.bossRecords[boss.id] = {
          defeatedCount: (prevBossRec?.defeatedCount || 0) + 1,
          bestWeightKg: Math.max(prevBossRec?.bestWeightKg || 0, f.weightKg),
          firstDefeatedAt: prevBossRec?.firstDefeatedAt || Date.now()
        };
        this.state.stats.bossesDefeated = (this.state.stats.bossesDefeated || 0) + 1;
        if (this.bossGuaranteeSea === boss.seaId) {
          this.bossGuaranteeCasts = 0;
          this.bossGuaranteeSea = null;
        }

        const bossEssence = boss.rewardEssence + (isFirstDefeat ? 15 : 0);
        this.state.coins += boss.rewardCoins;
        this.state.totalCoinsEarned += boss.rewardCoins;
        this.awardEssence(bossEssence);
        this.addAnglerXp(boss.rewardXp);

        record.bossId = boss.id;
        record.bossTitle = boss.name;

        if (isFirstDefeat) {
          this.events.onToast(
            `讨伐海域霸主「${boss.name}」成功！获 +${boss.rewardCoins.toLocaleString()} 渔币、+${bossEssence} 海钓精粹，并永久解锁遗物「${boss.relicName}」：${boss.relicDesc}`,
            'epic'
          );
        } else {
          this.events.onToast(
            `再次征服海域霸主「${boss.name}」！获 +${boss.rewardCoins.toLocaleString()} 渔币与 +${bossEssence} 海钓精粹。`,
            'epic'
          );
        }
      }
    }

    if (f.weightKg > this.state.stats.heaviestCatchKg) {
      this.state.stats.heaviestCatchKg = f.weightKg;
    }
    if (this.state.timeOfDay === 'night') {
      this.state.stats.nightCatches += 1;
    }
    if (f.zeroOverload) {
      this.state.stats.cleanFights += 1;
    }
    if (f.frenzyBonus) {
      this.state.stats.frenzyCatches += 1;
    }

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

    soundEngine.playCatchFanfare(f.bossId || f.grade === 'UR' || f.starFish ? 6 : rIdx);
    this.canvas.spawnSplash(f.fishX, f.fishY, 32, FISH_GRADES[f.grade].color, 1.5);
    this.lastCaughtRecord = record;

    // Progress XP, contracts, tournament & achievements
    const xpGained = Math.round(
      this.computeCatchXp(f.rarity, f.grade, isNewSpecies, f.isShiny, f.frenzyBonus) *
        flowBonus.xpMult
    );
    this.addAnglerXp(xpGained);
    this.updateContractsOnCatch(record, f.species);
    const tournamentFinished = this.advanceTournamentOnCatch(record, f.species);
    this.checkAchievements();

    const shouldAutoDeposit =
      this.state.autoFishing &&
      !f.bossId &&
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
      this.addToLivewell(
        f.species.id,
        f.grade,
        valueCoins,
        f.weightKg,
        f.isShiny,
        f.starFish ?? null
      );
      this.autoCooldown = 1.1;
      this.showBanner(`入护 [${f.grade}] +${valueCoins} 渔币`, FISH_GRADES[f.grade].color);
      this.events.onToast(
        `守竿入护「${f.species.name}」[${f.grade}] ${f.weightKg}kg（渔护估值 ${this.state.livewell.totalValue.toLocaleString()} 渔币）${
          bonusChest ? ` · 捞起${CHEST_MAP[bonusChest].name}` : ''
        }`,
        'gold'
      );
      this.saveAndNotify();
    } else {
      this.autoCooldown = 1.8;
      this.saveAndNotify();
      this.events.onCatchAppraisal(record, bonusChest);
    }

    if (tournamentFinished) {
      this.events.onTournamentFinished?.(
        tournamentFinished.config,
        tournamentFinished.result,
        tournamentFinished.prizeCoins
      );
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
      `已收入活水渔护（当前总估值 ${this.state.livewell.totalValue.toLocaleString()} 渔币）。`,
      'gold'
    );
    this.checkAchievements();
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
      if (this.state.starVault.length > 60) {
        this.state.starVault = this.state.starVault.slice(0, 60);
      }
    }
    soundEngine.playCoinChime();
    this.events.onToast(`落秤售出，入账 +${total.toLocaleString()} 渔币。`, 'gold');
    this.checkAchievements();
    this.saveAndNotify();
  }

  public getLivewellSettlePreview(): { baseValue: number; passBonus: number; totalValue: number } {
    const baseValue = this.state.livewell.totalValue;
    const passBoost = POTION_MAP.market_pass.marketBoost ?? 0.25;
    const passBonus =
      this.isPotionActive('market_pass') && this.livewellUnboostedValue > 0
        ? Math.round(Math.min(baseValue, this.livewellUnboostedValue) * passBoost)
        : 0;
    return {
      baseValue,
      passBonus,
      totalValue: baseValue + passBonus
    };
  }

  public settleLivewell(): number {
    const preview = this.getLivewellSettlePreview();
    const val = preview.totalValue;
    const cnt = this.state.livewell.totalCaught;
    if (cnt <= 0 && val <= 0) {
      this.events.onToast('当前活水渔护为空，快去抛竿或开启守竿攒鱼。', 'info');
      return 0;
    }
    this.state.coins += val;
    this.state.totalCoinsEarned += val;
    this.state.livewell = createEmptyLivewell();
    this.livewellUnboostedValue = 0;
    soundEngine.playCoinChime();
    this.showBanner(`收竿结算 +${val.toLocaleString()} 渔币`, '#f0ce78');
    this.events.onToast(
      `收竿结算完成，共交付 ${cnt} 尾渔获，入账 +${val.toLocaleString()} 渔币${
        preview.passBonus > 0 ? `（含优先收购函溢价 +${preview.passBonus.toLocaleString()}）` : ''
      }。`,
      'gold'
    );
    this.checkAchievements();
    this.saveAndNotify();
    return val;
  }

  public mountToTrophyWall(record: CatchRecord): boolean {
    if (this.state.trophyWall.some((r) => r.uid === record.uid)) {
      this.events.onToast('该巨物已经陈列在标本墙上了。', 'info');
      return true;
    }
    if (this.state.trophyWall.length >= TROPHY_WALL_CAPACITY) {
      this.events.onToast(
        `标本墙已满（最多 ${TROPHY_WALL_CAPACITY} 尾），请先在标本展厅撤下旧标本。`,
        'danger'
      );
      return false;
    }
    this.state.trophyWall.unshift({ ...record });
    if (record.starFish) {
      this.state.starVault.unshift(record.starFish);
      this.state.starVault.sort((a, b) => b.score - a.score || b.caughtAt - a.caughtAt);
      if (this.state.starVault.length > 60) {
        this.state.starVault = this.state.starVault.slice(0, 60);
      }
    }
    if (!record.sold && !record.inLivewell) {
      const bounty = Math.round(record.valueCoins * 0.5);
      record.sold = true;
      this.state.coins += bounty;
      this.state.totalCoinsEarned += bounty;
      this.events.onToast(`已挂上标本墙，获赠馆藏赏金 +${bounty.toLocaleString()} 渔币。`, 'gold');
    } else {
      this.events.onToast('已荣登海港标本墙。', 'epic');
    }
    soundEngine.playChestOpen();
    this.checkAchievements();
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
          ? `已解锁「${ROD_MAP[rid].name}」并持竿出航。`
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
          ? `已解锁「${REEL_MAP[rid].name}」并装配到位。`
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
          ? `已解锁「${LINE_MAP[lid].name}」并上槽就绪。`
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
    this.checkAchievements();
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
    this.checkAchievements();
    this.saveAndNotify();
  }

  public openChests(tier: ChestTier, count: 1 | 5, buyIfEmpty = true): ChestReward[] | null {
    const cfg = CHEST_MAP[tier];
    const owned = this.state.inventory.chests[tier] || 0;
    const needToBuy = Math.max(0, count - owned);
    const totalCost = needToBuy * cfg.cost;

    if (needToBuy > 0 && (!buyIfEmpty || this.state.coins < totalCost)) {
      this.events.onToast(
        `渔币不足（还差 ${totalCost.toLocaleString()} 渔币购买 ${cfg.name}）。`,
        'danger'
      );
      return null;
    }

    this.state.inventory.chests[tier] = Math.max(0, owned - count);
    this.state.coins -= totalCost;

    const rewards: ChestReward[] = [];
    for (let i = 0; i < count; i++) {
      rewards.push(this.rollSingleChestReward(tier));
    }
    this.awardEssence(4 * count);

    soundEngine.playChestOpen();
    this.checkAchievements();
    this.saveAndNotify();
    return rewards;
  }

  private rollSingleChestReward(tier: ChestTier): ChestReward {
    const r = Math.random();
    const gearChance = tier === 'legendary' ? 0.82 : tier === 'gold' ? 0.58 : 0.42;

    if (r < gearChance) {
      const slotRoll = Math.random();
      const slot: 'rod' | 'reel' | 'line' | 'charm' =
        slotRoll < 0.34 ? 'rod' : slotRoll < 0.58 ? 'reel' : slotRoll < 0.82 ? 'line' : 'charm';

      const tr = Math.random();
      let tierIdx = 1;
      if (tier === 'legendary') {
        tierIdx = tr < 0.1 ? 7 : tr < 0.34 ? 6 : tr < 0.72 ? 5 : 4;
      } else if (tier === 'gold') {
        tierIdx = tr < 0.14 ? 5 : tr < 0.42 ? 4 : tr < 0.78 ? 3 : 2;
      } else {
        tierIdx = tr < 0.18 ? 3 : tr < 0.56 ? 2 : 1;
      }

      const pool =
        slot === 'rod' ? RODS : slot === 'reel' ? REELS : slot === 'line' ? LINES : CHARMS;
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

      const rarityMap: RarityId[] = [
        'common',
        'uncommon',
        'rare',
        'rare',
        'epic',
        'legendary',
        'mythic',
        'ancient'
      ];
      const rewRarity = rarityMap[Math.min(rarityMap.length - 1, safeTierIdx)];
      return {
        kind: wasLocked ? 'gear_unlock' : 'gear_upgrade',
        title: `${wasLocked ? '解锁' : '升阶'} · ${item.name}`,
        subtitle: wasLocked ? `已入库 Lv.1（${item.perkTag}）` : `强化至 Lv.${newLv}`,
        rarity: rewRarity,
        accent: RARITIES[rewRarity].color
      };
    }

    if (r < gearChance + 0.16) {
      const potionPool: PotionId[] =
        tier === 'silver' ? ['luck_potion', 'speed_potion', 'calm_tonic'] : ALL_POTION_IDS;
      const pid = potionPool[Math.floor(Math.random() * potionPool.length)];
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
      const dropBait =
        (tier === 'legendary' && Math.random() < 0.65) ||
        (tier === 'gold' && Math.random() < 0.55);
      if (dropBait) {
        const baitId: BaitId =
          tier === 'legendary' && Math.random() < 0.45 ? 'celestial_lure' : 'golden_bait';
        const amt = tier === 'legendary' ? 4 : 3;
        this.state.inventory.baits[baitId] = (this.state.inventory.baits[baitId] || 0) + amt;
        const bCfg = BAIT_MAP[baitId];
        return {
          kind: 'bait',
          title: `${bCfg.name} ×${amt}`,
          subtitle: '高阶稀有与大体型鱼种特效钓饵',
          rarity: baitId === 'celestial_lure' ? 'mythic' : 'legendary',
          accent: bCfg.accentColor
        };
      }
      const chumPool: ChumId[] =
        tier === 'legendary'
          ? ['blood_chum', 'star_kelp']
          : tier === 'gold'
            ? ['goldfoil', 'fluorescent', 'blood_chum']
            : ['shrimp_paste', 'goldfoil'];
      const chumId = chumPool[Math.floor(Math.random() * chumPool.length)];
      const amt = tier === 'legendary' ? 2 : tier === 'gold' ? 2 : 1;
      this.state.inventory.chums[chumId] = (this.state.inventory.chums[chumId] || 0) + amt;
      return {
        kind: 'chum',
        title: `${CHUM_MAP[chumId].name} ×${amt}`,
        subtitle: CHUM_MAP[chumId].shortTag,
        rarity: chumId === 'star_kelp' ? 'legendary' : 'epic',
        accent: CHUM_MAP[chumId].particleColor
      };
    }

    const coinBase = tier === 'legendary' ? 1600 : tier === 'gold' ? 540 : 210;
    const coins = Math.round(coinBase * (0.85 + Math.random() * 0.65));
    this.state.coins += coins;
    this.state.totalCoinsEarned += coins;
    return {
      kind: 'coins',
      title: `沉船钱袋 +${coins.toLocaleString()} 渔币`,
      subtitle: '已直接计入渔币余额',
      rarity: tier === 'legendary' ? 'epic' : 'rare',
      accent: '#e8b64f'
    };
  }

  public replaceSaveState(newState: SaveState): void {
    this.state = newState;
    this.resetToIdle();
    this.frenzySpot = null;
    this.floatingBottle = null;
    this.tournamentRivalTargets = [];
    this.livewellUnboostedValue = 0;
    this.sonarCooldownUntil = 0;
    this.sonarPingBoostUntil = 0;
    this.bossGuaranteeSea = null;
    this.bossGuaranteeCasts = 0;
    if (this.state.activeTournament && !this.state.activeTournament.finished) {
      this.ensureTournamentTargets(this.state.activeTournament);
    }
    this.syncAudioSettings();
    this.ensureContracts();
    this.refreshMarketTrendsIfNeeded();
    this.rollTargetRing();
    this.initSonarBlips();
    this.saveAndNotify();
  }
}
