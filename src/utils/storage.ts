import {
  APP_VERSION,
  BAIT_MAP,
  CHARM_MAP,
  CHUM_MAP,
  FISH_GRADES,
  FISH_MAP,
  LINE_MAP,
  POTION_MAP,
  REEL_MAP,
  ROD_MAP,
  SEA_MAP,
  WEATHER_MAP
} from '../data/gameData';
import {
  BaitId,
  CharmTierId,
  ChestTier,
  ChumId,
  FishGrade,
  LineTierId,
  LivewellState,
  PotionId,
  ReelTierId,
  RodTierId,
  SaveState,
  SeaId,
  WeatherEventId
} from '../types';

const STORAGE_KEY = 'trophy_angler_save_v1';
const CODE_PREFIX = 'ANGLER1:';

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
    activeChum: null,
    activePotions: {
      luck_potion: 0,
      speed_potion: 0
    },
    activeWeather: null,
    inventory: {
      chums: {
        bran: 2,
        goldfoil: 1,
        fluorescent: 0
      },
      baits: {
        krill: 999,
        spoon: 6,
        glowworm: 3,
        golden_bait: 1
      },
      chests: {
        silver: 1,
        gold: 0,
        legendary: 0
      },
      potions: {
        luck_potion: 1,
        speed_potion: 1
      }
    },
    gear: {
      equippedRod: 'bamboo',
      equippedReel: 'wood_reel',
      equippedLine: 'nylon',
      equippedCharm: 'reed_float',
      rods: {
        bamboo: 1,
        carbon: 0,
        gilded: 0,
        magma: 0,
        astral: 0
      },
      reels: {
        wood_reel: 1,
        alloy_reel: 0,
        turbo_reel: 0,
        titan_reel: 0,
        quantum_reel: 0
      },
      lines: {
        nylon: 1,
        braid: 0,
        fluoro: 0,
        kevlar: 0,
        starthread: 0
      },
      charms: {
        reed_float: 1,
        lume_float: 0,
        lucky_bell: 0,
        star_pendant: 0
      }
    },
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

