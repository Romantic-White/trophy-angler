import {
  ACHIEVEMENT_MAP,
  ANGLER_RANKS,
  APP_VERSION,
  BAIT_MAP,
  BOAT_UPGRADE_MAP,
  CHARM_MAP,
  CHEST_MAP,
  CHUM_MAP,
  CONTRACT_TEMPLATES,
  CROWN_ORDER,
  DRIFT_BOTTLE_MAP,
  FISH_GRADES,
  FISH_MAP,
  FISHING_STYLE_META,
  HARBOR_NPCS,
  LINE_MAP,
  MARKET_TREND_TEMPLATES,
  MASTERY_PERK_MAP,
  POTION_MAP,
  RARITIES,
  REEL_MAP,
  ROD_MAP,
  SEA_MAP,
  TIDE_PHASE_META,
  TIME_OF_DAY_META,
  TOURNAMENT_MAP,
  WEATHER_MAP,
  type MarketTrendTemplate
} from '../data/gameData';
import {
  ActiveContract,
  ActiveMealBuffState,
  ActiveTournamentState,
  AquariumFishEntry,
  AquariumState,
  AquariumThemeId,
  BaitId,
  BoatUpgradeId,
  BossRecord,
  CareerStats,
  CatchRecord,
  CharmTierId,
  ChestTier,
  ChumId,
  CodexEntry,
  ContractGoalKind,
  ContractTemplate,
  CrownGrade,
  FishGrade,
  FishingStyle,
  GalleyState,
  GameSettings,
  LineTierId,
  LivewellStack,
  LivewellState,
  MarketTrend,
  MasteryPerkId,
  NpcId,
  PotionId,
  RarityId,
  ReelTierId,
  RodTierId,
  SaveState,
  SeaBossId,
  SeaId,
  StarFishCatch,
  TackleTuningId,
  TidePhase,
  TimeOfDay,
  WeatherEventId
} from '../types';

const STORAGE_KEY = 'trophy_angler_save_v1';
export const CODE_PREFIX = 'ANGLER1:';
export const CODE_V2_PREFIX = 'ANGLER2:';
const V2_CHECKSUM_SALT = 'trophy-angler:v2:';

const TROPHY_WALL_MAX = 12;
const TOP_RECORDS_MAX = 50;
const STAR_VAULT_MAX = 60;
const AQUARIUM_TANK_MAX = 12;
const STARTER_ESSENCE = 20;
const MAX_ACTIVE_CONTRACTS = 12;
const MAX_MARKET_TRENDS = 10;
const MAX_ANGLER_RANK = ANGLER_RANKS[ANGLER_RANKS.length - 1]?.rank ?? 15;

const DEFAULT_SETTINGS: Readonly<GameSettings> = {
  ambienceVolume: 0.6,
  sfxVolume: 0.8,
  reduceShake: false,
  reduceFlash: false,
  showSonar: true
};

const VALID_CROWNS = new Set<CrownGrade>(CROWN_ORDER);

const VALID_AQUARIUM_THEMES = new Set<AquariumThemeId>([
  'coral_reef',
  'wreck_grotto',
  'abyss_aurora'
]);

const VALID_SEA_BOSS_IDS = new Set<SeaBossId>([
  'boss_coral_koi',
  'boss_mangrove_saw',
  'boss_storm_marlin',
  'boss_wreck_grouper',
  'boss_abyss_shark',
  'boss_aurora_oarfish',
  'boss_celestial_leviathan'
]);

const VALID_TACKLE_TUNINGS = new Set<TackleTuningId>([
  'wind_cast',
  'silk_drag',
  'iron_hook',
  'brass_fortune',
  'star_resonance',
  'boss_breaker',
  'quick_strike',
  'deep_sense',
  'steady_hand',
  'giant_lure'
]);

const VALID_CONTRACT_GOALS = new Set<ContractGoalKind>([
  'catch_any',
  'catch_sea',
  'catch_species',
  'catch_style',
  'catch_weight',
  'catch_grade',
  'catch_night',
  'catch_predator',
  'catch_deep',
  'perfect_counter'
]);

const VALID_MARKET_TRAITS = new Set<NonNullable<MarketTrend['trait']>>([
  'predator',
  'deep',
  'night',
  'giant',
  'shiny'
]);

const CONTRACT_TEMPLATE_MAP: Record<string, ContractTemplate> = Object.fromEntries(
  CONTRACT_TEMPLATES.map((t) => [t.id, t])
);

const MARKET_TREND_TEMPLATE_MAP: Record<string, MarketTrendTemplate> = Object.fromEntries(
  MARKET_TREND_TEMPLATES.map((t) => [t.id, t])
);

export function createEmptyLivewell(): LivewellState {
  return {
    startedAt: Date.now(),
    totalCaught: 0,
    totalValue: 0,
    stacks: {},
    starFishes: [],
    chestDrops: {
      silver: 0,
      gold: 0,
      legendary: 0
    }
  };
}

export function createEmptyGalley(): GalleyState {
  return {
    chefXp: 0,
    chefLevel: 1,
    dishesServed: 0,
    totalDinerCoins: 0,
    activeMeal: null
  };
}

export function createEmptyAquarium(): AquariumState {
  return {
    theme: 'coral_reef',
    tankFish: [],
    lastCollectedAt: Date.now(),
    totalRevenueEarned: 0
  };
}

export function createInitialSave(): SaveState {
  return {
    version: APP_VERSION,
    coins: 360,
    totalCoinsEarned: 360,
    totalCatches: 0,
    pityGauge: 0,
    pity: {
      chest: 0,
      ssr: 0,
      urStar: 0
    },
    currentSea: 'coral',
    unlockedSeas: ['coral'],
    currentStyle: 'float',
    currentBait: 'krill',
    autoFishing: false,
    autoPauseOnEpic: true,
    soundEnabled: true,
    timeOfDay: 'day',
    tidePhase: 'rising',
    seenIntro: false,
    activeChum: null,
    activePotions: {
      luck_potion: 0,
      speed_potion: 0,
      giant_brew: 0,
      calm_tonic: 0,
      market_pass: 0
    },
    activeWeather: null,
    inventory: {
      chums: {
        bran: 2,
        shrimp_paste: 1,
        goldfoil: 1,
        fluorescent: 0,
        blood_chum: 0,
        star_kelp: 0
      },
      baits: {
        krill: 999,
        sandworm: 6,
        spoon: 6,
        live_minnow: 2,
        glowworm: 3,
        squid_strip: 0,
        golden_bait: 1,
        celestial_lure: 0
      },
      chests: {
        silver: 1,
        gold: 0,
        legendary: 0
      },
      potions: {
        luck_potion: 1,
        speed_potion: 1,
        giant_brew: 0,
        calm_tonic: 0,
        market_pass: 0
      }
    },
    gear: {
      equippedRod: 'bamboo',
      equippedReel: 'wood_reel',
      equippedLine: 'nylon',
      equippedCharm: 'reed_float',
      rods: {
        bamboo: 1,
        reed_iso: 0,
        carbon: 0,
        gilded: 0,
        wreck_troll: 0,
        magma: 0,
        astral: 0,
        celestial_rod: 0
      },
      reels: {
        wood_reel: 1,
        fine_reel: 0,
        alloy_reel: 0,
        wreck_winch: 0,
        turbo_reel: 0,
        titan_reel: 0,
        quantum_reel: 0,
        celestial_reel: 0
      },
      lines: {
        nylon: 1,
        moss_pe: 0,
        braid: 0,
        fluoro: 0,
        steel_trace: 0,
        kevlar: 0,
        starthread: 0,
        celestial_line: 0
      },
      charms: {
        reed_float: 1,
        feather_float: 0,
        lume_float: 0,
        brass_compass: 0,
        lucky_bell: 0,
        black_pearl: 0,
        star_pendant: 0,
        abyss_heart: 0
      }
    },
    boatUpgrades: {
      livewell_tank: 0,
      sonar_finder: 0,
      deck_lamp: 0,
      galley_ice: 0
    },
    anglerXp: 0,
    anglerRank: 1,
    masteryPerks: {
      cast_precision: 0,
      counter_mastery: 0,
      drag_control: 0,
      sonar_eye: 0,
      treasure_hunter: 0,
      star_whisperer: 0,
      harbor_broker: 0,
      chum_craft: 0,
      long_voyage: 0
    },
    essence: STARTER_ESSENCE,
    flowStreak: 0,
    equippedTitleId: null,
    tackleTuning: null,
    galley: createEmptyGalley(),
    aquarium: createEmptyAquarium(),
    bossRecords: {},
    activeContracts: [],
    marketTrends: [],
    unlockedAchievements: [],
    claimedAchievements: [],
    collectedBottles: [],
    tournamentWins: {},
    activeTournament: null,
    stats: {
      perfectCasts: 0,
      perfectHooks: 0,
      perfectCounters: 0,
      cleanFights: 0,
      nightCatches: 0,
      bottlesFound: 0,
      contractsCompleted: 0,
      tournamentsWon: 0,
      heaviestCatchKg: 0,
      frenzyCatches: 0,
      dishesCooked: 0,
      bossesDefeated: 0,
      bestStreak: 0,
      sonarPings: 0
    },
    settings: { ...DEFAULT_SETTINGS },
    livewell: createEmptyLivewell(),
    starVault: [],
    codex: {},
    trophyWall: [],
    topRecords: [],
    lastSavedAt: Date.now()
  };
}

export function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  const chunkSize = 0x4000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    let chunkStr = '';
    for (let j = 0; j < slice.length; j++) {
      chunkStr += String.fromCharCode(slice[j]);
    }
    parts.push(chunkStr);
  }
  return btoa(parts.join(''))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const clean = b64url.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9\-_]+={0,2}$/.test(clean)) {
    throw new Error('Invalid Base64URL characters');
  }
  let base64 = clean.replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4;
  if (pad === 1) {
    throw new Error('Invalid Base64URL length');
  }
  if (pad > 0) {
    base64 += '='.repeat(4 - pad);
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function supportsDeflateRaw(): boolean {
  return (
    typeof CompressionStream === 'function' &&
    typeof DecompressionStream === 'function'
  );
}

async function compressDeflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const cs = new CompressionStream('deflate-raw');
  const writer = cs.writable.getWriter();
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const writePromise = writer.write(copy).then(() => writer.close());
  const reader = cs.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  await writePromise;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

async function decompressDeflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const writePromise = writer
    .write(copy)
    .then(() => writer.close())
    .catch(() => undefined);
  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  await writePromise;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function normalizeNonNegInt(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : fallback;
}

function normalizeNonNegFloat(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : fallback;
}

function normalizePositiveFloat(v: unknown, fallback = 1): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : fallback;
}

function createZeroMap<K extends string>(validMap: Record<K, unknown>): Record<K, number> {
  const out = {} as Record<K, number>;
  for (const k of Object.keys(validMap) as K[]) {
    out[k] = 0;
  }
  return out;
}

