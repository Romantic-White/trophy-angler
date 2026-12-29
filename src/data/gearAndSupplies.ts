import {
  BaitConfig,
  BaitId,
  BoatUpgradeConfig,
  BoatUpgradeId,
  CharmTierId,
  ChestConfig,
  ChestTier,
  ChumConfig,
  ChumId,
  GearItemConfig,
  LineTierId,
  PotionConfig,
  PotionId,
  ReelTierId,
  RodTierId,
  WeatherEventConfig,
  WeatherEventId
} from '../types';

export const RODS: (GearItemConfig & { id: RodTierId })[] = [
  {
    id: 'bamboo',
    slot: 'rod',
    tier: 0,
    name: '竹木入门竿',
    perkTag: '均衡易控 · 近岸稳手',
    power: 60,
    tensionBonus: 0,
    reelSpeedBonus: 1.0,
    rarityLuck: 1.0,
    furyGainBonus: 1.0,
    unlockCoins: 0,
    upgradeCostBase: 85,
    rodSpriteKey: 'bamboo',
    rodPalette: {
      shaft: '#9e7545',
      shaftHighlight: '#d9b47a',
      grip: '#5c3c22',
      ring: '#d4c3a1',
      glow: 'rgba(217, 180, 122, 0.2)'
    },
    description: '三年老楠竹火烤定型，竿身柔韧护线，适合在浅滩熟悉抛投、刺鱼与泄力手感。'
  },
  {
    id: 'reed_iso',
    slot: 'rod',
    tier: 1,
    name: '红树矶钓竿',
    perkTag: '完美刺鱼 +12% · 河口控鱼',
    power: 115,
    tensionBonus: 4,
    reelSpeedBonus: 1.14,
    rarityLuck: 1.1,
    furyGainBonus: 1.08,
    perfectHookBonus: 0.12,
    unlockCoins: 280,
    upgradeCostBase: 165,
    rodSpriteKey: 'mangrove_rod',
    rodPalette: {
      shaft: '#4a5e4a',
      shaftHighlight: '#8bc49c',
      grip: '#33291e',
      ring: '#cbb582',
      glow: 'rgba(139, 196, 156, 0.28)',
      particle: '#8bc49c'
    },
    description: '为河口复杂根区调校的长节矶竿，腰力回弹干脆，刺鱼瞬间能更稳地把鱼头引离障碍。'
  },
  {
    id: 'carbon',
    slot: 'rod',
    tier: 2,
    name: '碳纤维海钓竿',
    perkTag: '路亚掠食 +16% · 轻盈快收',
    power: 195,
    tensionBonus: 8,
    reelSpeedBonus: 1.32,
    rarityLuck: 1.24,
    furyGainBonus: 1.18,
    lureBonus: 0.16,
    unlockCoins: 680,
    upgradeCostBase: 310,
    rodSpriteKey: 'carbon',
    rodPalette: {
      shaft: '#354454',
      shaftHighlight: '#67c8c4',
      grip: '#202833',
      ring: '#a6c8e8',
      glow: 'rgba(103, 200, 196, 0.36)',
      particle: '#67c8c4'
    },
    description: '高模量斜纹碳布卷制，轻挺利落，长时间在风浪里抽停路亚也不显迟滞。'
  },
  {
    id: 'gilded',
    slot: 'rod',
    tier: 3,
    name: '鎏金远投竿',
    perkTag: '渔获估值 +16% · 远投聚气',
    power: 330,
    tensionBonus: 12,
    reelSpeedBonus: 1.54,
    rarityLuck: 1.42,
    furyGainBonus: 1.32,
    coinBonus: 0.16,
    unlockCoins: 1650,
    upgradeCostBase: 560,
    rodSpriteKey: 'gilded',
    rodPalette: {
      shaft: '#3b301c',
      shaftHighlight: '#e8c05a',
      grip: '#4f3818',
      ring: '#f5e2a4',
      glow: 'rgba(232, 192, 90, 0.48)',
      particle: '#ecc45e'
    },
    description: '铜金导环配加强型远投竿胚，落点远而精准，完整保鲜起水让鱼市估价更高一筹。'
  },
  {
    id: 'wreck_troll',
    slot: 'rod',
    tier: 4,
    name: '沉船重拖竿',
    perkTag: '反制伤害 +20% · 深礁强压',
    power: 510,
    tensionBonus: 16,
    reelSpeedBonus: 1.78,
    rarityLuck: 1.62,
    furyGainBonus: 1.46,
    deepBonus: 0.12,
    counterBonus: 0.2,
    unlockCoins: 3200,
    upgradeCostBase: 920,
    rodSpriteKey: 'gilded',
    rodPalette: {
      shaft: '#38464f',
      shaftHighlight: '#c9a66b',
      grip: '#2b241d',
      ring: '#d4be8e',
      glow: 'rgba(201, 166, 107, 0.45)',
      particle: '#c9a66b'
    },
    description: '老船坞仿照深水拖钓架打造的厚壁硬竿，面对石斑闷头和暗礁反扑时，反压收益显著提升。'
  },
  {
    id: 'magma',
    slot: 'rod',
    tier: 5,
    name: '熔岩龙脊竿',
    perkTag: '深海专精 +24% · 反制 +15%',
    power: 740,
    tensionBonus: 20,
    reelSpeedBonus: 2.02,
    rarityLuck: 1.88,
    furyGainBonus: 1.62,
    deepBonus: 0.24,
    counterBonus: 0.15,
    unlockCoins: 6200,
    upgradeCostBase: 1480,
    rodSpriteKey: 'magma_rod',
    rodPalette: {
      shaft: '#422024',
      shaftHighlight: '#e86a33',
      grip: '#241316',
      ring: '#f0b857',
      glow: 'rgba(232, 106, 51, 0.56)',
      particle: '#f27842'
    },
    description: '耐高压复合龙脊骨架搭配导热陶瓷环，专为深渊海沟重铅底钓与百公斤级巨物搏斗而设。'
  },
  {
    id: 'astral',
    slot: 'rod',
    tier: 6,
    name: '星渊海皇竿',
    perkTag: '星鱼异色 +28% · 路亚 +14%',
    power: 1080,
    tensionBonus: 24,
    reelSpeedBonus: 2.32,
    rarityLuck: 2.18,
    furyGainBonus: 1.82,
    lureBonus: 0.14,
    starShinyBonus: 0.28,
    unlockCoins: 12400,
    upgradeCostBase: 2450,
    rodSpriteKey: 'abyssal',
    rodPalette: {
      shaft: '#252b57',
      shaftHighlight: '#7be3f2',
      grip: '#271e47',
      ring: '#d49ce8',
      glow: 'rgba(123, 227, 242, 0.6)',
      particle: '#8cecf7'
    },
    description: '低温韧性合金竿身不惧极地霜冻，传导信号极其细腻，更易感知星鳞异体的轻口试探。'
  },
  {
    id: 'celestial_rod',
    slot: 'rod',
    tier: 7,
    name: '归墟定海神竿',
    perkTag: '星鱼 +38% · 反制 +25% · 估值 +18%',
    power: 1560,
    tensionBonus: 30,
    reelSpeedBonus: 2.68,
    rarityLuck: 2.55,
    furyGainBonus: 2.08,
    deepBonus: 0.22,
    coinBonus: 0.18,
    starShinyBonus: 0.38,
    counterBonus: 0.25,
    unlockCoins: 24500,
    upgradeCostBase: 4100,
    rodSpriteKey: 'celestial_rod',
    rodPalette: {
      shaft: '#241c42',
      shaftHighlight: '#f0ce78',
      grip: '#1a1530',
      ring: '#d8b4fe',
      glow: 'rgba(240, 206, 120, 0.66)',
      particle: '#f5dc8e'
    },
    description: '陈师傅汇集七海试钓记录反复修型而成的终极手作竿，柔能化沧龙狂劲，刚能定海眼急流。'
  }
];

