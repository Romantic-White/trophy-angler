import {
  AchievementConfig,
  AnglerRankConfig,
  ContractTemplate,
  DriftBottleEntry,
  HarborNpcConfig,
  MarketTrend,
  MasteryPerkConfig,
  MasteryPerkId,
  NpcId,
  TournamentConfig
} from '../types';

export type MarketTrendTemplate = Omit<MarketTrend, 'expiresAt'>;

export const HARBOR_NPCS: Record<NpcId, HarborNpcConfig> = {
  captain_ahai: {
    id: 'captain_ahai',
    name: '阿海叔',
    role: '码头老船长',
    accent: '#e0a952',
    greetings: {
      dawn: '潮水刚转平，趁港外还没起风，头几竿最容易碰到贴岸觅食的早口鱼。',
      day: '日头高了，浅滩鱼影会往礁石阴影下躲，挪一挪落点比死守一处管用。',
      dusk: '天边发红正是换流的时候，水下小鱼群一乱，大物多半跟着靠过来了。',
      night: '夜航听水声比看漂还准，把集鱼灯点上，黑水底下藏着不少白天见不着的货色。'
    },
    seaTips: {
      coral: '珊瑚湾水清，抛竿别太糙。想碰鎏金龙锦，就在晨昏守着金圈慢钓。',
      mangrove: '红树湾的潮沟像迷宫，树根底藏着尖吻鲈和海鳗，中钩先控头再收线。',
      storm: '黄金峡的风浪专试人的性子，旗鱼跃水甩头那一下别发愣，顺势反压就能卸力。',
      wreck: '老沉船铁板锋利得很，去那儿底钓最好换上防咬线，半夜常能捞起沉箱和古螺。',
      abyss: '熔岩海沟水深压重，不带重轮和大扭矩电绞下去，大斑一闷头你就只能听泄力尖叫。',
      aurora: '冰峡水温冷，鱼劲道比暖海绵长得多，耐住性子一回合一回合磨，别贪快。',
      celestial: '归墟海眼我这辈子也就远望过两回，夜里风停浪静的时候，深水里真有东西在动。'
    }
  },
  aunt_lin: {
    id: 'aunt_lin',
    name: '林姨',
    role: '鱼市掌柜',
    accent: '#d9786c',
    greetings: {
      dawn: '早市秤杆刚校好，头一船鲜货成色好的，我这儿照旧给你算头等行情。',
      day: '酒楼和干货行午后都会来补单，你多瞄一眼港市风向板，对口送货能多赚一截。',
      dusk: '傍晚收船最热闹，活水舱里的鱼别压太久，趁鲜落秤价钱最漂亮。',
      night: '夜船回港辛苦了，灯还亮着呢。深海货和夜钓异色个体，我这边通宵收。'
    },
    seaTips: {
      coral: '银鳞海鲷和金目红鲷走量稳，码头家常馆子天天要，开荒攒本钱最实在。',
      mangrove: '红树湾的尖吻鲈和琥珀海鳗在晚市俏得很，带冰舱保鲜回来能多卖几成。',
      storm: '蓝鳍金枪和金带鰤王是拍卖台的硬通货，要是赶上黄金大潮，一尾顶半天工夫。',
      wreck: '沉船黑鳕肉白味鲜，老食客认准这个口；捞到沉金鹦鹉螺的话，收藏商抢着加价。',
      abyss: '熔岩海沟出来的赤帝红斑和远古腔棘鱼，个个都带稀罕劲儿，记得先看风向再出手。',
      aurora: '极光冰峡的冷水鱼脂肪厚，冰渊巨比目鱼和红点鲑在冷链买家那儿极吃香。',
      celestial: '归墟带回来的东西早就不按斤算了，每一尾都是港里能记上十年的传闻。'
    }
  },
  dr_zhou: {
    id: 'dr_zhou',
    name: '周博士',
    role: '海洋博物学者',
    accent: '#5fb8c9',
    greetings: {
      dawn: '晨间溶氧和光照变化最剧烈，很多洄游鱼种会在这短短一小时内跨越水层。',
      day: '不同鱼类对水深与光线有明确偏好，对照图鉴里的栖息记录选饵，效率高得多。',
      dusk: '暮色是昼行与夜行鱼群交班的窗口，也是记录珍稀掠食行为的黄金时段。',
      night: '夜海并非沉寂，深海发光生物会随垂直迁徙上浮，很多罕见标本只有子夜才出现。'
    },
    seaTips: {
      coral: '珊瑚湾浅层多为昼行礁鱼，唯独浪人巨鲹偏爱晨昏与夜色，留心时间变化。',
      mangrove: '红树林咸淡水梯度极有意思，弹涂王与射水鱼居表层，古鳐则伏于最深潮沟。',
      storm: '暴风峡的锋面洋流聚集了大量顶级掠食者，它们对高频震动与拟饵反光格外敏感。',
      wreck: '人工船礁形成了独特微生态，鹦鹉螺只在深夜上移，是研究头足纲演化的活标本。',
      abyss: '热液喷口周边的生物多具备耐压与发光机制，夜光虫的冷光波段最契合它们的视觉。',
      aurora: '极地冷流让鱼类代谢放缓却体型庞大，极光磁暴期间甚至能观察到罕见星纹变异。',
      celestial: '归墟的水文样本超出了现有海图认知，若你捞到漂流瓶或古鱼记录，务必带来让我登记。'
    }
  },
  master_chen: {
    id: 'master_chen',
    name: '陈师傅',
    role: '老渔具匠',
    accent: '#c9a366',
    greetings: {
      dawn: '炉子刚温热，出海前检查一下导环和主线磨损，断在最后两米最可惜。',
      day: '好竿配好轮讲究平衡，一味堆硬竿却不调泄力，反倒容易把鱼嘴拉豁。',
      dusk: '收竿回来顺手用淡水冲一冲渔轮轴承，海盐这东西悄无声息最伤齿轮。',
      night: '夜里清静，正好替你磨两颗配重铅坠。明天要是打算下深沟，记得把防咬线备齐。'
    },
    seaTips: {
      coral: '竹木竿在珊瑚湾绰绰有余，攒够渔币先升两级轮与线，手感立刻稳一大截。',
      mangrove: '进红树湾前换上苔绿防磨PE线和红树矶竿，根区磨线和刺鱼跑鱼会少很多。',
      storm: '黄金峡得靠碳纤维竿配高速路亚轮，抽停利索了，马鲛和旗鱼才会追着咬。',
      wreck: '沉船区最考反制功底，黄铜绞轮配钢丝防咬线，顶住巨石斑第一波下潜就赢了一半。',
      abyss: '下熔岩海沟别省装备钱，熔岩龙脊竿加泰坦电绞轮，再抹点松香护线膏才踏实。',
      aurora: '冰峡低温容易让普通线变脆，星丝隐形线配极光磁力轮能让你爆气回转快得多。',
      celestial: '归墟定海神竿是我半辈子手艺的收官作，配上星环绞盘和织星神线，七海皆可一试。'
    }
  }
};

