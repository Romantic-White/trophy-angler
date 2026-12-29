import {
  CrownGrade,
  FishGrade,
  FishStance,
  FishingStyle,
  GradeMeta,
  RarityId,
  RarityMeta,
  TidePhase,
  TimeOfDay
} from '../types';

export * from './seasAndFish';
export * from './gearAndSupplies';
export * from './harborContent';
export * from './galleyAndBosses';

export const APP_VERSION = 'v2.0.0';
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
    name: '凡品 N',
    sealName: '凡品',
    color: '#c4cbd4',
    border: 'rgba(196, 203, 212, 0.42)',
    glow: 'rgba(196, 203, 212, 0.24)',
    priceMult: 1.0
  },
  R: {
    id: 'R',
    label: 'R',
    name: '良品 R',
    sealName: '良品',
    color: '#63b9d9',
    border: 'rgba(99, 185, 217, 0.65)',
    glow: 'rgba(99, 185, 217, 0.4)',
    priceMult: 1.55
  },
  SR: {
    id: 'SR',
    label: 'SR',
    name: '珍品 SR',
    sealName: '珍品',
    color: '#b48ce6',
    border: 'rgba(180, 140, 230, 0.74)',
    glow: 'rgba(180, 140, 230, 0.48)',
    priceMult: 2.55
  },
  SSR: {
    id: 'SSR',
    label: 'SSR',
    name: '传说 SSR',
    sealName: '传说',
    color: '#e8b64f',
    border: 'rgba(232, 182, 79, 0.85)',
    glow: 'rgba(232, 182, 79, 0.62)',
    priceMult: 4.8
  },
  UR: {
    id: 'UR',
    label: 'UR',
    name: '瑰宝 UR',
    sealName: '瑰宝',
    color: '#e66e7e',
    border: 'rgba(230, 110, 126, 0.9)',
    glow: 'rgba(230, 110, 126, 0.68)',
    priceMult: 9.6
  }
};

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
    name: '常见',
    shortName: '常',
    color: '#dde3ec',
    glow: 'rgba(221, 227, 236, 0.36)',
    bgGradient: 'linear-gradient(135deg, #2b3342, #181e29)',
    priceMult: 1,
    staminaMult: 1.0,
    stars: 1,
    baseWeight: 42
  },
  uncommon: {
    id: 'uncommon',
    name: '优良',
    shortName: '优',
    color: '#63d6a4',
    glow: 'rgba(99, 214, 164, 0.44)',
    bgGradient: 'linear-gradient(135deg, #193b2e, #0f211c)',
    priceMult: 1.45,
    staminaMult: 1.15,
    stars: 2,
    baseWeight: 26
  },
  rare: {
    id: 'rare',
    name: '稀有',
    shortName: '稀',
    color: '#63b8e8',
    glow: 'rgba(99, 184, 232, 0.5)',
    bgGradient: 'linear-gradient(135deg, #163552, #0e1c2e)',
    priceMult: 2.15,
    staminaMult: 1.32,
    stars: 3,
    baseWeight: 16
  },
  epic: {
    id: 'epic',
    name: '珍稀',
    shortName: '珍',
    color: '#b98ce8',
    glow: 'rgba(185, 140, 232, 0.58)',
    bgGradient: 'linear-gradient(135deg, #381e54, #191029)',
    priceMult: 3.4,
    staminaMult: 1.55,
    stars: 4,
    baseWeight: 9.5
  },
  legendary: {
    id: 'legendary',
    name: '传说',
    shortName: '传',
    color: '#ebb64d',
    glow: 'rgba(235, 182, 77, 0.7)',
    bgGradient: 'linear-gradient(135deg, #543811, #241708)',
    priceMult: 5.8,
    staminaMult: 1.85,
    stars: 5,
    baseWeight: 4.5
  },
  mythic: {
    id: 'mythic',
    name: '神话',
    shortName: '神',
    color: '#e86f92',
    glow: 'rgba(232, 111, 146, 0.78)',
    bgGradient: 'linear-gradient(135deg, #541c3c, #1d1642)',
    priceMult: 10.5,
    staminaMult: 2.25,
    stars: 6,
    baseWeight: 1.6
  },
  ancient: {
    id: 'ancient',
    name: '太古遗种',
    shortName: '古',
    color: '#f2da82',
    glow: 'rgba(242, 218, 130, 0.88)',
    bgGradient: 'linear-gradient(135deg, #4a3912, #17120a)',
    priceMult: 18.0,
    staminaMult: 2.55,
    stars: 7,
    baseWeight: 0.4
  }
};