export const REELS: (GearItemConfig & { id: ReelTierId })[] = [
  {
    id: 'wood_reel',
    slot: 'reel',
    tier: 0,
    name: '基础纺车轮',
    perkTag: '平稳出线 · 顺手入门',
    power: 28,
    tensionBonus: 0,
    reelSpeedBonus: 1.0,
    rarityLuck: 1.0,
    furyGainBonus: 1.0,
    unlockCoins: 0,
    upgradeCostBase: 75,
    description: '结构朴实耐用的常备纺车轮，海风盐雾下略作擦油便能稳定运转多年。'
  },
  {
    id: 'fine_reel',
    slot: 'reel',
    tier: 1,
    name: '精细浅杯轮',
    perkTag: '刺鱼加成 +10% · 轻巧顺滑',
    power: 58,
    tensionBonus: 3,
    reelSpeedBonus: 1.12,
    rarityLuck: 1.06,
    furyGainBonus: 1.08,
    perfectHookBonus: 0.1,
    unlockCoins: 240,
    upgradeCostBase: 145,
    description: '浅线杯配微调泄力旋钮，出线毫无顿挫，河口细线搏鱼时格外跟手。'
  },
  {
    id: 'alloy_reel',
    slot: 'reel',
    tier: 2,
    name: '高速路亚轮',
    perkTag: '路亚掠食 +18% · 高速收线',
    power: 105,
    tensionBonus: 6,
    reelSpeedBonus: 1.28,
    rarityLuck: 1.12,
    furyGainBonus: 1.16,
    lureBonus: 0.18,
    unlockCoins: 580,
    upgradeCostBase: 270,
    description: '高齿比铝合金双轴承水滴轮，搭配抽停手法能稳定拉出诱鱼泳姿，吸引远洋掠食鱼。'
  },
  {
    id: 'wreck_winch',
    slot: 'reel',
    tier: 3,
    name: '沉船黄铜绞轮',
    perkTag: '反制增效 +16% · 深礁扭矩',
    power: 175,
    tensionBonus: 10,
    reelSpeedBonus: 1.46,
    rarityLuck: 1.2,
    furyGainBonus: 1.26,
    deepBonus: 0.1,
    counterBonus: 0.16,
    unlockCoins: 1420,
    upgradeCostBase: 490,
    description: '厚重黄铜主齿赋予强大低速扭矩，专治钻舱大石斑与暗礁底栖巨物。'
  },
  {
    id: 'turbo_reel',
    slot: 'reel',
    tier: 4,
    name: '重型深海鼓轮',
    perkTag: '路亚 +15% · 深海 +14%',
    power: 275,
    tensionBonus: 13,
    reelSpeedBonus: 1.66,
    rarityLuck: 1.3,
    furyGainBonus: 1.38,
    lureBonus: 0.15,
    deepBonus: 0.14,
    unlockCoins: 2800,
    upgradeCostBase: 820,
    description: '大容量海钓鼓轮内置双碳片刹车，迎战蓝鳍金枪与深海重物时泄力线性稳健。'
  },
  {
    id: 'titan_reel',
    slot: 'reel',
    tier: 5,
    name: '熔核泰坦电绞轮',
    perkTag: '深海寻获 +22% · 反制 +18%',
    power: 410,
    tensionBonus: 17,
    reelSpeedBonus: 1.88,
    rarityLuck: 1.42,
    furyGainBonus: 1.52,
    deepBonus: 0.22,
    counterBonus: 0.18,
    unlockCoins: 5400,
    upgradeCostBase: 1320,
    description: '耐高温钛壳辅助电绞盘，千米深沟起鱼不再力竭，拉升深渊古鱼尤为省力。'
  },
  {
    id: 'quantum_reel',
    slot: 'reel',
    tier: 6,
    name: '极光磁力轮',
    perkTag: '爆气充能 +75% · 星鱼 +14%',
    power: 600,
    tensionBonus: 21,
    reelSpeedBonus: 2.15,
    rarityLuck: 1.56,
    furyGainBonus: 1.75,
    starShinyBonus: 0.14,
    unlockCoins: 10800,
    upgradeCostBase: 2150,
    description: '低温磁阻尼刹车无惧结冰打滑，搏斗中能迅速积攒爆气势能，掌控冰峡大物节奏。'
  },
  {
    id: 'celestial_reel',
    slot: 'reel',
    tier: 7,
    name: '归墟星环绞盘',
    perkTag: '爆气充能 ×2 · 反制 +22% · 星鱼 +20%',
    power: 880,
    tensionBonus: 26,
    reelSpeedBonus: 2.48,
    rarityLuck: 1.74,
    furyGainBonus: 2.0,
    counterBonus: 0.22,
    starShinyBonus: 0.2,
    unlockCoins: 21000,
    upgradeCostBase: 3600,
    description: '以精密行星齿轮组构成的顶阶远洋绞盘，回转静谧而力道深不可测，专为归墟海眼铸就。'
  }
];

