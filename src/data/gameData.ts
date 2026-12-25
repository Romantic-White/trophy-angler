import {
  BaitConfig,
  BaitId,
  CharmTierId,
  ChestConfig,
  ChestTier,
  ChumConfig,
  ChumId,
  CrownGrade,
  FishGrade,
  FishSpecies,
  GearItemConfig,
  GradeMeta,
  LineTierId,
  PotionConfig,
  PotionId,
  RarityId,
  RarityMeta,
  ReelTierId,
  RodTierId,
  SeaConfig,
  SeaId,
  WeatherEventConfig,
  WeatherEventId
} from '../types';

export const APP_VERSION = 'v0.1.0';
export const AUTHOR_SIGNATURE = 'by Romantic-White';

export const PITY_MAX = {
  chest: 25,
  ssr: 30,
  urStar: 80
} as const;

export const GRADE_ORDER: FishGrade[] = ['N', 'R', 'SR', 'SSR', 'UR'];

export const FISH_GRADES: Record<FishGrade, GradeMeta> = {
  N: {
    id: 'N',
    label: 'N',
    name: '普通 N',
    color: '#b8c4d6',
    border: 'rgba(184, 196, 214, 0.45)',
    glow: 'rgba(184, 196, 214, 0.28)',
    priceMult: 1.0
  },
  R: {
    id: 'R',
    label: 'R',
    name: '精良 R',
    color: '#52b8ff',
    border: 'rgba(82, 184, 255, 0.7)',
    glow: 'rgba(82, 184, 255, 0.45)',
    priceMult: 1.55
  },
  SR: {
    id: 'SR',
    label: 'SR',
    name: '稀有 SR',
    color: '#c77dff',
    border: 'rgba(199, 125, 255, 0.78)',
    glow: 'rgba(199, 125, 255, 0.55)',
    priceMult: 2.55
  },
  SSR: {
    id: 'SSR',
    label: 'SSR',
    name: '传说 SSR',
    color: '#ffb732',
    border: 'rgba(255, 183, 50, 0.88)',
    glow: 'rgba(255, 183, 50, 0.68)',
    priceMult: 4.8
  },
  UR: {
    id: 'UR',
    label: 'UR',
    name: '神话 UR',
    color: '#ff4d8d',
    border: 'rgba(255, 77, 141, 0.95)',
    glow: 'rgba(255, 77, 141, 0.78)',
    priceMult: 9.6
  }
};

export const POTIONS: PotionConfig[] = [
  {
    id: 'luck_potion',
    name: '海神幸运药水',
    cost: 280,
    durationSec: 240,
    rarityBoost: 1.85,
    speedBoost: 1.0,
    accent: '#ffd147',
    shortTag: '全稀有度/SSR/UR 暴涨 · 4分钟',
    description: '饮用后 4 分钟内大幅拉升 SR / SSR / UR 与编号星鱼出货概率，且可与打窝及天象叠加！'
  },
  {
    id: 'speed_potion',
    name: '极速狂钓药水',
    cost: 220,
    durationSec: 240,
    rarityBoost: 1.12,
    speedBoost: 1.75,
    accent: '#5ce8ff',
    shortTag: '咬钩 & 挂机速率 +75% · 4分钟',
    description: '饮用后 4 分钟内咬钩间隔与自动守竿节奏明显提速，收鱼更顺畅。'
  }
];

export const POTION_MAP: Record<PotionId, PotionConfig> = Object.fromEntries(
  POTIONS.map((p) => [p.id, p])
) as Record<PotionId, PotionConfig>;

export const WEATHER_EVENTS: WeatherEventConfig[] = [
  {
    id: 'storm_tide',
    name: '雷暴鱼潮',
    icon: '⚡',
    accent: '#ffd84d',
    rarityMult: 1.45,
    speedMult: 1.35,
    starFishMult: 1.5,
    valueMult: 1.2,
    description: '雷云压海激发掠食鱼群狂咬，咬口提速且高品阶概率暴涨！'
  },
  {
    id: 'aurora_surge',
    name: '极光星渊暴涨',
    icon: '🌌',
    accent: '#78f5ff',
    rarityMult: 1.65,
    speedMult: 1.15,
    starFishMult: 2.4,
    valueMult: 1.3,
    description: '极光磁暴笼罩四海，UR 神话与唯一编号星鱼出货率大幅飙升！'
  },
  {
    id: 'golden_tide',
    name: '黄金大潮',
    icon: '☀',
    accent: '#ffb732',
    rarityMult: 1.5,
    speedMult: 1.25,
    starFishMult: 1.6,
    valueMult: 1.45,
    description: '金色潮汐涌入钓场，所有渔获估值额外 +45%，满载而归。'
  }
];

export const WEATHER_MAP: Record<WeatherEventId, WeatherEventConfig> = Object.fromEntries(
  WEATHER_EVENTS.map((w) => [w.id, w])
) as Record<WeatherEventId, WeatherEventConfig>;

export const STAR_FISH_PREFIXES = [
  '沧溟星鳞',
  '星渊流光',
  '鎏金龙脉',
  '极夜辉耀',
  '赤潮古纹',
  '秘银天穹',
  '紫电灵渊',
  '太古星辰'
];