function mergeIntMap<K extends string>(
  baseMap: Record<K, number>,
  rawMap: unknown,
  getMax?: (key: K) => number
): Record<K, number> {
  const out = { ...baseMap };
  if (!isPlainObject(rawMap)) return out;
  for (const k of Object.keys(out) as K[]) {
    const v = rawMap[k];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      const floored = Math.floor(v);
      out[k] = getMax ? Math.min(getMax(k), floored) : floored;
    }
  }
  return out;
}

function filterValidUniqueIds<K extends string>(
  raw: unknown,
  validMap: Record<K, unknown>
): K[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<K>();
  const out: K[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item in validMap && !seen.has(item as K)) {
      seen.add(item as K);
      out.push(item as K);
    }
  }
  return out;
}

function omitZeroMap<T extends Record<string, number>>(
  map: T,
  skipKey?: string,
  skipValue?: number
): Record<string, number> | undefined {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(map)) {
    if (skipKey !== undefined && k === skipKey && v === skipValue) continue;
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[k] = v;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function normalizeStarFish(raw: unknown): StarFishCatch | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.serial !== 'string' || !raw.serial) return null;
  if (typeof raw.baseFishId !== 'string' || !(raw.baseFishId in FISH_MAP)) return null;
  const species = FISH_MAP[raw.baseFishId];
  const seaId: SeaId =
    typeof raw.seaId === 'string' && raw.seaId in SEA_MAP
      ? (raw.seaId as SeaId)
      : species.seaId;
  return {
    serial: raw.serial,
    name: typeof raw.name === 'string' && raw.name ? raw.name : species.name,
    baseFishId: raw.baseFishId,
    score:
      typeof raw.score === 'number' && Number.isFinite(raw.score)
        ? Math.max(0, Math.min(12, Math.floor(raw.score)))
        : 0,
    weightKg:
      typeof raw.weightKg === 'number' && Number.isFinite(raw.weightKg) && raw.weightKg > 0
        ? raw.weightKg
        : species.minWeightKg,
    lengthCm:
      typeof raw.lengthCm === 'number' && Number.isFinite(raw.lengthCm) && raw.lengthCm > 0
        ? raw.lengthCm
        : species.minLengthCm,
    valueCoins: normalizeNonNegInt(raw.valueCoins, 0),
    seaId,
    caughtAt: typeof raw.caughtAt === 'number' && Number.isFinite(raw.caughtAt) ? raw.caughtAt : 0
  };
}

function normalizeCatchRecord(raw: unknown): CatchRecord | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.fishId !== 'string' || !(raw.fishId in FISH_MAP)) return null;
  const species = FISH_MAP[raw.fishId];

  const seaId: SeaId =
    typeof raw.seaId === 'string' && raw.seaId in SEA_MAP
      ? (raw.seaId as SeaId)
      : species.seaId;
  const rarity: RarityId =
    typeof raw.rarity === 'string' && raw.rarity in RARITIES
      ? (raw.rarity as RarityId)
      : species.baseRarity;
  const grade: FishGrade =
    typeof raw.grade === 'string' && raw.grade in FISH_GRADES
      ? (raw.grade as FishGrade)
      : 'R';
  const crown: CrownGrade =
    typeof raw.crown === 'string' && VALID_CROWNS.has(raw.crown as CrownGrade)
      ? (raw.crown as CrownGrade)
      : 'C';
  const style: FishingStyle =
    typeof raw.style === 'string' && raw.style in FISHING_STYLE_META
      ? (raw.style as FishingStyle)
      : 'float';
  const caughtAt =
    typeof raw.caughtAt === 'number' && Number.isFinite(raw.caughtAt) ? raw.caughtAt : 0;

  const out: CatchRecord = {
    uid: typeof raw.uid === 'string' && raw.uid ? raw.uid : `${raw.fishId}_${caughtAt}`,
    fishId: raw.fishId,
    seaId,
    rarity,
    grade,
    weightKg:
      typeof raw.weightKg === 'number' && Number.isFinite(raw.weightKg) && raw.weightKg > 0
        ? raw.weightKg
        : species.minWeightKg,
    lengthCm:
      typeof raw.lengthCm === 'number' && Number.isFinite(raw.lengthCm) && raw.lengthCm > 0
        ? raw.lengthCm
        : species.minLengthCm,
    crown,
    isShiny: Boolean(raw.isShiny),
    valueCoins: normalizeNonNegInt(raw.valueCoins, 0),
    dropRatePct: normalizeNonNegFloat(raw.dropRatePct, 0),
    style,
    caughtAt
  };

  if (typeof raw.timeOfDay === 'string' && raw.timeOfDay in TIME_OF_DAY_META) {
    out.timeOfDay = raw.timeOfDay as TimeOfDay;
  }
  if (raw.isNewRecord) out.isNewRecord = true;
  if (raw.isNewSpecies) out.isNewSpecies = true;
  if (raw.sold) out.sold = true;
  if (raw.inLivewell) out.inLivewell = true;
  if (raw.inAquarium) out.inAquarium = true;
  if (typeof raw.bossId === 'string' && VALID_SEA_BOSS_IDS.has(raw.bossId as SeaBossId)) {
    out.bossId = raw.bossId as SeaBossId;
  }
  if (typeof raw.bossTitle === 'string' && raw.bossTitle.length > 0) {
    out.bossTitle = raw.bossTitle;
  }
  if (raw.starFish) {
    const sf = normalizeStarFish(raw.starFish);
    if (sf) out.starFish = sf;
  }
  return out;
}

function normalizeAquariumFishEntry(raw: unknown): AquariumFishEntry | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.fishId !== 'string' || !(raw.fishId in FISH_MAP)) return null;
  const species = FISH_MAP[raw.fishId];

  const seaId: SeaId =
    typeof raw.seaId === 'string' && raw.seaId in SEA_MAP
      ? (raw.seaId as SeaId)
      : species.seaId;
  const grade: FishGrade =
    typeof raw.grade === 'string' && raw.grade in FISH_GRADES
      ? (raw.grade as FishGrade)
      : 'R';
  const crown: CrownGrade =
    typeof raw.crown === 'string' && VALID_CROWNS.has(raw.crown as CrownGrade)
      ? (raw.crown as CrownGrade)
      : 'C';
  const addedAt =
    typeof raw.addedAt === 'number' && Number.isFinite(raw.addedAt) && raw.addedAt >= 0
      ? raw.addedAt
      : 0;

  const out: AquariumFishEntry = {
    uid: typeof raw.uid === 'string' && raw.uid ? raw.uid : `${raw.fishId}_${addedAt}`,
    fishId: raw.fishId,
    grade,
    weightKg:
      typeof raw.weightKg === 'number' && Number.isFinite(raw.weightKg) && raw.weightKg > 0
        ? raw.weightKg
        : species.minWeightKg,
    lengthCm:
      typeof raw.lengthCm === 'number' && Number.isFinite(raw.lengthCm) && raw.lengthCm > 0
        ? raw.lengthCm
        : species.minLengthCm,
    crown,
    isShiny: Boolean(raw.isShiny),
    seaId,
    addedAt
  };

  if (typeof raw.starSerial === 'string' && raw.starSerial.length > 0) {
    out.starSerial = raw.starSerial;
  }
  return out;
}

function normalizeActiveMeal(raw: unknown): ActiveMealBuffState | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.recipeId !== 'string' || !raw.recipeId) return null;
  if (typeof raw.name !== 'string' || !raw.name) return null;
  const remainingCasts = normalizeNonNegInt(raw.remainingCasts, 0);
  if (remainingCasts <= 0) return null;

  return {
    recipeId: raw.recipeId,
    name: raw.name,
    remainingCasts,
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    rarityMult: normalizePositiveFloat(raw.rarityMult, 1),
    weightMult: normalizePositiveFloat(raw.weightMult, 1),
    biteSpeedMult: normalizePositiveFloat(raw.biteSpeedMult, 1),
    tensionBonus: normalizeNonNegFloat(raw.tensionBonus, 0),
    counterBonus: normalizeNonNegFloat(raw.counterBonus, 0),
    valueMult: normalizePositiveFloat(raw.valueMult, 1),
    bossChanceMult: normalizePositiveFloat(raw.bossChanceMult, 1)
  };
}

function normalizeContract(raw: unknown): ActiveContract | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id) return null;
  if (typeof raw.templateId !== 'string' || !raw.templateId) return null;
  if (typeof raw.npcId !== 'string' || !(raw.npcId in HARBOR_NPCS)) return null;
  if (typeof raw.title !== 'string' || typeof raw.description !== 'string') return null;
  if (typeof raw.goalKind !== 'string' || !VALID_CONTRACT_GOALS.has(raw.goalKind as ContractGoalKind)) {
    return null;
  }

  const goalKind = raw.goalKind as ContractGoalKind;
  let targetParam: string | undefined;
  if (typeof raw.targetParam === 'string' && raw.targetParam.length > 0) {
    targetParam = raw.targetParam;
  }
  if (goalKind === 'catch_sea' && (!targetParam || !(targetParam in SEA_MAP))) return null;
  if (goalKind === 'catch_species' && (!targetParam || !(targetParam in FISH_MAP))) return null;
  if (goalKind === 'catch_style' && (!targetParam || !(targetParam in FISHING_STYLE_META))) return null;
  if (goalKind === 'catch_grade' && (!targetParam || !(targetParam in FISH_GRADES))) return null;

  const targetCount = Math.max(1, normalizeNonNegInt(raw.targetCount, 1));
  const out: ActiveContract = {
    id: raw.id,
    templateId: raw.templateId,
    npcId: raw.npcId as NpcId,
    title: raw.title,
    description: raw.description,
    goalKind,
    targetCount,
    progress: normalizeNonNegFloat(raw.progress, 0),
    rewardCoins: normalizeNonNegInt(raw.rewardCoins, 0),
    rewardXp: normalizeNonNegInt(raw.rewardXp, 0),
    claimed: Boolean(raw.claimed)
  };
  if (targetParam !== undefined) out.targetParam = targetParam;
  if (typeof raw.rewardChest === 'string' && raw.rewardChest in CHEST_MAP) {
    out.rewardChest = raw.rewardChest as ChestTier;
  }
  if (isPlainObject(raw.rewardBait)) {
    const rbId = raw.rewardBait.id;
    const rbAmt = raw.rewardBait.amount;
    if (
      typeof rbId === 'string' &&
      rbId in BAIT_MAP &&
      typeof rbAmt === 'number' &&
      Number.isFinite(rbAmt) &&
      rbAmt > 0
    ) {
      out.rewardBait = { id: rbId as BaitId, amount: Math.max(1, Math.floor(rbAmt)) };
    }
  }
  return out;
}

