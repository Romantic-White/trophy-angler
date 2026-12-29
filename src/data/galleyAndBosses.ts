import {
  AquariumThemeId,
  GalleyRecipeConfig,
  GearSynergyConfig,
  GearSynergyId,
  SeaBossConfig,
  SeaBossId,
  SeaId,
  TackleTuningConfig,
  TackleTuningId
} from '../types';

export interface ChefRankConfig {
  level: number;
  title: string;
  xpRequired: number;
  dinerProfitMult: number;
  profitBonus: number;
  perkSummary: string;
}

export interface AquariumThemeConfig {
  id: AquariumThemeId;
  name: string;
  subtitle: string;
  unlockHint: string;
  freeUnlocked: boolean;
  palette: {
    top: string;
    mid: string;
    bottom: string;
    caustic: string;
    sand: string;
    accent: string;
    rock: string;
    kelp: string;
  };
  description: string;
}

export const CHEF_RANKS: ChefRankConfig[] = [
  {
    level: 1,
    title: '船舱帮厨',
    xpRequired: 0,
    dinerProfitMult: 1.0,
    profitBonus: 0,
    perkSummary: '掌握清蒸与椒盐基础火候，渔港小灶正式开张'
  },
  {
    level: 2,
    title: '渔港切配',
    xpRequired: 90,
    dinerProfitMult: 1.04,
    profitBonus: 0.04,
    perkSummary: '堂食出菜收益 +4% · 解锁炙烧冷盘与河口砂锅煲'
  },
  {
    level: 3,
    title: '礁湾灶师',
    xpRequired: 240,
    dinerProfitMult: 1.08,
    profitBonus: 0.08,
    perkSummary: '堂食出菜收益 +8% · 解锁酱焖尖吻鲈与炭火鱼排'
  },
  {
    level: 4,
    title: '潮汐掌勺',
    xpRequired: 460,
    dinerProfitMult: 1.12,
    profitBonus: 0.12,
    perkSummary: '堂食出菜收益 +12% · 解锁琥珀海鳗炭烤与柑橘冷渍'
  },
  {
    level: 5,
    title: '远洋厨长',
    xpRequired: 780,
    dinerProfitMult: 1.16,
    profitBonus: 0.16,
    perkSummary: '堂食出菜收益 +16% · 解锁厚切蓝鳍刺身与黑鳕浓汤'
  },
  {
    level: 6,
    title: '鲜味名厨',
    xpRequired: 1220,
    dinerProfitMult: 1.2,
    profitBonus: 0.2,
    perkSummary: '堂食出菜收益 +20% · 解锁巨石斑鱼头煲与岩盐焗斑'
  },
  {
    level: 7,
    title: '深海炙匠',
    xpRequired: 1800,
    dinerProfitMult: 1.24,
    profitBonus: 0.24,
    perkSummary: '堂食出菜收益 +24% · 解锁沉船全鱼席与深渊鮟鱇肝锅'
  },
  {
    level: 8,
    title: '极鲜大厨',
    xpRequired: 2550,
    dinerProfitMult: 1.28,
    profitBonus: 0.28,
    perkSummary: '堂食出菜收益 +28% · 解锁幽灵鱿炙排与极光红点鲑拼盘'
  },
  {
    level: 9,
    title: '七海食尊',
    xpRequired: 3500,
    dinerProfitMult: 1.32,
    profitBonus: 0.32,
    perkSummary: '堂食出菜收益 +32% · 解锁冰渊比目鱼与星渊剑鱼排'
  },
  {
    level: 10,
    title: '沧溟御厨',
    xpRequired: 4700,
    dinerProfitMult: 1.36,
    profitBonus: 0.36,
    perkSummary: '堂食出菜收益 +36% · 解锁太古鲟金汤羹与星海龙皇御宴'
  }
];