export const LINES: (GearItemConfig & { id: LineTierId })[] = [
  {
    id: 'nylon',
    slot: 'line',
    tier: 0,
    name: '柔韧尼龙线',
    perkTag: '弹性护口 · 均衡入门',
    power: 20,
    tensionBonus: 0,
    reelSpeedBonus: 1.0,
    rarityLuck: 1.0,
    furyGainBonus: 1.0,
    unlockCoins: 0,
    upgradeCostBase: 70,
    description: '延展性温和，能吸收小鱼突如其来的窜动，适合作为第一盘出海主线。'
  },
  {
    id: 'moss_pe',
    slot: 'line',
    tier: 1,
    name: '苔绿防磨PE线',
    perkTag: '绿区拓宽 · 抗树根刮擦',
    power: 44,
    tensionBonus: 6,
    reelSpeedBonus: 1.08,
    rarityLuck: 1.05,
    furyGainBonus: 1.05,
    unlockCoins: 210,
    upgradeCostBase: 135,
    description: '表面浸涂防磨树脂并染成河口苔绿，藏匿于红树浑水中既隐蔽又耐礁木摩擦。'
  },
  {
    id: 'braid',
    slot: 'line',
    tier: 2,
    name: '八编大力马线',
    perkTag: '拉力传输 +15% · 承重提升',
    power: 82,
    tensionBonus: 10,
    reelSpeedBonus: 1.15,
    rarityLuck: 1.09,
    furyGainBonus: 1.1,
    unlockCoins: 520,
    upgradeCostBase: 250,
    description: '零延展八股紧编主线，水下轻微顿口都能直传指尖，风浪中收线效率明显改善。'
  },
  {
    id: 'fluoro',
    slot: 'line',
    tier: 3,
    name: '隐形金碳前导线',
    perkTag: '完美刺鱼 +12% · 降低戒心',
    power: 140,
    tensionBonus: 15,
    reelSpeedBonus: 1.22,
    rarityLuck: 1.22,
    furyGainBonus: 1.18,
    perfectHookBonus: 0.12,
    unlockCoins: 1260,
    upgradeCostBase: 450,
    description: '折射率贴近自然海水，让清澈水域里警觉性高的大鱼更愿意放心就饵。'
  },
  {
    id: 'steel_trace',
    slot: 'line',
    tier: 4,
    name: '精编钢丝防咬线',
    perkTag: '反制稳固 +18% · 无惧利齿',
    power: 220,
    tensionBonus: 21,
    reelSpeedBonus: 1.28,
    rarityLuck: 1.28,
    furyGainBonus: 1.26,
    counterBonus: 0.18,
    unlockCoins: 2500,
    upgradeCostBase: 760,
    description: '细股柔韧钢丝前导，专为海狼、双髻鲨与沉船锈铁边界的凶猛搏斗打造。'
  },
  {
    id: 'kevlar',
    slot: 'line',
    tier: 5,
    name: '钛金凯夫拉主线',
    perkTag: '深海耐压 +15% · 高抗过载',
    power: 330,
    tensionBonus: 27,
    reelSpeedBonus: 1.36,
    rarityLuck: 1.38,
    furyGainBonus: 1.36,
    deepBonus: 0.15,
    unlockCoins: 4800,
    upgradeCostBase: 1220,
    description: '高密度芳纶混纺钛丝，承受深渊重物连续闷头依旧不易过载，绿区容错宽裕。'
  },
  {
    id: 'starthread',
    slot: 'line',
    tier: 6,
    name: '星丝隐形线',
    perkTag: '星鱼亲和 +20% · 高阶诱口',
    power: 485,
    tensionBonus: 31,
    reelSpeedBonus: 1.48,
    rarityLuck: 1.58,
    furyGainBonus: 1.48,
    starShinyBonus: 0.2,
    unlockCoins: 9600,
    upgradeCostBase: 1980,
    description: '寒带深水专用微晶单丝，入水几乎隐于冰光，极易收获高阶与星鳞变异个体。'
  },
  {
    id: 'celestial_line',
    slot: 'line',
    tier: 7,
    name: '归墟织星神线',
    perkTag: '星鱼 +28% · 反制 +20% · 极限容错',
    power: 710,
    tensionBonus: 36,
    reelSpeedBonus: 1.64,
    rarityLuck: 1.8,
    furyGainBonus: 1.65,
    starShinyBonus: 0.28,
    counterBonus: 0.2,
    unlockCoins: 18800,
    upgradeCostBase: 3350,
    description: '千股超细合金与深海晶丝交织而成，即使在归墟急流中硬撼太古巨兽也能从容卸力。'
  }
];