function normalizeMarketTrend(raw: unknown): MarketTrend | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id) return null;
  if (typeof raw.headline !== 'string' || typeof raw.npcQuote !== 'string') return null;
  if (typeof raw.priceMult !== 'number' || !Number.isFinite(raw.priceMult) || raw.priceMult <= 0) {
    return null;
  }
  if (typeof raw.expiresAt !== 'number' || !Number.isFinite(raw.expiresAt)) {
    return null;
  }

  const out: MarketTrend = {
    id: raw.id,
    headline: raw.headline,
    npcQuote: raw.npcQuote,
    priceMult: raw.priceMult,
    expiresAt: raw.expiresAt
  };
  if (raw.seaId !== undefined) {
    if (typeof raw.seaId !== 'string' || !(raw.seaId in SEA_MAP)) return null;
    out.seaId = raw.seaId as SeaId;
  }
  if (raw.trait !== undefined) {
    if (
      typeof raw.trait !== 'string' ||
      !VALID_MARKET_TRAITS.has(raw.trait as NonNullable<MarketTrend['trait']>)
    ) {
      return null;
    }
    out.trait = raw.trait as NonNullable<MarketTrend['trait']>;
  }
  if (raw.speciesId !== undefined) {
    if (typeof raw.speciesId !== 'string' || !(raw.speciesId in FISH_MAP)) return null;
    out.speciesId = raw.speciesId;
  }
  return out;
}

function normalizeActiveTournament(raw: unknown): ActiveTournamentState | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.configId !== 'string' || !(raw.configId in TOURNAMENT_MAP)) return null;
  const rivalScores: ActiveTournamentState['rivalScores'] = Array.isArray(raw.rivalScores)
    ? raw.rivalScores
        .filter(isPlainObject)
        .map((r) => ({
          name: typeof r.name === 'string' ? r.name : '',
          title: typeof r.title === 'string' ? r.title : '',
          score: normalizeNonNegFloat(r.score, 0)
        }))
        .filter((r) => r.name.length > 0)
    : [];

  const out: ActiveTournamentState = {
    configId: raw.configId,
    castsLeft: normalizeNonNegInt(raw.castsLeft, 0),
    playerScore: normalizeNonNegFloat(raw.playerScore, 0),
    bestFishName: typeof raw.bestFishName === 'string' ? raw.bestFishName : '',
    rivalScores,
    finished: Boolean(raw.finished)
  };
  if (typeof raw.placement === 'number' && Number.isFinite(raw.placement) && raw.placement >= 1) {
    out.placement = Math.floor(raw.placement);
  }
  return out;
}

interface SlimCatchRecord {
  u: string;
  f: string;
  s: SeaId;
  r: CatchRecord['rarity'];
  g: FishGrade;
  w: number;
  l: number;
  cr: CatchRecord['crown'];
  v: number;
  dr: number;
  st: CatchRecord['style'];
  t: number;
  tod?: TimeOfDay;
  sh?: 1;
  nr?: 1;
  ns?: 1;
  sd?: 1;
  lw?: 1;
  ia?: 1;
  bi?: SeaBossId;
  bt?: string;
  sf?: StarFishCatch;
}

function slimCatchRecord(r: CatchRecord): SlimCatchRecord {
  const out: SlimCatchRecord = {
    u: r.uid,
    f: r.fishId,
    s: r.seaId,
    r: r.rarity,
    g: r.grade,
    w: r.weightKg,
    l: r.lengthCm,
    cr: r.crown,
    v: r.valueCoins,
    dr: r.dropRatePct,
    st: r.style,
    t: r.caughtAt
  };
  if (r.timeOfDay) out.tod = r.timeOfDay;
  if (r.isShiny) out.sh = 1;
  if (r.isNewRecord) out.nr = 1;
  if (r.isNewSpecies) out.ns = 1;
  if (r.sold) out.sd = 1;
  if (r.inLivewell) out.lw = 1;
  if (r.inAquarium) out.ia = 1;
  if (r.bossId) out.bi = r.bossId;
  if (r.bossTitle) out.bt = r.bossTitle;
  if (r.starFish) out.sf = r.starFish;
  return out;
}

function expandCatchRecord(raw: unknown): CatchRecord | null {
  if (!isPlainObject(raw)) return null;
  const r = raw as Partial<SlimCatchRecord>;
  if (typeof r.u !== 'string' || typeof r.f !== 'string') return null;
  const rec: CatchRecord = {
    uid: r.u,
    fishId: r.f,
    seaId: (r.s ?? 'coral') as SeaId,
    rarity: (r.r ?? 'common') as CatchRecord['rarity'],
    grade: (r.g ?? 'R') as FishGrade,
    weightKg: Number(r.w ?? 1),
    lengthCm: Number(r.l ?? 10),
    crown: (r.cr ?? 'C') as CatchRecord['crown'],
    isShiny: r.sh === 1,
    valueCoins: Number(r.v ?? 0),
    dropRatePct: Number(r.dr ?? 0),
    style: (r.st ?? 'float') as CatchRecord['style'],
    caughtAt: Number(r.t ?? 0)
  };
  if (r.tod && r.tod in TIME_OF_DAY_META) rec.timeOfDay = r.tod;
  if (r.nr === 1) rec.isNewRecord = true;
  if (r.ns === 1) rec.isNewSpecies = true;
  if (r.sd === 1) rec.sold = true;
  if (r.lw === 1) rec.inLivewell = true;
  if (r.ia === 1) rec.inAquarium = true;
  if (typeof r.bi === 'string' && VALID_SEA_BOSS_IDS.has(r.bi as SeaBossId)) {
    rec.bossId = r.bi as SeaBossId;
  }
  if (typeof r.bt === 'string' && r.bt.length > 0) {
    rec.bossTitle = r.bt;
  }
  if (r.sf) rec.starFish = r.sf;
  return rec;
}

interface SlimContract {
  i: string;
  tid: string;
  p?: number;
  cl?: 1;
  n?: NpcId;
  tt?: string;
  ds?: string;
  gk?: ContractGoalKind;
  tp?: string;
  tc?: number;
  rc?: number;
  rx?: number;
  rch?: ChestTier;
  rb?: [BaitId, number];
}

function matchesContractTemplate(c: ActiveContract, tpl: ContractTemplate): boolean {
  if (
    c.npcId !== tpl.npcId ||
    c.title !== tpl.title ||
    c.description !== tpl.description ||
    c.goalKind !== tpl.goalKind ||
    c.targetParam !== tpl.targetParam ||
    c.targetCount !== tpl.targetCount ||
    c.rewardCoins !== tpl.rewardCoins ||
    c.rewardXp !== tpl.rewardXp ||
    c.rewardChest !== tpl.rewardChest
  ) {
    return false;
  }
  const cb = c.rewardBait;
  const tb = tpl.rewardBait;
  if (!cb && !tb) return true;
  if (!cb || !tb) return false;
  return cb.id === tb.id && cb.amount === tb.amount;
}

function slimContract(c: ActiveContract): SlimContract {
  const tpl = CONTRACT_TEMPLATE_MAP[c.templateId];
  if (tpl && matchesContractTemplate(c, tpl)) {
    const sc: SlimContract = { i: c.id, tid: c.templateId };
    if (c.progress > 0) sc.p = c.progress;
    if (c.claimed) sc.cl = 1;
    return sc;
  }
  const sc: SlimContract = {
    i: c.id,
    tid: c.templateId,
    n: c.npcId,
    tt: c.title,
    ds: c.description,
    gk: c.goalKind,
    tc: c.targetCount,
    rc: c.rewardCoins,
    rx: c.rewardXp
  };
  if (c.targetParam !== undefined) sc.tp = c.targetParam;
  if (c.progress > 0) sc.p = c.progress;
  if (c.rewardChest !== undefined) sc.rch = c.rewardChest;
  if (c.rewardBait) sc.rb = [c.rewardBait.id, c.rewardBait.amount];
  if (c.claimed) sc.cl = 1;
  return sc;
}

function expandContract(raw: unknown): ActiveContract | null {
  if (!isPlainObject(raw)) return null;
  const sc = raw as Partial<SlimContract>;
  if (typeof sc.i !== 'string' || typeof sc.tid !== 'string') return null;
  if (sc.n === undefined) {
    const tpl = CONTRACT_TEMPLATE_MAP[sc.tid];
    if (!tpl) return null;
    const out: ActiveContract = {
      id: sc.i,
      templateId: tpl.id,
      npcId: tpl.npcId,
      title: tpl.title,
      description: tpl.description,
      goalKind: tpl.goalKind,
      targetCount: tpl.targetCount,
      progress: sc.p ?? 0,
      rewardCoins: tpl.rewardCoins,
      rewardXp: tpl.rewardXp,
      claimed: sc.cl === 1
    };
    if (tpl.targetParam !== undefined) out.targetParam = tpl.targetParam;
    if (tpl.rewardChest !== undefined) out.rewardChest = tpl.rewardChest;
    if (tpl.rewardBait) out.rewardBait = { ...tpl.rewardBait };
    return out;
  }
  const out: ActiveContract = {
    id: sc.i,
    templateId: sc.tid,
    npcId: sc.n,
    title: sc.tt ?? '',
    description: sc.ds ?? '',
    goalKind: sc.gk ?? 'catch_any',
    targetCount: sc.tc ?? 1,
    progress: sc.p ?? 0,
    rewardCoins: sc.rc ?? 0,
    rewardXp: sc.rx ?? 0,
    claimed: sc.cl === 1
  };
  if (sc.tp !== undefined) out.targetParam = sc.tp;
  if (sc.rch !== undefined) out.rewardChest = sc.rch;
  if (Array.isArray(sc.rb) && sc.rb.length >= 2) {
    out.rewardBait = { id: sc.rb[0], amount: sc.rb[1] };
  }
  return out;
}

interface SlimMarketTrend {
  i: string;
  e: number;
  h?: string;
  q?: string;
  s?: SeaId;
  tr?: MarketTrend['trait'];
  sp?: string;
  pm?: number;
}

function matchesMarketTrendTemplate(m: MarketTrend, tpl: MarketTrendTemplate): boolean {
  return (
    m.headline === tpl.headline &&
    m.npcQuote === tpl.npcQuote &&
    m.seaId === tpl.seaId &&
    m.trait === tpl.trait &&
    m.speciesId === tpl.speciesId &&
    m.priceMult === tpl.priceMult
  );
}

function slimMarketTrend(m: MarketTrend): SlimMarketTrend {
  const tpl = MARKET_TREND_TEMPLATE_MAP[m.id];
  if (tpl && matchesMarketTrendTemplate(m, tpl)) {
    return { i: m.id, e: m.expiresAt };
  }
  const sm: SlimMarketTrend = {
    i: m.id,
    e: m.expiresAt,
    h: m.headline,
    q: m.npcQuote,
    pm: m.priceMult
  };
  if (m.seaId !== undefined) sm.s = m.seaId;
  if (m.trait !== undefined) sm.tr = m.trait;
  if (m.speciesId !== undefined) sm.sp = m.speciesId;
  return sm;
}