export const GALLEY_RECIPES: GalleyRecipeConfig[] = [
  // =========================================================
  // 1. 碧浪珊瑚湾 coral (3 dishes)
  // =========================================================
  {
    id: 'dish_coral_steamed_catch',
    name: '蒜蓉清蒸珊瑚杂鱼',
    category: 'stew',
    seaId: 'coral',
    minChefLevel: 1,
    requiredFishIds: [],
    requiredAnyFromSea: 'coral',
    requiredCount: 2,
    servePriceMult: 1.65,
    baseServeBonus: 45,
    chefXp: 28,
    mealBuff: {
      casts: 5,
      biteSpeedMult: 1.16,
      valueMult: 1.08,
      summary: '咬口提速 +16% · 渔获估值 +8%（5 竿）'
    },
    flavorText:
      '刚离水的礁边鲜鱼只抹粗海盐，铺满金黄炸蒜与嫩姜丝大火滚蒸六分钟，揭盖淋一勺滚烫葱油，鲜得能连汤拌两碗糙米饭。'
  },
  {
    id: 'dish_coral_pepper_snapper',
    name: '椒盐红鲷酥',
    category: 'grill',
    seaId: 'coral',
    minChefLevel: 1,
    requiredFishIds: ['red_snapper'],
    requiredCount: 1,
    servePriceMult: 1.78,
    baseServeBonus: 68,
    chefXp: 38,
    mealBuff: {
      casts: 6,
      tensionBonus: 8,
      biteSpeedMult: 1.1,
      summary: '绿区拓宽 +8 · 咬口提速 +10%（6 竿）'
    },
    flavorText:
      '金目红鲷改十字花刀，薄拍番薯淀粉下油锅炸到鱼骨酥脆、鱼肉仍嫩，起锅撒一把现磨花椒海盐，配冰麦茶再顺口不过。'
  },
  {
    id: 'dish_coral_mahi_roll',
    name: '霓虹鬼头刀炙烧卷',
    category: 'sashimi',
    seaId: 'coral',
    minChefLevel: 2,
    requiredFishIds: ['mahi_mahi'],
    requiredCount: 1,
    servePriceMult: 1.92,
    baseServeBonus: 115,
    chefXp: 55,
    mealBuff: {
      casts: 6,
      rarityMult: 1.22,
      counterBonus: 0.14,
      summary: '稀有倍率 +22% · 反制伤害 +14%（6 竿）'
    },
    flavorText:
      '取鬼头刀紧实背柳切片微炙出焦香，卷入青柠丝与海葡萄，入口先是果酸清冽，后段回荡着表层掠食鱼独有的甘鲜。'
  },

  // =========================================================
  // 2. 雾影红树湾 mangrove (3 dishes)
  // =========================================================
  {
    id: 'dish_mangrove_estuary_pot',
    name: '红树湾姜葱鲜鱼煲',
    category: 'stew',
    seaId: 'mangrove',
    minChefLevel: 2,
    requiredFishIds: [],
    requiredAnyFromSea: 'mangrove',
    requiredCount: 2,
    servePriceMult: 1.75,
    baseServeBonus: 95,
    chefXp: 48,
    mealBuff: {
      casts: 6,
      tensionBonus: 10,
      valueMult: 1.14,
      summary: '绿区拓宽 +10 · 渔获估值 +14%（6 竿）'
    },
    flavorText:
      '咸淡水交界的河口鲜货下砂锅，以老姜、红葱头与半杯米酒焖出浓白鱼汁，驱散红树晨雾里的湿寒最管用。'
  },
  {
    id: 'dish_mangrove_braised_barramundi',
    name: '红树酱焖尖吻鲈',
    category: 'stew',
    seaId: 'mangrove',
    minChefLevel: 3,
    requiredFishIds: ['barramundi'],
    requiredCount: 1,
    servePriceMult: 1.95,
    baseServeBonus: 155,
    chefXp: 70,
    mealBuff: {
      casts: 7,
      weightMult: 1.2,
      counterBonus: 0.16,
      summary: '单鱼体重 +20% · 反制伤害 +16%（7 竿）'
    },
    flavorText:
      '银冠尖吻鲈煎至鱼皮金黄起泡，倒进码头手工发酵的黄豆海鲜酱小火收汁，鱼腹厚润胶滑，夹一筷子便颤巍巍挂满浓酱。'
  },
  {
    id: 'dish_mangrove_charcoal_eel',
    name: '炭烤红树琥珀鳗',
    category: 'grill',
    seaId: 'mangrove',
    minChefLevel: 4,
    requiredFishIds: ['golden_eel'],
    requiredCount: 1,
    servePriceMult: 2.12,
    baseServeBonus: 230,
    chefXp: 95,
    mealBuff: {
      casts: 7,
      rarityMult: 1.28,
      bossChanceMult: 1.45,
      summary: '稀有倍率 +28% · 海域霸主遇率 ×1.45（7 竿）'
    },
    flavorText:
      '琥珀海鳗剖骨切厚段，架在红树枯枝炭火上反复刷三遍焦糖鱼露汁，烤到表皮微焦滋滋冒油，香气能顺着码头飘出半条街。'
  },

  // =========================================================
  // 3. 暴风黄金峡 storm (3 dishes)
  // =========================================================
  {
    id: 'dish_storm_mackerel_steak',
    name: '炭火马鲛鱼排',
    category: 'grill',
    seaId: 'storm',
    minChefLevel: 3,
    requiredFishIds: ['king_mackerel'],
    requiredCount: 1,
    servePriceMult: 1.88,
    baseServeBonus: 140,
    chefXp: 68,
    mealBuff: {
      casts: 7,
      biteSpeedMult: 1.24,
      tensionBonus: 8,
      summary: '咬口提速 +24% · 绿区拓宽 +8（7 竿）'
    },
    flavorText:
      '狂涛马鲛切两指厚大排，抹黑胡椒与烟熏海盐在铁板上煎出硬脆焦边，挤半颗酸橘汁解腻，是迎战黄金峡风浪前最顶饿的水手硬菜。'
  },
  {
    id: 'dish_storm_amberjack_ceviche',
    name: '峡口柑橘渍金带鰤',
    category: 'sashimi',
    seaId: 'storm',
    minChefLevel: 4,
    requiredFishIds: ['yellowtail_amber'],
    requiredCount: 1,
    servePriceMult: 2.04,
    baseServeBonus: 210,
    chefXp: 88,
    mealBuff: {
      casts: 7,
      counterBonus: 0.22,
      biteSpeedMult: 1.15,
      summary: '反制伤害 +22% · 咬口提速 +15%（7 竿）'
    },
    flavorText:
      '金带鰤王紧实侧腹切薄片，以海风青橘汁、红洋葱与碎芫荽短渍十五分钟，脆弹鲜辣直冲天灵，在颠簸甲板上吃最提神。'
  },
  {
    id: 'dish_storm_bluefin_sashimi',
    name: '黄金峡厚切蓝鳍刺身',
    category: 'sashimi',
    seaId: 'storm',
    minChefLevel: 5,
    requiredFishIds: ['bluefin_tuna'],
    requiredCount: 1,
    servePriceMult: 2.26,
    baseServeBonus: 320,
    chefXp: 125,
    mealBuff: {
      casts: 8,
      rarityMult: 1.32,
      weightMult: 1.24,
      valueMult: 1.16,
      summary: '稀有 +32% · 体重 +24% · 估值 +16%（8 竿）'
    },
    flavorText:
      '碎冰镇透的蓝鳍大腹厚切落盘，雪花脂纹如晚霞铺陈，轻蘸山葵酱油入口即化，满口丰腴回甘让港里挑剔的老买手也连连点头。'
  },

  // =========================================================
  // 4. 沉船礁墓场 wreck (3 dishes)
  // =========================================================
  {
    id: 'dish_wreck_cod_chowder',
    name: '沉船黑鳕奶油浓汤',
    category: 'stew',
    seaId: 'wreck',
    minChefLevel: 5,
    requiredFishIds: ['wreck_cod'],
    requiredCount: 1,
    servePriceMult: 2.02,
    baseServeBonus: 245,
    chefXp: 105,
    mealBuff: {
      casts: 7,
      tensionBonus: 14,
      biteSpeedMult: 1.14,
      summary: '绿区拓宽 +14 · 咬口提速 +14%（7 竿）'
    },
    flavorText:
      '沉船黑鳕块与烟熏培根、海岛土豆同熬，收尾冲入温热淡奶油与百里香，稠厚暖胃，深夜守沉船暗礁时喝上一碗浑身都稳。'
  },
  {
    id: 'dish_wreck_grouper_pot',
    name: '秘制石斑鱼头煲',
    category: 'stew',
    seaId: 'wreck',
    minChefLevel: 6,
    requiredFishIds: ['goliath_grouper'],
    requiredCount: 1,
    servePriceMult: 2.22,
    baseServeBonus: 350,
    chefXp: 138,
    mealBuff: {
      casts: 8,
      weightMult: 1.28,
      counterBonus: 0.24,
      bossChanceMult: 1.5,
      summary: '体重 +28% · 反制 +24% · 霸主遇率 ×1.5（8 竿）'
    },
    flavorText:
      '船骸巨石斑鱼头斩大块配蒜子、干葱与陈年柱侯酱猛火焗透，颊肉弹滑、鱼唇满是丰厚胶质，滚烫上桌时锅边还滋滋作响。'
  },
  {
    id: 'dish_wreck_reef_banquet',
    name: '古船礁风味全鱼席',
    category: 'feast',
    seaId: 'wreck',
    minChefLevel: 7,
    requiredFishIds: [],
    requiredAnyFromSea: 'wreck',
    requiredCount: 3,
    servePriceMult: 2.34,
    baseServeBonus: 420,
    chefXp: 165,
    mealBuff: {
      casts: 8,
      valueMult: 1.28,
      rarityMult: 1.26,
      summary: '渔获估值 +28% · 稀有倍率 +26%（8 竿）'
    },
    flavorText:
      '取沉船礁三味鲜获一烤一焖一做冷盘，佐以朗姆酒焦糖洋葱与脆海苔饼，仿照老航海志里的凯旋水手宴摆满整张橡木长桌。'
  },

  // =========================================================
  // 5. 幽蓝熔岩海沟 abyss (3 dishes)
  // =========================================================
  {
    id: 'dish_abyss_crimson_grill',
    name: '火山岩盐烤赤帝斑',
    category: 'grill',
    seaId: 'abyss',
    minChefLevel: 6,
    requiredFishIds: ['emperor_grouper'],
    requiredCount: 1,
    servePriceMult: 2.16,
    baseServeBonus: 360,
    chefXp: 148,
    mealBuff: {
      casts: 8,
      tensionBonus: 16,
      weightMult: 1.22,
      summary: '绿区拓宽 +16 · 体重 +22%（8 竿）'
    },
    flavorText:
      '赤帝红斑裹上厚厚一层火山粗盐与迷迭香慢烘，敲开滚烫盐壳的瞬间热气携鲜香扑面，深海红斑的肉丝白净紧弹、不带一丝土腥。'
  },
  {
    id: 'dish_abyss_angler_hotpot',
    name: '深渊鮟鱇肝暖锅',
    category: 'stew',
    seaId: 'abyss',
    minChefLevel: 7,
    requiredFishIds: ['abyss_angler'],
    requiredCount: 1,
    servePriceMult: 2.36,
    baseServeBonus: 490,
    chefXp: 190,
    mealBuff: {
      casts: 8,
      rarityMult: 1.38,
      bossChanceMult: 1.65,
      tensionBonus: 12,
      summary: '稀有 +38% · 霸主 ×1.65 · 绿区 +12（8 竿）'
    },
    flavorText:
      '提灯鮟鱇肥腴如鹅肝的鱼肝先蒸后煎，溶进赤味噌与昆布高汤里慢煮鱼骨和深海豆腐，入口醇厚温润，是深潜海沟前最补元气的夜宵。'
  },
  {
    id: 'dish_abyss_squid_teppan',
    name: '炙烤幽灵鱿墨香排',
    category: 'grill',
    seaId: 'abyss',
    minChefLevel: 8,
    requiredFishIds: ['vampire_squid'],
    requiredCount: 1,
    servePriceMult: 2.45,
    baseServeBonus: 560,
    chefXp: 215,
    mealBuff: {
      casts: 9,
      biteSpeedMult: 1.28,
      counterBonus: 0.28,
      valueMult: 1.2,
      summary: '咬口 +28% · 反制 +28% · 估值 +20%（9 竿）'
    },
    flavorText:
      '绯红幽灵鱿改密刀花刷蒜香橄榄油猛火快炙，卷曲瞬间浇上陈醋辣油与焦脆海葱，外韧内嫩、越嚼越鲜。'
  },

  // =========================================================
  // 6. 极光星海冰峡 aurora (3 dishes)
  // =========================================================
  {
    id: 'dish_aurora_char_platter',
    name: '极光红点鲑刺身拼盘',
    category: 'sashimi',
    seaId: 'aurora',
    minChefLevel: 8,
    requiredFishIds: ['arctic_char'],
    requiredCount: 1,
    servePriceMult: 2.35,
    baseServeBonus: 540,
    chefXp: 210,
    mealBuff: {
      casts: 9,
      rarityMult: 1.4,
      biteSpeedMult: 1.22,
      summary: '稀有倍率 +40% · 咬口提速 +22%（9 竿）'
    },
    flavorText:
      '冰川冷水养出的霜霞红点鲑脂层洁净如凝霜，薄切片码在碎冰与松针上，配少许冷压柠檬油和海盐花，清甜爽利宛如极夜寒风。'
  },
  {
    id: 'dish_aurora_halibut_roast',
    name: '黄油香草煎冰渊比目鱼',
    category: 'grill',
    seaId: 'aurora',
    minChefLevel: 9,
    requiredFishIds: ['glacial_halibut'],
    requiredCount: 1,
    servePriceMult: 2.52,
    baseServeBonus: 670,
    chefXp: 255,
    mealBuff: {
      casts: 9,
      weightMult: 1.35,
      tensionBonus: 18,
      counterBonus: 0.25,
      summary: '体重 +35% · 绿区 +18 · 反制 +25%（9 竿）'
    },
    flavorText:
      '厚切冰渊比目鱼鳍边与雪白鱼柳以发酵黄油小火浇淋，煎出坚果香气后点缀酸豆与莳萝，软糯油脂与弹牙鱼肉交织得恰到好处。'
  },
  {
    id: 'dish_aurora_ice_feast',
    name: '极夜冰峡鲜肴双拼宴',
    category: 'feast',
    seaId: 'aurora',
    minChefLevel: 9,
    requiredFishIds: [],
    requiredAnyFromSea: 'aurora',
    requiredCount: 3,
    servePriceMult: 2.58,
    baseServeBonus: 720,
    chefXp: 275,
    mealBuff: {
      casts: 9,
      valueMult: 1.35,
      rarityMult: 1.35,
      bossChanceMult: 1.7,
      summary: '估值 +35% · 稀有 +35% · 霸主 ×1.7（9 竿）'
    },
    flavorText:
      '汇集极光冰峡三种冷水鲜鱼，冷炙刺身与奶香焗烤并陈一席，再温一壶香料苹果酒，连远航归来的老船长都会多坐半宿。'
  },

  // =========================================================
  // 7. 归墟星渊 celestial (3 dishes)
  // =========================================================
  {
    id: 'dish_celestial_swordfish_grill',
    name: '星渊炭炙彗尾剑鱼排',
    category: 'grill',
    seaId: 'celestial',
    minChefLevel: 9,
    requiredFishIds: ['comet_swordfish'],
    requiredCount: 1,
    servePriceMult: 2.6,
    baseServeBonus: 780,
    chefXp: 300,
    mealBuff: {
      casts: 10,
      biteSpeedMult: 1.3,
      counterBonus: 0.32,
      weightMult: 1.3,
      summary: '咬口 +30% · 反制 +32% · 体重 +30%（10 竿）'
    },
    flavorText:
      '彗尾剑鱼脊肉密实如上等牛排，炭炉高温锁汁后刷黑松露海盐与陈年雪莉醋，切开时肉汁澄亮丰沛，嚼劲十足。'
  },
  {
    id: 'dish_celestial_sturgeon_feast',
    name: '星甲太古鲟金汤御羹',
    category: 'feast',
    seaId: 'celestial',
    minChefLevel: 10,
    requiredFishIds: ['astral_sturgeon'],
    requiredCount: 1,
    servePriceMult: 2.68,
    baseServeBonus: 860,
    chefXp: 340,
    mealBuff: {
      casts: 10,
      rarityMult: 1.5,
      valueMult: 1.36,
      tensionBonus: 20,
      summary: '稀有 +50% · 估值 +36% · 绿区 +20（10 竿）'
    },
    flavorText:
      '太古鲟筋骨文火熬足六小时吊出琥珀色浓胶高汤，撇去浮油后佐以鲜嫩鱼片与鲜菌，汤色澄明却浓醇挂唇，一盅便见真章。'
  },
  {
    id: 'dish_celestial_dragon_banquet',
    name: '星海龙皇御宴',
    category: 'feast',
    seaId: 'celestial',
    minChefLevel: 10,
    requiredFishIds: ['abyssal_leviathan'],
    requiredCount: 1,
    servePriceMult: 2.75,
    baseServeBonus: 950,
    chefXp: 450,
    mealBuff: {
      casts: 10,
      rarityMult: 1.65,
      weightMult: 1.42,
      biteSpeedMult: 1.28,
      tensionBonus: 22,
      counterBonus: 0.35,
      valueMult: 1.4,
      bossChanceMult: 2.0,
      summary: '全维巅峰增益 · 稀有 +65% · 霸主遇率 ×2.0（10 竿）'
    },
    flavorText:
      '以归墟沧龙珍稀脊脂与七海精选海味合烹的传世大宴，冷盘、炙烤、清汤与烩盅四道递进，凡尝过这席御宴的港客，十年后仍记得那股直透肺腑的沧溟余鲜。'
  }
];