export const CHARMS: (GearItemConfig & { id: CharmTierId })[] = [
  {
    id: 'reed_float',
    slot: 'charm',
    tier: 0,
    name: '灵敏芦苇漂',
    perkTag: '完美刺鱼 +10% · 信号清晰',
    power: 12,
    tensionBonus: 3,
    reelSpeedBonus: 1.04,
    rarityLuck: 1.04,
    furyGainBonus: 1.04,
    perfectHookBonus: 0.1,
    unlockCoins: 0,
    upgradeCostBase: 75,
    description: '手工削制的轻质芦苇浮漂，吃铅灵敏，完美刺鱼时能额外削弱一成鱼体耐力。'
  },
  {
    id: 'feather_float',
    slot: 'charm',
    tier: 1,
    name: '海鸥翎羽漂',
    perkTag: '完美刺鱼 +16% · 抗风浪',
    power: 33,
    tensionBonus: 5,
    reelSpeedBonus: 1.07,
    rarityLuck: 1.09,
    furyGainBonus: 1.08,
    perfectHookBonus: 0.16,
    unlockCoins: 260,
    upgradeCostBase: 155,
    description: '天然羽管漆绘醒目漂尾，在河口暗流与碎浪里仍能清晰分辨真实顿口与虚信号。'
  },
  {
    id: 'lume_float',
    slot: 'charm',
    tier: 2,
    name: '夜光深海漂',
    perkTag: '深水鱼获 +18% · 暗水易辨',
    power: 63,
    tensionBonus: 7,
    reelSpeedBonus: 1.1,
    rarityLuck: 1.16,
    furyGainBonus: 1.12,
    deepBonus: 0.18,
    unlockCoins: 620,
    upgradeCostBase: 280,
    description: '内置冷光蓄能管，暮色与夜航时醒目不惊鱼，兼顾深水古鱼与沉箱搜寻。'
  },
  {
    id: 'brass_compass',
    slot: 'charm',
    tier: 3,
    name: '老船长黄铜罗盘',
    perkTag: '渔获估值 +16% · 反制 +12%',
    power: 110,
    tensionBonus: 10,
    reelSpeedBonus: 1.13,
    rarityLuck: 1.22,
    furyGainBonus: 1.18,
    coinBonus: 0.16,
    counterBonus: 0.12,
    unlockCoins: 1480,
    upgradeCostBase: 510,
    description: '历经几代远洋航程的袖珍罗盘，助钓手判准暗流方位，起鱼更有章法。'
  },
  {
    id: 'lucky_bell',
    slot: 'charm',
    tier: 4,
    name: '招财船头铜铃',
    perkTag: '全部渔获售价 +26%',
    power: 175,
    tensionBonus: 12,
    reelSpeedBonus: 1.16,
    rarityLuck: 1.24,
    furyGainBonus: 1.22,
    coinBonus: 0.26,
    unlockCoins: 2700,
    upgradeCostBase: 840,
    description: '沿海商船系在船艏的旧式响铜铃，归港交货时鱼市掌柜见之总会给个爽快好价。'
  },
  {
    id: 'black_pearl',
    slot: 'charm',
    tier: 5,
    name: '深海黑珍珠坠',
    perkTag: '深海 +26% · 星鱼异色 +16%',
    power: 265,
    tensionBonus: 15,
    reelSpeedBonus: 1.2,
    rarityLuck: 1.36,
    furyGainBonus: 1.3,
    deepBonus: 0.26,
    starShinyBonus: 0.16,
    unlockCoins: 5100,
    upgradeCostBase: 1360,
    description: '产自百米深礁巨贝的孔雀绿黑珠，静沉于水下散发出温和折光，深受深渊古鱼偏爱。'
  },
  {
    id: 'star_pendant',
    slot: 'charm',
    tier: 6,
    name: '星海极光挂坠',
    perkTag: '星鱼与异色概率 +34%',
    power: 390,
    tensionBonus: 18,
    reelSpeedBonus: 1.25,
    rarityLuck: 1.48,
    furyGainBonus: 1.38,
    starShinyBonus: 0.34,
    unlockCoins: 9800,
    upgradeCostBase: 2200,
    description: '封存着极地冰晶矿砂的银框坠饰，随竿梢轻晃时似有星芒映水，显著提升星鱼现身机率。'
  },
  {
    id: 'abyss_heart',
    slot: 'charm',
    tier: 7,
    name: '归墟之心护符',
    perkTag: '星鱼 +42% · 估值 +22% · 反制 +22%',
    power: 580,
    tensionBonus: 22,
    reelSpeedBonus: 1.32,
    rarityLuck: 1.65,
    furyGainBonus: 1.5,
    coinBonus: 0.22,
    starShinyBonus: 0.42,
    counterBonus: 0.22,
    unlockCoins: 19600,
    upgradeCostBase: 3750,
    description: '以归墟海眼深处拾获的温润矿晶镶嵌而成，兼具引奇、镇浪与增益估价之效。'
  }
];