function expandMarketTrend(raw: unknown): MarketTrend | null {
  if (!isPlainObject(raw)) return null;
  const sm = raw as Partial<SlimMarketTrend>;
  if (typeof sm.i !== 'string' || typeof sm.e !== 'number') return null;
  if (sm.h === undefined) {
    const tpl = MARKET_TREND_TEMPLATE_MAP[sm.i];
    if (!tpl) return null;
    return { ...tpl, expiresAt: sm.e };
  }
  const out: MarketTrend = {
    id: sm.i,
    headline: sm.h,
    npcQuote: sm.q ?? '',
    priceMult: sm.pm ?? 1,
    expiresAt: sm.e
  };
  if (sm.s !== undefined) out.seaId = sm.s;
  if (sm.tr !== undefined) out.trait = sm.tr;
  if (sm.sp !== undefined) out.speciesId = sm.sp;
  return out;
}

interface SlimActiveTournament {
  id: string;
  cl: number;
  ps: number;
  bf?: string;
  rs: [string, string, number][];
  fn?: 1;
  pl?: number;
}

interface SlimSettings {
  av?: number;
  sv?: number;
  rs?: 1;
  rf?: 1;
  ss?: 0;
}

interface SlimLivewellStack {
  f: string;
  g: FishGrade;
  c: number;
  ra?: number;
  up: number;
  tv: number;
  bw: number;
  sh?: number;
}

interface SlimLivewell {
  sa: number;
  tc: number;
  tv: number;
  st?: Record<string, SlimLivewellStack>;
  sf?: StarFishCatch[];
  cd?: Record<string, number>;
}

interface SlimCodexEntry {
  c: number;
  sh?: number;
  w: number;
  l: number;
  cr: CodexEntry['bestCrown'];
  t: number;
}

interface SlimActiveMealBuff {
  id: string;
  nm: string;
  rc: number;
  sm?: string;
  rm?: number;
  wm?: number;
  bs?: number;
  tb?: number;
  cb?: number;
  vm?: number;
  bm?: number;
}

interface SlimGalley {
  xp?: number;
  lv?: number;
  ds?: number;
  dc?: number;
  am?: SlimActiveMealBuff;
}

interface SlimAquariumFish {
  u: string;
  f: string;
  g: FishGrade;
  w: number;
  l: number;
  cr: CrownGrade;
  s: SeaId;
  t: number;
  sh?: 1;
  ss?: string;
}

interface SlimAquarium {
  th?: AquariumThemeId;
  tf?: SlimAquariumFish[];
  lc?: number;
  tr?: number;
}

interface SlimBossRecord {
  c: number;
  w: number;
  t: number;
}

function slimAquariumFish(af: AquariumFishEntry): SlimAquariumFish {
  const out: SlimAquariumFish = {
    u: af.uid,
    f: af.fishId,
    g: af.grade,
    w: af.weightKg,
    l: af.lengthCm,
    cr: af.crown,
    s: af.seaId,
    t: af.addedAt
  };
  if (af.isShiny) out.sh = 1;
  if (af.starSerial) out.ss = af.starSerial;
  return out;
}

function expandAquariumFish(raw: unknown): Record<string, unknown> | null {
  if (!isPlainObject(raw)) return null;
  const af = raw as Partial<SlimAquariumFish>;
  if (typeof af.f !== 'string') return null;
  const out: Record<string, unknown> = {
    uid: af.u,
    fishId: af.f,
    grade: af.g,
    weightKg: af.w,
    lengthCm: af.l,
    crown: af.cr,
    isShiny: af.sh === 1,
    seaId: af.s,
    addedAt: af.t
  };
  if (typeof af.ss === 'string' && af.ss.length > 0) {
    out.starSerial = af.ss;
  }
  return out;
}

interface SlimAnglerV2 {
  v: 2;
  c: number;
  tce?: number;
  tc?: number;
  pg?: number;
  pt?: Record<string, number>;
  sea?: SeaId;
  us?: SeaId[];
  sty?: SaveState['currentStyle'];
  bt?: BaitId;
  af?: 1;
  ape?: 0;
  snd?: 0;
  tod?: TimeOfDay;
  tp?: TidePhase;
  si?: 1;
  ac?: SaveState['activeChum'];
  ap?: Record<string, number>;
  aw?: SaveState['activeWeather'];
  inv?: {
    ch?: Record<string, number>;
    bt?: Record<string, number>;
    cs?: Record<string, number>;
    pt?: Record<string, number>;
  };
  g?: {
    er?: RodTierId;
    el?: ReelTierId;
    en?: LineTierId;
    ec?: CharmTierId;
    r?: Record<string, number>;
    re?: Record<string, number>;
    l?: Record<string, number>;
    c?: Record<string, number>;
  };
  bu?: Record<string, number>;
  xp?: number;
  rk?: number;
  mp?: Record<string, number>;
  ess?: number;
  fst?: number;
  eqt?: string;
  tun?: TackleTuningId;
  gal?: SlimGalley;
  aq?: SlimAquarium;
  br?: Record<string, SlimBossRecord>;
  ct?: SlimContract[];
  mt?: SlimMarketTrend[];
  ua?: string[];
  ca?: string[];
  cb?: string[];
  twi?: Record<string, number>;
  at?: SlimActiveTournament;
  sts?: Record<string, number>;
  cfg?: SlimSettings;
  lw?: SlimLivewell;
  sv?: StarFishCatch[];
  cx?: Record<string, SlimCodexEntry>;
  tw?: SlimCatchRecord[];
  tr?: SlimCatchRecord[];
  ls: number;
}

function slimSaveForV2(state: SaveState, nowMs: number): SlimAnglerV2 {
  const slim: SlimAnglerV2 = {
    v: 2,
    c: state.coins,
    ls: nowMs
  };

  if (state.totalCoinsEarned !== state.coins) slim.tce = state.totalCoinsEarned;
  if (state.totalCatches > 0) slim.tc = state.totalCatches;
  if (state.pityGauge > 0) slim.pg = state.pityGauge;

  const pt = omitZeroMap({
    c: state.pity.chest,
    s: state.pity.ssr,
    u: state.pity.urStar
  });
  if (pt) slim.pt = pt;

  if (state.currentSea !== 'coral') slim.sea = state.currentSea;
  if (!(state.unlockedSeas.length === 1 && state.unlockedSeas[0] === 'coral')) {
    slim.us = state.unlockedSeas;
  }
  if (state.currentStyle !== 'float') slim.sty = state.currentStyle;
  if (state.currentBait !== 'krill') slim.bt = state.currentBait;
  if (state.autoFishing) slim.af = 1;
  if (!state.autoPauseOnEpic) slim.ape = 0;
  if (!state.soundEnabled) slim.snd = 0;
  if (state.timeOfDay !== 'day') slim.tod = state.timeOfDay;
  if (state.tidePhase !== 'rising') slim.tp = state.tidePhase;
  if (state.seenIntro) slim.si = 1;
  if (state.activeChum) slim.ac = state.activeChum;

  const ap = omitZeroMap(state.activePotions);
  if (ap) slim.ap = ap;
  if (state.activeWeather) slim.aw = state.activeWeather;

  const inv: NonNullable<SlimAnglerV2['inv']> = {};
  const ch = omitZeroMap(state.inventory.chums);
  const bt = omitZeroMap(state.inventory.baits, 'krill', 999);
  const cs = omitZeroMap(state.inventory.chests);
  const ip = omitZeroMap(state.inventory.potions);
  if (ch) inv.ch = ch;
  if (bt) inv.bt = bt;
  if (cs) inv.cs = cs;
  if (ip) inv.pt = ip;
  if (Object.keys(inv).length > 0) slim.inv = inv;

  const g: NonNullable<SlimAnglerV2['g']> = {};
  if (state.gear.equippedRod !== 'bamboo') g.er = state.gear.equippedRod;
  if (state.gear.equippedReel !== 'wood_reel') g.el = state.gear.equippedReel;
  if (state.gear.equippedLine !== 'nylon') g.en = state.gear.equippedLine;
  if (state.gear.equippedCharm !== 'reed_float') g.ec = state.gear.equippedCharm;
  const rMap = omitZeroMap(state.gear.rods);
  const reMap = omitZeroMap(state.gear.reels);
  const lMap = omitZeroMap(state.gear.lines);
  const cMap = omitZeroMap(state.gear.charms);
  if (rMap && !(Object.keys(rMap).length === 1 && rMap.bamboo === 1)) g.r = rMap;
  if (reMap && !(Object.keys(reMap).length === 1 && reMap.wood_reel === 1)) g.re = reMap;
  if (lMap && !(Object.keys(lMap).length === 1 && lMap.nylon === 1)) g.l = lMap;
  if (cMap && !(Object.keys(cMap).length === 1 && cMap.reed_float === 1)) g.c = cMap;
  if (Object.keys(g).length > 0) slim.g = g;

  const bu = omitZeroMap(state.boatUpgrades);
  if (bu) slim.bu = bu;
  if (state.anglerXp > 0) slim.xp = state.anglerXp;
  if (state.anglerRank > 1) slim.rk = state.anglerRank;

  const mp = omitZeroMap(state.masteryPerks);
  if (mp) slim.mp = mp;

  if (state.essence !== STARTER_ESSENCE) slim.ess = state.essence;
  if (state.flowStreak > 0) slim.fst = state.flowStreak;
  if (state.equippedTitleId) slim.eqt = state.equippedTitleId;
  if (state.tackleTuning) slim.tun = state.tackleTuning;

  const gal = state.galley;
  if (
    gal &&
    (gal.chefXp > 0 ||
      gal.chefLevel > 1 ||
      gal.dishesServed > 0 ||
      gal.totalDinerCoins > 0 ||
      gal.activeMeal !== null)
  ) {
    const slimGal: SlimGalley = {};
    if (gal.chefXp > 0) slimGal.xp = gal.chefXp;
    if (gal.chefLevel > 1) slimGal.lv = gal.chefLevel;
    if (gal.dishesServed > 0) slimGal.ds = gal.dishesServed;
    if (gal.totalDinerCoins > 0) slimGal.dc = gal.totalDinerCoins;
    if (gal.activeMeal) {
      const am = gal.activeMeal;
      const slimAm: SlimActiveMealBuff = {
        id: am.recipeId,
        nm: am.name,
        rc: am.remainingCasts
      };
      if (am.summary) slimAm.sm = am.summary;
      if (am.rarityMult !== 1) slimAm.rm = am.rarityMult;
      if (am.weightMult !== 1) slimAm.wm = am.weightMult;
      if (am.biteSpeedMult !== 1) slimAm.bs = am.biteSpeedMult;
      if (am.tensionBonus !== 0) slimAm.tb = am.tensionBonus;
      if (am.counterBonus !== 0) slimAm.cb = am.counterBonus;
      if (am.valueMult !== 1) slimAm.vm = am.valueMult;
      if (am.bossChanceMult !== 1) slimAm.bm = am.bossChanceMult;
      slimGal.am = slimAm;
    }
    slim.gal = slimGal;
  }

  const aq = state.aquarium;
  if (
    aq &&
    (aq.theme !== 'coral_reef' || aq.tankFish.length > 0 || aq.totalRevenueEarned > 0)
  ) {
    const slimAq: SlimAquarium = {};
    if (aq.theme !== 'coral_reef') slimAq.th = aq.theme;
    if (aq.tankFish.length > 0) slimAq.tf = aq.tankFish.map(slimAquariumFish);
    if (aq.lastCollectedAt > 0) slimAq.lc = aq.lastCollectedAt;
    if (aq.totalRevenueEarned > 0) slimAq.tr = aq.totalRevenueEarned;
    slim.aq = slimAq;
  }

  if (state.bossRecords) {
    const br: Record<string, SlimBossRecord> = {};
    for (const [k, rec] of Object.entries(state.bossRecords)) {
      if (!rec || rec.defeatedCount <= 0) continue;
      br[k] = {
        c: rec.defeatedCount,
        w: rec.bestWeightKg,
        t: rec.firstDefeatedAt
      };
    }
    if (Object.keys(br).length > 0) slim.br = br;
  }

  if (state.activeContracts.length > 0) {
    slim.ct = state.activeContracts.map(slimContract);
  }
  if (state.marketTrends.length > 0) {
    slim.mt = state.marketTrends.map(slimMarketTrend);
  }
  if (state.unlockedAchievements.length > 0) slim.ua = state.unlockedAchievements;
  if (state.claimedAchievements.length > 0) slim.ca = state.claimedAchievements;
  if (state.collectedBottles.length > 0) slim.cb = state.collectedBottles;

  const twi = omitZeroMap(state.tournamentWins);
  if (twi) slim.twi = twi;

  if (state.activeTournament) {
    const at = state.activeTournament;
    const slimAt: SlimActiveTournament = {
      id: at.configId,
      cl: at.castsLeft,
      ps: at.playerScore,
      rs: at.rivalScores.map((r) => [r.name, r.title, r.score])
    };
    if (at.bestFishName) slimAt.bf = at.bestFishName;
    if (at.finished) slimAt.fn = 1;
    if (typeof at.placement === 'number') slimAt.pl = at.placement;
    slim.at = slimAt;
  }

  const sts = omitZeroMap({
    pc: state.stats.perfectCasts,
    ph: state.stats.perfectHooks,
    pk: state.stats.perfectCounters,
    cf: state.stats.cleanFights,
    nc: state.stats.nightCatches,
    bf: state.stats.bottlesFound,
    cc: state.stats.contractsCompleted,
    tw: state.stats.tournamentsWon,
    hc: state.stats.heaviestCatchKg,
    fc: state.stats.frenzyCatches,
    dc: state.stats.dishesCooked,
    bd: state.stats.bossesDefeated,
    bs: state.stats.bestStreak,
    sp: state.stats.sonarPings
  });
  if (sts) slim.sts = sts;

  const cfg: SlimSettings = {};
  if (state.settings.ambienceVolume !== DEFAULT_SETTINGS.ambienceVolume) {
    cfg.av = state.settings.ambienceVolume;
  }
  if (state.settings.sfxVolume !== DEFAULT_SETTINGS.sfxVolume) {
    cfg.sv = state.settings.sfxVolume;
  }
  if (state.settings.reduceShake) cfg.rs = 1;
  if (state.settings.reduceFlash) cfg.rf = 1;
  if (!state.settings.showSonar) cfg.ss = 0;
  if (Object.keys(cfg).length > 0) slim.cfg = cfg;

  const lw = state.livewell;
  const cd = omitZeroMap(lw.chestDrops);
  const stackKeys = Object.keys(lw.stacks);
  if (lw.totalCaught > 0 || lw.totalValue > 0 || stackKeys.length > 0 || lw.starFishes.length > 0 || cd) {
    const slimLw: SlimLivewell = {
      sa: lw.startedAt,
      tc: lw.totalCaught,
      tv: lw.totalValue
    };
    if (stackKeys.length > 0) {
      slimLw.st = {};
      for (const k of stackKeys) {
        const s = lw.stacks[k];
        const ss: SlimLivewellStack = {
          f: s.fishId,
          g: s.grade,
          c: s.count,
          up: s.unitPrice,
          tv: s.totalValue,
          bw: s.bestWeightKg
        };
        if (s.recentAdded > 0) ss.ra = s.recentAdded;
        if (s.shinyCount > 0) ss.sh = s.shinyCount;
        slimLw.st[k] = ss;
      }
    }
    if (lw.starFishes.length > 0) slimLw.sf = lw.starFishes;
    if (cd) slimLw.cd = cd;
    slim.lw = slimLw;
  }

  if (state.starVault.length > 0) slim.sv = state.starVault;

  const codexKeys = Object.keys(state.codex);
  if (codexKeys.length > 0) {
    slim.cx = {};
    for (const k of codexKeys) {
      const ce = state.codex[k];
      const sce: SlimCodexEntry = {
        c: ce.caughtCount,
        w: ce.bestWeightKg,
        l: ce.bestLengthCm,
        cr: ce.bestCrown,
        t: ce.firstCaughtAt
      };
      if (ce.shinyCount > 0) sce.sh = ce.shinyCount;
      slim.cx[k] = sce;
    }
  }

  if (state.trophyWall.length > 0) slim.tw = state.trophyWall.map(slimCatchRecord);
  if (state.topRecords.length > 0) slim.tr = state.topRecords.map(slimCatchRecord);

  return slim;
}

