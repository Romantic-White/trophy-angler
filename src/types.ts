export type SeaId =
  | 'coral'
  | 'mangrove'
  | 'storm'
  | 'wreck'
  | 'abyss'
  | 'aurora'
  | 'celestial';

export type FishingStyle = 'float' | 'lure' | 'bottom';

export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

export type TidePhase = 'rising' | 'high' | 'falling' | 'spring';

export type DepthLayer = 'surface' | 'mid' | 'deep';

export type FishBehavior = 'agile' | 'sprinter' | 'diver' | 'jumper' | 'leviathan';

export type FishStance = 'steady' | 'sprint' | 'dive' | 'breach' | 'exhausted';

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

export type ChumId =
  | 'bran'
  | 'shrimp_paste'
  | 'goldfoil'
  | 'fluorescent'
  | 'blood_chum'
  | 'star_kelp';

export type BaitId =
  | 'krill'
  | 'sandworm'
  | 'spoon'
  | 'live_minnow'
  | 'glowworm'
  | 'squid_strip'
  | 'golden_bait'
  | 'celestial_lure';

export type PotionId =
  | 'luck_potion'
  | 'speed_potion'
  | 'giant_brew'
  | 'calm_tonic'
  | 'market_pass';

export type WeatherEventId =
  | 'storm_tide'
  | 'aurora_surge'
  | 'golden_tide'
  | 'fog_tide'
  | 'feeding_frenzy'
  | 'star_eclipse';

export type ChestTier = 'silver' | 'gold' | 'legendary';

export type RodTierId =
  | 'bamboo'
  | 'reed_iso'
  | 'carbon'
  | 'gilded'
  | 'wreck_troll'
  | 'magma'
  | 'astral'
  | 'celestial_rod';

export type RodSpriteKey =
  | 'bamboo'
  | 'mangrove_rod'
  | 'carbon'
  | 'gilded'
  | 'magma_rod'
  | 'abyssal'
  | 'celestial_rod';

export type ReelTierId =
  | 'wood_reel'
  | 'fine_reel'
  | 'alloy_reel'
  | 'wreck_winch'
  | 'turbo_reel'
  | 'titan_reel'
  | 'quantum_reel'
  | 'celestial_reel';

export type LineTierId =
  | 'nylon'
  | 'moss_pe'
  | 'braid'
  | 'fluoro'
  | 'steel_trace'
  | 'kevlar'
  | 'starthread'
  | 'celestial_line';

export type CharmTierId =
  | 'reed_float'
  | 'feather_float'
  | 'lume_float'
  | 'brass_compass'
  | 'lucky_bell'
  | 'black_pearl'
  | 'star_pendant'
  | 'abyss_heart';

export type BoatUpgradeId =
  | 'livewell_tank'
  | 'sonar_finder'
  | 'deck_lamp'
  | 'galley_ice';

export type NpcId = 'captain_ahai' | 'aunt_lin' | 'dr_zhou' | 'master_chen';

export type MasteryBranch = 'technique' | 'discovery' | 'commerce';

export type MasteryPerkId =
  | 'cast_precision'
  | 'counter_mastery'
  | 'drag_control'
  | 'sonar_eye'
  | 'treasure_hunter'
  | 'star_whisperer'
  | 'harbor_broker'
  | 'chum_craft'
  | 'long_voyage';

export type ContractGoalKind =
  | 'catch_any'
  | 'catch_sea'
  | 'catch_species'
  | 'catch_style'
  | 'catch_weight'
  | 'catch_grade'
  | 'catch_night'
  | 'catch_predator'
  | 'catch_deep'
  | 'perfect_counter';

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
  sealName: string;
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
  weightBoost?: number;
  tensionCalm?: number;
  marketBoost?: number;
  accent: string;
  shortTag: string;
  description: string;
}