export const CHUMS: ChumConfig[] = [
  {
    id: 'bran',
    name: '腥香麦麸窝',
    shortTag: '咬口 +38% · 鱼重 +12%',
    cost: 60,
    casts: 4,
    biteSpeedMult: 1.38,
    weightMult: 1.12,
    highRarityMult: 1.12,
    shinyCrownMult: 1.0,
    particleColor: '#dfb05c',
    description: '持续 4 竿：焙香麦麸拌鱼粉入水即散成雾化带，加快聚鱼与开口节奏，日常出行性价比最高。'
  },
  {
    id: 'shrimp_paste',
    name: '南极虾酱窝',
    shortTag: '咬口 +50% · 鱼重 +22%',
    cost: 125,
    casts: 4,
    biteSpeedMult: 1.5,
    weightMult: 1.22,
    highRarityMult: 1.35,
    shinyCrownMult: 1.15,
    particleColor: '#e8826b',
    description: '持续 4 竿：浓缩鲜虾膏顺潮扩散，在红树河口与近海礁盘的诱口表现格外扎实。'
  },
  {
    id: 'goldfoil',
    name: '金箔诱王窝',
    shortTag: '高阶稀有 ×2.15 · 鱼重 +32%',
    cost: 240,
    casts: 3,
    biteSpeedMult: 1.25,
    weightMult: 1.32,
    highRarityMult: 2.15,
    shinyCrownMult: 1.35,
    particleColor: '#ebbf49',
    description: '持续 3 竿：细碎金鳞片随暗流起伏反光，专引大型巡游鱼群与高品阶稀有鱼种靠近钓点。'
  },
  {
    id: 'fluorescent',
    name: '深海荧光窝',
    shortTag: '异色与金冠 ×2.8 · 稀珍提升',
    cost: 320,
    casts: 3,
    biteSpeedMult: 1.2,
    weightMult: 1.24,
    highRarityMult: 1.68,
    shinyCrownMult: 2.8,
    particleColor: '#56dfe8',
    description: '持续 3 竿：天然深海发光藻粉在水中留下一片幽蓝微光，大幅增加异色变异与高冠巨物现身几率。'
  },
  {
    id: 'blood_chum',
    name: '远洋血腥诱窝',
    shortTag: '鱼重 +52% · 掠食高阶 ×2.4',
    cost: 460,
    casts: 3,
    biteSpeedMult: 1.42,
    weightMult: 1.52,
    highRarityMult: 2.4,
    shinyCrownMult: 1.85,
    particleColor: '#c9433b',
    description: '持续 3 竿：鲭鱼油与深海鱼血调制的重口诱窝，顺风漂出半里便可唤来金枪、旗鱼与巨鲨。'
  },
  {
    id: 'star_kelp',
    name: '归墟星藻秘窝',
    shortTag: '高阶 ×2.95 · 异色与星鱼 ×3.4',
    cost: 780,
    casts: 3,
    biteSpeedMult: 1.35,
    weightMult: 1.48,
    highRarityMult: 2.95,
    shinyCrownMult: 3.4,
    particleColor: '#b992f5',
    description: '持续 3 竿：采自极光冰峡与归墟断层的珍稀发光海藻研磨而成，是追寻神话古鱼与编号星鱼的压箱底窝料。'
  }
];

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
    accentColor: '#e88b6b',
    description: '码头常备的免费鲜虾饵，百搭七海各层鱼种，出航永不缺粮。'
  },
  {
    id: 'sandworm',
    name: '滩涂沙蚕',
    cost: 55,
    packSize: 10,
    predatorBonus: 1.15,
    deepSeaBonus: 1.2,
    rarityBonus: 1.16,
    shinyBonus: 1.08,
    weightBonus: 1.12,
    nightBonus: 1.2,
    accentColor: '#c77f5b',
    description: '退潮泥滩现挖的活沙蚕，腥味自然持久，在红树河口与近岸夜钓时诱口极稳。'
  },
  {
    id: 'spoon',
    name: '拟真路亚亮片',
    cost: 95,
    packSize: 8,
    predatorBonus: 2.0,
    deepSeaBonus: 1.0,
    rarityBonus: 1.28,
    shinyBonus: 1.15,
    weightBonus: 1.18,
    accentColor: '#5cbbe3',
    description: '镜面锤纹金属铁板，水下摆动酷似惊逃小鱼，对鬼头刀、海狼、马鲛等掠食鱼极具吸引力。'
  },
  {
    id: 'live_minnow',
    name: '活体青鳞小鱼',
    cost: 135,
    packSize: 8,
    predatorBonus: 2.35,
    deepSeaBonus: 1.15,
    rarityBonus: 1.38,
    shinyBonus: 1.2,
    weightBonus: 1.32,
    nightBonus: 1.15,
    accentColor: '#72b8a8',
    description: '活水舱现捞的鲜活饵鱼，入水后自然游动，专攻尖吻鲈、巨鲹、金枪与双髻鲨等大型掠食鱼。'
  },
  {
    id: 'glowworm',
    name: '深海夜光虫',
    cost: 165,
    packSize: 8,
    predatorBonus: 1.1,
    deepSeaBonus: 2.25,
    rarityBonus: 1.48,
    shinyBonus: 1.85,
    weightBonus: 1.15,
    nightBonus: 1.65,
    accentColor: '#5ed9a8',
    description: '自带生物冷光的深水沙蚕，在沉船礁、熔岩海沟与夜钓场景里对深海古鱼与异色个体极有奇效。'
  },
  {
    id: 'squid_strip',
    name: '冰鲜鱿鱼条',
    cost: 230,
    packSize: 7,
    predatorBonus: 1.65,
    deepSeaBonus: 2.1,
    rarityBonus: 1.68,
    shinyBonus: 1.35,
    weightBonus: 1.45,
    nightBonus: 1.4,
    accentColor: '#d9a7b8',
    description: '韧性十足不易脱钩的厚切鱿鱼肉，沉底能扛住小鱼闹窝，专等底层石斑、黑鳕与巨比目鱼张口。'
  },
  {
    id: 'golden_bait',
    name: '鎏金龙涎饵',
    cost: 380,
    packSize: 5,
    predatorBonus: 1.75,
    deepSeaBonus: 1.75,
    rarityBonus: 2.2,
    shinyBonus: 2.05,
    weightBonus: 1.42,
    nightBonus: 1.25,
    accentColor: '#e8bc48',
    description: '掺入少量天然龙涎香与金粉搓制的秘饵，气味清醇透水，全面抬升传说鱼与超重个体咬口。'
  },
  {
    id: 'celestial_lure',
    name: '归墟星辉拟饵',
    cost: 680,
    packSize: 5,
    predatorBonus: 2.15,
    deepSeaBonus: 2.35,
    rarityBonus: 2.75,
    shinyBonus: 2.6,
    weightBonus: 1.58,
    nightBonus: 1.85,
    accentColor: '#b992f5',
    description: '以深海发光贝母雕琢的复合拟饵，兼具声波震动与星芒微光，是极光冰峡与归墟海眼的顶级钓饵。'
  }
];