function expandV2Save(raw: unknown): SaveState | null {
  if (!isPlainObject(raw)) return null;
  const s = raw as Partial<SlimAnglerV2>;
  if (s.v !== 2 || typeof s.c !== 'number') return null;

  // Start inventory from all-zeros (except infinite krill) so zero-count items stay 0 cleanly.
  const chums = mergeIntMap(createZeroMap<ChumId>(CHUM_MAP), s.inv?.ch);
  const baits = mergeIntMap(createZeroMap<BaitId>(BAIT_MAP), s.inv?.bt);
  baits.krill = 999;
  const chests = mergeIntMap(createZeroMap<ChestTier>(CHEST_MAP), s.inv?.cs);
  const potions = mergeIntMap(createZeroMap<PotionId>(POTION_MAP), s.inv?.pt);

  const stacks: Record<string, LivewellStack> = {};
  if (s.lw?.st) {
    for (const [k, v] of Object.entries(s.lw.st)) {
      stacks[k] = {
        key: k,
        fishId: v.f,
        grade: v.g,
        count: v.c,
        recentAdded: v.ra ?? 0,
        unitPrice: v.up,
        totalValue: v.tv,
        bestWeightKg: v.bw,
        shinyCount: v.sh ?? 0
      };
    }
  }

  const codex: Record<string, CodexEntry> = {};
  if (s.cx) {
    for (const [k, ce] of Object.entries(s.cx)) {
      codex[k] = {
        caughtCount: ce.c,
        shinyCount: ce.sh ?? 0,
        bestWeightKg: ce.w,
        bestLengthCm: ce.l,
        bestCrown: ce.cr,
        firstCaughtAt: ce.t
      };
    }
  }

  const bossRecords: Record<string, BossRecord> = {};
  if (isPlainObject(s.br)) {
    for (const [k, v] of Object.entries(s.br)) {
      if (!isPlainObject(v)) continue;
      const rec = v as Partial<SlimBossRecord>;
      bossRecords[k] = {
        defeatedCount: Number(rec.c ?? 0),
        bestWeightKg: Number(rec.w ?? 0),
        firstDefeatedAt: Number(rec.t ?? 0)
      };
    }
  }

  const expandedRaw: Record<string, unknown> = {
    version: APP_VERSION,
    coins: s.c,
    totalCoinsEarned: s.tce ?? s.c,
    totalCatches: s.tc ?? 0,
    pityGauge: s.pg ?? 0,
    pity: {
      chest: s.pt?.c ?? 0,
      ssr: s.pt?.s ?? 0,
      urStar: s.pt?.u ?? 0
    },
    currentSea: s.sea ?? 'coral',
    unlockedSeas: s.us ?? ['coral'],
    currentStyle: s.sty ?? 'float',
    currentBait: s.bt ?? 'krill',
    autoFishing: s.af === 1,
    autoPauseOnEpic: s.ape !== 0,
    soundEnabled: s.snd !== 0,
    timeOfDay: s.tod ?? 'day',
    tidePhase: s.tp ?? 'rising',
    seenIntro: s.si === 1,
    activeChum: s.ac ?? null,
    activePotions: s.ap ?? {},
    activeWeather: s.aw ?? null,
    inventory: { chums, baits, chests, potions },
    gear: {
      equippedRod: s.g?.er ?? 'bamboo',
      equippedReel: s.g?.el ?? 'wood_reel',
      equippedLine: s.g?.en ?? 'nylon',
      equippedCharm: s.g?.ec ?? 'reed_float',
      rods: s.g?.r ?? { bamboo: 1 },
      reels: s.g?.re ?? { wood_reel: 1 },
      lines: s.g?.l ?? { nylon: 1 },
      charms: s.g?.c ?? { reed_float: 1 }
    },
    boatUpgrades: s.bu ?? {},
    anglerXp: s.xp ?? 0,
    anglerRank: s.rk ?? 1,
    masteryPerks: s.mp ?? {},
    essence: typeof s.ess === 'number' ? s.ess : STARTER_ESSENCE,
    flowStreak: s.fst ?? 0,
    equippedTitleId: s.eqt ?? null,
    tackleTuning: s.tun ?? null,
    galley: isPlainObject(s.gal)
      ? {
          chefXp: s.gal.xp ?? 0,
          chefLevel: s.gal.lv ?? 1,
          dishesServed: s.gal.ds ?? 0,
          totalDinerCoins: s.gal.dc ?? 0,
          activeMeal: isPlainObject(s.gal.am)
            ? {
                recipeId: s.gal.am.id,
                name: s.gal.am.nm,
                remainingCasts: s.gal.am.rc,
                summary: s.gal.am.sm ?? '',
                rarityMult: s.gal.am.rm ?? 1,
                weightMult: s.gal.am.wm ?? 1,
                biteSpeedMult: s.gal.am.bs ?? 1,
                tensionBonus: s.gal.am.tb ?? 0,
                counterBonus: s.gal.am.cb ?? 0,
                valueMult: s.gal.am.vm ?? 1,
                bossChanceMult: s.gal.am.bm ?? 1
              }
            : null
        }
      : undefined,
    aquarium: isPlainObject(s.aq)
      ? {
          theme: s.aq.th ?? 'coral_reef',
          tankFish: Array.isArray(s.aq.tf) ? s.aq.tf.map(expandAquariumFish).filter(Boolean) : [],
          lastCollectedAt: s.aq.lc ?? s.ls ?? Date.now(),
          totalRevenueEarned: s.aq.tr ?? 0
        }
      : {
          theme: 'coral_reef',
          tankFish: [],
          lastCollectedAt: s.ls ?? Date.now(),
          totalRevenueEarned: 0
        },
    bossRecords,
    activeContracts: Array.isArray(s.ct) ? s.ct.map(expandContract).filter(Boolean) : [],
    marketTrends: Array.isArray(s.mt) ? s.mt.map(expandMarketTrend).filter(Boolean) : [],
    unlockedAchievements: s.ua ?? [],
    claimedAchievements: s.ca ?? [],
    collectedBottles: s.cb ?? [],
    tournamentWins: s.twi ?? {},
    activeTournament: s.at
      ? {
          configId: s.at.id,
          castsLeft: s.at.cl,
          playerScore: s.at.ps,
          bestFishName: s.at.bf ?? '',
          rivalScores: Array.isArray(s.at.rs)
            ? s.at.rs
                .filter((r) => Array.isArray(r) && r.length >= 3)
                .map(([name, title, score]) => ({ name, title, score }))
            : [],
          finished: s.at.fn === 1,
          ...(typeof s.at.pl === 'number' ? { placement: s.at.pl } : {})
        }
      : null,
    stats: {
      perfectCasts: s.sts?.pc ?? 0,
      perfectHooks: s.sts?.ph ?? 0,
      perfectCounters: s.sts?.pk ?? 0,
      cleanFights: s.sts?.cf ?? 0,
      nightCatches: s.sts?.nc ?? 0,
      bottlesFound: s.sts?.bf ?? 0,
      contractsCompleted: s.sts?.cc ?? 0,
      tournamentsWon: s.sts?.tw ?? 0,
      heaviestCatchKg: s.sts?.hc ?? 0,
      frenzyCatches: s.sts?.fc ?? 0,
      dishesCooked: s.sts?.dc ?? 0,
      bossesDefeated: s.sts?.bd ?? 0,
      bestStreak: s.sts?.bs ?? 0,
      sonarPings: s.sts?.sp ?? 0
    },
    settings: {
      ambienceVolume: s.cfg?.av ?? DEFAULT_SETTINGS.ambienceVolume,
      sfxVolume: s.cfg?.sv ?? DEFAULT_SETTINGS.sfxVolume,
      reduceShake: s.cfg?.rs === 1,
      reduceFlash: s.cfg?.rf === 1,
      showSonar: s.cfg?.ss !== 0
    },
    livewell: s.lw
      ? {
          startedAt: s.lw.sa,
          totalCaught: s.lw.tc,
          totalValue: s.lw.tv,
          stacks,
          starFishes: s.lw.sf ?? [],
          chestDrops: s.lw.cd ?? { silver: 0, gold: 0, legendary: 0 }
        }
      : {
          startedAt: s.ls ?? Date.now(),
          totalCaught: 0,
          totalValue: 0,
          stacks: {},
          starFishes: [],
          chestDrops: { silver: 0, gold: 0, legendary: 0 }
        },
    starVault: s.sv ?? [],
    codex,
    trophyWall: Array.isArray(s.tw) ? s.tw.map(expandCatchRecord).filter(Boolean) : [],
    topRecords: Array.isArray(s.tr) ? s.tr.map(expandCatchRecord).filter(Boolean) : [],
    lastSavedAt: s.ls ?? Date.now()
  };

  return normalizeSave(expandedRaw);
}