export const CONTRACT_TEMPLATES: ContractTemplate[] = [
  // --- Coral / Early Rank 1-2 ---
  {
    id: 'ct_coral_warmup',
    npcId: 'captain_ahai',
    title: '开海试竿',
    description: '在任意海域起获 5 尾鱼，把抛投和收线节奏找顺手。',
    minRank: 1,
    goalKind: 'catch_any',
    targetCount: 5,
    rewardCoins: 180,
    rewardXp: 45,
    rewardBait: { id: 'sandworm', amount: 6 }
  },
  {
    id: 'ct_coral_snapper_order',
    npcId: 'aunt_lin',
    title: '早市红鲷急单',
    description: '码头餐馆急要新鲜金目红鲷，请带回 3 尾交货。',
    minRank: 1,
    requiredSea: 'coral',
    goalKind: 'catch_species',
    targetParam: 'red_snapper',
    targetCount: 3,
    rewardCoins: 240,
    rewardXp: 55
  },
  {
    id: 'ct_coral_float_drill',
    npcId: 'master_chen',
    title: '浮漂稳手课',
    description: '使用浮漂台钓起获 6 尾渔获，感受芦苇漂的顿口信号。',
    minRank: 1,
    goalKind: 'catch_style',
    targetParam: 'float',
    targetCount: 6,
    rewardCoins: 220,
    rewardXp: 50
  },
  {
    id: 'ct_coral_reef_survey',
    npcId: 'dr_zhou',
    title: '珊瑚礁盘采样',
    description: '在碧浪珊瑚湾记录 6 尾不同或常规渔获，供礁区生态备案。',
    minRank: 1,
    requiredSea: 'coral',
    goalKind: 'catch_sea',
    targetParam: 'coral',
    targetCount: 6,
    rewardCoins: 230,
    rewardXp: 55,
    rewardBait: { id: 'spoon', amount: 5 }
  },
  {
    id: 'ct_coral_weight_starter',
    npcId: 'aunt_lin',
    title: '满筐鲜鱼秤重',
    description: '累计带回 35 kg 渔获，给早市补足鲜货。',
    minRank: 2,
    goalKind: 'catch_weight',
    targetCount: 35,
    rewardCoins: 300,
    rewardXp: 65
  },
  {
    id: 'ct_coral_grade_r',
    npcId: 'aunt_lin',
    title: '良品挑拣订单',
    description: '起获 4 尾品阶达到良品 R 或以上的渔获。',
    minRank: 2,
    goalKind: 'catch_grade',
    targetParam: 'R',
    targetCount: 4,
    rewardCoins: 320,
    rewardXp: 70
  },

  // --- Mangrove / Rank 2-4 ---
  {
    id: 'ct_mangrove_recon',
    npcId: 'captain_ahai',
    title: '红树河口探潮',
    description: '前往雾影红树湾钓获 6 尾鱼，摸清咸淡水交界处的口情。',
    minRank: 2,
    requiredSea: 'mangrove',
    goalKind: 'catch_sea',
    targetParam: 'mangrove',
    targetCount: 6,
    rewardCoins: 420,
    rewardXp: 90,
    rewardBait: { id: 'live_minnow', amount: 5 }
  },
  {
    id: 'ct_mangrove_barra',
    npcId: 'aunt_lin',
    title: '晚市尖吻鲈特供',
    description: '老酒楼指定要雾影红树湾的银冠尖吻鲈，请带回 2 尾。',
    minRank: 3,
    requiredSea: 'mangrove',
    goalKind: 'catch_species',
    targetParam: 'barramundi',
    targetCount: 2,
    rewardCoins: 560,
    rewardXp: 115,
    rewardChest: 'silver'
  },
  {
    id: 'ct_night_patrol_1',
    npcId: 'dr_zhou',
    title: '夜潮生态观察',
    description: '在夜间时段起获 4 尾渔获，记录趋光与夜行鱼类习性。',
    minRank: 3,
    goalKind: 'catch_night',
    targetCount: 4,
    rewardCoins: 480,
    rewardXp: 105,
    rewardBait: { id: 'glowworm', amount: 6 }
  },
  {
    id: 'ct_counter_basics',
    npcId: 'master_chen',
    title: '借力反制演练',
    description: '在搏鱼过程中抓住时机完成 4 次完美反制，检验竿线配合。',
    minRank: 3,
    goalKind: 'perfect_counter',
    targetCount: 4,
    rewardCoins: 520,
    rewardXp: 110
  },
  {
    id: 'ct_lure_hunter_1',
    npcId: 'captain_ahai',
    title: '路亚抽停巡猎',
    description: '使用路亚抽停钓法起获 6 尾渔获，磨练掠食鱼作钓手感。',
    minRank: 3,
    goalKind: 'catch_style',
    targetParam: 'lure',
    targetCount: 6,
    rewardCoins: 490,
    rewardXp: 100
  },

  // --- Storm / Rank 4-6 ---
  {
    id: 'ct_storm_crossing',
    npcId: 'captain_ahai',
    title: '横渡暴风黄金峡',
    description: '在暴风黄金峡风浪中稳定起获 6 尾渔获。',
    minRank: 4,
    requiredSea: 'storm',
    goalKind: 'catch_sea',
    targetParam: 'storm',
    targetCount: 6,
    rewardCoins: 760,
    rewardXp: 150,
    rewardChest: 'silver'
  },
  {
    id: 'ct_predator_bounty',
    npcId: 'dr_zhou',
    title: '掠食鱼种群统计',
    description: '钓获 6 尾掠食性鱼类，用于测算海峡表层食物链密度。',
    minRank: 4,
    goalKind: 'catch_predator',
    targetCount: 6,
    rewardCoins: 720,
    rewardXp: 145
  },
  {
    id: 'ct_storm_tuna',
    npcId: 'aunt_lin',
    title: '拍卖台蓝鳍特约',
    description: '远洋冷链买手点名要蓝鳍巨金枪，请设法起获 2 尾。',
    minRank: 5,
    requiredSea: 'storm',
    goalKind: 'catch_species',
    targetParam: 'bluefin_tuna',
    targetCount: 2,
    rewardCoins: 1180,
    rewardXp: 210,
    rewardChest: 'gold'
  },
  {
    id: 'ct_grade_sr',
    npcId: 'aunt_lin',
    title: '珍品鲜货专柜',
    description: '起获 4 尾品阶达到珍品 SR 或以上的优质渔获。',
    minRank: 5,
    goalKind: 'catch_grade',
    targetParam: 'SR',
    targetCount: 4,
    rewardCoins: 860,
    rewardXp: 165
  },
  {
    id: 'ct_weight_mid',
    npcId: 'aunt_lin',
    title: '远洋大船补仓',
    description: '累计起获 180 kg 渔获，满足港市节前备货需求。',
    minRank: 5,
    goalKind: 'catch_weight',
    targetCount: 180,
    rewardCoins: 940,
    rewardXp: 180
  },

  // --- Wreck / Rank 6-8 ---
  {
    id: 'ct_wreck_expedition',
    npcId: 'captain_ahai',
    title: '沉船礁暗流勘察',
    description: '在沉船礁墓场起获 6 尾渔获，摸排旧商船遗骸周边鱼群。',
    minRank: 6,
    requiredSea: 'wreck',
    goalKind: 'catch_sea',
    targetParam: 'wreck',
    targetCount: 6,
    rewardCoins: 1280,
    rewardXp: 230,
    rewardBait: { id: 'squid_strip', amount: 6 }
  },
  {
    id: 'ct_bottom_specialist',
    npcId: 'master_chen',
    title: '深水沉铅试钓',
    description: '使用深水底钓法起获 7 尾渔获，测试重铅防磨线组。',
    minRank: 6,
    goalKind: 'catch_style',
    targetParam: 'bottom',
    targetCount: 7,
    rewardCoins: 1150,
    rewardXp: 210
  },
  {
    id: 'ct_wreck_grouper',
    npcId: 'master_chen',
    title: '船舱霸主试炼',
    description: '在沉船礁墓场钓获 2 尾船骸巨石斑，检验重型绞轮扭矩。',
    minRank: 6,
    requiredSea: 'wreck',
    goalKind: 'catch_species',
    targetParam: 'goliath_grouper',
    targetCount: 2,
    rewardCoins: 1460,
    rewardXp: 260,
    rewardChest: 'gold'
  },
  {
    id: 'ct_deep_survey_1',
    npcId: 'dr_zhou',
    title: '深水物种普查',
    description: '在任意深海钓点起获 6 尾深海属性鱼种，补充水层标本档案。',
    minRank: 7,
    goalKind: 'catch_deep',
    targetCount: 6,
    rewardCoins: 1380,
    rewardXp: 245
  },
  {
    id: 'ct_counter_vet',
    npcId: 'master_chen',
    title: '铁腕反压大师',
    description: '累计在搏鱼中完成 8 次精准反制，把硬仗打得行云流水。',
    minRank: 7,
    goalKind: 'perfect_counter',
    targetCount: 8,
    rewardCoins: 1520,
    rewardXp: 270,
    rewardChest: 'gold'
  },

  // --- Abyss / Rank 8-10 ---
  {
    id: 'ct_abyss_probe',
    npcId: 'dr_zhou',
    title: '热液海沟垂测',
    description: '在幽蓝熔岩海沟起获 6 尾深渊渔获，采集热泉带鱼群数据。',
    minRank: 8,
    requiredSea: 'abyss',
    goalKind: 'catch_sea',
    targetParam: 'abyss',
    targetCount: 6,
    rewardCoins: 2150,
    rewardXp: 360,
    rewardBait: { id: 'golden_bait', amount: 4 }
  },
  {
    id: 'ct_abyss_angler_spec',
    npcId: 'dr_zhou',
    title: '深渊提灯标本',
    description: '在幽蓝熔岩海沟钓获 2 尾深渊提灯鮟鱇，用于研究深海发光菌囊。',
    minRank: 8,
    requiredSea: 'abyss',
    goalKind: 'catch_species',
    targetParam: 'abyss_angler',
    targetCount: 2,
    rewardCoins: 2580,
    rewardXp: 420,
    rewardChest: 'gold'
  },
  {
    id: 'ct_night_abyss_hunter',
    npcId: 'captain_ahai',
    title: '守夜人的收获',
    description: '在夜间累计起获 8 尾渔获，把握子夜深水鱼群上浮窗口。',
    minRank: 9,
    goalKind: 'catch_night',
    targetCount: 8,
    rewardCoins: 2320,
    rewardXp: 380
  },
  {
    id: 'ct_weight_heavy',
    npcId: 'aunt_lin',
    title: '远洋巨物满载',
    description: '累计起获 650 kg 重型渔获，交由港市冷库统一发往外埠。',
    minRank: 9,
    goalKind: 'catch_weight',
    targetCount: 650,
    rewardCoins: 2850,
    rewardXp: 450,
    rewardChest: 'gold'
  },

  // --- Aurora & Celestial / Rank 10-12 ---
  {
    id: 'ct_aurora_voyage',
    npcId: 'captain_ahai',
    title: '极光冰峡远航',
    description: '在极光星海冰峡起获 6 尾冷水渔获，稳住高纬海流节奏。',
    minRank: 10,
    requiredSea: 'aurora',
    goalKind: 'catch_sea',
    targetParam: 'aurora',
    targetCount: 6,
    rewardCoins: 3600,
    rewardXp: 560,
    rewardBait: { id: 'celestial_lure', amount: 4 }
  },
  {
    id: 'ct_aurora_oarfish',
    npcId: 'dr_zhou',
    title: '皇带鱼目击实证',
    description: '在极光星海冰峡成功起获 1 尾金冠深海皇带鱼，补全极地长鱼记录。',
    minRank: 10,
    requiredSea: 'aurora',
    goalKind: 'catch_species',
    targetParam: 'golden_oarfish',
    targetCount: 1,
    rewardCoins: 4200,
    rewardXp: 640,
    rewardChest: 'legendary'
  },
  {
    id: 'ct_grade_ssr',
    npcId: 'aunt_lin',
    title: '传说级珍藏收购',
    description: '起获 2 尾品阶达到传说 SSR 或以上的顶级渔获。',
    minRank: 11,
    goalKind: 'catch_grade',
    targetParam: 'SSR',
    targetCount: 2,
    rewardCoins: 4600,
    rewardXp: 680,
    rewardChest: 'legendary'
  },
  {
    id: 'ct_celestial_entry',
    npcId: 'captain_ahai',
    title: '归墟星渊探路',
    description: '在归墟星渊起获 5 尾渔获，记录这片古老海眼的潮汐规律。',
    minRank: 12,
    requiredSea: 'celestial',
    goalKind: 'catch_sea',
    targetParam: 'celestial',
    targetCount: 5,
    rewardCoins: 6400,
    rewardXp: 920,
    rewardChest: 'legendary'
  },
  {
    id: 'ct_celestial_squid',
    npcId: 'dr_zhou',
    title: '月陨大王乌贼观测',
    description: '在归墟星渊起获 1 尾月陨大王乌贼，为深海头足档案画下里程碑。',
    minRank: 12,
    requiredSea: 'celestial',
    goalKind: 'catch_species',
    targetParam: 'lunar_giant_squid',
    targetCount: 1,
    rewardCoins: 7800,
    rewardXp: 1100,
    rewardChest: 'legendary'
  }
];