export const GALLEY_RECIPE_MAP: Record<string, GalleyRecipeConfig> = Object.fromEntries(
  GALLEY_RECIPES.map((recipe) => [recipe.id, recipe])
);

export const SEA_BOSSES: SeaBossConfig[] = [
  {
    id: 'boss_coral_koi',
    seaId: 'coral',
    speciesId: 'imperial_dragon_koi',
    epithet: '珊瑚古皇',
    name: '赤金鳞皇 · 龙锦老祖',
    summonHint:
      '拂晓或黄昏在碧浪珊瑚湾使用浮漂台钓，投撒金箔诱王窝并命中精准落点，最易惊动巡游内礁的赤金鳞皇。',
    preferredTimes: ['dawn', 'dusk'],
    preferredStyle: 'float',
    preferredChum: 'goldfoil',
    weightMult: 1.55,
    staminaMult: 1.65,
    rewardCoins: 1400,
    rewardXp: 260,
    rewardEssence: 18,
    relicName: '鳞皇护符',
    relicDesc: '常驻生效：全海域咬口提速 +10%，暖金鳞辉悄然引聚近岸鱼群。',
    relicEffect: {
      biteSpeed: 0.1
    },
    phase1Callout: '珊瑚礁盘骤然映起一片赤金流影，龙锦老祖摆尾破浪而来！',
    phase2Callout: '赤金鳞皇腾跃水面掀翻浪花，金鳞映日甩头脱钩之势陡增！',
    phase3Callout: '古皇沉腰绕礁作最后冲刺，守住浮漂线组节奏便可定乾坤！'
  },
  {
    id: 'boss_mangrove_saw',
    seaId: 'mangrove',
    speciesId: 'sawfish_king',
    epithet: '红树孤影',
    name: '断锯独眼 · 红树古锯王',
    summonHint:
      '黄昏或夜间深入雾影红树湾主潮沟，改用深水底钓配南极虾酱窝沉底守候，最易唤出盘踞根底的古锯王。',
    preferredTimes: ['dusk', 'night'],
    preferredStyle: 'bottom',
    preferredChum: 'shrimp_paste',
    weightMult: 1.6,
    staminaMult: 1.75,
    rewardCoins: 2400,
    rewardXp: 380,
    rewardEssence: 26,
    relicName: '锯骨船锚',
    relicDesc: '常驻生效：搏鱼张力绿区永久拓宽 +10，根区暗流控线更加沉稳。',
    relicEffect: {
      tensionBonus: 10
    },
    phase1Callout: '浑浊潮沟底泛起连串浊泡，一道残缺长锯横扫泥床咬住了底钩！',
    phase2Callout: '红树古锯王猛力横劈长吻，死命朝盘错树根深处拖拽主线！',
    phase3Callout: '浊水翻涌如沸，古锯王贴底沉压拼死相抗，稳住泄力别让它钻根！'
  },
  {
    id: 'boss_storm_marlin',
    seaId: 'storm',
    speciesId: 'electric_marlin',
    epithet: '雷暴霸主',
    name: '破浪雷枪 · 黄金百尺旗',
    summonHint:
      '白昼或黄昏航入暴风黄金峡急流区，启用路亚抽停并投撒远洋血腥诱窝，极易引来疾驰破浪的黄金百尺旗。',
    preferredTimes: ['day', 'dusk'],
    preferredStyle: 'lure',
    preferredChum: 'blood_chum',
    weightMult: 1.65,
    staminaMult: 1.85,
    rewardCoins: 4200,
    rewardXp: 540,
    rewardEssence: 36,
    relicName: '雷霆风标',
    relicDesc: '常驻生效：搏鱼反制伤害提升 +15%，大鱼疾冲跃水时反压更利落。',
    relicEffect: {
      counterBonus: 0.15
    },
    phase1Callout: '金浪峰顶劈开一道靛蓝利刃，百尺旗鱼以惊雷之速截咬拟饵！',
    phase2Callout: '破浪雷枪连番腾空洗鳃，渔轮泄力尖啸不止，抓紧反制窗口压竿！',
    phase3Callout: '狂风卷起白雾，雷暴霸主展开满帆做绝命远奔，切忌硬顶硬拽！'
  },
  {
    id: 'boss_wreck_grouper',
    seaId: 'wreck',
    speciesId: 'goliath_grouper',
    epithet: '沉船守望',
    name: '幽舵老斑 · 百年船骸巨兽',
    summonHint:
      '深夜或拂晓前往沉船礁墓场，以深水底钓配金箔诱王窝贴近旧旗舰龙骨守候，能惊出独霸船舱的幽舵老斑。',
    preferredTimes: ['night', 'dawn'],
    preferredStyle: 'bottom',
    preferredChum: 'goldfoil',
    weightMult: 1.7,
    staminaMult: 1.95,
    rewardCoins: 6800,
    rewardXp: 760,
    rewardEssence: 48,
    relicName: '沉金罗盘芯',
    relicDesc: '常驻生效：全部渔获估值提升 +12%，百年商船的旧金运随你入账。',
    relicEffect: {
      valueBonus: 0.12
    },
    phase1Callout: '水下传来沉闷如古钟的鱼鳔轰鸣，旗舰船舱深处的百年巨斑张口吞钩！',
    phase2Callout: '幽舵老斑巨尾一摆直坠铁壳舱门，线组紧绷如弓弦！',
    phase3Callout: '沉船暗流倒卷，巨兽借船骸死压水底，寸寸顶起方能令其离舱！'
  },
  {
    id: 'boss_abyss_shark',
    seaId: 'abyss',
    speciesId: 'magma_shark',
    epithet: '热泉暴君',
    name: '熔核断齿 · 黑曜深渊巨鲨',
    summonHint:
      '黄昏或深夜在幽蓝熔岩海沟使用路亚抽停，配合远洋血腥诱窝唤醒热泉暗流，最易引来暴戾的熔核断齿。',
    preferredTimes: ['night', 'dusk'],
    preferredStyle: 'lure',
    preferredChum: 'blood_chum',
    weightMult: 1.75,
    staminaMult: 2.08,
    rewardCoins: 10800,
    rewardXp: 1080,
    rewardEssence: 64,
    relicName: '黑曜齿坠',
    relicDesc: '常驻生效：高品阶与稀有鱼遇口概率提升 +14%，深渊暴君的威压引动大物。',
    relicEffect: {
      rarityBonus: 0.14
    },
    phase1Callout: '热液断层腾起暗红碎火，满身疤痕的黑曜深渊巨鲨自裂谷扑咬而出！',
    phase2Callout: '熔核断齿狂暴甩头撕扯钢线，深沟寒流被搅出剧烈暗涌！',
    phase3Callout: '热泉暴君俯冲百米做垂死反扑，盯紧每次反制与爆气节点一举镇压！'
  },
  {
    id: 'boss_aurora_oarfish',
    seaId: 'aurora',
    speciesId: 'golden_oarfish',
    epithet: '极夜织星',
    name: '冰冠银缎 · 九米极光皇带',
    summonHint:
      '夜间或拂晓在极光星海冰峡采用深水底钓，投撒归墟星藻秘窝引动寒流涌升，便有机会亲见九米银缎浮空。',
    preferredTimes: ['night', 'dawn'],
    preferredStyle: 'bottom',
    preferredChum: 'star_kelp',
    weightMult: 1.8,
    staminaMult: 2.2,
    rewardCoins: 16500,
    rewardXp: 1480,
    rewardEssence: 84,
    relicName: '极光冰棱',
    relicDesc: '常驻生效：唯一编号星鱼与异色变异概率提升 +18%，冰棱折光映出极海奇鳞。',
    relicEffect: {
      starBonus: 0.18
    },
    phase1Callout: '极光垂落冰隙之间，一道九米银绸般的修长巨影缓缓缠上深水线组！',
    phase2Callout: '冰冠银缎昂起朱红冠棘破冰跃空，冰晶随长躯甩动漫天飞洒！',
    phase3Callout: '寒带深湾暗流奔涌，极夜织星在冰壁间曲折疾游，以柔克刚方能收服！'
  },
  {
    id: 'boss_celestial_leviathan',
    seaId: 'celestial',
    speciesId: 'abyssal_leviathan',
    epithet: '归墟古王',
    name: '太古海眼 · 沧溟巨灵',
    summonHint:
      '全天候皆可于归墟星渊寻其影迹；以路亚抽停配归墟星藻秘窝深入海眼漩涡，方能唤动沉眠太古的沧溟巨灵。',
    preferredTimes: ['night', 'dawn', 'dusk', 'day'],
    preferredStyle: 'lure',
    preferredChum: 'star_kelp',
    weightMult: 1.9,
    staminaMult: 2.4,
    rewardCoins: 28000,
    rewardXp: 2200,
    rewardEssence: 120,
    relicName: '归墟海心印',
    relicDesc: '常驻生效：全战力 +120 · 稀有遇口 +12% · 渔获估值 +10%，七海古流皆为你让路。',
    relicEffect: {
      allPower: 120,
      rarityBonus: 0.12,
      valueBonus: 0.1
    },
    phase1Callout: '归墟海眼漩涡骤停一瞬，山脊般的墨金古鳞浮出星潮，沧溟巨灵苏醒！',
    phase2Callout: '太古海眼翻腾起滔天星浪，巨灵横扫深渊水流，每寸收线皆如拔山！',
    phase3Callout: '海天星辉共鸣震颤，沧溟巨灵倾尽太古余威作最终一搏，守住心神定鼎七海！'
  }
];