export const CROWN_ORDER: CrownGrade[] = ['C', 'B', 'A', 'S', 'S+', 'SSS'];

export const STAR_FISH_PREFIXES: string[] = [
  '沧溟星鳞',
  '星渊流光',
  '鎏金潮纹',
  '极夜辉鳞',
  '赤潮古印',
  '秘银星辉',
  '紫电深澜',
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
      label: '瑰宝满星',
      color: '#e66e7e',
      border: '#f0ca68',
      glow: 'rgba(230, 110, 126, 0.72)',
      priceMult: 6.5 + (score - 10) * 2.2
    };
  }
  if (score >= 7) {
    return {
      label: '传说高星',
      color: '#e8b64f',
      border: '#e8b64f',
      glow: 'rgba(232, 182, 79, 0.58)',
      priceMult: 3.4 + (score - 7) * 0.75
    };
  }
  if (score >= 4) {
    return {
      label: '珍稀星纹',
      color: '#b48ce6',
      border: '#b48ce6',
      glow: 'rgba(180, 140, 230, 0.48)',
      priceMult: 2.0 + (score - 4) * 0.35
    };
  }
  return {
    label: '奇珍星鱼',
    color: '#63b9d9',
    border: '#63b9d9',
    glow: 'rgba(99, 185, 217, 0.42)',
    priceMult: 1.35 + score * 0.16
  };
}

export const FISHING_STYLE_META: Record<
  FishingStyle,
  {
    id: FishingStyle;
    name: string;
    badge: string;
    shortDesc: string;
  }
> = {
  float: {
    id: 'float',
    name: '浮漂台钓',
    badge: '精准',
    shortDesc: '命中金圈提升稀有遇口 · 黑漂完美刺鱼削弱鱼体耐力'
  },
  lure: {
    id: 'lure',
    name: '路亚抽停',
    badge: '猎巨',
    shortDesc: '入水节奏抽竿叠连击 · 专攻表层与中层大型掠食鱼'
  },
  bottom: {
    id: 'bottom',
    name: '深水底钓',
    badge: '探渊',
    shortDesc: '沉铅直探礁底与深沟 · 兼顾深海古鱼与沉箱打捞'
  }
};

export const TIME_OF_DAY_META: Record<
  TimeOfDay,
  {
    id: TimeOfDay;
    name: string;
    shortLabel: string;
    periodLabel: string;
    skyTint: string;
    accent: string;
    description: string;
  }
> = {
  dawn: {
    id: 'dawn',
    name: '拂晓晨潮',
    shortLabel: '黎明',
    periodLabel: '05:00 - 08:30',
    skyTint: 'rgba(235, 168, 112, 0.2)',
    accent: '#f0b878',
    description: '海面微凉、溶氧充沛，晨行鱼群与浅礁传说鱼陆续进入开口窗口。'
  },
  day: {
    id: 'day',
    name: '晴空正午',
    shortLabel: '白昼',
    periodLabel: '08:30 - 17:00',
    skyTint: 'rgba(96, 186, 224, 0.12)',
    accent: '#78cce8',
    description: '日光通透、水色澄明，表层洄游鱼与掠食鱼群视野开阔、追饵干脆。'
  },
  dusk: {
    id: 'dusk',
    name: '暮色晚霞',
    shortLabel: '黄昏',
    periodLabel: '17:00 - 20:30',
    skyTint: 'rgba(218, 118, 86, 0.24)',
    accent: '#e88d68',
    description: '昼夜交替的黄金换流期，大体型掠食鱼与河口底栖鱼同时活跃。'
  },
  night: {
    id: 'night',
    name: '星夜深潮',
    shortLabel: '夜间',
    periodLabel: '20:30 - 05:00',
    skyTint: 'rgba(22, 34, 68, 0.42)',
    accent: '#98b4f0',
    description: '深水发光生物与古鱼随垂直迁徙上浮，点亮集鱼灯配夜光饵收获最厚。'
  }
};