export const MARKET_TREND_TEMPLATES: MarketTrendTemplate[] = [
  {
    id: 'mt_coral_fresh',
    headline: '珊瑚湾浅海鲜货紧俏',
    npcQuote: '早市几家老馆子都在催珊瑚湾的鲜礁鱼，今天拉回来的货我多给两成半。',
    seaId: 'coral',
    priceMult: 1.26
  },
  {
    id: 'mt_mangrove_estuary',
    headline: '河口咸淡水鲜食节开市',
    npcQuote: '城里正办海鲜集市，雾影红树湾的河口鲜货回头客最多，趁现在多出几趟。',
    seaId: 'mangrove',
    priceMult: 1.3
  },
  {
    id: 'mt_storm_pelagic',
    headline: '暴风峡远洋大鱼拍卖热',
    npcQuote: '外港冷链船今天刚靠岸，暴风黄金峡的洄游大鱼收价抬得很高。',
    seaId: 'storm',
    priceMult: 1.32
  },
  {
    id: 'mt_wreck_delicacy',
    headline: '沉船礁深水鱼供不应求',
    npcQuote: '风浪耽搁了半数渔船，沉船礁墓场出来的黑鳕和石斑现在一鱼难求。',
    seaId: 'wreck',
    priceMult: 1.34
  },
  {
    id: 'mt_abyss_research',
    headline: '深海科考船高价征集样本',
    npcQuote: '科考队和老收藏商都在收熔岩海沟的罕见深水鱼，成色好的价钱格外厚道。',
    seaId: 'abyss',
    priceMult: 1.36
  },
  {
    id: 'mt_aurora_coldchain',
    headline: '极地冷水鱼行情走高',
    npcQuote: '极光冰峡的冷水鱼油脂足、腥味淡，这几天高级料亭全都加价抢着订。',
    seaId: 'aurora',
    priceMult: 1.38
  },
  {
    id: 'mt_celestial_auction',
    headline: '归墟稀世渔获专场挂牌',
    npcQuote: '听说港里有归墟星渊的真货露面，几位远方贵客正守在鱼市等开秤呢。',
    seaId: 'celestial',
    priceMult: 1.42
  },
  {
    id: 'mt_trait_predator',
    headline: '掠食大鱼刺身行情看涨',
    npcQuote: '这几天肉质紧实的掠食鱼格外抢手，鬼头刀、金枪、旗鱼带回来统统加价收。',
    trait: 'predator',
    priceMult: 1.28
  },
  {
    id: 'mt_trait_deep',
    headline: '深海冷层鱼紧缺补货',
    npcQuote: '深水船队刚回港检修，眼下所有深海鱼货源偏紧，行情涨得实打实。',
    trait: 'deep',
    priceMult: 1.3
  },
  {
    id: 'mt_trait_night',
    headline: '夜航鲜捕溢价收购',
    npcQuote: '夜里气温低，夜钓带回来的鱼鳃色最鲜亮，我给你按夜间鲜捕价结算。',
    trait: 'night',
    priceMult: 1.32
  },
  {
    id: 'mt_trait_giant',
    headline: '大规格重物头鱼赏金',
    npcQuote: '酒楼宴席正缺镇桌的大个头，超过常规份量的巨物上秤一律多算三成五。',
    trait: 'giant',
    priceMult: 1.35
  },
  {
    id: 'mt_trait_shiny',
    headline: '异色变异鱼收藏热度攀升',
    npcQuote: '博物院和私人水族馆都在高价打听稀世异色个体，碰上了可别随手贱卖。',
    trait: 'shiny',
    priceMult: 1.48
  },
  {
    id: 'mt_sp_snapper',
    headline: '金目红鲷宴席包场收购',
    npcQuote: '港口庆典点了名要金目红鲷，今天带回来多少我按溢价全数包圆。',
    speciesId: 'red_snapper',
    priceMult: 1.45
  },
  {
    id: 'mt_sp_barramundi',
    headline: '银冠尖吻鲈晚市断货',
    npcQuote: '这几家河口烧烤档口全在等尖吻鲈下锅，带活货过来立刻给你现结高价。',
    speciesId: 'barramundi',
    priceMult: 1.48
  },
  {
    id: 'mt_sp_tuna',
    headline: '蓝鳍巨金枪头鱼竞拍',
    npcQuote: '外地商行专程坐船来收蓝鳍巨金枪，肥度够格的直接按拍卖溢价走账。',
    speciesId: 'bluefin_tuna',
    priceMult: 1.52
  },
  {
    id: 'mt_sp_cod',
    headline: '沉船黑鳕老饕专订',
    npcQuote: '几位老主顾念叨沉船黑鳕念叨半个月了，今天送来我给你多开五成价。',
    speciesId: 'wreck_cod',
    priceMult: 1.5
  },
  {
    id: 'mt_sp_coelacanth',
    headline: '腔棘鱼活体标本特需',
    npcQuote: '周博士的学术同僚托我留心赤金远古腔棘鱼，价钱开得比平时高出一大截。',
    speciesId: 'ancient_coelacanth',
    priceMult: 1.55
  },
  {
    id: 'mt_sp_halibut',
    headline: '冰渊巨比目鱼冷链急单',
    npcQuote: '北岸船商急收冰渊巨比目鱼补齐冷库，能扛回来一尾就是一笔厚账。',
    speciesId: 'glacial_halibut',
    priceMult: 1.5
  }
];