export function getStarScoreTier(score: number): {
  label: string;
  color: string;
  border: string;
  glow: string;
  priceMult: number;
} {
  if (score >= 10) {
    return {
      label: '神话满星',
      color: '#ff5277',
      border: '#ffd24d',
      glow: 'rgba(255, 82, 119, 0.78)',
      priceMult: 6.5 + (score - 10) * 2.2
    };
  }
  if (score >= 7) {
    return {
      label: '传说高星',
      color: '#ffb732',
      border: '#ffb732',
      glow: 'rgba(255, 183, 50, 0.62)',
      priceMult: 3.4 + (score - 7) * 0.75
    };
  }
  if (score >= 4) {
    return {
      label: '史诗星纹',
      color: '#c77dff',
      border: '#c77dff',
      glow: 'rgba(199, 125, 255, 0.52)',
      priceMult: 2.0 + (score - 4) * 0.35
    };
  }
  return {
    label: '奇珍星鱼',
    color: '#52b8ff',
    border: '#52b8ff',
    glow: 'rgba(82, 184, 255, 0.45)',
    priceMult: 1.35 + score * 0.16
  };
}

export const RARITY_ORDER: RarityId[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
  'ancient'
];

export const RARITIES: Record<RarityId, RarityMeta> = {
  common: {
    id: 'common',
    name: '普通',
    shortName: '普',
    color: '#e6ecf5',
    glow: 'rgba(230, 236, 245, 0.45)',
    bgGradient: 'linear-gradient(135deg, #2b3242, #181d28)',
    priceMult: 1,
    staminaMult: 1.0,
    stars: 1,
    baseWeight: 42
  },
  uncommon: {
    id: 'uncommon',
    name: '精良',
    shortName: '良',
    color: '#4de698',
    glow: 'rgba(77, 230, 152, 0.5)',
    bgGradient: 'linear-gradient(135deg, #163b2d, #0f201b)',
    priceMult: 1.45,
    staminaMult: 1.15,
    stars: 2,
    baseWeight: 26
  },
  rare: {
    id: 'rare',
    name: '稀有',
    shortName: '稀',
    color: '#52b4ff',
    glow: 'rgba(82, 180, 255, 0.55)',
    bgGradient: 'linear-gradient(135deg, #123354, #0d1a2c)',
    priceMult: 2.15,
    staminaMult: 1.32,
    stars: 3,
    baseWeight: 16
  },
  epic: {
    id: 'epic',
    name: '史诗',
    shortName: '史',
    color: '#c77dff',
    glow: 'rgba(199, 125, 255, 0.65)',
    bgGradient: 'linear-gradient(135deg, #3a1a5c, #180d28)',
    priceMult: 3.4,
    staminaMult: 1.55,
    stars: 4,
    baseWeight: 9.5
  },
  legendary: {
    id: 'legendary',
    name: '传说',
    shortName: '传',
    color: '#ffb732',
    glow: 'rgba(255, 183, 50, 0.78)',
    bgGradient: 'linear-gradient(135deg, #5c3a09, #241606)',
    priceMult: 5.8,
    staminaMult: 1.85,
    stars: 5,
    baseWeight: 4.5
  },
  mythic: {
    id: 'mythic',
    name: '神话',
    shortName: '神',
    color: '#ff5ea8',
    glow: 'rgba(255, 94, 168, 0.85)',
    bgGradient: 'linear-gradient(135deg, #5e1543, #1d1547)',
    priceMult: 10.5,
    staminaMult: 2.25,
    stars: 6,
    baseWeight: 1.6
  },
  ancient: {
    id: 'ancient',
    name: '绝世太古',
    shortName: '古',
    color: '#ffe885',
    glow: 'rgba(255, 232, 133, 0.95)',
    bgGradient: 'linear-gradient(135deg, #4b390c, #17120a)',
    priceMult: 18.0,
    staminaMult: 2.55,
    stars: 7,
    baseWeight: 0.4
  }
};

export const CROWN_ORDER: CrownGrade[] = ['C', 'B', 'A', 'S', 'S+', 'SSS'];

export const SEAS: SeaConfig[] = [
  {
    id: 'coral',
    name: '碧浪珊瑚湾',
    subtitle: '浅海礁盘 · 新手启航',
    bgAsset: './assets/bg-coral.jpg',
    unlockPower: 0,
    unlockCoins: 0,
    ambientTheme: 'sunny',
    waterTint: 'rgba(20, 135, 168, 0.16)',
    highlightColor: '#4be3ff',
    difficulty: 1.0,
    rewardMult: 1.0,
    description: '阳光穿透翡翠浅海，珊瑚礁群鱼影攒动，传闻鎏金帝王龙锦现身外礁。'
  },
  {
    id: 'storm',
    name: '暴风黄金峡',
    subtitle: '狂浪金潮 · 猎巨战场',
    bgAsset: './assets/bg-storm.jpg',
    unlockPower: 220,
    unlockCoins: 650,
    ambientTheme: 'storm',
    waterTint: 'rgba(184, 128, 34, 0.16)',
    highlightColor: '#ffbe47',
    difficulty: 1.55,
    rewardMult: 1.75,
    description: '落日雷暴与激流交汇的黄金海峡，蓝鳍巨金枪与雷金大旗鱼在此狩猎。'
  },
  {
    id: 'abyss',
    name: '幽蓝熔岩海沟',
    subtitle: '深渊热泉 · 古鱼秘宝',
    bgAsset: './assets/bg-abyss.jpg',
    unlockPower: 520,
    unlockCoins: 2400,
    ambientTheme: 'abyss',
    waterTint: 'rgba(235, 76, 36, 0.14)',
    highlightColor: '#ff6e3a',
    difficulty: 2.25,
    rewardMult: 2.9,
    description: '海底火山喷口照亮幽蓝深沟，沉睡着提灯鮟鱇、远古腔棘鱼与黑曜熔岩巨鲨。'
  },
  {
    id: 'aurora',
    name: '极光星海冰峡',
    subtitle: '极地星渊 · 神话终点',
    bgAsset: './assets/bg-aurora.jpg',
    unlockPower: 980,
    unlockCoins: 6800,
    ambientTheme: 'aurora',
    waterTint: 'rgba(110, 92, 255, 0.15)',
    highlightColor: '#73f7ff',
    difficulty: 3.1,
    rewardMult: 4.8,
    description: '极光倒映如碎星的冰川海峡，唯神竿钓王方能撼动金冠皇带鱼与极光星海鲸鲨。'
  }
];