export function normalizeSave(raw: unknown): SaveState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.coins !== 'number' || typeof obj.gear !== 'object' || !obj.gear) {
    return null;
  }

  const base = createInitialSave();
  const gearObj = obj.gear as Record<string, unknown>;
  const invObj = (obj.inventory && typeof obj.inventory === 'object'
    ? obj.inventory
    : {}) as Record<string, unknown>;

  const rods = { ...base.gear.rods };
  if (gearObj.rods && typeof gearObj.rods === 'object') {
    for (const k of Object.keys(rods) as RodTierId[]) {
      const v = (gearObj.rods as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) rods[k] = Math.floor(v);
    }
  }
  if (rods.bamboo < 1) rods.bamboo = 1;

  const reels = { ...base.gear.reels };
  if (gearObj.reels && typeof gearObj.reels === 'object') {
    for (const k of Object.keys(reels) as ReelTierId[]) {
      const v = (gearObj.reels as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) reels[k] = Math.floor(v);
    }
  }
  if (reels.wood_reel < 1) reels.wood_reel = 1;

  const lines = { ...base.gear.lines };
  if (gearObj.lines && typeof gearObj.lines === 'object') {
    for (const k of Object.keys(lines) as LineTierId[]) {
      const v = (gearObj.lines as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) lines[k] = Math.floor(v);
    }
  }
  if (lines.nylon < 1) lines.nylon = 1;

  const charms = { ...base.gear.charms };
  if (gearObj.charms && typeof gearObj.charms === 'object') {
    for (const k of Object.keys(charms) as CharmTierId[]) {
      const v = (gearObj.charms as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) charms[k] = Math.floor(v);
    }
  }
  if (charms.reed_float < 1) charms.reed_float = 1;

  const equippedRod =
    typeof gearObj.equippedRod === 'string' &&
    gearObj.equippedRod in ROD_MAP &&
    rods[gearObj.equippedRod as RodTierId] > 0
      ? (gearObj.equippedRod as RodTierId)
      : 'bamboo';

  const equippedReel =
    typeof gearObj.equippedReel === 'string' &&
    gearObj.equippedReel in REEL_MAP &&
    reels[gearObj.equippedReel as ReelTierId] > 0
      ? (gearObj.equippedReel as ReelTierId)
      : 'wood_reel';

  const equippedLine =
    typeof gearObj.equippedLine === 'string' &&
    gearObj.equippedLine in LINE_MAP &&
    lines[gearObj.equippedLine as LineTierId] > 0
      ? (gearObj.equippedLine as LineTierId)
      : 'nylon';

  const equippedCharm =
    typeof gearObj.equippedCharm === 'string' &&
    gearObj.equippedCharm in CHARM_MAP &&
    charms[gearObj.equippedCharm as CharmTierId] > 0
      ? (gearObj.equippedCharm as CharmTierId)
      : 'reed_float';

  const unlockedSeas: SeaId[] = Array.isArray(obj.unlockedSeas)
    ? Array.from(
        new Set(
          obj.unlockedSeas.filter((s): s is SeaId => typeof s === 'string' && s in SEA_MAP)
        )
      )
    : ['coral'];
  if (!unlockedSeas.includes('coral')) unlockedSeas.unshift('coral');

  const currentSea: SeaId =
    typeof obj.currentSea === 'string' && unlockedSeas.includes(obj.currentSea as SeaId)
      ? (obj.currentSea as SeaId)
      : 'coral';

  const chums = { ...base.inventory.chums };
  if (invObj.chums && typeof invObj.chums === 'object') {
    for (const k of Object.keys(chums) as ChumId[]) {
      const v = (invObj.chums as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) chums[k] = Math.floor(v);
    }
  }

  const baits = { ...base.inventory.baits };
  if (invObj.baits && typeof invObj.baits === 'object') {
    for (const k of Object.keys(baits) as BaitId[]) {
      const v = (invObj.baits as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) baits[k] = Math.floor(v);
    }
  }
  baits.krill = 999;

  const chests = { ...base.inventory.chests };
  if (invObj.chests && typeof invObj.chests === 'object') {
    for (const k of Object.keys(chests) as ChestTier[]) {
      const v = (invObj.chests as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) chests[k] = Math.floor(v);
    }
  }

  const potions = { ...base.inventory.potions };
  if (invObj.potions && typeof invObj.potions === 'object') {
    for (const k of Object.keys(potions) as PotionId[]) {
      const v = (invObj.potions as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) potions[k] = Math.floor(v);
    }
  }

  const activePotions = { ...base.activePotions };
  if (obj.activePotions && typeof obj.activePotions === 'object') {
    for (const k of Object.keys(POTION_MAP) as PotionId[]) {
      const v = (obj.activePotions as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) activePotions[k] = v;
    }
  }

  const rawWeather = obj.activeWeather as Record<string, unknown> | null;
  const activeWeather =
    rawWeather &&
    typeof rawWeather === 'object' &&
    typeof rawWeather.id === 'string' &&
    rawWeather.id in WEATHER_MAP &&
    typeof rawWeather.expiresAt === 'number'
      ? { id: rawWeather.id as WeatherEventId, expiresAt: rawWeather.expiresAt }
      : null;

  const activeChumRaw = obj.activeChum as Record<string, unknown> | null;
  const activeChum =
    activeChumRaw &&
    typeof activeChumRaw === 'object' &&
    typeof activeChumRaw.id === 'string' &&
    activeChumRaw.id in CHUM_MAP &&
    typeof activeChumRaw.remainingCasts === 'number' &&
    activeChumRaw.remainingCasts > 0
      ? {
          id: activeChumRaw.id as ChumId,
          remainingCasts: Math.min(20, Math.floor(activeChumRaw.remainingCasts))
        }
      : null;

  const currentBait: BaitId =
    typeof obj.currentBait === 'string' && obj.currentBait in BAIT_MAP
      ? (obj.currentBait as BaitId)
      : 'krill';

  const currentStyle =
    obj.currentStyle === 'float' || obj.currentStyle === 'lure' || obj.currentStyle === 'bottom'
      ? obj.currentStyle
      : 'float';

  const pityObj = (obj.pity && typeof obj.pity === 'object' ? obj.pity : {}) as Record<string, unknown>;
  const pity = {
    chest: typeof pityObj.chest === 'number' && Number.isFinite(pityObj.chest) ? Math.max(0, Math.floor(pityObj.chest)) : 0,
    ssr: typeof pityObj.ssr === 'number' && Number.isFinite(pityObj.ssr) ? Math.max(0, Math.floor(pityObj.ssr)) : 0,
    urStar: typeof pityObj.urStar === 'number' && Number.isFinite(pityObj.urStar) ? Math.max(0, Math.floor(pityObj.urStar)) : 0
  };

  // Livewell restore
  const livewell = createEmptyLivewell();
  if (obj.livewell && typeof obj.livewell === 'object') {
    const lw = obj.livewell as Record<string, unknown>;
    if (typeof lw.startedAt === 'number') livewell.startedAt = lw.startedAt;
    if (typeof lw.totalCaught === 'number') livewell.totalCaught = Math.max(0, Math.floor(lw.totalCaught));
    if (typeof lw.totalValue === 'number') livewell.totalValue = Math.max(0, Math.floor(lw.totalValue));
    if (lw.stacks && typeof lw.stacks === 'object') {
      for (const [k, v] of Object.entries(lw.stacks as Record<string, unknown>)) {
        if (!v || typeof v !== 'object') continue;
        const st = v as Record<string, unknown>;
        if (
          typeof st.fishId === 'string' &&
          st.fishId in FISH_MAP &&
          typeof st.grade === 'string' &&
          st.grade in FISH_GRADES
        ) {
          livewell.stacks[k] = {
            key: k,
            fishId: st.fishId,
            grade: st.grade as FishGrade,
            count: Math.max(1, Number(st.count) || 1),
            recentAdded: Math.max(0, Number(st.recentAdded) || 0),
            unitPrice: Math.max(1, Number(st.unitPrice) || 10),
            totalValue: Math.max(1, Number(st.totalValue) || 10),
            bestWeightKg: Math.max(0.1, Number(st.bestWeightKg) || 1),
            shinyCount: Math.max(0, Number(st.shinyCount) || 0)
          };
        }
      }
    }
    if (Array.isArray(lw.starFishes)) {
      livewell.starFishes = lw.starFishes.filter(
        (sf) => sf && typeof sf === 'object' && typeof (sf as { serial?: string }).serial === 'string'
      );
    }
    if (lw.chestDrops && typeof lw.chestDrops === 'object') {
      for (const ct of ['silver', 'gold', 'legendary'] as ChestTier[]) {
        livewell.chestDrops[ct] = Math.max(
          0,
          Math.floor(Number((lw.chestDrops as Record<string, unknown>)[ct]) || 0)
        );
      }
    }
  }

  const starVault = Array.isArray(obj.starVault)
    ? obj.starVault
        .filter((sf) => sf && typeof sf === 'object' && typeof (sf as { serial?: string }).serial === 'string')
        .slice(0, 60)
    : [];

  const codex =
    obj.codex && typeof obj.codex === 'object' ? (obj.codex as SaveState['codex']) : {};

  const normalizeRecord = (r: unknown) => {
    if (!r || typeof r !== 'object') return null;
    const rec = r as Record<string, unknown>;
    if (typeof rec.fishId !== 'string' || !(rec.fishId in FISH_MAP)) return null;
    if (typeof rec.grade !== 'string' || !(rec.grade in FISH_GRADES)) {
      rec.grade = 'R';
    }
    return rec;
  };

  const trophyWall = Array.isArray(obj.trophyWall)
    ? ((obj.trophyWall.map(normalizeRecord).filter(Boolean).slice(0, 8) as unknown) as SaveState['trophyWall'])
    : [];

  const topRecords = Array.isArray(obj.topRecords)
    ? ((obj.topRecords.map(normalizeRecord).filter(Boolean).slice(0, 50) as unknown) as SaveState['topRecords'])
    : [];

  return {
    version: APP_VERSION,
    coins: Math.max(0, Math.floor(obj.coins)),
    totalCoinsEarned:
      typeof obj.totalCoinsEarned === 'number' && Number.isFinite(obj.totalCoinsEarned)
        ? Math.max(0, Math.floor(obj.totalCoinsEarned))
        : Math.max(0, Math.floor(obj.coins)),
    totalCatches:
      typeof obj.totalCatches === 'number' && Number.isFinite(obj.totalCatches)
        ? Math.max(0, Math.floor(obj.totalCatches))
        : 0,
    pityGauge:
      typeof obj.pityGauge === 'number' && Number.isFinite(obj.pityGauge)
        ? Math.max(0, Math.min(100, obj.pityGauge))
        : 0,
    pity,
    currentSea,
    unlockedSeas,
    currentStyle,
    currentBait,
    autoFishing: Boolean(obj.autoFishing),
    autoPauseOnEpic: obj.autoPauseOnEpic === undefined ? true : Boolean(obj.autoPauseOnEpic),
    soundEnabled: obj.soundEnabled === undefined ? true : Boolean(obj.soundEnabled),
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
    livewell,
    starVault,
    codex,
    trophyWall,
    topRecords,
    lastSavedAt:
      typeof obj.lastSavedAt === 'number' && Number.isFinite(obj.lastSavedAt)
        ? obj.lastSavedAt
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
}