export const ANGLER_RANKS: AnglerRankConfig[] = [
  { rank: 1, title: '码头新丁', xpRequired: 0, perkSummary: '领到第一根老竹竿，熟悉珊瑚湾基础海况' },
  { rank: 2, title: '浅滩钓手', xpRequired: 120, perkSummary: '获得 1 点专精点数 · 解锁初级码头委托' },
  { rank: 3, title: '礁沿行家', xpRequired: 300, perkSummary: '获得 1 点专精点数 · 开放红树湾进阶订单' },
  { rank: 4, title: '河口老客', xpRequired: 560, perkSummary: '获得 1 点专精点数 · 声呐与夜钓收益提升' },
  { rank: 5, title: '逐浪猎手', xpRequired: 920, perkSummary: '获得 1 点专精点数 · 开放暴风峡大鱼委托' },
  { rank: 6, title: '远洋水手', xpRequired: 1400, perkSummary: '获得 1 点专精点数 · 港市委托报酬升级' },
  { rank: 7, title: '暗礁探员', xpRequired: 2020, perkSummary: '获得 1 点专精点数 · 开放沉船礁高阶委派' },
  { rank: 8, title: '大洋船长', xpRequired: 2800, perkSummary: '获得 1 点专精点数 · 开放熔岩海沟深海任务' },
  { rank: 9, title: '深渊潜猎者', xpRequired: 3760, perkSummary: '获得 1 点专精点数 · 深海古鱼抗压掌控增强' },
  { rank: 10, title: '极海领航员', xpRequired: 4920, perkSummary: '获得 1 点专精点数 · 开放极光冰峡远航委托' },
  { rank: 11, title: '银星钓尊', xpRequired: 6300, perkSummary: '获得 1 点专精点数 · 传说级订单常驻刷新' },
  { rank: 12, title: '七海博物家', xpRequired: 7950, perkSummary: '获得 1 点专精点数 · 开放归墟星渊机密委托' },
  { rank: 13, title: '瀚海名宿', xpRequired: 9900, perkSummary: '获得 1 点专精点数 · 码头四位老友全线认可' },
  { rank: 14, title: '星渊执竿人', xpRequired: 12200, perkSummary: '获得 1 点专精点数 · 离港与鱼市声望登峰' },
  { rank: 15, title: '沧溟宗师', xpRequired: 15000, perkSummary: '七海公认的传奇钓手，名字刻上港口青铜碑' }
];

export const MASTERY_PERKS: MasteryPerkConfig[] = [
  // Technique branch
  {
    id: 'cast_precision',
    branch: 'technique',
    name: '精准落点',
    maxRank: 5,
    valuePerRank: 0.08,
    perRankDesc: '完美抛投金圈更宽，命中后稀有倍率额外 +8%',
    description: '长年听风辨流的臂力训练，让铅坠与浮漂总能稳稳落在鱼群聚首的潮眼正中。'
  },
  {
    id: 'counter_mastery',
    branch: 'technique',
    name: '借力反制',
    maxRank: 5,
    valuePerRank: 0.12,
    perRankDesc: '反制成功削减鱼体耐力 +12%，爆气额外充能',
    description: '摸透大鱼冲刺、深潜与跃水洗鳃前的细微发力，借鱼劲反压令其迅速力竭。'
  },
  {
    id: 'drag_control',
    branch: 'technique',
    name: '泄力控线',
    maxRank: 5,
    valuePerRank: 4,
    perRankDesc: '搏鱼绿区宽度 +4，过载积累速度减缓',
    description: '对渔轮泄力旋钮的分寸拿捏炉火纯青，遇上巨物暴冲也不易拉断主线。'
  },

  // Discovery branch
  {
    id: 'sonar_eye',
    branch: 'discovery',
    name: '声呐识影',
    maxRank: 5,
    valuePerRank: 0.08,
    perRankDesc: '咬口提速 +8%，大鱼与鱼潮点触发频率提升',
    description: '结合声呐回波、水面鸟群与浪纹变化，总能比旁人早一步找到正在开口的鱼群。'
  },
  {
    id: 'treasure_hunter',
    branch: 'discovery',
    name: '沉宝搜寻',
    maxRank: 5,
    valuePerRank: 0.1,
    perRankDesc: '海底沉箱与漂流瓶发现概率 +10%',
    description: '熟记七海暗流汇聚的回水洼，拉钩挂底时常能顺手带起沉箱与旧航海瓶信。'
  },
  {
    id: 'star_whisperer',
    branch: 'discovery',
    name: '星鳞感应',
    maxRank: 5,
    valuePerRank: 0.1,
    perRankDesc: '异色变异与唯一编号星鱼出现概率 +10%',
    description: '对微弱潮汐磁变与夜海磷光格外敏锐，更容易结缘罕见的星鳞个体与稀世异色。'
  },

  // Commerce branch
  {
    id: 'harbor_broker',
    branch: 'commerce',
    name: '鱼市议价',
    maxRank: 5,
    valuePerRank: 0.06,
    perRankDesc: '全部渔获售卖价格与风向加成 +6%',
    description: '懂得挑准早晚市交货时机与冰鲜分级，和林姨及外埠商行打交道从不吃亏。'
  },
  {
    id: 'chum_craft',
    branch: 'commerce',
    name: '省窝巧配',
    maxRank: 5,
    valuePerRank: 0.08,
    perRankDesc: '打窝与用饵有 8%/级 概率不消耗库存',
    description: '懂得顺潮撒窝、薄饵勤诱的巧劲，一袋好窝料与精品饵能顶旁人两趟用。'
  },
  {
    id: 'long_voyage',
    branch: 'commerce',
    name: '远航续航',
    maxRank: 5,
    valuePerRank: 0.12,
    perRankDesc: '离港挂机收益与补给秘酿时长 +12%',
    description: '合理规划船舱冰层、轮班守竿与补给节奏，即便暂别船舷也能稳步带回丰厚鱼获。'
  }
];

export const MASTERY_PERK_MAP = Object.fromEntries(
  MASTERY_PERKS.map((p) => [p.id, p])
) as Record<MasteryPerkId, MasteryPerkConfig>;