export const SEA_BOSS_MAP: Record<SeaBossId, SeaBossConfig> = Object.fromEntries(
  SEA_BOSSES.map((boss) => [boss.id, boss])
) as Record<SeaBossId, SeaBossConfig>;

export const SEA_BOSS_BY_SEA: Record<SeaId, SeaBossConfig> = Object.fromEntries(
  SEA_BOSSES.map((boss) => [boss.seaId, boss])
) as Record<SeaId, SeaBossConfig>;

export const GEAR_SYNERGIES: GearSynergyConfig[] = [
  {
    id: 'iso_precision',
    name: '河口精控流',
    tag: '台钓连携',
    requirementDesc:
      '浮漂台钓 + 任意 2 件精准系渔具（红树矶钓竿 / 精细浅杯轮 / 隐形金碳前导线 / 芦苇漂或翎羽漂）',
    effectDesc: '完美刺鱼额外削减鱼体耐力 +18% · 搏鱼绿区 +8 · 咬口提速 +12%',
    accent: '#6fd4a0'
  },
  {
    id: 'storm_lure',
    name: '疾风路亚流',
    tag: '猎巨连携',
    requirementDesc:
      '路亚抽停 + 任意 2 件掠食速攻渔具（碳纤维海钓竿 / 高速路亚轮 / 重型深海鼓轮 / 大力马线或钢丝防咬线）',
    effectDesc: '掠食鱼遇口 +25% · 爆气充能速度 +20% · 反制伤害 +15%',
    accent: '#5cbbe3'
  },
  {
    id: 'abyss_treasure',
    name: '深渊探宝流',
    tag: '底钓连携',
    requirementDesc:
      '深水底钓 + 任意 2 件深海重装渔具（沉船重拖竿 / 熔岩龙脊竿 / 黄铜绞轮 / 泰坦电绞轮 / 凯夫拉线 / 夜光漂或黑珍珠坠）',
    effectDesc: '深海鱼与海底沉箱率 +28% · 反制伤害 +18% · 单鱼体重 +15%',
    accent: '#f2784b'
  },
  {
    id: 'star_night',
    name: '星夜寻鳞流',
    tag: '异色连携',
    requirementDesc:
      '装备任意 2 件星渊或归墟系渔具（星渊海皇竿、极光磁力轮、星丝线、极光挂坠及归墟神具）',
    effectDesc: '唯一编号星鱼与异色变异率 +32% · 夜间与极光时段稀有遇口 +22%',
    accent: '#b992f5'
  },
  {
    id: 'golden_merchant',
    name: '鎏金满舱流',
    tag: '商贸连携',
    requirementDesc:
      '装备任意 2 件商贸估价系渔具（鎏金远投竿 / 归墟定海神竿 / 黄铜罗盘 / 招财船头铜铃 / 归墟之心护符）',
    effectDesc: '全部渔获估值 +24% · 高冠巨物率 +16% · 港市风向溢价进一步放大',
    accent: '#e8b64f'
  },
  {
    id: 'sovereign_hunter',
    name: '霸主破势流',
    tag: '讨伐连携',
    requirementDesc:
      '装备任意 2 件高阶反制重装渔具（沉船重拖竿 / 熔岩龙脊竿 / 归墟定海神竿 / 黄铜绞轮 / 泰坦电绞轮 / 星环绞盘 / 钢丝防咬线 / 织星神线）',
    effectDesc: '海域霸主遇率 ×1.35 · 对霸主与传说大物反制伤害 +25% · 爆气斩杀强化',
    accent: '#e66e7e'
  }
];