export const POTIONS: PotionConfig[] = [
  {
    id: 'luck_potion',
    name: '船长朗姆秘酿',
    cost: 280,
    durationSec: 240,
    rarityBoost: 1.75,
    speedBoost: 1.0,
    accent: '#e8b44c',
    shortTag: '高品阶与星鱼概率提升 · 4分钟',
    description: '阿海叔私藏的陈年香料朗姆，抿上一口提神暖身，4 分钟内高品阶鱼种与编号星鱼遇口明显提升。'
  },
  {
    id: 'speed_potion',
    name: '浓萃海盐咖啡',
    cost: 220,
    durationSec: 240,
    rarityBoost: 1.08,
    speedBoost: 1.68,
    accent: '#63cfe0',
    shortTag: '咬口与守竿速率 +68% · 4分钟',
    description: '码头早市现煮的双倍海盐黑咖啡，4 分钟内显著加快抛竿回响与鱼群咬钩节奏。'
  },
  {
    id: 'giant_brew',
    name: '远洋鱼油诱剂',
    cost: 310,
    durationSec: 240,
    rarityBoost: 1.18,
    speedBoost: 1.05,
    weightBoost: 1.38,
    accent: '#e0894c',
    shortTag: '单鱼体长与体重 +38% · 4分钟',
    description: '冷压鲭鱼油与海藻精华调和的滴剂，滴于饵面可在 4 分钟内更易吸引大体型巨物与高冠个体。'
  },
  {
    id: 'calm_tonic',
    name: '松香护线膏',
    cost: 240,
    durationSec: 300,
    rarityBoost: 1.05,
    speedBoost: 1.0,
    tensionCalm: 0.28,
    accent: '#6fd4a0',
    shortTag: '张力波动缓和 -28% · 5分钟',
    description: '陈师傅熬制的天然松香涂油，抹在主线与导环上可在 5 分钟内明显降低搏鱼时的张力抖动与过载风险。'
  },
  {
    id: 'market_pass',
    name: '鱼市优先收购函',
    cost: 340,
    durationSec: 300,
    rarityBoost: 1.0,
    speedBoost: 1.0,
    marketBoost: 0.32,
    accent: '#d988a8',
    shortTag: '所有渔获收购价 +32% · 5分钟',
    description: '林姨签发的码头直供收购条，5 分钟内售出活水舱渔获可免去中转抽成，收购价提升 32%。'
  }
];