export function normalizeSave(raw: unknown): SaveState | null {
  if (!isPlainObject(raw)) return null;
  if (
    typeof raw.coins !== 'number' ||
    !Number.isFinite(raw.coins) ||
    !isPlainObject(raw.gear)
  ) {
    return null;
  }

  const base = createInitialSave();
  const gearObj = raw.gear;
  const invObj = isPlainObject(raw.inventory) ? raw.inventory : {};

  const rods = mergeIntMap(base.gear.rods, gearObj.rods);
  if (rods.bamboo < 1) rods.bamboo = 1;

  const reels = mergeIntMap(base.gear.reels, gearObj.reels);
  if (reels.wood_reel < 1) reels.wood_reel = 1;

  const lines = mergeIntMap(base.gear.lines, gearObj.lines);
  if (lines.nylon < 1) lines.nylon = 1;

  const charms = mergeIntMap(base.gear.charms, gearObj.charms);
  if (charms.reed_float < 1) charms.reed_float = 1;

  const equippedRod: RodTierId =
    typeof gearObj.equippedRod === 'string' &&
    gearObj.equippedRod in ROD_MAP &&
    rods[gearObj.equippedRod as RodTierId] > 0
      ? (gearObj.equippedRod as RodTierId)
      : 'bamboo';

  const equippedReel: ReelTierId =
    typeof gearObj.equippedReel === 'string' &&
    gearObj.equippedReel in REEL_MAP &&
    reels[gearObj.equippedReel as ReelTierId] > 0
      ? (gearObj.equippedReel as ReelTierId)
      : 'wood_reel';

  const equippedLine: LineTierId =
    typeof gearObj.equippedLine === 'string' &&
    gearObj.equippedLine in LINE_MAP &&
    lines[gearObj.equippedLine as LineTierId] > 0
      ? (gearObj.equippedLine as LineTierId)
      : 'nylon';

  const equippedCharm: CharmTierId =
    typeof gearObj.equippedCharm === 'string' &&
    gearObj.equippedCharm in CHARM_MAP &&
    charms[gearObj.equippedCharm as CharmTierId] > 0
      ? (gearObj.equippedCharm as CharmTierId)
      : 'reed_float';

  const unlockedSeas = filterValidUniqueIds<SeaId>(raw.unlockedSeas, SEA_MAP);
  if (!unlockedSeas.includes('coral')) unlockedSeas.unshift('coral');

  const currentSea: SeaId =
    typeof raw.currentSea === 'string' && unlockedSeas.includes(raw.currentSea as SeaId)
      ? (raw.currentSea as SeaId)
      : 'coral';

  const chums = mergeIntMap(base.inventory.chums, invObj.chums);
  const baits = mergeIntMap(base.inventory.baits, invObj.baits);
  baits.krill = 999;
  const chests = mergeIntMap(base.inventory.chests, invObj.chests);
  const potions = mergeIntMap(base.inventory.potions, invObj.potions);

  const activePotions = mergeIntMap(base.activePotions, raw.activePotions);

  const rawWeather = isPlainObject(raw.activeWeather) ? raw.activeWeather : null;
  const activeWeather =
    rawWeather &&
    typeof rawWeather.id === 'string' &&
    rawWeather.id in WEATHER_MAP &&
    typeof rawWeather.expiresAt === 'number' &&
    Number.isFinite(rawWeather.expiresAt)
      ? { id: rawWeather.id as WeatherEventId, expiresAt: rawWeather.expiresAt }
      : null;

  const activeChumRaw = isPlainObject(raw.activeChum) ? raw.activeChum : null;
  const activeChum =
    activeChumRaw &&
    typeof activeChumRaw.id === 'string' &&
    activeChumRaw.id in CHUM_MAP &&
    typeof activeChumRaw.remainingCasts === 'number' &&
    Number.isFinite(activeChumRaw.remainingCasts) &&
    activeChumRaw.remainingCasts > 0
      ? {
          id: activeChumRaw.id as ChumId,
          remainingCasts: Math.min(20, Math.floor(activeChumRaw.remainingCasts))
        }
      : null;

  const currentBait: BaitId =
    typeof raw.currentBait === 'string' && raw.currentBait in BAIT_MAP
      ? (raw.currentBait as BaitId)
      : 'krill';

  const currentStyle: FishingStyle =
    typeof raw.currentStyle === 'string' && raw.currentStyle in FISHING_STYLE_META
      ? (raw.currentStyle as FishingStyle)
      : 'float';

  const timeOfDay: TimeOfDay =
    typeof raw.timeOfDay === 'string' && raw.timeOfDay in TIME_OF_DAY_META
      ? (raw.timeOfDay as TimeOfDay)
      : base.timeOfDay;

  const tidePhase: TidePhase =
    typeof raw.tidePhase === 'string' && raw.tidePhase in TIDE_PHASE_META
      ? (raw.tidePhase as TidePhase)
      : base.tidePhase;

  const pityObj = isPlainObject(raw.pity) ? raw.pity : {};
  const pity = {
    chest: normalizeNonNegInt(pityObj.chest, 0),
    ssr: normalizeNonNegInt(pityObj.ssr, 0),
    urStar: normalizeNonNegInt(pityObj.urStar, 0)
  };

  const boatUpgrades = mergeIntMap(
    base.boatUpgrades,
    raw.boatUpgrades,
    (k) => BOAT_UPGRADE_MAP[k].maxLevel
  );

  const anglerXp = normalizeNonNegInt(raw.anglerXp, 0);
  const anglerRank =
    typeof raw.anglerRank === 'number' && Number.isFinite(raw.anglerRank)
      ? Math.max(1, Math.min(MAX_ANGLER_RANK, Math.floor(raw.anglerRank)))
      : 1;

  const masteryPerks = mergeIntMap(
    base.masteryPerks,
    raw.masteryPerks,
    (k) => MASTERY_PERK_MAP[k].maxRank
  );

  const essence = normalizeNonNegInt(raw.essence, base.essence);
  const flowStreak = normalizeNonNegInt(raw.flowStreak, 0);
  const equippedTitleId: string | null =
    typeof raw.equippedTitleId === 'string' && raw.equippedTitleId in ACHIEVEMENT_MAP
      ? raw.equippedTitleId
      : null;
  const tackleTuning: TackleTuningId | null =
    typeof raw.tackleTuning === 'string' &&
    VALID_TACKLE_TUNINGS.has(raw.tackleTuning as TackleTuningId)
      ? (raw.tackleTuning as TackleTuningId)
      : null;

  const rawGalley = isPlainObject(raw.galley) ? raw.galley : null;
  const galley: GalleyState = rawGalley
    ? {
        chefXp: normalizeNonNegInt(rawGalley.chefXp, 0),
        chefLevel: Math.max(1, normalizeNonNegInt(rawGalley.chefLevel, 1)),
        dishesServed: normalizeNonNegInt(rawGalley.dishesServed, 0),
        totalDinerCoins: normalizeNonNegInt(rawGalley.totalDinerCoins, 0),
        activeMeal: normalizeActiveMeal(rawGalley.activeMeal)
      }
    : createEmptyGalley();

  const rawAquarium = isPlainObject(raw.aquarium) ? raw.aquarium : null;
  const aquarium: AquariumState = createEmptyAquarium();
  if (rawAquarium) {
    if (
      typeof rawAquarium.theme === 'string' &&
      VALID_AQUARIUM_THEMES.has(rawAquarium.theme as AquariumThemeId)
    ) {
      aquarium.theme = rawAquarium.theme as AquariumThemeId;
    }
    if (Array.isArray(rawAquarium.tankFish)) {
      const seenTankUids = new Set<string>();
      for (const item of rawAquarium.tankFish) {
        if (aquarium.tankFish.length >= AQUARIUM_TANK_MAX) break;
        const entry = normalizeAquariumFishEntry(item);
        if (entry && !seenTankUids.has(entry.uid)) {
          seenTankUids.add(entry.uid);
          aquarium.tankFish.push(entry);
        }
      }
    }
    if (
      typeof rawAquarium.lastCollectedAt === 'number' &&
      Number.isFinite(rawAquarium.lastCollectedAt) &&
      rawAquarium.lastCollectedAt > 0
    ) {
      aquarium.lastCollectedAt = rawAquarium.lastCollectedAt;
    }
    aquarium.totalRevenueEarned = normalizeNonNegInt(rawAquarium.totalRevenueEarned, 0);
  }

  const bossRecords: Partial<Record<SeaBossId, BossRecord>> = {};
  if (isPlainObject(raw.bossRecords)) {
    for (const [k, v] of Object.entries(raw.bossRecords)) {
      if (!VALID_SEA_BOSS_IDS.has(k as SeaBossId) || !isPlainObject(v)) continue;
      const defeatedCount = normalizeNonNegInt(v.defeatedCount, 0);
      if (defeatedCount <= 0) continue;
      bossRecords[k as SeaBossId] = {
        defeatedCount,
        bestWeightKg: normalizeNonNegFloat(v.bestWeightKg, 0),
        firstDefeatedAt:
          typeof v.firstDefeatedAt === 'number' && Number.isFinite(v.firstDefeatedAt)
            ? Math.max(0, v.firstDefeatedAt)
            : 0
      };
    }
  }

  const activeContracts = Array.isArray(raw.activeContracts)
    ? raw.activeContracts
        .map(normalizeContract)
        .filter((c): c is ActiveContract => c !== null)
        .slice(0, MAX_ACTIVE_CONTRACTS)
    : [];

  const marketTrends = Array.isArray(raw.marketTrends)
    ? raw.marketTrends
        .map(normalizeMarketTrend)
        .filter((m): m is MarketTrend => m !== null)
        .slice(0, MAX_MARKET_TRENDS)
    : [];

  const unlockedAchievements = filterValidUniqueIds(raw.unlockedAchievements, ACHIEVEMENT_MAP);
  const claimedAchievements = filterValidUniqueIds(raw.claimedAchievements, ACHIEVEMENT_MAP);
  const collectedBottles = filterValidUniqueIds(raw.collectedBottles, DRIFT_BOTTLE_MAP);

  const tournamentWins: Record<string, number> = {};
  if (isPlainObject(raw.tournamentWins)) {
    for (const [k, v] of Object.entries(raw.tournamentWins)) {
      if (k in TOURNAMENT_MAP && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        tournamentWins[k] = Math.floor(v);
      }
    }
  }

  const activeTournament = normalizeActiveTournament(raw.activeTournament);

  const rawStats = isPlainObject(raw.stats) ? raw.stats : {};
  const stats: CareerStats = {
    perfectCasts: normalizeNonNegInt(rawStats.perfectCasts, 0),
    perfectHooks: normalizeNonNegInt(rawStats.perfectHooks, 0),
    perfectCounters: normalizeNonNegInt(rawStats.perfectCounters, 0),
    cleanFights: normalizeNonNegInt(rawStats.cleanFights, 0),
    nightCatches: normalizeNonNegInt(rawStats.nightCatches, 0),
    bottlesFound: normalizeNonNegInt(rawStats.bottlesFound, 0),
    contractsCompleted: normalizeNonNegInt(rawStats.contractsCompleted, 0),
    tournamentsWon: normalizeNonNegInt(rawStats.tournamentsWon, 0),
    heaviestCatchKg: normalizeNonNegFloat(rawStats.heaviestCatchKg, 0),
    frenzyCatches: normalizeNonNegInt(rawStats.frenzyCatches, 0),
    dishesCooked: normalizeNonNegInt(rawStats.dishesCooked, 0),
    bossesDefeated: normalizeNonNegInt(rawStats.bossesDefeated, 0),
    bestStreak: normalizeNonNegInt(rawStats.bestStreak, 0),
    sonarPings: normalizeNonNegInt(rawStats.sonarPings, 0)
  };

  const rawSettings = isPlainObject(raw.settings) ? raw.settings : {};
  const settings: GameSettings = {
    ambienceVolume:
      typeof rawSettings.ambienceVolume === 'number' && Number.isFinite(rawSettings.ambienceVolume)
        ? Math.max(0, Math.min(1, rawSettings.ambienceVolume))
        : DEFAULT_SETTINGS.ambienceVolume,
    sfxVolume:
      typeof rawSettings.sfxVolume === 'number' && Number.isFinite(rawSettings.sfxVolume)
        ? Math.max(0, Math.min(1, rawSettings.sfxVolume))
        : DEFAULT_SETTINGS.sfxVolume,
    reduceShake:
      typeof rawSettings.reduceShake === 'boolean'
        ? rawSettings.reduceShake
        : DEFAULT_SETTINGS.reduceShake,
    reduceFlash:
      typeof rawSettings.reduceFlash === 'boolean'
        ? rawSettings.reduceFlash
        : DEFAULT_SETTINGS.reduceFlash,
    showSonar:
      typeof rawSettings.showSonar === 'boolean'
        ? rawSettings.showSonar
        : DEFAULT_SETTINGS.showSonar
  };

  // Livewell restore
  const livewell = createEmptyLivewell();
  if (isPlainObject(raw.livewell)) {
    const lw = raw.livewell;
    if (typeof lw.startedAt === 'number' && Number.isFinite(lw.startedAt)) {
      livewell.startedAt = lw.startedAt;
    }
    livewell.totalCaught = normalizeNonNegInt(lw.totalCaught, 0);
    livewell.totalValue = normalizeNonNegInt(lw.totalValue, 0);
    if (isPlainObject(lw.stacks)) {
      for (const [k, v] of Object.entries(lw.stacks)) {
        if (!isPlainObject(v)) continue;
        if (
          typeof v.fishId === 'string' &&
          v.fishId in FISH_MAP &&
          typeof v.grade === 'string' &&
          v.grade in FISH_GRADES
        ) {
          livewell.stacks[k] = {
            key: k,
            fishId: v.fishId,
            grade: v.grade as FishGrade,
            count: Math.max(1, normalizeNonNegInt(v.count, 1)),
            recentAdded: normalizeNonNegInt(v.recentAdded, 0),
            unitPrice: Math.max(1, normalizeNonNegInt(v.unitPrice, 10)),
            totalValue: Math.max(1, normalizeNonNegInt(v.totalValue, 10)),
            bestWeightKg: Math.max(0.1, normalizeNonNegFloat(v.bestWeightKg, 1)),
            shinyCount: normalizeNonNegInt(v.shinyCount, 0)
          };
        }
      }
    }
    if (Array.isArray(lw.starFishes)) {
      livewell.starFishes = lw.starFishes
        .map(normalizeStarFish)
        .filter((sf): sf is StarFishCatch => sf !== null);
    }
    if (isPlainObject(lw.chestDrops)) {
      for (const ct of Object.keys(CHEST_MAP) as ChestTier[]) {
        livewell.chestDrops[ct] = normalizeNonNegInt(lw.chestDrops[ct], 0);
      }
    }
  }

  const starVault = Array.isArray(raw.starVault)
    ? raw.starVault
        .map(normalizeStarFish)
        .filter((sf): sf is StarFishCatch => sf !== null)
        .slice(0, STAR_VAULT_MAX)
    : [];

  const codex: Record<string, CodexEntry> = {};
  if (isPlainObject(raw.codex)) {
    for (const [k, v] of Object.entries(raw.codex)) {
      if (!(k in FISH_MAP) || !isPlainObject(v)) continue;
      const bestCrown: CrownGrade =
        typeof v.bestCrown === 'string' && VALID_CROWNS.has(v.bestCrown as CrownGrade)
          ? (v.bestCrown as CrownGrade)
          : 'C';
      codex[k] = {
        caughtCount: normalizeNonNegInt(v.caughtCount, 0),
        shinyCount: normalizeNonNegInt(v.shinyCount, 0),
        bestWeightKg: normalizeNonNegFloat(v.bestWeightKg, 0),
        bestLengthCm: normalizeNonNegFloat(v.bestLengthCm, 0),
        bestCrown,
        firstCaughtAt:
          typeof v.firstCaughtAt === 'number' && Number.isFinite(v.firstCaughtAt)
            ? v.firstCaughtAt
            : 0
      };
    }
  }

  const trophyWall = Array.isArray(raw.trophyWall)
    ? raw.trophyWall
        .map(normalizeCatchRecord)
        .filter((r): r is CatchRecord => r !== null)
        .slice(0, TROPHY_WALL_MAX)
    : [];

  const topRecords = Array.isArray(raw.topRecords)
    ? raw.topRecords
        .map(normalizeCatchRecord)
        .filter((r): r is CatchRecord => r !== null)
        .slice(0, TOP_RECORDS_MAX)
    : [];

  const coins = Math.max(0, Math.floor(raw.coins));

  return {
    version: APP_VERSION,
    coins,
    totalCoinsEarned: normalizeNonNegInt(raw.totalCoinsEarned, coins),
    totalCatches: normalizeNonNegInt(raw.totalCatches, 0),
    pityGauge:
      typeof raw.pityGauge === 'number' && Number.isFinite(raw.pityGauge)
        ? Math.max(0, Math.min(100, raw.pityGauge))
        : 0,
    pity,
    currentSea,
    unlockedSeas,
    currentStyle,
    currentBait,
    autoFishing: Boolean(raw.autoFishing),
    autoPauseOnEpic: raw.autoPauseOnEpic === undefined ? true : Boolean(raw.autoPauseOnEpic),
    soundEnabled: raw.soundEnabled === undefined ? true : Boolean(raw.soundEnabled),
    timeOfDay,
    tidePhase,
    seenIntro: Boolean(raw.seenIntro),
    activeChum,
    activePotions,
    activeWeather,
    inventory: { chums, baits, chests, potions },
    gear: {
      equippedRod,
      equippedReel,
      equippedLine,
      equippedCharm,
      rods,
      reels,
      lines,
      charms
    },
    boatUpgrades,
    anglerXp,
    anglerRank,
    masteryPerks,
    essence,
    flowStreak,
    equippedTitleId,
    tackleTuning,
    galley,
    aquarium,
    bossRecords,
    activeContracts,
    marketTrends,
    unlockedAchievements,
    claimedAchievements,
    collectedBottles,
    tournamentWins,
    activeTournament,
    stats,
    settings,
    livewell,
    starVault,
    codex,
    trophyWall,
    topRecords,
    lastSavedAt:
      typeof raw.lastSavedAt === 'number' && Number.isFinite(raw.lastSavedAt)
        ? raw.lastSavedAt
        : Date.now()
  };
}