export const SEA_MAP: Record<SeaId, SeaConfig> = SEAS.reduce(
  (acc, sea) => {
    acc[sea.id] = sea;
    return acc;
  },
  {} as Record<SeaId, SeaConfig>
);

export const FISH_SPECIES: FishSpecies[] = [
  // 1. 碧浪珊瑚湾 (4种)
  {
    id: 'sea_bream',
    index: 0,
    name: '银鳞海鲷',
    enName: 'Silver Scale Sea Bream',
    seaId: 'coral',
    baseRarity: 'common',
    preferredStyle: 'float',
    isPredator: false,
    isDeepSea: false,
    minWeightKg: 0.9,
    maxWeightKg: 7.5,
    minLengthCm: 24,
    maxLengthCm: 64,
    basePrice: 38,
    baseDropRate: 38.0,
    fightPower: 0.88,
    lore: '活跃在碧浪珊瑚礁边的银甲海鲷，咬钩干脆俐落，最适合浮漂台钓起手。',
    art: {
      silhouette: 'snapper',
      primary: '#b9c9db',
      secondary: '#6d8299',
      accent: '#ffe380',
      belly: '#f5f9ff',
      eye: '#ffd166',
      fin: '#8da3bc'
    }
  },
  {
    id: 'red_snapper',
    index: 1,
    name: '金目红鲷',
    enName: 'Gold-Eye Red Snapper',
    seaId: 'coral',
    baseRarity: 'uncommon',
    preferredStyle: 'float',
    isPredator: false,
    isDeepSea: false,
    minWeightKg: 2.2,
    maxWeightKg: 14.8,
    minLengthCm: 34,
    maxLengthCm: 88,
    basePrice: 68,
    baseDropRate: 24.5,
    fightPower: 1.08,
    lore: '双眸如金箔闪耀的艳红礁鲷，群聚于窝料气泡之下，手感饱满。',
    art: {
      silhouette: 'snapper',
      primary: '#e6493a',
      secondary: '#ff8a5b',
      accent: '#ffd166',
      belly: '#ffe8d6',
      eye: '#ffe066',
      fin: '#ff5d47'
    }
  },
  {
    id: 'mahi_mahi',
    index: 4,
    name: '霓虹鬼头刀',
    enName: 'Neon Mahi-Mahi',
    seaId: 'coral',
    baseRarity: 'rare',
    preferredStyle: 'lure',
    isPredator: true,
    isDeepSea: false,
    minWeightKg: 8.5,
    maxWeightKg: 42.0,
    minLengthCm: 76,
    maxLengthCm: 172,
    basePrice: 138,
    baseDropRate: 11.4,
    fightPower: 1.48,
    lore: '流光翡蓝与明黄交织的海面猎手，极度偏爱高速抽停的路亚亮片！',
    art: {
      silhouette: 'mahi',
      primary: '#1fc8b5',
      secondary: '#2e86de',
      accent: '#f9d423',
      belly: '#e8ff99',
      eye: '#fff176',
      fin: '#00e5ff'
    }
  },
  {
    id: 'imperial_dragon_koi',
    index: 15,
    name: '鎏金帝王龙锦',
    enName: 'Imperial Golden Dragon Koi',
    seaId: 'coral',
    baseRarity: 'legendary',
    preferredStyle: 'float',
    isPredator: false,
    isDeepSea: false,
    minWeightKg: 36.0,
    maxWeightKg: 185.0,
    minLengthCm: 145,
    maxLengthCm: 295,
    basePrice: 440,
    baseDropRate: 1.65,
    fightPower: 1.92,
    lore: '身披 24K 鎏金赤焰锦纹的祥瑞神鱼，传闻只现身于碧浪金圈正中！',
    art: {
      silhouette: 'trevally',
      primary: '#f4b41a',
      secondary: '#e03e2d',
      accent: '#fff3a8',
      belly: '#fff8dc',
      eye: '#ffd54f',
      fin: '#ffca28'
    }
  },

  // 2. 暴风黄金峡 (4种)
  {
    id: 'sea_bass',
    index: 2,
    name: '翡翠海鲈',
    enName: 'Emerald Sea Bass',
    seaId: 'storm',
    baseRarity: 'uncommon',
    preferredStyle: 'lure',
    isPredator: true,
    isDeepSea: false,
    minWeightKg: 4.5,
    maxWeightKg: 24.0,
    minLengthCm: 52,
    maxLengthCm: 126,
    basePrice: 112,
    baseDropRate: 28.0,
    fightPower: 1.38,
    lore: '逆流伏击的翡翠背巨鲈，在黄金峡涌浪里常成群追击拟饵。',
    art: {
      silhouette: 'snapper',
      primary: '#2d936c',
      secondary: '#62c39d',
      accent: '#d8f3dc',
      belly: '#edf7f0',
      eye: '#ffd166',
      fin: '#40916c'
    }
  },
  {
    id: 'barracuda',
    index: 6,
    name: '银锋海狼',
    enName: 'Silverfang Barracuda',
    seaId: 'storm',
    baseRarity: 'rare',
    preferredStyle: 'lure',
    isPredator: true,
    isDeepSea: false,
    minWeightKg: 12.0,
    maxWeightKg: 58.0,
    minLengthCm: 96,
    maxLengthCm: 210,
    basePrice: 205,
    baseDropRate: 14.8,
    fightPower: 1.78,
    lore: '形似寒光长矛的暴风掠食者，闪电咬口后瞬间拉爆渔轮泄力。',
    art: {
      silhouette: 'barracuda',
      primary: '#8ea4c8',
      secondary: '#cfdceb',
      accent: '#232c3d',
      belly: '#f0f5ff',
      eye: '#ffbe0b',
      fin: '#637a9f'
    }
  },
  {
    id: 'bluefin_tuna',
    index: 8,
    name: '蓝鳍巨金枪',
    enName: 'Titan Bluefin Tuna',
    seaId: 'storm',
    baseRarity: 'epic',
    preferredStyle: 'lure',
    isPredator: true,
    isDeepSea: false,
    minWeightKg: 82.0,
    maxWeightKg: 388.0,
    minLengthCm: 180,
    maxLengthCm: 326,
    basePrice: 390,
    baseDropRate: 5.5,
    fightPower: 2.28,
    lore: '海钓界的终极银色鱼雷，肌肉如钢、耐力深不见底，中鱼宛如挂上潜艇！',
    art: {
      silhouette: 'tuna',
      primary: '#1d3557',
      secondary: '#457b9d',
      accent: '#f4c95d',
      belly: '#e5eef7',
      eye: '#ffb703',
      fin: '#ffca3a'
    }
  },
  {
    id: 'electric_marlin',
    index: 9,
    name: '雷金大旗鱼',
    enName: 'Thunder-Gold Marlin',
    seaId: 'storm',
    baseRarity: 'legendary',
    preferredStyle: 'lure',
    isPredator: true,
    isDeepSea: false,
    minWeightKg: 135.0,
    maxWeightKg: 560.0,
    minLengthCm: 255,
    maxLengthCm: 455,
    basePrice: 720,
    baseDropRate: 1.38,
    fightPower: 2.68,
    lore: '背帆流淌闪电金芒的风暴霸主，腾空洗鳃时激起数米高金色浪墙！',
    art: {
      silhouette: 'marlin',
      primary: '#1a2238',
      secondary: '#3b4f7d',
      accent: '#ffd000',
      belly: '#b8c7e0',
      eye: '#fff04d',
      fin: '#f7b801'
    }
  },

  // 3. 幽蓝熔岩海沟 (4种)
  {
    id: 'emperor_grouper',
    index: 5,
    name: '赤帝红斑',
    enName: 'Emperor Crimson Grouper',
    seaId: 'abyss',
    baseRarity: 'rare',
    preferredStyle: 'bottom',
    isPredator: false,
    isDeepSea: true,
    minWeightKg: 28.0,
    maxWeightKg: 152.0,
    minLengthCm: 108,
    maxLengthCm: 242,
    basePrice: 285,
    baseDropRate: 21.5,
    fightPower: 2.02,
    lore: '潜伏于熔岩海沟赤礁深窟的帝王石斑，深水底钓沉铅最易唤醒其食欲。',
    art: {
      silhouette: 'grouper',
      primary: '#b5382a',
      secondary: '#e07a3e',
      accent: '#ffd166',
      belly: '#f7c59f',
      eye: '#ffd166',
      fin: '#8f241c'
    }
  },
  {
    id: 'abyss_angler',
    index: 10,
    name: '深渊提灯鮟鱇',
    enName: 'Abyssal Lantern Angler',
    seaId: 'abyss',
    baseRarity: 'epic',
    preferredStyle: 'bottom',
    isPredator: false,
    isDeepSea: true,
    minWeightKg: 18.0,
    maxWeightKg: 86.0,
    minLengthCm: 66,
    maxLengthCm: 154,
    basePrice: 495,
    baseDropRate: 6.8,
    fightPower: 2.42,
    lore: '额顶悬着幽蓝冷火灯笼的深海古怪猎手，常守护着海底沉船秘箱。',
    art: {
      silhouette: 'lantern',
      primary: '#231f42',
      secondary: '#4c3f82',
      accent: '#00f5d4',
      belly: '#3d3363',
      eye: '#00f5d4',
      fin: '#7b2cbf'
    }
  },
  {
    id: 'ancient_coelacanth',
    index: 11,
    name: '赤金远古腔棘鱼',
    enName: 'Crimson-Gold Coelacanth',
    seaId: 'abyss',
    baseRarity: 'epic',
    preferredStyle: 'bottom',
    isPredator: false,
    isDeepSea: true,
    minWeightKg: 48.0,
    maxWeightKg: 192.0,
    minLengthCm: 128,
    maxLengthCm: 245,
    basePrice: 640,
    baseDropRate: 4.8,
    fightPower: 2.68,
    lore: '四亿年未曾灭绝的深渊活化石，铁甲赤金鳞片在热泉微光下熠熠生辉。',
    art: {
      silhouette: 'coelacanth',
      primary: '#692016',
      secondary: '#a84e2d',
      accent: '#ffd27d',
      belly: '#9e6240',
      eye: '#ffd166',
      fin: '#d17b38'
    }
  },
  {
    id: 'magma_shark',
    index: 13,
    name: '黑曜熔岩巨鲨',
    enName: 'Obsidian Magma Shark',
    seaId: 'abyss',
    baseRarity: 'mythic',
    preferredStyle: 'lure',
    isPredator: true,
    isDeepSea: true,
    minWeightKg: 340.0,
    maxWeightKg: 1350.0,
    minLengthCm: 380,
    maxLengthCm: 710,
    basePrice: 2100,
    baseDropRate: 0.42,
    fightPower: 3.45,
    lore: '黑曜石甲壳裂纹中奔涌赤红岩浆的深海暴君，每次狂冲皆伴雷霆震浪！',
    art: {
      silhouette: 'shark',
      primary: '#2b1e23',
      secondary: '#522929',
      accent: '#ff5500',
      belly: '#ff9e3b',
      eye: '#ffea00',
      fin: '#ff3c00'
    }
  },

  // 4. 极光星海冰峡 (4种)
  {
    id: 'mackerel',
    index: 3,
    name: '蓝纹青花鲭',
    enName: 'Froststripe Mackerel',
    seaId: 'aurora',
    baseRarity: 'uncommon',
    preferredStyle: 'float',
    isPredator: false,
    isDeepSea: false,
    minWeightKg: 5.5,
    maxWeightKg: 28.0,
    minLengthCm: 48,
    maxLengthCm: 118,
    basePrice: 320,
    baseDropRate: 28.0,
    fightPower: 2.35,
    lore: '在极地冰峡冷流中高速回游的宝石蓝纹青花鲭，游速迅捷如风。',
    art: {
      silhouette: 'salmon',
      primary: '#2d7dd2',
      secondary: '#62b6cb',
      accent: '#caf0f8',
      belly: '#f1faee',
      eye: '#ffffff',
      fin: '#48cae4'
    }
  },
  {
    id: 'mandarin_fish',
    index: 7,
    name: '皇冠麒麟鱼',
    enName: 'Crown Mandarin Fish',
    seaId: 'aurora',
    baseRarity: 'rare',
    preferredStyle: 'float',
    isPredator: false,
    isDeepSea: false,
    minWeightKg: 12.0,
    maxWeightKg: 56.0,
    minLengthCm: 62,
    maxLengthCm: 144,
    basePrice: 540,
    baseDropRate: 14.2,
    fightPower: 2.75,
    lore: '绘满翡翠极光与赤金流纹的稀世灵鱼，出水瞬间自带炫彩折射光环。',
    art: {
      silhouette: 'salmon',
      primary: '#00b4d8',
      secondary: '#ff7b00',
      accent: '#72efdd',
      belly: '#ffe6a7',
      eye: '#ffbe0b',
      fin: '#48bfe3'
    }
  },
  {
    id: 'golden_oarfish',
    index: 12,
    name: '金冠深海皇带鱼',
    enName: 'Golden Crown Oarfish',
    seaId: 'aurora',
    baseRarity: 'legendary',
    preferredStyle: 'bottom',
    isPredator: false,
    isDeepSea: true,
    minWeightKg: 125.0,
    maxWeightKg: 420.0,
    minLengthCm: 460,
    maxLengthCm: 940,
    basePrice: 1580,
    baseDropRate: 1.32,
    fightPower: 3.45,
    lore: '修长如月光银缎、头顶赤金龙冠的冰渊神使，体长可破九米之巨！',
    art: {
      silhouette: 'oarfish',
      primary: '#d8e6f8',
      secondary: '#8ba8cc',
      accent: '#ff3b5c',
      belly: '#ffffff',
      eye: '#ffbe0b',
      fin: '#ff2e55'
    }
  },
  {
    id: 'aurora_whale_shark',
    index: 14,
    name: '极光星海鲸鲨',
    enName: 'Aurora Starlight Whale Shark',
    seaId: 'aurora',
    baseRarity: 'mythic',
    preferredStyle: 'lure',
    isPredator: true,
    isDeepSea: true,
    minWeightKg: 720.0,
    maxWeightKg: 2980.0,
    minLengthCm: 610,
    maxLengthCm: 1240,
    basePrice: 3600,
    baseDropRate: 0.35,
    fightPower: 4.15,
    lore: '背负银河星斑与极光尾焰的终极星海主宰，钓获即封「神竿钓王」！',
    art: {
      silhouette: 'whaleshark',
      primary: '#141840',
      secondary: '#4b2a99',
      accent: '#7ef9ff',
      belly: '#d8e8ff',
      eye: '#ffe66d',
      fin: '#ff70d9'
    }
  }
];