export const ACHIEVEMENTS: AchievementConfig[] = [
  // Catch (7)
  {
    id: 'first_catch',
    title: '第一尾海鱼',
    badgeTitle: '初登甲板',
    category: 'catch',
    description: '成功起获出海生涯中的第一尾渔获。',
    rewardCoins: 120,
    rewardXp: 35
  },
  {
    id: 'catch_50',
    title: '满舱熟练工',
    badgeTitle: '稳手钓客',
    category: 'catch',
    description: '累计起获 50 尾渔获。',
    rewardCoins: 380,
    rewardXp: 90,
    rewardChest: 'silver'
  },
  {
    id: 'catch_250',
    title: '码头常驻老手',
    badgeTitle: '百鱼老将',
    category: 'catch',
    description: '累计起获 250 尾渔获。',
    rewardCoins: 1100,
    rewardXp: 240,
    rewardChest: 'gold'
  },
  {
    id: 'catch_1000',
    title: '千尾远航者',
    badgeTitle: '千鱼宗匠',
    category: 'catch',
    description: '累计起获 1000 尾渔获。',
    rewardCoins: 3600,
    rewardXp: 650,
    rewardChest: 'legendary'
  },
  {
    id: 'giant_100kg',
    title: '破百公斤大关',
    badgeTitle: '百斤巨获',
    category: 'catch',
    description: '单尾渔获重量达到 100 kg 以上。',
    rewardCoins: 680,
    rewardXp: 150,
    rewardChest: 'silver'
  },
  {
    id: 'giant_500kg',
    title: '半吨巨物压舱',
    badgeTitle: '巨鲸克星',
    category: 'catch',
    description: '单尾渔获重量达到 500 kg 以上。',
    rewardCoins: 2200,
    rewardXp: 420,
    rewardChest: 'gold'
  },
  {
    id: 'giant_2000kg',
    title: '深海泰坦之主',
    badgeTitle: '撼海巨擘',
    category: 'catch',
    description: '单尾渔获重量达到 2000 kg 以上。',
    rewardCoins: 5800,
    rewardXp: 950,
    rewardChest: 'legendary'
  },

  // Explore (7)
  {
    id: 'unlock_mangrove',
    title: '初入红树迷津',
    badgeTitle: '河口来客',
    category: 'explore',
    description: '解锁第二海域「雾影红树湾」。',
    rewardCoins: 260,
    rewardXp: 70
  },
  {
    id: 'unlock_storm',
    title: '迎风闯入黄金峡',
    badgeTitle: '破浪水手',
    category: 'explore',
    description: '解锁第三海域「暴风黄金峡」。',
    rewardCoins: 560,
    rewardXp: 140,
    rewardChest: 'silver'
  },
  {
    id: 'unlock_wreck',
    title: '潜探沉船古礁',
    badgeTitle: '船骸探客',
    category: 'explore',
    description: '解锁第四海域「沉船礁墓场」。',
    rewardCoins: 1050,
    rewardXp: 240,
    rewardChest: 'gold'
  },
  {
    id: 'unlock_abyss',
    title: '深入熔岩海沟',
    badgeTitle: '深渊行者',
    category: 'explore',
    description: '解锁第五海域「幽蓝熔岩海沟」。',
    rewardCoins: 1950,
    rewardXp: 380,
    rewardChest: 'gold'
  },
  {
    id: 'unlock_aurora',
    title: '远赴极光冰峡',
    badgeTitle: '极地船长',
    category: 'explore',
    description: '解锁第六海域「极光星海冰峡」。',
    rewardCoins: 3400,
    rewardXp: 620,
    rewardChest: 'legendary'
  },
  {
    id: 'unlock_celestial',
    title: '抵达归墟海眼',
    badgeTitle: '星渊先驱',
    category: 'explore',
    description: '解锁终极海域「归墟星渊」。',
    rewardCoins: 6200,
    rewardXp: 1100,
    rewardChest: 'legendary'
  },
  {
    id: 'night_angler_30',
    title: '守灯夜航人',
    badgeTitle: '夜海守竿',
    category: 'explore',
    description: '在夜间时段累计起获 30 尾渔获。',
    rewardCoins: 920,
    rewardXp: 210,
    rewardChest: 'gold'
  },

  // Skill (6)
  {
    id: 'perfect_cast_25',
    title: '指哪打哪',
    badgeTitle: '神准抛投',
    category: 'skill',
    description: '累计完成 25 次精准金圈抛投。',
    rewardCoins: 520,
    rewardXp: 130
  },
  {
    id: 'perfect_hook_30',
    title: '黑漂一瞬',
    badgeTitle: '快手刺鱼',
    category: 'skill',
    description: '累计完成 30 次完美刺鱼。',
    rewardCoins: 640,
    rewardXp: 160,
    rewardChest: 'silver'
  },
  {
    id: 'counter_master_20',
    title: '顺势化劲',
    badgeTitle: '反制高手',
    category: 'skill',
    description: '在搏鱼对抗中累计完成 20 次完美反制。',
    rewardCoins: 1280,
    rewardXp: 280,
    rewardChest: 'gold'
  },
  {
    id: 'clean_fight_15',
    title: '丝滑控泄',
    badgeTitle: '零过载名家',
    category: 'skill',
    description: '累计完成 15 次全程零过载的高难搏鱼。',
    rewardCoins: 1150,
    rewardXp: 260,
    rewardChest: 'gold'
  },
  {
    id: 'frenzy_hunter_15',
    title: '追群捕手',
    badgeTitle: '鱼潮猎人',
    category: 'skill',
    description: '精准投点命中水面沸腾鱼潮并起鱼 15 次。',
    rewardCoins: 960,
    rewardXp: 220,
    rewardChest: 'silver'
  },
  {
    id: 'tournament_champion',
    title: '港杯夺魁',
    badgeTitle: '海钓冠军',
    category: 'skill',
    description: '在任意一场海港杯钓鱼大赛中夺得头名。',
    rewardCoins: 1450,
    rewardXp: 320,
    rewardChest: 'gold'
  },

  // Collection (7)
  {
    id: 'codex_12',
    title: '浅海图录初成',
    badgeTitle: '见习博物',
    category: 'collection',
    description: '鱼类图鉴累计点亮 12 个物种。',
    rewardCoins: 420,
    rewardXp: 110
  },
  {
    id: 'codex_24',
    title: '半海标本收藏',
    badgeTitle: '海洋志士',
    category: 'collection',
    description: '鱼类图鉴累计点亮 24 个物种。',
    rewardCoins: 1200,
    rewardXp: 280,
    rewardChest: 'gold'
  },
  {
    id: 'codex_36',
    title: '深洋奇鱼全览',
    badgeTitle: '博物专家',
    category: 'collection',
    description: '鱼类图鉴累计点亮 36 个物种。',
    rewardCoins: 2800,
    rewardXp: 540,
    rewardChest: 'gold'
  },
  {
    id: 'codex_48',
    title: '七海全图鉴制霸',
    badgeTitle: '七海博物王',
    category: 'collection',
    description: '点亮全部 48 种海洋鱼类图鉴。',
    rewardCoins: 8800,
    rewardXp: 1600,
    rewardChest: 'legendary'
  },
  {
    id: 'shiny_collector_5',
    title: '异色光泽鉴赏家',
    badgeTitle: '寻光藏家',
    category: 'collection',
    description: '累计钓获 5 尾稀世异色个体。',
    rewardCoins: 1350,
    rewardXp: 300,
    rewardChest: 'gold'
  },
  {
    id: 'star_vault_3',
    title: '星鱼秘藏馆主',
    badgeTitle: '星鳞藏主',
    category: 'collection',
    description: '累计收集 3 尾带有唯一编号的星鱼入库。',
    rewardCoins: 2400,
    rewardXp: 480,
    rewardChest: 'legendary'
  },
  {
    id: 'bottle_collector_12',
    title: '漂流信笺拾遗',
    badgeTitle: '海邮藏家',
    category: 'collection',
    description: '累计捞取并归档 12 封漂流瓶海记。',
    rewardCoins: 1400,
    rewardXp: 340,
    rewardChest: 'gold'
  },

  // Wealth (5)
  {
    id: 'coins_10k',
    title: '港市万元户',
    badgeTitle: '殷实船东',
    category: 'wealth',
    description: '生涯累计赚取 10,000 渔币。',
    rewardCoins: 600,
    rewardXp: 140
  },
  {
    id: 'coins_50k',
    title: '远洋船队掌柜',
    badgeTitle: '海贸翘楚',
    category: 'wealth',
    description: '生涯累计赚取 50,000 渔币。',
    rewardCoins: 2200,
    rewardXp: 420,
    rewardChest: 'gold'
  },
  {
    id: 'coins_200k',
    title: '七海商港巨贾',
    badgeTitle: '渔港大亨',
    category: 'wealth',
    description: '生涯累计赚取 200,000 渔币。',
    rewardCoins: 6800,
    rewardXp: 980,
    rewardChest: 'legendary'
  },
  {
    id: 'contracts_15',
    title: '老码头信誉招牌',
    badgeTitle: '金牌承运',
    category: 'wealth',
    description: '累计完成并交付 15 项码头委托订单。',
    rewardCoins: 1500,
    rewardXp: 360,
    rewardChest: 'gold'
  },
  {
    id: 'gear_master',
    title: '工坊全阶匠造',
    badgeTitle: '神具鉴赏',
    category: 'wealth',
    description: '解锁并装备任意一件终极 7 阶归墟渔具。',
    rewardCoins: 4200,
    rewardXp: 780,
    rewardChest: 'legendary'
  }
];