export const WEATHER_EVENTS: WeatherEventConfig[] = [
  {
    id: 'storm_tide',
    name: '雷暴鱼潮',
    iconKey: 'bolt',
    accent: '#edc44e',
    rarityMult: 1.45,
    speedMult: 1.35,
    starFishMult: 1.45,
    valueMult: 1.18,
    weightMult: 1.15,
    description: '低压雷云压近海面，溶氧上升激发掠食鱼群频繁巡猎，咬钩更快且高品阶几率提升。'
  },
  {
    id: 'aurora_surge',
    name: '极光星潮',
    iconKey: 'sparkle',
    accent: '#7be3f2',
    rarityMult: 1.62,
    speedMult: 1.15,
    starFishMult: 2.35,
    valueMult: 1.28,
    description: '高空磁暴映亮海面，异色个体、神话古鱼与唯一编号星鱼的现身机率大幅提高。'
  },
  {
    id: 'golden_tide',
    name: '黄金大潮',
    iconKey: 'sun',
    accent: '#e8b44c',
    rarityMult: 1.42,
    speedMult: 1.24,
    starFishMult: 1.5,
    valueMult: 1.45,
    description: '暖流携丰沛饵料涌入钓场，鱼体肥美鲜亮，所有渔获在港市的估值额外提高 45%。'
  },
  {
    id: 'fog_tide',
    name: '海雾涨潮',
    iconKey: 'tide',
    accent: '#98c2cf',
    rarityMult: 1.48,
    speedMult: 1.12,
    starFishMult: 1.35,
    valueMult: 1.22,
    weightMult: 1.28,
    description: '浓雾垂落减弱光线戒备，原本藏于深槽的大型底栖鱼与胆小古鱼会靠岸觅食。'
  },
  {
    id: 'feeding_frenzy',
    name: '近海洄游群',
    iconKey: 'fish',
    accent: '#63d4a8',
    rarityMult: 1.26,
    speedMult: 1.62,
    starFishMult: 1.25,
    valueMult: 1.15,
    description: '大群饵鱼被海流推近船舷，各层鱼群争相抢饵，咬口间隔大幅缩短。'
  },
  {
    id: 'star_eclipse',
    name: '星渊朔月潮',
    iconKey: 'moon',
    accent: '#c49ef5',
    rarityMult: 1.72,
    speedMult: 1.18,
    starFishMult: 2.6,
    valueMult: 1.35,
    weightMult: 1.24,
    description: '朔月引力牵动深海涌升流，罕见的深渊巨物与星鳞异体随暗流上浮至可钓水层。'
  }
];