export const FISH_MAP: Record<string, FishSpecies> = FISH_SPECIES.reduce(
  (acc, f) => {
    acc[f.id] = f;
    return acc;
  },
  {} as Record<string, FishSpecies>
);

export const CHUMS: ChumConfig[] = [
  {
    id: 'bran',
    name: '腥香麦麸窝',
    shortTag: '速口+40% · 体重+15%',
    cost: 65,
    casts: 4,
    biteSpeedMult: 1.4,
    weightMult: 1.15,
    highRarityMult: 1.15,
    shinyCrownMult: 1.0,
    particleColor: '#e2a94c',
    description: '持续 4 杆：咬钩速度 +40%、鱼体重量 +15%，性价比极高的常规聚鱼窝。'
  },
  {
    id: 'goldfoil',
    name: '金箔诱王窝',
    shortTag: '史诗+ ×2.2 · 必出巨影',
    cost: 240,
    casts: 3,
    biteSpeedMult: 1.25,
    weightMult: 1.32,
    highRarityMult: 2.2,
    shinyCrownMult: 1.35,
    particleColor: '#ffd147',
    description: '持续 3 杆：史诗/传说/神话概率 ×2.2，水面必召金色巨物鱼影！'
  },
  {
    id: 'fluorescent',
    name: '深海荧光窝',
    shortTag: '异色✨ & 金冠👑 ×3',
    cost: 320,
    casts: 3,
    biteSpeedMult: 1.2,
    weightMult: 1.25,
    highRarityMult: 1.65,
    shinyCrownMult: 3.0,
    particleColor: '#48f5ff',
    description: '持续 3 杆：稀世异色闪光 ✨ 与 S+/SSS 皇冠巨无霸 👑 出现概率 ×3！'
  }
];