export const GEAR_SYNERGY_MAP: Record<GearSynergyId, GearSynergyConfig> = Object.fromEntries(
  GEAR_SYNERGIES.map((synergy) => [synergy.id, synergy])
) as Record<GearSynergyId, GearSynergyConfig>;

export const TACKLE_TUNINGS: TackleTuningConfig[] = [
  {
    id: 'wind_cast',
    name: '破风导环校直',
    rarity: 'rare',
    effectDesc: '咬口等待缩短 -14% · 抛投精准金圈容错加宽',
    accent: '#63cfe0'
  },
  {
    id: 'silk_drag',
    name: '丝滑碳片泄力',
    rarity: 'rare',
    effectDesc: '搏鱼绿区宽度 +10 · 泄力输出更柔和，不易骤然过载',
    accent: '#6fd4a0'
  },
  {
    id: 'quick_strike',
    name: '快弹竿梢配重',
    rarity: 'rare',
    effectDesc: '完美刺鱼判定放宽 · 刺鱼瞬间额外削减 14% 鱼体耐力',
    accent: '#78cce8'
  },
  {
    id: 'steady_hand',
    name: '防滑麻绳缠把',
    rarity: 'rare',
    effectDesc: '收线推进速率 +12% · 过载断线累积速率降低 18%',
    accent: '#8bc49c'
  },
  {
    id: 'iron_hook',
    name: '淬火倒刺重钩',
    rarity: 'epic',
    effectDesc: '反制成功伤害 +24% · 暴冲大鱼更难甩脱鱼钩',
    accent: '#e88d68'
  },
  {
    id: 'brass_fortune',
    name: '船首铜钱配坠',
    rarity: 'epic',
    effectDesc: '全部渔获估值 +18% · 鱼市收购与厨房出菜同步增收',
    accent: '#e8b64f'
  },
  {
    id: 'deep_sense',
    name: '深水听流铅座',
    rarity: 'epic',
    effectDesc: '深海鱼与海底沉箱概率 +24% · 深槽暗流咬口更稳',
    accent: '#7b9fd9'
  },
  {
    id: 'giant_lure',
    name: '重口摆尾铅片',
    rarity: 'epic',
    effectDesc: '单鱼体重与体长 +22% · 更易起获破纪录高冠巨物',
    accent: '#e0894c'
  },
  {
    id: 'star_resonance',
    name: '星晶导环共鸣',
    rarity: 'legendary',
    effectDesc: '唯一编号星鱼与异色变异概率 +36% · 高阶稀有遇口 +16%',
    accent: '#c49ef5'
  },
  {
    id: 'boss_breaker',
    name: '屠鲸重齿调校',
    rarity: 'legendary',
    effectDesc: '海域霸主遇率 ×1.55 · 对霸主反制与爆气伤害 +30%',
    accent: '#e66e7e'
  }
];