export function loadLocalSave(): SaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw);
    return normalizeSave(parsed) ?? createInitialSave();
  } catch {
    return createInitialSave();
  }
}

export function persistLocalSave(state: SaveState): void {
  try {
    state.lastSavedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota failures
  }
}

/**
 * Legacy v1 synchronous save code (`ANGLER1:...`), kept as fallback.
 */
export function exportSaveCode(state: SaveState): string {
  const payload = JSON.stringify({
    game: 'trophy-angler',
    schema: 1,
    data: { ...state, lastSavedAt: Date.now() }
  });
  const checksum = fnv1aHex(payload);
  const encoded = utf8ToBase64(payload);
  return `${CODE_PREFIX}${checksum}.${encoded}`;
}

/**
 * Compact v2 save code (`ANGLER2:<fnv1a8>:<b64url>`) with structure slimming + deflate-raw.
 * Falls back gracefully to legacy `ANGLER1:` if CompressionStream is unavailable.
 */
export async function exportSaveCodeAsync(state: SaveState): Promise<{ code: string; version: 1 | 2 }> {
  if (!supportsDeflateRaw()) {
    return { code: exportSaveCode(state), version: 1 };
  }
  try {
    const slimJson = JSON.stringify(slimSaveForV2(state, Date.now()));
    const checksum = fnv1aHex(`${V2_CHECKSUM_SALT}${slimJson}`);
    const compressed = await compressDeflateRaw(new TextEncoder().encode(slimJson));
    return {
      code: `${CODE_V2_PREFIX}${checksum}:${bytesToBase64Url(compressed)}`,
      version: 2
    };
  } catch {
    return { code: exportSaveCode(state), version: 1 };
  }
}