export const CHUM_MAP: Record<ChumId, ChumConfig> = CHUMS.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<ChumId, ChumConfig>
);

export const BAITS: BaitConfig[] = [
  {
    id: 'krill',
    name: '鲜活南极虾',
    cost: 0,
    packSize: 1,
    infinite: true,
    predatorBonus: 1.0,
    deepSeaBonus: 1.0,
    rarityBonus: 1.0,
    shinyBonus: 1.0,
    weightBonus: 1.0,
    accentColor: '#ff8a65',
    description: '免费无限基础鲜饵，百搭四海各鱼种，永不断粮。'
  },
  {
    id: 'spoon',
    name: '拟真路亚亮片',
    cost: 90,
    packSize: 8,
    predatorBonus: 2.1,
    deepSeaBonus: 1.0,
    rarityBonus: 1.28,
    shinyBonus: 1.15,
    weightBonus: 1.18,
    accentColor: '#56ccf2',
    description: '镜面闪光诱鱼，大型掠食巨物（旗鱼/金枪/熔岩巨鲨/鲸鲨）咬钩大幅提升。'
  },
  {
    id: 'glowworm',
    name: '深海夜光虫',
    cost: 150,
    packSize: 8,
    predatorBonus: 1.1,
    deepSeaBonus: 2.2,
    rarityBonus: 1.48,
    shinyBonus: 1.85,
    weightBonus: 1.15,
    accentColor: '#6bffb8',
    description: '幽蓝生物荧光吸引深海古鱼与秘箱，异色闪光概率显著提高。'
  },
  {
    id: 'golden_bait',
    name: '至尊黄金神饵',
    cost: 360,
    packSize: 5,
    predatorBonus: 1.75,
    deepSeaBonus: 1.75,
    rarityBonus: 2.25,
    shinyBonus: 2.1,
    weightBonus: 1.4,
    accentColor: '#ffd147',
    description: '秘制金箔龙涎饵，全方位拉高传说/神话倍率与超重巨物概率。'
  }
];

