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
  CatchRecord,
  CharmTierId,
  ChestTier,
  ChumId,
  CodexEntry,
  FishGrade,
  LineTierId,
  LivewellStack,
  LivewellState,
  PotionId,
  ReelTierId,
  RodTierId,
  SaveState,
  SeaId,
  StarFishCatch,
  WeatherEventId
} from '../types';

const STORAGE_KEY = 'trophy_angler_save_v1';
export const CODE_PREFIX = 'ANGLER1:';
export const CODE_V2_PREFIX = 'ANGLER2:';
const V2_CHECKSUM_SALT = 'trophy-angler:v2:';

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

function omitZeroMap<T extends Record<string, number>>(
  map: T,
  skipKey?: string,
  skipValue?: number
): Record<string, number> | undefined {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(map)) {
    if (skipKey !== undefined && k === skipKey && v === skipValue) continue;
    if (typeof v === 'number' && v > 0) {
      out[k] = v;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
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
  sh?: 1;
  nr?: 1;
  ns?: 1;
  sd?: 1;
  lw?: 1;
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
  if (r.isShiny) out.sh = 1;
  if (r.isNewRecord) out.nr = 1;
  if (r.isNewSpecies) out.ns = 1;
  if (r.sold) out.sd = 1;
  if (r.inLivewell) out.lw = 1;
  if (r.starFish) out.sf = r.starFish;
  return out;
}

function expandCatchRecord(raw: unknown): CatchRecord | null {
  if (!raw || typeof raw !== 'object') return null;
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
  if (r.nr === 1) rec.isNewRecord = true;
  if (r.ns === 1) rec.isNewSpecies = true;
  if (r.sd === 1) rec.sold = true;
  if (r.lw === 1) rec.inLivewell = true;
  if (r.sf) rec.starFish = r.sf;
  return rec;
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
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const s = raw as Partial<SlimAnglerV2>;
  if (s.v !== 2 || typeof s.c !== 'number') return null;

  // Start inventory from all-zeros (except infinite krill) so zero-count items stay 0 cleanly!
  const chums: Record<ChumId, number> = { bran: 0, goldfoil: 0, fluorescent: 0 };
  if (s.inv?.ch) {
    for (const k of Object.keys(chums) as ChumId[]) {
      if (typeof s.inv.ch[k] === 'number') chums[k] = s.inv.ch[k];
    }
  }
  const baits: Record<BaitId, number> = { krill: 999, spoon: 0, glowworm: 0, golden_bait: 0 };
  if (s.inv?.bt) {
    for (const k of Object.keys(baits) as BaitId[]) {
      if (typeof s.inv.bt[k] === 'number') baits[k] = s.inv.bt[k];
    }
  }
  const chests: Record<ChestTier, number> = { silver: 0, gold: 0, legendary: 0 };
  if (s.inv?.cs) {
    for (const k of Object.keys(chests) as ChestTier[]) {
      if (typeof s.inv.cs[k] === 'number') chests[k] = s.inv.cs[k];
    }
  }
  const potions: Record<PotionId, number> = { luck_potion: 0, speed_potion: 0 };
  if (s.inv?.pt) {
    for (const k of Object.keys(potions) as PotionId[]) {
      if (typeof s.inv.pt[k] === 'number') potions[k] = s.inv.pt[k];
    }
  }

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
    activeChum: s.ac ?? null,
    activePotions: s.ap ?? { luck_potion: 0, speed_potion: 0 },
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

  if (/^[A-Z]+[12]:/.test(compact) && !compact.startsWith(CODE_V2_PREFIX)) {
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