export interface WeatherEventConfig {
  id: WeatherEventId;
  name: string;
  iconKey: string;
  accent: string;
  rarityMult: number;
  speedMult: number;
  starFishMult: number;
  valueMult: number;
  weightMult?: number;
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
  regionCode: string;
  bgAsset: string;
  unlockPower: number;
  unlockCoins: number;
  ambientTheme: 'sunny' | 'mangrove' | 'storm' | 'wreck' | 'abyss' | 'aurora' | 'celestial';
  waterTint: string;
  highlightColor: string;
  difficulty: number;
  rewardMult: number;
  depthRangeLabel: string;
  description: string;
  captainNote: string;
}

export interface FishArtSpec {
  silhouette:
    | 'snapper'
    | 'mahi'
    | 'trevally'
    | 'sailfish'
    | 'barracuda'
    | 'grouper'
    | 'tuna'
    | 'marlin'
    | 'lantern'
    | 'coelacanth'
    | 'oarfish'
    | 'shark'
    | 'salmon'
    | 'sturgeon'
    | 'narwhal'
    | 'whaleshark'
    | 'ray'
    | 'eel'
    | 'squid'
    | 'sunfish'
    | 'nautilus';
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
  activeTimes: TimeOfDay[];
  depthLayer: DepthLayer;
  fightBehavior: FishBehavior;
  minWeightKg: number;
  maxWeightKg: number;
  minLengthCm: number;
  maxLengthCm: number;
  basePrice: number;
  baseDropRate: number;
  fightPower: number;
  habitatNote: string;
  anglerTip: string;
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
  nightBonus?: number;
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
  counterBonus?: number;
  unlockCoins: number;
  upgradeCostBase: number;
  rodSpriteKey?: RodSpriteKey;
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

export interface BoatUpgradeConfig {
  id: BoatUpgradeId;
  name: string;
  subtitle: string;
  iconKey: string;
  maxLevel: number;
  baseCost: number;
  costMult: number;
  perLevelTag: string;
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

export interface HarborNpcConfig {
  id: NpcId;
  name: string;
  role: string;
  accent: string;
  greetings: Record<TimeOfDay, string>;
  seaTips: Partial<Record<SeaId, string>>;
}

export interface ContractTemplate {
  id: string;
  npcId: NpcId;
  title: string;
  description: string;
  minRank: number;
  requiredSea?: SeaId;
  goalKind: ContractGoalKind;
  targetParam?: string;
  targetCount: number;
  rewardCoins: number;
  rewardXp: number;
  rewardChest?: ChestTier;
  rewardBait?: { id: BaitId; amount: number };
}

export interface ActiveContract {
  id: string;
  templateId: string;
  npcId: NpcId;
  title: string;
  description: string;
  goalKind: ContractGoalKind;
  targetParam?: string;
  targetCount: number;
  progress: number;
  rewardCoins: number;
  rewardXp: number;
  rewardChest?: ChestTier;
  rewardBait?: { id: BaitId; amount: number };
  claimed: boolean;
}

export interface MarketTrend {
  id: string;
  headline: string;
  npcQuote: string;
  seaId?: SeaId;
  trait?: 'predator' | 'deep' | 'night' | 'giant' | 'shiny';
  speciesId?: string;
  priceMult: number;
  expiresAt: number;
}

export interface AnglerRankConfig {
  rank: number;
  title: string;
  xpRequired: number;
  perkSummary: string;
}

export interface MasteryPerkConfig {
  id: MasteryPerkId;
  branch: MasteryBranch;
  name: string;
  maxRank: number;
  valuePerRank: number;
  perRankDesc: string;
  description: string;
}

export interface AchievementConfig {
  id: string;
  title: string;
  badgeTitle: string;
  category: 'catch' | 'explore' | 'skill' | 'collection' | 'wealth';
  description: string;
  rewardCoins: number;
  rewardXp: number;
  rewardChest?: ChestTier;
}

export interface DriftBottleEntry {
  id: string;
  seaId: SeaId;
  title: string;
  author: string;
  dateLabel: string;
  body: string;
  bonusHint: string;
}

export interface TournamentConfig {
  id: string;
  name: string;
  seaId: SeaId;
  durationCasts: number;
  metric: 'total_weight' | 'heaviest_single' | 'total_value';
  entryFee: number;
  prizeGold: number;
  prizeSilver: number;
  prizeBronze: number;
  rewardChest: ChestTier;
  description: string;
  rivals: { name: string; title: string; baseScore: number; variance: number }[];
}

export interface ActiveTournamentState {
  configId: string;
  castsLeft: number;
  playerScore: number;
  bestFishName: string;
  rivalScores: { name: string; title: string; score: number }[];
  finished: boolean;
  placement?: number;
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
  timeOfDay?: TimeOfDay;
  isNewRecord?: boolean;
  isNewSpecies?: boolean;
  sold?: boolean;
  inLivewell?: boolean;
  inAquarium?: boolean;
  bossId?: SeaBossId | null;
  bossTitle?: string;
  starFish?: StarFishCatch | null;
}

export type AquariumThemeId = 'coral_reef' | 'wreck_grotto' | 'abyss_aurora';

export interface AquariumFishEntry {
  uid: string;
  fishId: string;
  grade: FishGrade;
  weightKg: number;
  lengthCm: number;
  crown: CrownGrade;
  isShiny: boolean;
  seaId: SeaId;
  starSerial?: string;
  addedAt: number;
}

export interface AquariumState {
  theme: AquariumThemeId;
  tankFish: AquariumFishEntry[]; // max 12
  lastCollectedAt: number;
  totalRevenueEarned: number;
}

export type GalleyDishCategory = 'grill' | 'stew' | 'sashimi' | 'feast';

export interface MealBuffSpec {
  casts: number;
  rarityMult?: number;
  weightMult?: number;
  biteSpeedMult?: number;
  tensionBonus?: number;
  counterBonus?: number;
  valueMult?: number;
  bossChanceMult?: number;
  summary: string;
}

export interface GalleyRecipeConfig {
  id: string;
  name: string;
  category: GalleyDishCategory;
  seaId: SeaId;
  minChefLevel: number;
  requiredFishIds: string[]; // empty means any fish from requiredAnyFromSea
  requiredAnyFromSea?: SeaId;
  requiredCount: number;
  servePriceMult: number;
  baseServeBonus: number;
  chefXp: number;
  mealBuff: MealBuffSpec;
  flavorText: string;
}

export interface ActiveMealBuffState {
  recipeId: string;
  name: string;
  remainingCasts: number;
  summary: string;
  rarityMult: number;
  weightMult: number;
  biteSpeedMult: number;
  tensionBonus: number;
  counterBonus: number;
  valueMult: number;
  bossChanceMult: number;
}

export interface GalleyState {
  chefXp: number;
  chefLevel: number;
  dishesServed: number;
  totalDinerCoins: number;
  activeMeal: ActiveMealBuffState | null;
}

export type SeaBossId =
  | 'boss_coral_koi'
  | 'boss_mangrove_saw'
  | 'boss_storm_marlin'
  | 'boss_wreck_grouper'
  | 'boss_abyss_shark'
  | 'boss_aurora_oarfish'
  | 'boss_celestial_leviathan';

export interface SeaBossConfig {
  id: SeaBossId;
  seaId: SeaId;
  speciesId: string;
  epithet: string;
  name: string;
  summonHint: string;
  preferredTimes: TimeOfDay[];
  preferredStyle?: FishingStyle;
  preferredChum?: ChumId;
  weightMult: number;
  staminaMult: number;
  rewardCoins: number;
  rewardXp: number;
  rewardEssence: number;
  relicName: string;
  relicDesc: string;
  relicEffect: {
    biteSpeed?: number;
    counterBonus?: number;
    valueBonus?: number;
    rarityBonus?: number;
    tensionBonus?: number;
    starBonus?: number;
    allPower?: number;
  };
  phase1Callout: string;
  phase2Callout: string;
  phase3Callout: string;
}

export interface BossRecord {
  defeatedCount: number;
  bestWeightKg: number;
  firstDefeatedAt: number;
}

export type GearSynergyId =
  | 'iso_precision'
  | 'storm_lure'
  | 'abyss_treasure'
  | 'star_night'
  | 'golden_merchant'
  | 'sovereign_hunter';

export interface GearSynergyConfig {
  id: GearSynergyId;
  name: string;
  tag: string;
  requirementDesc: string;
  effectDesc: string;
  accent: string;
}

export type TackleTuningId =
  | 'wind_cast'
  | 'silk_drag'
  | 'iron_hook'
  | 'brass_fortune'
  | 'star_resonance'
  | 'boss_breaker'
  | 'quick_strike'
  | 'deep_sense'
  | 'steady_hand'
  | 'giant_lure';

export interface TackleTuningConfig {
  id: TackleTuningId;
  name: string;
  rarity: 'rare' | 'epic' | 'legendary';
  effectDesc: string;
  accent: string;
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

export interface GameSettings {
  ambienceVolume: number; // 0..1
  sfxVolume: number; // 0..1
  reduceShake: boolean;
  reduceFlash: boolean;
  showSonar: boolean;
}

export interface CareerStats {
  perfectCasts: number;
  perfectHooks: number;
  perfectCounters: number;
  cleanFights: number;
  nightCatches: number;
  bottlesFound: number;
  contractsCompleted: number;
  tournamentsWon: number;
  heaviestCatchKg: number;
  frenzyCatches: number;
  dishesCooked: number;
  bossesDefeated: number;
  bestStreak: number;
  sonarPings: number;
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
  timeOfDay: TimeOfDay;
  tidePhase: TidePhase;
  seenIntro: boolean;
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
  boatUpgrades: Record<BoatUpgradeId, number>;
  anglerXp: number;
  anglerRank: number;
  masteryPerks: Record<MasteryPerkId, number>;
  essence: number;
  flowStreak: number;
  equippedTitleId: string | null;
  tackleTuning: TackleTuningId | null;
  galley: GalleyState;
  aquarium: AquariumState;
  bossRecords: Partial<Record<SeaBossId, BossRecord>>;
  activeContracts: ActiveContract[];
  marketTrends: MarketTrend[];
  unlockedAchievements: string[];
  claimedAchievements: string[];
  collectedBottles: string[];
  tournamentWins: Record<string, number>;
  activeTournament: ActiveTournamentState | null;
  stats: CareerStats;
  settings: GameSettings;
  livewell: LivewellState;
  starVault: StarFishCatch[]; // permanent top numbered star fish collection (max 60)
  codex: Record<string, CodexEntry>;
  trophyWall: CatchRecord[]; // max 12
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
  stance: FishStance;
  stanceTimer: number;
  counterWindow: number;
  counterPrompt: string;
  counterSuccessCount: number;
  zeroOverload: boolean;
  frenzyBonus: boolean;
  bossId?: SeaBossId | null;
  bossPhase?: 1 | 2 | 3;
  bossEpithet?: string;
  staggerTimer?: number;
  isTreasureChest?: ChestTier | null;
  starFish?: StarFishCatch | null;
}

export interface FrenzySpot {
  active: boolean;
  x: number;
  y: number;
  expiresAt: number;
  seaId: SeaId;
}

export interface FloatingBottle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  bobPhase: number;
  bottleId: string;
}

export interface SonarBlip {
  depth: number; // 0.15..0.9
  angle: number; // -1..1
  strength: 'small' | 'medium' | 'large' | 'rare';
  phase: number;
}

export interface ChestReward {
  kind: 'gear_unlock' | 'gear_upgrade' | 'coins' | 'chum' | 'bait' | 'potion';
  title: string;
  subtitle: string;
  rarity: RarityId;
  accent: string;
}