export const BAIT_MAP: Record<BaitId, BaitConfig> = BAITS.reduce(
  (acc, b) => {
    acc[b.id] = b;
    return acc;
  },
  {} as Record<BaitId, BaitConfig>
);

export const RODS: (GearItemConfig & { id: RodTierId })[] = [
  {
    id: 'bamboo',
    slot: 'rod',
    tier: 0,
    name: '竹木入门竿',
    perkTag: '均衡易控 · 新手稳健',
    power: 60,
    tensionBonus: 0,
    reelSpeedBonus: 1.0,
    rarityLuck: 1.0,
    furyGainBonus: 1.0,
    unlockCoins: 0,
    upgradeCostBase: 90,
    rodSpriteKey: 'bamboo',
    rodPalette: {
      shaft: '#9e7545',
      shaftHighlight: '#d9b47a',
      grip: '#5c3c22',
      ring: '#d4c3a1',
      glow: 'rgba(217, 180, 122, 0.18)'
    },
    description: '古法老竹手作，柔韧顺手，陪伴新手稳健起航。'
  },
  {
    id: 'carbon',
    slot: 'rod',
    tier: 1,
    name: '碳纤维海钓竿',
    perkTag: '路亚掠食 +15% · 轻盈快收',
    power: 150,
    tensionBonus: 6,
    reelSpeedBonus: 1.24,
    rarityLuck: 1.18,
    furyGainBonus: 1.15,
    lureBonus: 0.15,
    unlockCoins: 420,
    upgradeCostBase: 220,
    rodSpriteKey: 'carbon',
    rodPalette: {
      shaft: '#394657',
      shaftHighlight: '#67c8c4',
      grip: '#232b36',
      ring: '#a6c8e8',
      glow: 'rgba(103, 200, 196, 0.35)',
      particle: '#67c8c4'
    },
    description: '高模量编织碳布，轻盈挺拔，抽竿与收线节奏更快。'
  },
  {
    id: 'gilded',
    slot: 'rod',
    tier: 2,
    name: '鎏金远投竿',
    perkTag: '渔获估值 +15% · 爆气加速',
    power: 310,
    tensionBonus: 12,
    reelSpeedBonus: 1.52,
    rarityLuck: 1.42,
    furyGainBonus: 1.32,
    coinBonus: 0.15,
    unlockCoins: 1450,
    upgradeCostBase: 480,
    rodSpriteKey: 'gilded',
    rodPalette: {
      shaft: '#3b301c',
      shaftHighlight: '#e8c05a',
      grip: '#4f3818',
      ring: '#f7e5a8',
      glow: 'rgba(232, 192, 90, 0.5)',
      particle: '#f0cb68'
    },
    description: '黑金锻造配鎏金导环，抛投稳准，同时提升渔获收益与爆气速度。'
  },
  {
    id: 'magma',
    slot: 'rod',
    tier: 3,
    name: '熔岩龙脊竿',
    perkTag: '深海重物伤 +25% · 抗拉强化',
    power: 540,
    tensionBonus: 18,
    reelSpeedBonus: 1.85,
    rarityLuck: 1.72,
    furyGainBonus: 1.55,
    deepBonus: 0.2,
    unlockCoins: 3900,
    upgradeCostBase: 950,
    rodSpriteKey: 'abyssal',
    rodPalette: {
      shaft: '#422024',
      shaftHighlight: '#e86a33',
      grip: '#241316',
      ring: '#f2b857',
      glow: 'rgba(232, 106, 51, 0.6)',
      particle: '#ff7a3d'
    },
    description: '深渊玄武岩与龙脊纹铸造，搏斗大型深海鱼时爆发力十足。'
  },
  {
    id: 'astral',
    slot: 'rod',
    tier: 4,
    name: '星渊海皇竿',
    perkTag: '全稀有度与星鱼 +30% · 顶级压制',
    power: 880,
    tensionBonus: 24,
    reelSpeedBonus: 2.35,
    rarityLuck: 2.2,
    furyGainBonus: 1.85,
    starShinyBonus: 0.3,
    unlockCoins: 9800,
    upgradeCostBase: 1850,
    rodSpriteKey: 'abyssal',
    rodPalette: {
      shaft: '#252957',
      shaftHighlight: '#7be8f5',
      grip: '#2b1d4a',
      ring: '#e694e8',
      glow: 'rgba(123, 232, 245, 0.68)',
      particle: '#8ffcff'
    },
    description: '凝结极光与星辉的海钓巅峰之作，全面提升高品阶与编号星鱼几率。'
  }
];