export const TIDE_PHASE_META: Record<
  TidePhase,
  {
    id: TidePhase;
    name: string;
    shortLabel: string;
    biteSpeedMult: number;
    rarityMult: number;
    weightMult: number;
    accent: string;
    description: string;
  }
> = {
  rising: {
    id: 'rising',
    name: '初涨活潮',
    shortLabel: '涨潮',
    biteSpeedMult: 1.15,
    rarityMult: 1.08,
    weightMult: 1.05,
    accent: '#63d4b8',
    description: '外海新鲜海水携饵料涌入近岸，鱼群顺流靠岸觅食，咬口渐入佳境。'
  },
  high: {
    id: 'high',
    name: '满潮平流',
    shortLabel: '满潮',
    biteSpeedMult: 1.08,
    rarityMult: 1.18,
    weightMult: 1.14,
    accent: '#6dbbe8',
    description: '水位达到高点、暗流趋缓，大体型礁盘鱼与深槽重物更愿游出藏身点。'
  },
  falling: {
    id: 'falling',
    name: '退潮回流',
    shortLabel: '退潮',
    biteSpeedMult: 1.04,
    rarityMult: 1.1,
    weightMult: 1.0,
    accent: '#d9b56c',
    description: '水流携河口与浅滩小鱼退向深水通道，掠食鱼常在峡口与礁沿守株待兔。'
  },
  spring: {
    id: 'spring',
    name: '朔望大潮',
    shortLabel: '大潮',
    biteSpeedMult: 1.24,
    rarityMult: 1.32,
    weightMult: 1.22,
    accent: '#e8a852',
    description: '日月引力叠加引发强劲涌升流，深水奇鱼、巨物与稀有潮汐事件更为频发。'
  }
};

export const STANCE_META: Record<
  FishStance,
  {
    id: FishStance;
    name: string;
    shortTag: string;
    actionHint: string;
    accent: string;
  }
> = {
  steady: {
    id: 'steady',
    name: '稳态巡游',
    shortTag: '巡游',
    actionHint: '保持张力落在绿区中央，稳步收线耗尽耐力。',
    accent: '#6bd1b2'
  },
  sprint: {
    id: 'sprint',
    name: '疾速猛冲',
    shortTag: '冲刺',
    actionHint: '鱼体高速拉线，适度放缓收线并在反制窗口顺势控线。',
    accent: '#e8a44c'
  },
  dive: {
    id: 'dive',
    name: '沉头深潜',
    shortTag: '深潜',
    actionHint: '鱼头直扎深水暗礁，守住泄力上限并在提示出现时反压提竿。',
    accent: '#6da8e8'
  },
  breach: {
    id: 'breach',
    name: '跃水洗鳃',
    shortTag: '跃水',
    actionHint: '大鱼即将腾空甩钩，抓住反制信号瞬间压竿可大幅削弱其体力。',
    accent: '#e66e7e'
  },
  exhausted: {
    id: 'exhausted',
    name: '力竭翻白',
    shortTag: '力竭',
    actionHint: '鱼体短暂脱力，此时全力收线或释放爆气能快速定胜局。',
    accent: '#8ee08a'
  }
};