export function parseSaveImport(input: string): ParsedImportResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: '存档内容为空，请粘贴 ANGLER1: 存档码或选择 .json 文件。' };
  }

  if (trimmed.startsWith(CODE_PREFIX)) {
    const body = trimmed.slice(CODE_PREFIX.length).trim();
    const dotIdx = body.indexOf('.');
    if (dotIdx !== 8) {
      return { ok: false, error: '存档码格式损坏（缺少校验段）。' };
    }
    const expectedHash = body.slice(0, 8).toLowerCase();
    const b64 = body.slice(9).replace(/\s+/g, '');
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
      return { ok: true, state: normalized };
    } catch {
      return { ok: false, error: '存档 JSON 解析失败。' };
    }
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
        return { ok: false, error: '跨游戏或无效的 JSON 文件：仅支持《神竿钓王》导出的 ANGLER1 存档。' };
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
    error: '未识别的存档格式：请使用以 ANGLER1: 开头的存档码或本游戏导出的 .json 存档。'
  };
}

export function computeGearPower(state: SaveState): number {
  const rod = ROD_MAP[state.gear.equippedRod];
  const reel = REEL_MAP[state.gear.equippedReel];
  const line = LINE_MAP[state.gear.equippedLine];
  const charm = CHARM_MAP[state.gear.equippedCharm] || CHARM_MAP.reed_float;
  const rodLv = Math.max(1, state.gear.rods[state.gear.equippedRod] || 1);
  const reelLv = Math.max(1, state.gear.reels[state.gear.equippedReel] || 1);
  const lineLv = Math.max(1, state.gear.lines[state.gear.equippedLine] || 1);
  const charmLv = Math.max(1, state.gear.charms?.[state.gear.equippedCharm] || 1);

  const rodP = Math.round(rod.power * (1 + (rodLv - 1) * 0.22));
  const reelP = Math.round(reel.power * (1 + (reelLv - 1) * 0.2));
  const lineP = Math.round(line.power * (1 + (lineLv - 1) * 0.18));
  const charmP = Math.round(charm.power * (1 + (charmLv - 1) * 0.18));
  return rodP + reelP + lineP + charmP;
}