export const REELS: (GearItemConfig & { id: ReelTierId })[] = [
  {
    id: 'wood_reel',
    slot: 'reel',
    tier: 0,
    name: '基础纺车轮',
    perkTag: '稳定均衡 · 顺滑起手',
    power: 35,
    tensionBonus: 0,
    reelSpeedBonus: 1.0,
    rarityLuck: 1.0,
    furyGainBonus: 1.0,
    unlockCoins: 0,
    upgradeCostBase: 80,
    description: '结构扎实的手摇纺车轮，适合日常各海域入门。'
  },
  {
    id: 'alloy_reel',
    slot: 'reel',
    tier: 1,
    name: '高速路亚轮',
    perkTag: '路亚掠食概率 +20%',
    power: 95,
    tensionBonus: 4,
    reelSpeedBonus: 1.24,
    rarityLuck: 1.08,
    furyGainBonus: 1.12,
    lureBonus: 0.2,
    unlockCoins: 360,
    upgradeCostBase: 190,
    description: '高齿比双轴承路亚轮，搭配路亚抽停可显著提升掠食大鱼咬钩率。'
  },
  {
    id: 'turbo_reel',
    slot: 'reel',
    tier: 2,
    name: '重型深海鼓轮',
    perkTag: '巨物收线伤害 +25%',
    power: 210,
    tensionBonus: 10,
    reelSpeedBonus: 1.56,
    rarityLuck: 1.18,
    furyGainBonus: 1.24,
    deepBonus: 0.12,
    unlockCoins: 1200,
    upgradeCostBase: 420,
    description: '专为金枪、旗鱼与深海重物打造的大扭矩鼓轮，削减体力极快。'
  },
  {
    id: 'titan_reel',
    slot: 'reel',
    tier: 3,
    name: '熔核泰坦电绞轮',
    perkTag: '深海寻宝 +18% · 强力控线',
    power: 380,
    tensionBonus: 14,
    reelSpeedBonus: 1.82,
    rarityLuck: 1.32,
    furyGainBonus: 1.4,
    deepBonus: 0.18,
    unlockCoins: 3200,
    upgradeCostBase: 850,
    description: '深海电绞大扭矩，面对百公斤以上重物依然收放自如。'
  },
  {
    id: 'quantum_reel',
    slot: 'reel',
    tier: 4,
    name: '极光磁力轮',
    perkTag: '爆气充能 +45% · 极速回转',
    power: 620,
    tensionBonus: 18,
    reelSpeedBonus: 2.15,
    rarityLuck: 1.5,
    furyGainBonus: 1.85,
    unlockCoins: 8200,
    upgradeCostBase: 1600,
    description: '零阻力磁悬浮绞盘，搏鱼时爆气槽充能速度飙升 +45%。'
  }
];

export const LINES: (GearItemConfig & { id: LineTierId })[] = [
  {
    id: 'nylon',
    slot: 'line',
    tier: 0,
    name: '柔韧尼龙线',
    perkTag: '轻便柔韧 · 均衡入门',
    power: 25,
    tensionBonus: 0,
    reelSpeedBonus: 1.0,
    rarityLuck: 1.0,
    furyGainBonus: 1.0,
    unlockCoins: 0,
    upgradeCostBase: 75,
    description: '延展性好、手感柔和，适合近海轻松垂钓。'
  },
  {
    id: 'braid',
    slot: 'line',
    tier: 1,
    name: '编织大力马线',
    perkTag: '承重与收线 +16% · 绿区拓宽',
    power: 80,
    tensionBonus: 9,
    reelSpeedBonus: 1.16,
    rarityLuck: 1.06,
    furyGainBonus: 1.08,
    unlockCoins: 300,
    upgradeCostBase: 175,
    description: '八编高强 PE 主线，承重与拉扯效率明显提高。'
  },
  {
    id: 'fluoro',
    slot: 'line',
    tier: 2,
    name: '隐形金碳前导线',
    perkTag: '高品阶概率 +14% · 隐蔽诱鱼',
    power: 175,
    tensionBonus: 14,
    reelSpeedBonus: 1.2,
    rarityLuck: 1.22,
    furyGainBonus: 1.18,
    unlockCoins: 1050,
    upgradeCostBase: 380,
    description: '水下折射率接近海水，降低警觉大鱼戒心，提升高品阶出货率。'
  },
  {
    id: 'kevlar',
    slot: 'line',
    tier: 3,
    name: '钛金防咬线',
    perkTag: '防爆线容错 +35% · 稳如磐石',
    power: 320,
    tensionBonus: 26,
    reelSpeedBonus: 1.32,
    rarityLuck: 1.32,
    furyGainBonus: 1.3,
    unlockCoins: 2800,
    upgradeCostBase: 760,
    description: '钛金纤维防利齿咬断，大幅放宽搏鱼绿区容错与防过载能力。'
  },
  {
    id: 'starthread',
    slot: 'line',
    tier: 4,
    name: '星丝隐形线',
    perkTag: 'SSR/UR 概率 +18% · 星鱼亲和',
    power: 520,
    tensionBonus: 28,
    reelSpeedBonus: 1.48,
    rarityLuck: 1.58,
    furyGainBonus: 1.48,
    starShinyBonus: 0.18,
    unlockCoins: 7200,
    upgradeCostBase: 1450,
    description: '宛如星辉丝线般隐形坚韧，大幅拉高 SSR / UR 与星鱼咬钩概率。'
  }
];