export const CHESTS: ChestConfig[] = [
  {
    id: 'silver',
    name: '深海银箱',
    cost: 180,
    accent: '#9bbbe8',
    badge: '银',
    description: '常在礁盘与沉船外围捞起的水密铁箱，内藏渔币、常规窝料、实用钓饵及 1 至 3 阶渔具部件。'
  },
  {
    id: 'gold',
    name: '鎏金沉箱',
    cost: 560,
    accent: '#e8bc4c',
    badge: '金',
    description: '包铜嵌金的远洋货箱，有更高机会开出 2 至 5 阶进阶渔具图纸、升级材料与高级鱼饵。'
  },
  {
    id: 'legendary',
    name: '星渊秘箱',
    cost: 1680,
    accent: '#d682c4',
    badge: '秘',
    description: '深渊暗流卷出的古老密封箱，必含高阶渔具突破或稀有装备解锁，偶有终极神具图纸现世。'
  }
];

export const BOAT_UPGRADES: BoatUpgradeConfig[] = [
  {
    id: 'livewell_tank',
    name: '活水循环鱼舱',
    subtitle: '充氧保活 · 离港续航',
    iconKey: 'tank',
    maxLevel: 5,
    baseCost: 450,
    costMult: 2.1,
    perLevelTag: '每级活鱼估值 +6% · 离港收益 +15%',
    description: '改造船腹循环进水阀与增氧泵，让远海带回的鱼获依然鲜活如初，同时扩大离港巡航收益。'
  },
  {
    id: 'sonar_finder',
    name: '双频探鱼声呐',
    subtitle: '水层测绘 · 鱼影识别',
    iconKey: 'sonar',
    maxLevel: 5,
    baseCost: 520,
    costMult: 2.15,
    perLevelTag: '每级咬口提速 +8% · 高阶信号 +6%',
    description: '船底加装高低双频换能器，实时勾勒水下鱼群深度与体型回波，帮你更快找准黄金标点。'
  },
  {
    id: 'deck_lamp',
    name: '远洋夜航集鱼灯',
    subtitle: '夜间诱聚 · 趋光增效',
    iconKey: 'lamp',
    maxLevel: 5,
    baseCost: 480,
    costMult: 2.1,
    perLevelTag: '每级夜钓稀有 +12% · 夜间咬口 +10%',
    description: '船舷加装柔和暖光与深蓝双色集鱼灯，入夜后吸引浮游生物与趋光大鱼聚集船下。'
  },
  {
    id: 'galley_ice',
    name: '碎冰保鲜舱',
    subtitle: '锁鲜议价 · 秘酿保效',
    iconKey: 'ice',
    maxLevel: 5,
    baseCost: 600,
    costMult: 2.2,
    perLevelTag: '每级鱼市售价 +7% · 补给持续 +20秒',
    description: '隔热冰舱配合船舱储酒柜，既让大型鱼获保持刺身级品相，也延长各类海员补给的有效时间。'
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
export const CHUM_MAP = Object.fromEntries(CHUMS.map((c) => [c.id, c])) as Record<
  ChumId,
  ChumConfig
>;
export const BAIT_MAP = Object.fromEntries(BAITS.map((b) => [b.id, b])) as Record<
  BaitId,
  BaitConfig
>;
export const POTION_MAP = Object.fromEntries(POTIONS.map((p) => [p.id, p])) as Record<
  PotionId,
  PotionConfig
>;
export const WEATHER_MAP = Object.fromEntries(WEATHER_EVENTS.map((w) => [w.id, w])) as Record<
  WeatherEventId,
  WeatherEventConfig
>;
export const CHEST_MAP = Object.fromEntries(CHESTS.map((c) => [c.id, c])) as Record<
  ChestTier,
  ChestConfig
>;
export const BOAT_UPGRADE_MAP = Object.fromEntries(
  BOAT_UPGRADES.map((u) => [u.id, u])
) as Record<BoatUpgradeId, BoatUpgradeConfig>;