export function exportSaveJson(state: SaveState): string {
  const payload = JSON.stringify({
    game: 'trophy-angler',
    schema: 1,
    data: { ...state, lastSavedAt: Date.now() }
  });
  const checksum = fnv1aHex(payload);
  return JSON.stringify(
    {
      format: 'ANGLER1',
      game: 'trophy-angler',
      checksum,
      exportedAt: new Date().toISOString(),
      payload: JSON.parse(payload)
    },
    null,
    2
  );
}

export interface ParsedImportResult {
  ok: boolean;
  error?: string;
  state?: SaveState;
  codeVersion?: 1 | 2;
}

export function parseSaveImport(input: string): ParsedImportResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: '存档内容为空，请粘贴 ANGLER2: / ANGLER1: 存档码或选择 .json 文件。' };
  }

  const compact = trimmed.replace(/\s+/g, '');
  if (compact.startsWith(CODE_PREFIX)) {
    const body = compact.slice(CODE_PREFIX.length);
    const dotIdx = body.indexOf('.');
    if (dotIdx !== 8) {
      return { ok: false, error: '存档码格式损坏（缺少校验段）。' };
    }
    const expectedHash = body.slice(0, 8).toLowerCase();
    const b64 = body.slice(9);
    let payloadStr = '';
    try {
      payloadStr = base64ToUtf8(b64);
    } catch {
      return { ok: false, error: '存档码 Base64 解码失败，请确认复制完整。' };
    }
    const actualHash = fnv1aHex(payloadStr);
    if (actualHash !== expectedHash) {
      return { ok: false, error: '校验和不匹配（FNV-1a 校验失败），存档可能已被篡改或截断。' };
    }
    try {
      const outer = JSON.parse(payloadStr) as { game?: string; data?: unknown };
      if (outer.game !== 'trophy-angler') {
        return { ok: false, error: '跨游戏存档拒绝：该存档不属于《神竿钓王 · Trophy Angler》。' };
      }
      const normalized = normalizeSave(outer.data);
      if (!normalized) {
        return { ok: false, error: '存档数据结构无效。' };
      }
      return { ok: true, state: normalized, codeVersion: 1 };
    } catch {
      return { ok: false, error: '存档 JSON 解析失败。' };
    }
  }

  if (compact.startsWith(CODE_V2_PREFIX)) {
    return { ok: false, error: 'ANGLER2 压缩存档码需通过异步导入流程解析。' };
  }

  if (/^[A-Z]+[12]:/.test(compact)) {
    return {
      ok: false,
      error: '跨游戏存档拒绝：该存档码不属于《神竿钓王 · Trophy Angler》。'
    };
  }

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        format?: string;
        game?: string;
        checksum?: string;
        payload?: { game?: string; data?: unknown };
      };
      if (parsed.game !== 'trophy-angler' || parsed.format !== 'ANGLER1' || !parsed.payload) {
        return { ok: false, error: '跨游戏或无效的 JSON 文件：仅支持《神竿钓王》导出的存档文件。' };
      }
      const canonical = JSON.stringify(parsed.payload);
      const actualHash = fnv1aHex(canonical);
      if (typeof parsed.checksum !== 'string' || actualHash !== parsed.checksum.toLowerCase()) {
        return { ok: false, error: 'JSON 存档校验失败（FNV-1a 校验和不匹配），疑似被修改。' };
      }
      const normalized = normalizeSave(parsed.payload.data);
      if (!normalized) {
        return { ok: false, error: 'JSON 存档内容缺少必要字段。' };
      }
      return { ok: true, state: normalized };
    } catch {
      return { ok: false, error: '无法解析 JSON 文件内容。' };
    }
  }

  return {
    ok: false,
    error: '未识别的存档格式：请使用以 ANGLER2: 或 ANGLER1: 开头的存档码，或本游戏导出的 .json 存档。'
  };
}

/**
 * Full async import parser seamlessly supporting `ANGLER2:`, legacy `ANGLER1:`, and `.json`.
 */
export async function parseSaveImportAsync(input: string): Promise<ParsedImportResult> {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: '存档内容为空，请粘贴 ANGLER2: / ANGLER1: 存档码或选择 .json 文件。' };
  }

  const compact = trimmed.replace(/\s+/g, '');
  if (!compact.startsWith(CODE_V2_PREFIX)) {
    return parseSaveImport(input);
  }

  const body = compact.slice(CODE_V2_PREFIX.length);
  const sep = body.indexOf(':');
  if (sep !== 8) {
    return { ok: false, error: 'ANGLER2 存档码格式损坏（缺少 8 位 FNV-1a 校验头）。' };
  }

  const expectedHash = body.slice(0, 8).toLowerCase();
  if (!/^[0-9a-f]{8}$/.test(expectedHash)) {
    return { ok: false, error: 'ANGLER2 存档码校验头无效，请确认复制完整。' };
  }

  const b64 = body.slice(9);
  if (!b64) {
    return { ok: false, error: 'ANGLER2 存档码压缩数据为空，请确认复制完整。' };
  }

  if (!supportsDeflateRaw()) {
    return {
      ok: false,
      error: '当前浏览器不支持原生解压缩（DecompressionStream），请升级浏览器或改用 .json 文件导入。'
    };
  }

  let slimJson = '';
  try {
    const compressed = base64UrlToBytes(b64);
    const rawBytes = await decompressDeflateRaw(compressed);
    slimJson = new TextDecoder('utf-8', { fatal: true }).decode(rawBytes);
  } catch {
    return { ok: false, error: 'ANGLER2 存档码解压失败：内容可能已截断或被篡改。' };
  }

  const actualHash = fnv1aHex(`${V2_CHECKSUM_SALT}${slimJson}`);
  if (actualHash !== expectedHash) {
    return { ok: false, error: '校验和不匹配（FNV-1a 校验失败），存档可能已被篡改或截断。' };
  }

  try {
    const parsed = JSON.parse(slimJson) as unknown;
    const expanded = expandV2Save(parsed);
    if (!expanded) {
      return { ok: false, error: 'ANGLER2 存档数据结构无效。' };
    }
    return { ok: true, state: expanded, codeVersion: 2 };
  } catch {
    return { ok: false, error: 'ANGLER2 存档 JSON 解析失败。' };
  }
}

export function getSpentMasteryPoints(state: SaveState): number {
  let spent = 0;
  const perks = state.masteryPerks;
  if (!perks) return 0;
  for (const id of Object.keys(MASTERY_PERK_MAP) as MasteryPerkId[]) {
    const rank = perks[id];
    if (typeof rank === 'number' && Number.isFinite(rank) && rank > 0) {
      spent += Math.floor(rank);
    }
  }
  return spent;
}

export function getAvailableMasteryPoints(state: SaveState): number {
  const rank = Math.max(
    1,
    Math.floor(typeof state.anglerRank === 'number' && Number.isFinite(state.anglerRank) ? state.anglerRank : 1)
  );
  const basePoints = Math.max(0, rank - 1);
  const bonusPoints = (rank >= 5 ? 1 : 0) + (rank >= 10 ? 1 : 0) + (rank >= 15 ? 1 : 0);
  return Math.max(0, basePoints + bonusPoints - getSpentMasteryPoints(state));
}

export function computeGearPower(state: SaveState): number {
  const rod = ROD_MAP[state.gear.equippedRod] || ROD_MAP.bamboo;
  const reel = REEL_MAP[state.gear.equippedReel] || REEL_MAP.wood_reel;
  const line = LINE_MAP[state.gear.equippedLine] || LINE_MAP.nylon;
  const charm = CHARM_MAP[state.gear.equippedCharm] || CHARM_MAP.reed_float;
  const rodLv = Math.max(1, state.gear.rods[state.gear.equippedRod] || 1);
  const reelLv = Math.max(1, state.gear.reels[state.gear.equippedReel] || 1);
  const lineLv = Math.max(1, state.gear.lines[state.gear.equippedLine] || 1);
  const charmLv = Math.max(1, state.gear.charms?.[state.gear.equippedCharm] || 1);

  const rodP = Math.round(rod.power * (1 + (rodLv - 1) * 0.22));
  const reelP = Math.round(reel.power * (1 + (reelLv - 1) * 0.2));
  const lineP = Math.round(line.power * (1 + (lineLv - 1) * 0.18));
  const charmP = Math.round(charm.power * (1 + (charmLv - 1) * 0.18));

  const boat = state.boatUpgrades;
  const boatLevels = boat
    ? Math.max(0, Math.floor(boat.livewell_tank || 0)) +
      Math.max(0, Math.floor(boat.sonar_finder || 0)) +
      Math.max(0, Math.floor(boat.deck_lamp || 0)) +
      Math.max(0, Math.floor(boat.galley_ice || 0))
    : 0;
  const boatP = boatLevels * 12;

  let bossP = 0;
  if (state.bossRecords) {
    let uniqueDefeated = 0;
    for (const [id, rec] of Object.entries(state.bossRecords)) {
      if (
        VALID_SEA_BOSS_IDS.has(id as SeaBossId) &&
        rec &&
        typeof rec.defeatedCount === 'number' &&
        rec.defeatedCount > 0
      ) {
        uniqueDefeated += 1;
      }
    }
    bossP += uniqueDefeated * 15;
    const leviathan = state.bossRecords.boss_celestial_leviathan;
    if (leviathan && typeof leviathan.defeatedCount === 'number' && leviathan.defeatedCount > 0) {
      bossP += 120;
    }
  }

  return rodP + reelP + lineP + charmP + boatP + bossP;
}