export const CHARMS: (GearItemConfig & { id: CharmTierId })[] = [
  {
    id: 'reed_float',
    slot: 'charm',
    tier: 0,
    name: '灵敏芦苇漂',
    perkTag: '完美刺鱼 +10% · 信号清晰',
    power: 20,
    tensionBonus: 4,
    reelSpeedBonus: 1.04,
    rarityLuck: 1.04,
    furyGainBonus: 1.05,
    perfectHookBonus: 0.1,
    unlockCoins: 0,
    upgradeCostBase: 85,
    description: '传统手工芦苇浮漂，吃铅灵敏，完美刺鱼时额外多削减 10% 鱼体耐力。'
  },
  {
    id: 'lume_float',
    slot: 'charm',
    tier: 1,
    name: '夜光深海漂',
    perkTag: '深水古鱼与宝箱 +25%',
    power: 75,
    tensionBonus: 6,
    reelSpeedBonus: 1.08,
    rarityLuck: 1.15,
    furyGainBonus: 1.08,
    deepBonus: 0.25,
    unlockCoins: 480,
    upgradeCostBase: 220,
    description: '幽蓝冷光吸引深海古鱼并提升宝箱捞取概率，深水底钓绝配。'
  },
  {
    id: 'lucky_bell',
    slot: 'charm',
    tier: 2,
    name: '招财铜铃',
    perkTag: '全部渔获售价 +25%',
    power: 145,
    tensionBonus: 8,
    reelSpeedBonus: 1.12,
    rarityLuck: 1.12,
    furyGainBonus: 1.15,
    coinBonus: 0.25,
    unlockCoins: 1280,
    upgradeCostBase: 460,
    description: '清脆悦耳的古法船头铜铃，挂机与手钓售卖渔获收益直接 +25%。'
  },
  {
    id: 'star_pendant',
    slot: 'charm',
    tier: 3,
    name: '星海幸运坠',
    perkTag: '星鱼与异色概率 +35%',
    power: 260,
    tensionBonus: 12,
    reelSpeedBonus: 1.18,
    rarityLuck: 1.32,
    furyGainBonus: 1.25,
    starShinyBonus: 0.35,
    unlockCoins: 3400,
    upgradeCostBase: 920,
    description: '封存极光星尘的幸运挂坠，编号星鱼与稀世异色出现概率暴涨 +35%。'
  }
];

export const CHESTS: ChestConfig[] = [
  {
    id: 'silver',
    name: '深海银箱',
    cost: 180,
    accent: '#98c1ff',
    badge: '银',
    description: '可开出渔币、窝料、高级鱼饵及 1~3 阶渔具图纸/升阶。'
  },
  {
    id: 'gold',
    name: '鎏金宝箱',
    cost: 560,
    accent: '#ffc845',
    badge: '金',
    description: '高概率解锁或升阶 2~4 阶强力钓竿/渔轮/鱼线，附赠金箔窝料与神饵。'
  },
  {
    id: 'legendary',
    name: '传说星渊秘箱',
    cost: 1680,
    accent: '#ff6ad5',
    badge: '秘',
    description: '保底高阶渔具突破或神竿解锁！有机会直接抽出星渊神话神竿！'
  }
];

export const ROD_MAP = Object.fromEntries(RODS.map((r) => [r.id, r])) as Record<
  RodTierId,
  GearItemConfig & { id: RodTierId }
>;
export const REEL_MAP = Object.fromEntries(REELS.map((r) => [r.id, r])) as Record<
  ReelTierId,
  GearItemConfig & { id: ReelTierId }
>;
export const LINE_MAP = Object.fromEntries(LINES.map((l) => [l.id, l])) as Record<
  LineTierId,
  GearItemConfig & { id: LineTierId }
>;
export const CHARM_MAP = Object.fromEntries(CHARMS.map((c) => [c.id, c])) as Record<
  CharmTierId,
  GearItemConfig & { id: CharmTierId }
>;
export const CHEST_MAP = Object.fromEntries(CHESTS.map((c) => [c.id, c])) as Record<
  ChestTier,
  ChestConfig
>;

export const FISHING_STYLE_META = {
  float: {
    id: 'float' as const,
    name: '浮漂台钓',
    badge: '精准',
    shortDesc: '命中金圈 +25% 稀有率 · 黑漂完美刺鱼削 25% 耐力'
  },
  lure: {
    id: 'lure' as const,
    name: '路亚抽停',
    badge: '猎巨',
    shortDesc: '入水节奏抽竿叠连击 · 掠食巨物咬钩暴涨 & 极速中鱼'
  },
  bottom: {
    id: 'bottom' as const,
    name: '深水底钓',
    badge: '寻宝',
    shortDesc: '沉底专攻深海古鱼与深海秘箱 · 保底稀有度更高'
  }
};
