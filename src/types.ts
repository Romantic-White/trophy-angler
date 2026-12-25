export type SeaId = 'coral' | 'storm' | 'abyss' | 'aurora';

export type FishingStyle = 'float' | 'lure' | 'bottom';

export type RarityId =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic'
  | 'ancient';

export type FishGrade = 'N' | 'R' | 'SR' | 'SSR' | 'UR';

export type CrownGrade = 'C' | 'B' | 'A' | 'S' | 'S+' | 'SSS';

export type ChumId = 'bran' | 'goldfoil' | 'fluorescent';

export type BaitId = 'krill' | 'spoon' | 'glowworm' | 'golden_bait';

export type PotionId = 'luck_potion' | 'speed_potion';

export type WeatherEventId = 'storm_tide' | 'aurora_surge' | 'golden_tide';

export type ChestTier = 'silver' | 'gold' | 'legendary';

export type RodTierId = 'bamboo' | 'carbon' | 'gilded' | 'magma' | 'astral';
export type ReelTierId = 'wood_reel' | 'alloy_reel' | 'turbo_reel' | 'titan_reel' | 'quantum_reel';
export type LineTierId = 'nylon' | 'braid' | 'fluoro' | 'kevlar' | 'starthread';
export type CharmTierId = 'reed_float' | 'lume_float' | 'lucky_bell' | 'star_pendant';

export interface RarityMeta {
  id: RarityId;
  name: string;
  shortName: string;
  color: string;
  glow: string;
  bgGradient: string;
  priceMult: number;
  staminaMult: number;
  stars: number;
  baseWeight: number;
}

export interface GradeMeta {
  id: FishGrade;
  label: string;
  name: string;
  color: string;
  border: string;
  glow: string;
  priceMult: number;
}

export interface PotionConfig {
  id: PotionId;
  name: string;
  cost: number;
  durationSec: number;
  rarityBoost: number;
  speedBoost: number;
  accent: string;
  shortTag: string;
  description: string;
}

export interface WeatherEventConfig {
  id: WeatherEventId;
  name: string;
  icon: string;
  accent: string;
  rarityMult: number;
  speedMult: number;
  starFishMult: number;
  valueMult: number;
  description: string;
}

export interface ActiveWeatherState {
  id: WeatherEventId;
  expiresAt: number;
}

export interface LivewellStack {
  key: string; // `${fishId}:${grade}`
  fishId: string;
  grade: FishGrade;
  count: number;
  recentAdded: number;
  unitPrice: number;
  totalValue: number;
  bestWeightKg: number;
  shinyCount: number;
}

export interface StarFishCatch {
  serial: string; // e.g. "#486688"
  name: string;
  baseFishId: string;
  score: number; // 0..12
  weightKg: number;
  lengthCm: number;
  valueCoins: number;
  seaId: SeaId;
  caughtAt: number;
}

export interface LivewellState {
  startedAt: number;
  totalCaught: number;
  totalValue: number;
  stacks: Record<string, LivewellStack>;
  starFishes: StarFishCatch[];
  chestDrops: Record<ChestTier, number>;
}

export interface PityCounters {
  chest: number; // X / 25
  ssr: number; // X / 30
  urStar: number; // X / 80
}

export interface LiveGradeRates {
  N: number;
  R: number;
  SR: number;
  SSR: number;
  UR: number;
  starFishPct: number;
}

export interface SeaConfig {
  id: SeaId;
  name: string;
  subtitle: string;
  bgAsset: string;
  unlockPower: number;
  unlockCoins: number;
  ambientTheme: 'sunny' | 'storm' | 'abyss' | 'aurora';
  waterTint: string;
  highlightColor: string;
  difficulty: number;
  rewardMult: number;
  description: string;
}

export interface FishArtSpec {
  silhouette: 'snapper' | 'mahi' | 'trevally' | 'sailfish' | 'barracuda' | 'grouper' | 'tuna' | 'marlin' | 'lantern' | 'coelacanth' | 'oarfish' | 'shark' | 'salmon' | 'sturgeon' | 'narwhal' | 'whaleshark';
  primary: string;
  secondary: string;
  accent: string;
  belly: string;
  eye: string;
  fin: string;
}

export interface FishSpecies {
  id: string;
  index: number;
  name: string;
  enName: string;
  seaId: SeaId;
  baseRarity: RarityId;
  preferredStyle: FishingStyle;
  isPredator: boolean;
  isDeepSea: boolean;
  minWeightKg: number;
  maxWeightKg: number;
  minLengthCm: number;
  maxLengthCm: number;
  basePrice: number;
  baseDropRate: number;
  fightPower: number;
  lore: string;
  art: FishArtSpec;
}