export const ACHIEVEMENT_MAP = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a])
) as Record<string, AchievementConfig>;

export const DRIFT_BOTTLES: DriftBottleEntry[] = [
  // Coral (4)
  {
    id: 'bottle_coral_1',
    seaId: 'coral',
    title: '旧灯塔看守人的记事页',
    author: '南岬灯塔守望员 老周',
    dateLabel: '七月初四 · 晴',
    body: '清晨五点半给煤油灯添油时，站在栏杆上能把珊瑚湾内环看得一清二楚。只要晨雾还没散尽，总有一抹金红大影绕着礁盘内缘游三圈再沉下去。码头年轻人都不信浅滩里有那么大的鱼，我可看得真真切切。',
    bonusHint: '提示：鎏金帝王龙锦偏爱黎明与黄昏时段，用浮漂命中金圈并撒金箔窝最有机会遇见。'
  },
  {
    id: 'bottle_coral_2',
    seaId: 'coral',
    title: '寄给弟弟的浅滩笔记',
    author: '渔船“白鸥号”大副',
    dateLabel: '八月十二 · 微风',
    body: '阿明，哥出海去暴风峡了，留给你的那根竹竿先别急着换。每天退潮转涨那半个钟头，在珊瑚湾抛浮漂撒一把麦麸窝，海鲷和红鲷口稳得很，攒够第一笔渔币先去陈师傅那儿把渔轮和主线升起来。',
    bonusHint: '提示：初期优先升级渔轮与主线，能更快跨过雾影红树湾 140 战力门槛。'
  },
  {
    id: 'bottle_coral_3',
    seaId: 'coral',
    title: '水下写生手札残片',
    author: '自由潜水画师 陆晴',
    dateLabel: '九月初三 · 湛蓝',
    body: '今天下潜到十二米礁坡，撞见一群翡翠鹦嘴鱼正排着队啃珊瑚藻，沙沙声在水下听得清清楚楚。下午光线一斜，它们就全躲回礁洞里了，换作几尾浪人巨鲹在外侧峭壁慢慢巡逻。',
    bonusHint: '提示：翡翠鹦嘴鱼只在黎明与白天开口，浪人巨鲹则偏爱晨昏与夜色，适合路亚作钓。'
  },
  {
    id: 'bottle_coral_4',
    seaId: 'coral',
    title: '装在玻璃药瓶里的船票背面',
    author: '匿名游钓客',
    dateLabel: '十月十九 · 暖流',
    body: '在漂流木带边上抽铁板，连着中了三尾霓虹鬼头刀。它们出水那几下甩头漂亮极了，可惜头一尾我忘了松指泄力，差点把钩拉直。记下来给后来的人：看见它腾空，稳住节奏反压比瞎摇快得多。',
    bonusHint: '提示：面对爱跃水的鱼种，盯紧腾空反制窗口可大幅削减其体力并积攒爆气。'
  },

  // Mangrove (4)
  {
    id: 'bottle_mangrove_1',
    seaId: 'mangrove',
    title: '潮汐测量员的防水便笺',
    author: '河口水文站 沈墨',
    dateLabel: '四月廿一 · 浓雾',
    body: '红树湾的盐度随大潮每六小时翻一次面。涨潮把海水推入林间水道时，银冠尖吻鲈会顺着浑浊水流直扑树根缝，连着两晚我都听见雾里传来闷响般的炸水声。',
    bonusHint: '提示：银冠尖吻鲈在黎明、黄昏与夜间活跃，路亚配活体青鳞小鱼命中率出众。'
  },
  {
    id: 'bottle_mangrove_2',
    seaId: 'mangrove',
    title: '河口老渔民的断线教训',
    author: '红树渡口 梁伯',
    dateLabel: '五月初八 · 阴',
    body: '昨晚在三号岔口守底钓，挂了一整条鱿鱼，半夜两点竿梢猛地一沉，我还以为挂住了沉木。拉了两分钟才见水面翻起一条手臂粗的琥珀海鳗，可惜用的是旧尼龙线，在红树桩上蹭了两下就断了。',
    bonusHint: '提示：琥珀海鳗与红树赤槽鱼多在黄昏和夜晚出没，换上苔绿防磨PE线更耐复杂水域。'
  },
  {
    id: 'bottle_mangrove_3',
    seaId: 'mangrove',
    title: '小女孩折成纸船的作业纸',
    author: '红树村小学 小禾',
    dateLabel: '六月一日 · 晴',
    body: '今天退潮时我在木栈道下面看见一条斑马花纹的小鱼，对着树叶上的小虫子吐了一口水，虫子掉下来立刻被它吃掉了。老师说它叫射水斑马鱼，比我弹玻璃珠还要准。',
    bonusHint: '提示：射水斑马鱼与滩涂弹涂王常在白天表层活动，用浮漂轻口作钓最易收集图鉴。'
  },
  {
    id: 'bottle_mangrove_4',
    seaId: 'mangrove',
    title: '浸了茶渍的航道警示条',
    author: '港务巡逻艇 04 号',
    dateLabel: '七月十五 · 大潮',
    body: '凌晨四点巡航至红树湾主深槽，探鱼仪扫到一条超过四米的底栖长影，轮廓前端像挂着一把长锯。已通知过往小舢板绕开浅滩泥槽，若有重装备钓船要试探，务必选在清晨或深夜底钓。',
    bonusHint: '提示：锯齿古鳐只在黎明与夜间伏于红树湾深槽，建议深水底钓配高承重线组。'
  },

  // Storm (4)
  {
    id: 'bottle_storm_1',
    seaId: 'storm',
    title: '撕自航海日志第 108 页',
    author: '“信风号”船长 贺诚',
    dateLabel: '九月廿七 · 阵风七级',
    body: '气压计从午后三点开始往下掉，海鸟贴着浪谷低飞，懂行的人都知道雷暴鱼潮要来了。别急着收帆回港，只要把船头顶稳在黄金峡背风口，这时候下的每一竿都比风平浪静时沉甸甸得多。',
    bonusHint: '提示：雷暴鱼潮天气下掠食鱼咬口大幅加快，高品阶与超重个体出现率同步上升。'
  },
  {
    id: 'bottle_storm_2',
    seaId: 'storm',
    title: '远洋钓手的铁板调校心得',
    author: '外港路亚客 秦峰',
    dateLabel: '十月初九 · 涌浪',
    body: '暴风峡表层全是高速鱼，马鲛、海狼和蓝鳍金枪根本没耐心看慢吞吞的饵。换上碳纤维竿和高速路亚轮，入水后跟着节奏连抽，手感对了连着三竿都会炸水。',
    bonusHint: '提示：暴风黄金峡七成鱼种偏爱路亚抽停，搭配高速路亚轮与拟真亮片收益极高。'
  },
  {
    id: 'bottle_storm_3',
    seaId: 'storm',
    title: '被盐粒糊住的酒瓶标签背面',
    author: '老水手 阿贵',
    dateLabel: '十一月初二 · 晚霞',
    body: '我发誓昨晚在黄金峡西口看见了雷金大旗鱼。天黑前云层里闷雷滚动，那家伙展开金光闪闪的背帆从船头三十米处一跃而过，溅起来的浪花把甲板都浇湿了。喝完这瓶朗姆，我明晚还要再去守它。',
    bonusHint: '提示：雷金大旗鱼偏好黄昏与夜间现身，饮用船长朗姆秘酿并撒远洋血腥窝胜算更高。'
  },
  {
    id: 'bottle_storm_4',
    seaId: 'storm',
    title: '鱼市收购商的随手备忘',
    author: '东港冷链行 宋掌柜',
    dateLabel: '十一月十八 · 晴冷',
    body: '记下今年最俏的两样远洋货：一是清晨刚上船的蓝鳍巨金枪，二是暗礁断层底钓上来的金带鰤王。只要鱼市风向挂出来，别犹豫，拿着林姨的优先收购函赶紧出货。',
    bonusHint: '提示：使用鱼市优先收购函并叠加港市当日风向，能把高价值大鱼的收益推至顶点。'
  },

  // Wreck (4)
  {
    id: 'bottle_wreck_1',
    seaId: 'wreck',
    title: '“圣玛丽亚商船”货单残角',
    author: '船务书记官（字迹模糊）',
    dateLabel: '旧历冬月 · 大雾',
    body: '船触暗礁进水，来不及转移底层货舱的铅封铁箱与镀金怀表。全员已乘救生艇向东港划去。若多年后有人在礁墓场打捞起这批箱子，权当大海赠予有缘水手的酬劳。',
    bonusHint: '提示：在沉船礁墓场使用深水底钓并点出「沉宝搜寻」专精，更容易捞起深海沉箱。'
  },
  {
    id: 'bottle_wreck_2',
    seaId: 'wreck',
    title: '打捞潜水员的防水钢笔字条',
    author: '深水打捞队 郑凯',
    dateLabel: '二月十四 · 阴霾',
    body: '下到六十米沉船机舱检查船体时，一尾快三米长的巨石斑就横在舱门口盯着我，胸鳍一扇搅得泥沙漫天。老船员说要钓起它，得靠大扭矩黄铜绞轮配合钢丝前导线，不然三秒就能磨断。',
    bonusHint: '提示：船骸巨石斑盘踞深水底钓层，装备沉船重拖竿或黄铜绞轮可有效压制其钻礁下潜。'
  },
  {
    id: 'bottle_wreck_3',
    seaId: 'wreck',
    title: '致周博士的未寄出明信片',
    author: '夜潜摄影师 许诺',
    dateLabel: '三月廿三 · 无月夜',
    body: '周老师，您猜得一点没错。沉船墓场的鹦鹉螺白天根本找不到踪影，直到午夜一点我把冷光灯调暗，才看见两只带着暗金壳纹的沉金鹦鹉螺从沉船龙骨下缓缓升起来。',
    bonusHint: '提示：沉金鹦鹉螺仅在夜间深水层活跃，使用深海夜光虫配合夜光深海漂最为对口。'
  },
  {
    id: 'bottle_wreck_4',
    seaId: 'wreck',
    title: '旧水手口口相传的歌谣抄本',
    author: '不知名老水手',
    dateLabel: '年份不可考',
    body: '雾起船桅冷，铜铃响三声；银镜浮暗水，旧客巡孤灯。每回沉船礁起大雾，总有人说看见旗舰残骸边游过一尾通体如银镜的奇鱼，拖着长丝背鳍，一转眼便化入浪影。',
    bonusHint: '提示：幽灵船长镜鱼常在黄昏与深夜出没于沉船礁深水区，海雾涨潮天气下概率更佳。'
  },

  // Abyss (3)
  {
    id: 'bottle_abyss_1',
    seaId: 'abyss',
    title: '深潜器观测员的压缩舱便条',
    author: '“海萤二号”领航员',
    dateLabel: '五月三十 · 深海 680m',
    body: '关闭探照灯三十秒后，舷窗外亮起了一串冷蓝色微点。一尾深渊提灯鮟鱇正轻轻摇晃额前灯丝，不远处还有几尾绯红幽灵鱿张开红绒般的连膜静静飘过。这里虽不见日光，却自成一座安静的深渊花园。',
    bonusHint: '提示：深渊提灯鮟鱇与绯红幽灵鱿均偏好深水底钓与夜光虫，入夜后咬口最为集中。'
  },
  {
    id: 'bottle_abyss_2',
    seaId: 'abyss',
    title: '热液取样瓶里塞着的铅笔纸卷',
    author: '地质队实习生 小唐',
    dateLabel: '六月十八 · 热泉断层',
    body: '回收海底温感缆绳时，缆皮上留着几道又深又齐的咬痕，旁边还卡着一片厚得像旧铜钱的赤金鱼鳞。周博士看了一眼就激动得连眼镜都扶歪了——那是活了四亿年的远古腔棘鱼。',
    bonusHint: '提示：赤金远古腔棘鱼在黎明与深夜最为活跃，佩戴深海黑珍珠坠可显著提升深海鱼遇口率。'
  },
  {
    id: 'bottle_abyss_3',
    seaId: 'abyss',
    title: '半页烧焦边角的熔岩海沟海图',
    author: '资深远洋钓客 顾寒',
    dateLabel: '八月初七 · 闷热',
    body: '在火山裂谷正上方下了三天重钩，终于在第三夜把那头黑曜熔岩巨鲨引出深槽。它的皮纹里映着海底热泉的暗红火光，第一波发力险些把我拖下船舷。记住，去惹它前一定涂满松香护线膏。',
    bonusHint: '提示：松香护线膏能缓和张力剧烈波动，搭配熔岩龙脊竿与钛金凯夫拉主线对抗深海神话巨物更稳。'
  },

  // Aurora (3)
  {
    id: 'bottle_aurora_1',
    seaId: 'aurora',
    title: '极地气象站值班日记摘抄',
    author: '北纬 68° 气象员 安宁',
    dateLabel: '十一月廿四 · 极光强',
    body: '今晚地磁指数爆表，整片冰峡被绿紫极光照得像白昼。破冰船的船员在甲板上喊我去看海面——水下浮游星斑跟着极光节奏明灭，一条背上印满星点的庞然鲸鲨缓缓从冰缝下游过。',
    bonusHint: '提示：极光星海鲸鲨只在夜间与黎明现身，逢极光星潮天气配星藻秘窝是最佳窗口。'
  },
  {
    id: 'bottle_aurora_2',
    seaId: 'aurora',
    title: '封在琥珀蜡里的旧船长信',
    author: '破冰补给船 老马',
    dateLabel: '十二月初九 · 严寒',
    body: '冰峡里最难缠的不是大风，而是那条贴在海底一动不动的冰渊巨比目鱼。头一回钓到它我还以为钩住了冰山根脚，足足拉了二十分钟才把它从沙床掀起来，光鱼排就够全船水手吃半个月。',
    bonusHint: '提示：冰渊巨比目鱼属于底栖重物，使用深水底钓配冰鲜鱿鱼条和电绞轮最省力。'
  },
  {
    id: 'bottle_aurora_3',
    seaId: 'aurora',
    title: '博物学者的寒带考察草稿',
    author: '周博士',
    dateLabel: '一月初三 · 晴雪',
    body: '在极光冰峡我曾三次目击金冠深海皇带鱼垂立在冷流中，银缎般的长身足有八九米，额上红冠随波颤动。此外，当地因纽特老猎人还提到一种生着螺旋晶角的独角龙鱼，每逢暮夜便沿着冰缘高速游弋。',
    bonusHint: '提示：冰晶独角龙鱼偏好路亚与暮夜时段，金冠深海皇带鱼则偏好黎明和深夜的深水底钓。'
  },

  // Celestial (2)
  {
    id: 'bottle_celestial_1',
    seaId: 'celestial',
    title: '没有落款的古铜筒信笺',
    author: '归墟行者',
    dateLabel: '朔月 · 风平浪静',
    body: '越过极光冰峡尽头那道无风带，罗盘指针开始缓慢打转，海面却澄净得能直接倒映银河。拂晓与薄暮短短片刻，霓霞天穹鳐会从星渊升起掠过海面，翅膀拖出的微光像把晚霞披在了浪尖上。',
    bonusHint: '提示：霓霞天穹鳐仅在黎明与黄昏浮至归墟表层，用浮漂配归墟星藻秘窝精准投点最易结缘。'
  },
  {
    id: 'bottle_celestial_2',
    seaId: 'celestial',
    title: '陈师傅年轻时的远航手记',
    author: '青年匠人 陈木',
    dateLabel: '三十年前 · 子夜',
    body: '那夜船漂进归墟外圈，我亲眼见海底星涡深处升起一道如山脊般的墨金巨影。我手里那根当年最好的铁木竿根本撑不住它一甩尾，当场折成三截。回到码头后我立誓造出一根配得上它的神竿——如今，它就在工坊最深处等你。',
    bonusHint: '提示：归墟太古沧龙只在子夜现身深水，备齐归墟定海神竿全套装备、星辉拟饵与松香护线膏再行挑战。'
  }
];