export const TACKLE_TUNING_MAP: Record<TackleTuningId, TackleTuningConfig> = Object.fromEntries(
  TACKLE_TUNINGS.map((tuning) => [tuning.id, tuning])
) as Record<TackleTuningId, TackleTuningConfig>;

export const AQUARIUM_THEMES: AquariumThemeConfig[] = [
  {
    id: 'coral_reef',
    name: '珊瑚浅礁展缸',
    subtitle: '日光透水 · 暖流礁石景',
    unlockHint: '自由切换 · 默认开放',
    freeUnlocked: true,
    palette: {
      top: '#156a82',
      mid: '#0d4a62',
      bottom: '#082b3d',
      caustic: 'rgba(128, 232, 232, 0.24)',
      sand: '#bfa77a',
      accent: '#56d1cf',
      rock: '#475f6b',
      kelp: '#2c9e7d'
    },
    description:
      '还原碧浪珊瑚湾正午浅滩生态，阳光透过澄澈水面洒下柔和波纹焦散，色彩鲜亮的礁鱼与龙锦在珊瑚丛间尤为耀眼。'
  },
  {
    id: 'wreck_grotto',
    name: '沉船暗礁展缸',
    subtitle: '古木船骨 · 幽蓝岩穴景',
    unlockHint: '自由切换 · 随心造景',
    freeUnlocked: true,
    palette: {
      top: '#1c394a',
      mid: '#122634',
      bottom: '#0a1721',
      caustic: 'rgba(154, 206, 224, 0.16)',
      sand: '#59584d',
      accent: '#c9a66b',
      rock: '#354047',
      kelp: '#3b6959'
    },
    description:
      '复刻沉船礁墓场的古帆船肋骨与青苔岩窟，冷峻光柱自舱顶斜射而下，最衬巨石斑、黑鳕与双髻鲨的厚重气场。'
  },
  {
    id: 'abyss_aurora',
    name: '极光深渊展缸',
    subtitle: '寒光浮冰 · 星潮夜海景',
    unlockHint: '自由切换 · 随心造景',
    freeUnlocked: true,
    palette: {
      top: '#141c44',
      mid: '#121536',
      bottom: '#090b1d',
      caustic: 'rgba(138, 224, 245, 0.2)',
      sand: '#2b2d42',
      accent: '#b992f5',
      rock: '#242840',
      kelp: '#4b6bb5'
    },
    description:
      '融合极光冰峡与归墟海眼的冷光景深，微光浮游点缀幽蓝水幕，令深海发光鱼、极光皇带与编号星鱼宛若悬游星河。'
  }
];

export const AQUARIUM_THEME_MAP: Record<AquariumThemeId, AquariumThemeConfig> = Object.fromEntries(
  AQUARIUM_THEMES.map((theme) => [theme.id, theme])
) as Record<AquariumThemeId, AquariumThemeConfig>;