export interface ChumConfig {
  id: ChumId;
  name: string;
  shortTag: string;
  cost: number;
  casts: number;
  biteSpeedMult: number;
  weightMult: number;
  highRarityMult: number;
  shinyCrownMult: number;
  particleColor: string;
  description: string;
}

export interface BaitConfig {
  id: BaitId;
  name: string;
  cost: number;
  packSize: number;
  infinite?: boolean;
  predatorBonus: number;
  deepSeaBonus: number;
  rarityBonus: number;
  shinyBonus: number;
  weightBonus: number;
  accentColor: string;
  description: string;
}

export interface GearItemConfig {
  id: string;
  slot: 'rod' | 'reel' | 'line' | 'charm';
  tier: number;
  name: string;
  perkTag: string;
  power: number;
  tensionBonus: number;
  reelSpeedBonus: number;
  rarityLuck: number;
  furyGainBonus: number;
  lureBonus?: number;
  deepBonus?: number;
  coinBonus?: number;
  starShinyBonus?: number;
  perfectHookBonus?: number;
  unlockCoins: number;
  upgradeCostBase: number;
  rodSpriteKey?: 'bamboo' | 'carbon' | 'gilded' | 'abyssal';
  rodPalette?: {
    shaft: string;
    shaftHighlight: string;
    grip: string;
    ring: string;
    glow: string;
    particle?: string;
  };
  description: string;
}

export interface ChestConfig {
  id: ChestTier;
  name: string;
  cost: number;
  accent: string;
  badge: string;
  description: string;
}

export interface CatchRecord {
  uid: string;
  fishId: string;
  seaId: SeaId;
  rarity: RarityId;
  grade: FishGrade;
  weightKg: number;
  lengthCm: number;
  crown: CrownGrade;
  isShiny: boolean;
  valueCoins: number;
  dropRatePct: number;
  style: FishingStyle;
  caughtAt: number;
  isNewRecord?: boolean;
  isNewSpecies?: boolean;
  sold?: boolean;
  inLivewell?: boolean;
  starFish?: StarFishCatch | null;
}

export interface CodexEntry {
  caughtCount: number;
  shinyCount: number;
  bestWeightKg: number;
  bestLengthCm: number;
  bestCrown: CrownGrade;
  firstCaughtAt: number;
}

export interface ActiveChumState {
  id: ChumId;
  remainingCasts: number;
}

export interface SaveState {
  version: string;
  coins: number;
  totalCoinsEarned: number;
  totalCatches: number;
  pityGauge: number; // 0..100
  pity: PityCounters;
  currentSea: SeaId;
  unlockedSeas: SeaId[];
  currentStyle: FishingStyle;
  currentBait: BaitId;
  autoFishing: boolean;
  autoPauseOnEpic: boolean;
  soundEnabled: boolean;
  activeChum: ActiveChumState | null;
  activePotions: Record<PotionId, number>; // expiry timestamp ms
  activeWeather: ActiveWeatherState | null;
  inventory: {
    chums: Record<ChumId, number>;
    baits: Record<BaitId, number>;
    chests: Record<ChestTier, number>;
    potions: Record<PotionId, number>;
  };
  gear: {
    equippedRod: RodTierId;
    equippedReel: ReelTierId;
    equippedLine: LineTierId;
    equippedCharm: CharmTierId;
    rods: Record<RodTierId, number>;
    reels: Record<ReelTierId, number>;
    lines: Record<LineTierId, number>;
    charms: Record<CharmTierId, number>;
  };
  livewell: LivewellState;
  starVault: StarFishCatch[]; // permanent top numbered star fish collection (max 60)
  codex: Record<string, CodexEntry>;
  trophyWall: CatchRecord[]; // max 8
  topRecords: CatchRecord[]; // max 50
  lastSavedAt: number;
}

export type FishingPhase =
  | 'idle'
  | 'charging'
  | 'casting'
  | 'waiting'
  | 'biting'
  | 'fighting'
  | 'caught';

export interface ActiveFishFight {
  species: FishSpecies;
  rarity: RarityId;
  grade: FishGrade;
  isShiny: boolean;
  crown: CrownGrade;
  weightKg: number;
  lengthCm: number;
  dropRatePct: number;
  maxStamina: number;
  stamina: number;
  tension: number;
  sweetMin: number;
  sweetMax: number;
  escapeProgress: number;
  breakProgress: number;
  fury: number;
  fishPullPhase: number;
  fishAggro: number;
  fishX: number;
  fishY: number;
  jumpTimer: number;
  perfectCast: boolean;
  perfectHook: boolean;
  furyBurstTimer: number;
  isTreasureChest?: ChestTier | null;
  starFish?: StarFishCatch | null;
}

export interface ChestReward {
  kind: 'gear_unlock' | 'gear_upgrade' | 'coins' | 'chum' | 'bait' | 'potion';
  title: string;
  subtitle: string;
  rarity: RarityId;
  accent: string;
}