export const DRIFT_BOTTLE_MAP = Object.fromEntries(
  DRIFT_BOTTLES.map((b) => [b.id, b])
) as Record<string, DriftBottleEntry>;

export const TOURNAMENTS: TournamentConfig[] = [
  {
    id: 'coral_open',
    name: '珊瑚湾开海杯',
    seaId: 'coral',
    durationCasts: 8,
    metric: 'total_weight',
    entryFee: 120,
    prizeGold: 620,
    prizeSilver: 360,
    prizeBronze: 210,
    rewardChest: 'silver',
    description: '码头每年开海举办的传统总重赛。8 竿内比拼碧浪珊瑚湾累计渔获重量，稳住大口与鱼油诱剂就能抢占先机。',
    rivals: [
      { name: '阿东', title: '近岸快手', baseScore: 44, variance: 10 },
      { name: '小舟', title: '礁盘轻钓手', baseScore: 60, variance: 14 },
      { name: '林二哥', title: '码头老客', baseScore: 78, variance: 16 },
      { name: '韩雪', title: '海钓社长', baseScore: 96, variance: 18 },
      { name: '老梁', title: '珊瑚湾守擂人', baseScore: 118, variance: 22 }
    ]
  },
  {
    id: 'mangrove_classic',
    name: '红树湾矶钓邀请赛',
    seaId: 'mangrove',
    durationCasts: 8,
    metric: 'total_value',
    entryFee: 280,
    prizeGold: 1380,
    prizeSilver: 820,
    prizeBronze: 480,
    rewardChest: 'silver',
    description: '在雾影红树湾比拼 8 竿累计渔获估值。找准尖吻鲈、海鳗的活跃时段，配合招财配件与优先收购函尤为关键。',
    rivals: [
      { name: '陈小川', title: '河口新手', baseScore: 1350, variance: 280 },
      { name: '阿芳', title: '早市供货商', baseScore: 1850, variance: 360 },
      { name: '周明远', title: '矶钓专员', baseScore: 2400, variance: 450 },
      { name: '唐三叔', title: '红树老渡工', baseScore: 3050, variance: 520 },
      { name: '沈南', title: '河口估价王', baseScore: 3750, variance: 650 }
    ]
  },
  {
    id: 'storm_marlin_cup',
    name: '暴风峡猎巨挑战杯',
    seaId: 'storm',
    durationCasts: 10,
    metric: 'heaviest_single',
    entryFee: 550,
    prizeGold: 2650,
    prizeSilver: 1580,
    prizeBronze: 920,
    rewardChest: 'gold',
    description: '暴风黄金峡最负盛名的单尾最重赛。10 竿之内，谁能扛出体量最惊人的金枪或雷金大旗鱼，谁便是峡口霸主。',
    rivals: [
      { name: '赵烈', title: '路亚狂热者', baseScore: 46, variance: 12 },
      { name: '苏晴', title: '快艇女船长', baseScore: 78, variance: 20 },
      { name: '秦峰', title: '铁板老猎人', baseScore: 128, variance: 32 },
      { name: '贺诚', title: '信风号大副', baseScore: 196, variance: 46 },
      { name: '铁手雷公', title: '暴风峡三冠王', baseScore: 285, variance: 62 }
    ]
  },
  {
    id: 'wreck_night_trial',
    name: '沉船礁暗流公开赛',
    seaId: 'wreck',
    durationCasts: 10,
    metric: 'total_value',
    entryFee: 980,
    prizeGold: 4600,
    prizeSilver: 2750,
    prizeBronze: 1620,
    rewardChest: 'gold',
    description: '围绕沉船礁墓场展开的 10 竿总价值积分赛。黑鳕、巨石斑、幽帆蝠鲼乃至夜海古螺都将左右最终排名。',
    rivals: [
      { name: '许诺', title: '夜潜记录员', baseScore: 6800, variance: 1200 },
      { name: '郑凯', title: '打捞船领班', baseScore: 9200, variance: 1650 },
      { name: '白鹭', title: '深礁底钓客', baseScore: 12200, variance: 2100 },
      { name: '老罗', title: '古礁寻宝人', baseScore: 15500, variance: 2600 },
      { name: '宋掌柜', title: '东港拍卖行特邀', baseScore: 19200, variance: 3200 }
    ]
  },
  {
    id: 'abyss_deep_masters',
    name: '熔岩海沟深潜大师赛',
    seaId: 'abyss',
    durationCasts: 10,
    metric: 'total_weight',
    entryFee: 1800,
    prizeGold: 8200,
    prizeSilver: 4900,
    prizeBronze: 2900,
    rewardChest: 'gold',
    description: '面向高阶船长的深渊总重试炼。10 竿内持续在熔岩海沟高压深层稳步起鱼，拼的是装备底蕴与反制功力。',
    rivals: [
      { name: '小唐', title: '深海勘探员', baseScore: 420, variance: 85 },
      { name: '陆远', title: '电绞专精客', baseScore: 610, variance: 125 },
      { name: '顾寒', title: '海沟孤舟客', baseScore: 840, variance: 170 },
      { name: '石岩', title: '热液猎鲨人', baseScore: 1120, variance: 230 },
      { name: '海渊老陈', title: '深沟纪录保持者', baseScore: 1480, variance: 290 }
    ]
  },
  {
    id: 'aurora_star_grand',
    name: '极光星海总决赛',
    seaId: 'aurora',
    durationCasts: 12,
    metric: 'heaviest_single',
    entryFee: 3600,
    prizeGold: 16800,
    prizeSilver: 9800,
    prizeBronze: 5800,
    rewardChest: 'legendary',
    description: '七海年度压轴单尾巨物总决赛。在极光星海冰峡的 12 竿征程中，唯有钓起冰晶独角龙鱼或极光鲸鲨方能稳坐头把交椅。',
    rivals: [
      { name: '安宁', title: '极地守望者', baseScore: 185, variance: 45 },
      { name: '老马', title: '破冰船长', baseScore: 315, variance: 78 },
      { name: '伊万', title: '北海远洋冠军', baseScore: 490, variance: 120 },
      { name: '叶青崖', title: '七海巡回名宿', baseScore: 760, variance: 185 },
      { name: '白胡子诺顿', title: '极海传奇钓王', baseScore: 1180, variance: 260 }
    ]
  }
];

export const TOURNAMENT_MAP = Object.fromEntries(
  TOURNAMENTS.map((t) => [t.id, t])
) as Record<string, TournamentConfig>;
