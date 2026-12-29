import {
  ANGLER_RANKS,
  APP_VERSION,
  AUTHOR_SIGNATURE,
  BAITS,
  BOAT_UPGRADES,
  CHARM_MAP,
  CHARMS,
  CHEST_MAP,
  CHESTS,
  CHUM_MAP,
  CHUMS,
  FISH_GRADES,
  FISH_MAP,
  FISH_SPECIES,
  FISHING_STYLE_META,
  GEAR_SYNERGIES,
  GRADE_ORDER,
  HARBOR_NPCS,
  LINE_MAP,
  LINES,
  PITY_MAX,
  POTIONS,
  RARITIES,
  REEL_MAP,
  REELS,
  ROD_MAP,
  RODS,
  SEA_BOSS_MAP,
  SEA_MAP,
  SEAS,
  TACKLE_TUNING_MAP,
  TIME_OF_DAY_META,
  getStarScoreTier
} from '../data/gameData';
import { GameController, OfflineSummary } from '../engine/GameController';
import {
  CatchRecord,
  ChestReward,
  ChestTier,
  DepthLayer,
  FishBehavior,
  FishGrade,
  FishingStyle,
  FishSpecies,
  GearItemConfig,
  PotionId,
  SaveState,
  SeaId,
  TimeOfDay
} from '../types';
import { getFishAssetUrl } from '../utils/fishArt';
import { isFullscreenActive, isFullscreenSupported } from '../utils/fullscreen';
import { computeGearPower } from '../utils/storage';
import { renderAquariumTabContent } from './galleyAquariumModals';
import { IconName, icon, npcPortraitSvg } from './icons';

export type ActiveModalType =
  | null
  | 'sea_picker'
  | 'style_picker'
  | 'tackle'
  | 'livewell'
  | 'hall'
  | 'workshop'
  | 'harbor'
  | 'save'
  | 'appraisal'
  | 'poster'
  | 'offline'
  | 'chest_result'
  | 'bottle_read'
  | 'intro'
  | 'tournament_result';

export type HallTab = 'codex' | 'aquarium' | 'wall' | 'star' | 'top50';

export type WorkshopTab = 'loadout' | 'boat' | 'chests' | 'supplies';

const TROPHY_WALL_MAX = 12;

const ICON_ALIASES: Record<string, IconName> = {
  tank: 'livewell',
  ice: 'galley'
};

const VALID_ICON_NAMES = new Set<IconName>([
  'anchor',
  'compass',
  'map',
  'rod',
  'reel',
  'line',
  'float',
  'livewell',
  'book',
  'trophy',
  'star',
  'workshop',
  'harbor',
  'contract',
  'market',
  'tournament',
  'rank',
  'boat',
  'sonar',
  'lamp',
  'galley',
  'chest',
  'bait',
  'chum',
  'brew',
  'coin',
  'xp',
  'soundOn',
  'soundOff',
  'fullscreenOn',
  'fullscreenOff',
  'save',
  'settings',
  'sun',
  'sunrise',
  'sunset',
  'moon',
  'tide',
  'weather',
  'bottle',
  'flame',
  'bolt',
  'counter',
  'auto',
  'play',
  'close',
  'check',
  'lock',
  'refresh',
  'download',
  'copy',
  'camera',
  'sparkle',
  'crown',
  'fish',
  'warning',
  'shield',
  'chevronDown',
  'chevronUp',
  'medal',
  'scroll',
  'clock',
  'sliders',
  'chef',
  'aquarium',
  'boss',
  'synergy',
  'eye',
  'eyeOff'
]);

const TUNING_RARITY_LABELS: Record<'rare' | 'epic' | 'legendary', string> = {
  rare: '精良调校',
  epic: '名匠调校',
  legendary: '传说调校'
};

function resolveIconName(rawKey: string, fallback: IconName = 'sparkle'): IconName {
  const mapped = ICON_ALIASES[rawKey] ?? rawKey;
  if (VALID_ICON_NAMES.has(mapped as IconName)) {
    return mapped as IconName;
  }
  return fallback;
}

const POTION_ICONS: Record<PotionId, IconName> = {
  luck_potion: 'brew',
  speed_potion: 'bolt',
  giant_brew: 'flame',
  calm_tonic: 'shield',
  market_pass: 'market'
};

const DEPTH_LAYER_LABELS: Record<DepthLayer, string> = {
  surface: '表层水带',
  mid: '中层礁坡',
  deep: '深水底沟'
};

const BEHAVIOR_LABELS: Record<FishBehavior, string> = {
  agile: '灵巧游走',
  sprinter: '高速猛冲',
  diver: '沉头深潜',
  jumper: '跃水洗鳃',
  leviathan: '巨物霸压'
};

const GEAR_TIER_COLORS = [
  '#8d9eab',
  '#68b694',
  '#58b8c8',
  '#d4ad58',
  '#c9884c',
  '#d9644a',
  '#8c9ef0',
  '#e8cb88'
];

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function highlightStatNums(text: string): string {
  const safe = escapeHtml(text);
  return safe.replace(
    /([+\-×]\d+(?:\.\d+)?%?(?:~[+\-]?\d+(?:\.\d+)?%?)?|\d+(?:\.\d+)?(?:%|倍|竿|分钟|小时|秒|颗|阶|~\d+阶))/g,
    '<strong class="num-hl">$1</strong>'
  );
}

function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function formatActiveTimes(times: TimeOfDay[]): string {
  if (times.length >= 4) return '全天候活跃';
  return times.map((t) => TIME_OF_DAY_META[t].shortLabel).join(' / ');
}

function renderRarityStars(stars: number, color = '#8f6720'): string {
  const count = Math.max(1, Math.min(7, stars));
  return `<span style="display:inline-flex;align-items:center;gap:1px;vertical-align:-1px;color:${color};">${Array.from(
    { length: count },
    () => icon('star', 11)
  ).join('')}</span>`;
}

function getWaxSealClass(grade: FishGrade): string {
  if (grade === 'UR' || grade === 'SSR') return 'wax-seal';
  if (grade === 'SR') return 'wax-seal brass';
  return 'wax-seal slate';
}

type TagTone = 'gold' | 'cyan' | 'emerald' | 'amber' | 'pink' | 'violet';

interface EffectRow {
  tag: string;
  tone?: TagTone;
  text: string;
}

function renderEffectRows(rows: EffectRow[], compact = false): string {
  return `
    <ul class="effect-list${compact ? ' compact' : ''}">
      ${rows
        .map(
          (r) =>
            `<li class="effect-line"><span class="kw-tag tone-${r.tone ?? 'gold'}">${escapeHtml(
              r.tag
            )}</span><span class="effect-text">${highlightStatNums(r.text)}</span></li>`
        )
        .join('')}
    </ul>
  `;
}

function renderPerkTags(perkTag: string): string {
  const parts = perkTag
    .split(/[·・]/)
    .map((p) => p.trim())
    .filter(Boolean);
  return `
    <div class="perk-tag-row">
      ${parts
        .map(
          (p, idx) =>
            `<span class="kw-tag tone-${idx === 0 ? 'gold' : idx === 1 ? 'cyan' : 'emerald'}">${highlightStatNums(
              p
            )}</span>`
        )
        .join('')}
    </div>
  `;
}

function buildGearEffectRows(item: GearItemConfig, lv: number): EffectRow[] {
  const effPower = Math.round(item.power * (1 + Math.max(0, lv - 1) * 0.2));
  const rows: EffectRow[] = [
    {
      tag: '基础',
      tone: 'gold',
      text: `战力 ${effPower} · 幸运 ×${item.rarityLuck.toFixed(2)}`
    },
    {
      tag: '操控',
      tone: 'cyan',
      text: `收线 ×${item.reelSpeedBonus.toFixed(2)} · 绿区 +${item.tensionBonus} · 爆气 ×${item.furyGainBonus.toFixed(2)}`
    }
  ];
  const extras: string[] = [];
  if (item.lureBonus) extras.push(`路亚掠食 +${Math.round(item.lureBonus * 100)}%`);
  if (item.deepBonus) extras.push(`深海寻宝 +${Math.round(item.deepBonus * 100)}%`);
  if (item.coinBonus) extras.push(`渔获估值 +${Math.round(item.coinBonus * 100)}%`);
  if (item.starShinyBonus) extras.push(`星鱼/异色 +${Math.round(item.starShinyBonus * 100)}%`);
  if (item.perfectHookBonus) extras.push(`完美刺鱼 +${Math.round(item.perfectHookBonus * 100)}%`);
  if (item.counterBonus) extras.push(`压竿反制 +${Math.round(item.counterBonus * 100)}%`);
  if (extras.length > 0) {
    rows.push({
      tag: '专精',
      tone: 'emerald',
      text: extras.join(' · ')
    });
  }
  return rows;
}

function buildBaitEffectRows(b: (typeof BAITS)[number]): EffectRow[] {
  if (b.infinite) {
    return [
      { tag: '续航', tone: 'emerald', text: '码头常备免费取用，出航永不缺粮' },
      { tag: '适用', tone: 'cyan', text: '均衡百搭七海各水层鱼种' }
    ];
  }
  const rows: EffectRow[] = [];
  if (b.predatorBonus > 1.1) {
    rows.push({
      tag: '掠食',
      tone: 'amber',
      text: `掠食性大鱼遇口 ×${b.predatorBonus.toFixed(2)}`
    });
  }
  if (b.deepSeaBonus > 1.1) {
    rows.push({
      tag: '深海',
      tone: 'cyan',
      text: `深海古鱼与沉箱概率 ×${b.deepSeaBonus.toFixed(2)}`
    });
  }
  if (b.rarityBonus > 1 || b.weightBonus > 1) {
    rows.push({
      tag: '稀有',
      tone: 'gold',
      text: `高品阶出货 ×${b.rarityBonus.toFixed(2)} · 鱼重 +${Math.round((b.weightBonus - 1) * 100)}%`
    });
  }
  if (b.shinyBonus > 1.15) {
    rows.push({
      tag: '异色',
      tone: 'pink',
      text: `稀世异色闪光概率 ×${b.shinyBonus.toFixed(2)}`
    });
  }
  if (b.nightBonus && b.nightBonus > 1.1) {
    rows.push({
      tag: '夜潮',
      tone: 'violet',
      text: `夜间作钓诱口加成 ×${b.nightBonus.toFixed(2)}`
    });
  }
  return rows;
}

function buildChumEffectRows(c: (typeof CHUMS)[number]): EffectRow[] {
  const rows: EffectRow[] = [
    {
      tag: '持续',
      tone: 'cyan',
      text: `生效 ${c.casts} 竿 · 咬口提速 +${Math.round((c.biteSpeedMult - 1) * 100)}%`
    },
    {
      tag: '体型',
      tone: 'gold',
      text: `鱼重 +${Math.round((c.weightMult - 1) * 100)}% · 高阶遇口 ×${c.highRarityMult.toFixed(2)}`
    }
  ];
  if (c.shinyCrownMult > 1.1) {
    rows.push({
      tag: '异色',
      tone: 'pink',
      text: `异色与高冠体型概率 ×${c.shinyCrownMult.toFixed(2)}`
    });
  }
  return rows;
}

function buildPotionEffectRows(p: (typeof POTIONS)[number]): EffectRow[] {
  const mins = Math.round(p.durationSec / 60);
  const rows: EffectRow[] = [
    { tag: '时效', tone: 'cyan', text: `持续 ${mins} 分钟，可与窝料及海域天象叠加` }
  ];
  if (p.rarityBoost > 1.1) {
    rows.push({
      tag: '掉率',
      tone: 'gold',
      text: `高品阶与编号星鱼遇口 ×${p.rarityBoost.toFixed(2)}`
    });
  }
  if (p.speedBoost > 1.05) {
    rows.push({
      tag: '提速',
      tone: 'emerald',
      text: `咬钩与守竿速率 +${Math.round((p.speedBoost - 1) * 100)}%`
    });
  }
  if (p.weightBoost && p.weightBoost > 1) {
    rows.push({
      tag: '巨物',
      tone: 'amber',
      text: `单尾体重与体长 +${Math.round((p.weightBoost - 1) * 100)}%`
    });
  }
  if (p.tensionCalm && p.tensionCalm > 0) {
    rows.push({
      tag: '护线',
      tone: 'emerald',
      text: `搏鱼张力波动与过载缓和 -${Math.round(p.tensionCalm * 100)}%`
    });
  }
  if (p.marketBoost && p.marketBoost > 0) {
    rows.push({
      tag: '港市',
      tone: 'pink',
      text: `渔获收购与收竿结算溢价 +${Math.round(p.marketBoost * 100)}%`
    });
  }
  return rows;
}

function buildChestEffectRows(ch: (typeof CHESTS)[number]): EffectRow[] {
  if (ch.id === 'silver') {
    return [
      { tag: '渔具', tone: 'cyan', text: '有机会解锁或强化 1~3 阶渔具部件' },
      { tag: '补给', tone: 'gold', text: '附带渔币、常规窝料、钓饵与基础补给' }
    ];
  }
  if (ch.id === 'gold') {
    return [
      { tag: '高阶', tone: 'gold', text: '高概率解锁或升阶 2~5 阶主力远洋装备' },
      { tag: '珍藏', tone: 'amber', text: '附赠高阶窝料、鎏金龙涎饵与船舱秘酿' }
    ];
  }
  return [
    { tag: '保底', tone: 'pink', text: '保底 5~8 阶高阶渔具突破或稀世神具解锁' },
    { tag: '秘藏', tone: 'gold', text: '有机会直接开出极光或归墟顶阶渔具' }
  ];
}

function selectSeaPreviewSpecies(seaFishes: FishSpecies[]): FishSpecies[] {
  if (seaFishes.length <= 4) return seaFishes;
  const picks = [
    seaFishes[0],
    seaFishes[Math.floor(seaFishes.length / 2)],
    seaFishes[seaFishes.length - 2],
    seaFishes[seaFishes.length - 1]
  ];
  const seen = new Set<string>();
  return picks.filter((f) => {
    if (!f || seen.has(f.id)) return false;
    seen.add(f.id);
    return true;
  });
}

// =========================================================
// 1. Sea Chart / Sea Picker Modal (7 Seas)
// =========================================================

export function renderSeaPickerModal(ctrl: GameController): string {
  const s = ctrl.state;
  const power = computeGearPower(s);

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel wide">
        <div class="modal-header">
          <div class="modal-title">
            ${icon('map', 18)}
            <span>七海钓场海图</span>
            <span class="stat-chip tone-gold" style="margin-left:4px;font-family:var(--font-sans);">
              ${icon('compass', 12)} 当前战力 <strong class="num-hl">${power}</strong>
            </span>
          </div>
          <button class="modal-close-btn" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="modal-body">
          <div class="sea-picker-grid">
            ${SEAS.map((sea) => {
              const unlocked = s.unlockedSeas.includes(sea.id);
              const isCurrent = s.currentSea === sea.id;
              const seaFishes = FISH_SPECIES.filter((f) => f.seaId === sea.id);
              const discoveredInSea = seaFishes.filter((f) => Boolean(s.codex[f.id])).length;
              const previewFishes = selectSeaPreviewSpecies(seaFishes);
              const canUnlockFree = !unlocked && power >= sea.unlockPower;
              const canUnlockCoin = !unlocked && s.coins >= sea.unlockCoins;

              return `
                <div class="sea-card ${isCurrent ? 'active' : ''} ${unlocked ? '' : 'locked'}">
                  <div class="sea-card-banner" style="background-image:url('${sea.bgAsset}');">
                    <div class="sea-card-banner-overlay">
                      <span class="sea-card-name">
                        ${unlocked ? '' : `${icon('lock', 14)} `}${escapeHtml(sea.name)}
                      </span>
                      <span class="sea-card-sub">${escapeHtml(sea.subtitle)}</span>
                    </div>
                    <div class="sea-card-banner-top">
                      <span class="sea-region-code">${escapeHtml(sea.regionCode)}</span>
                      <span class="sea-depth-badge">${escapeHtml(sea.depthRangeLabel)}</span>
                    </div>
                  </div>
                  <div class="sea-card-body">
                    <div class="flavor-line">${escapeHtml(sea.description)}</div>
                    <div class="sea-captain-note">
                      <strong>阿海叔批注：</strong>${escapeHtml(sea.captainNote)}
                    </div>
                    <div class="sea-fish-preview">
                      ${previewFishes
                        .map(
                          (f) => `
                            <div class="sea-fish-chip" title="${escapeHtml(f.name)}">
                              <img class="pixel-img" src="${getFishAssetUrl(f.id)}" alt="${escapeHtml(f.name)}" />
                              <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;">${escapeHtml(
                                f.name
                              )}</span>
                            </div>
                          `
                        )
                        .join('')}
                    </div>
                    <div class="sea-card-foot">
                      <div class="stat-chip-row">
                        <span class="stat-chip tone-gold">收益 <strong class="num-hl">×${sea.rewardMult}</strong></span>
                        <span class="stat-chip tone-cyan">鱼种 <strong class="num-hl">${discoveredInSea}/${seaFishes.length}</strong></span>
                        ${
                          unlocked
                            ? `<span class="stat-chip tone-emerald">${icon('check', 11)} 已开辟</span>`
                            : `<span class="stat-chip">战力 <strong class="num-hl">${sea.unlockPower}</strong> / ${icon('coin', 11)} <strong class="num-hl">${sea.unlockCoins.toLocaleString()}</strong></span>`
                        }
                      </div>
                      ${
                        isCurrent
                          ? `<span class="sea-current-badge">${icon('check', 13)} 当前钓场</span>`
                          : unlocked
                            ? `<button class="btn-gold sea-action-btn" data-action="pick-sea" data-sea="${sea.id}">${icon('anchor', 13)} 起锚前往</button>`
                            : canUnlockFree
                              ? `<button class="btn-emerald sea-action-btn" data-action="pick-sea" data-sea="${sea.id}">${icon('compass', 13)} 战力达标 · 免费开辟</button>`
                              : `<button class="${canUnlockCoin ? 'btn-gold' : 'btn-outline'} sea-action-btn num-val" data-action="pick-sea" data-sea="${sea.id}">${icon('coin', 13)} ${sea.unlockCoins.toLocaleString()} 开辟航路</button>`
                      }
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

// =========================================================
// 2. Fishing Style & Auto-Fishing Modal
// =========================================================

export function renderStylePickerModal(ctrl: GameController): string {
  const s = ctrl.state;
  const offlineHours = Math.round(ctrl.getGearStats().offlineCapHours);

  const styles: { id: FishingStyle; iconName: IconName; effects: EffectRow[] }[] = [
    {
      id: 'float',
      iconName: 'float',
      effects: [
        { tag: '落点加成', tone: 'gold', text: '抛入水面金圈，稀有鱼遇口率基础 +25%（专精可续增）' },
        { tag: '黑漂刺鱼', tone: 'emerald', text: '黑漂瞬间提竿刺鱼，先手削减鱼体耐力 -25%' }
      ]
    },
    {
      id: 'lure',
      iconName: 'bolt',
      effects: [
        { tag: '抽停连击', tone: 'cyan', text: '入水后节奏点按「抽竿诱鱼」叠连击，咬口更迅捷' },
        { tag: '掠食专精', tone: 'amber', text: '专攻鬼头刀、旗鱼、蓝鳍金枪与巨鲨等大型掠食鱼' }
      ]
    },
    {
      id: 'bottom',
      iconName: 'anchor',
      effects: [
        { tag: '深水探渊', tone: 'violet', text: '沉铅直探礁底与海沟，专攻深海古鱼与沉礁底栖巨物' },
        { tag: '打捞加成', tone: 'gold', text: '沉底稳守显著提升海底沉箱额外打捞概率' }
      ]
    }
  ];

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div class="modal-title">${icon('rod', 18)} 选择钓法与守竿设置</div>
          <button class="modal-close-btn" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="modal-body style-modal-body">
          <div class="style-picker-grid">
            ${styles
              .map((item) => {
                const meta = FISHING_STYLE_META[item.id];
                const active = s.currentStyle === item.id;
                return `
                  <button class="picker-row-card ${active ? 'active' : ''}" data-action="pick-style" data-style="${item.id}">
                    <div class="picker-row-head">
                      <span style="display:inline-flex;align-items:center;gap:7px;font-family:var(--font-display);font-size:15.5px;font-weight:900;color:${
                        active ? 'var(--brass-bright)' : 'var(--text-main)'
                      };">
                        ${icon(item.iconName, 16)} ${escapeHtml(meta.name)}
                      </span>
                      <span class="style-tag" style="background:${
                        active ? 'rgba(201,164,92,0.22)' : 'rgba(243,234,216,0.08)'
                      };color:${active ? 'var(--brass-bright)' : 'var(--text-dim)'};">
                        ${active ? `${icon('check', 11)} 使用中` : escapeHtml(meta.badge)}
                      </span>
                    </div>
                    ${renderEffectRows(item.effects, true)}
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="gear-card auto-settings-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <div style="min-width:0;">
                <div style="display:flex;align-items:center;gap:6px;font-family:var(--font-display);font-weight:800;font-size:14.5px;color:var(--verdigris);margin-bottom:5px;">
                  ${icon('auto', 15)} 悠闲守竿（自动巡钓）
                </div>
                ${renderEffectRows(
                  [
                    { tag: '自动入护', tone: 'emerald', text: '自动抛投、提竿并将常规定级渔获收进活水渔护' },
                    {
                      tag: '离港续航',
                      tone: 'cyan',
                      text: `当前离线最长累积 ${offlineHours} 小时渔获（升级鱼舱与远航专精可延长）`
                    }
                  ],
                  true
                )}
              </div>
              <button class="${s.autoFishing ? 'btn-emerald' : 'btn-outline'}" style="flex-shrink:0;" data-action="toggle-auto">
                ${s.autoFishing ? `${icon('check', 13)} 守竿中` : `${icon('play', 13)} 开启守竿`}
              </button>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;border-top:1px solid rgba(201,164,92,0.2);padding-top:9px;margin-top:4px;">
              <span style="font-size:12px;color:var(--text-dim);">遇珍稀以上大鱼或唯一编号星鱼时提醒手动接管</span>
              <button class="btn-outline" style="padding:6px 11px;font-size:12px;flex-shrink:0;" data-action="toggle-auto-pause">
                ${
                  s.autoPauseOnEpic
                    ? `${icon('warning', 13)} 遇大鱼提醒`
                    : `${icon('auto', 13)} 保持自动慢收`
                }
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// =========================================================
// 3. Tackle Box Modal (8 Baits, 6 Chums, 5 Ship Brews)
// =========================================================

export function renderTackleModal(ctrl: GameController): string {
  const s = ctrl.state;
  const activeChumCfg = s.activeChum ? CHUM_MAP[s.activeChum.id] : null;

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel wide">
        <div class="modal-header">
          <div class="modal-title">
            ${icon('bait', 18)}
            <span>钓饵 · 聚鱼窝料 · 船舱秘酿与补给</span>
            <span class="stat-chip tone-gold" style="margin-left:4px;font-family:var(--font-sans);">
              ${icon('coin', 12)} <strong class="num-hl">${s.coins.toLocaleString()}</strong>
            </span>
          </div>
          <button class="modal-close-btn" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:18px;">
          <div>
            <div style="display:flex;align-items:center;gap:6px;font-family:var(--font-display);font-size:14.5px;font-weight:900;color:var(--brass-bright);margin-bottom:9px;">
              ${icon('bait', 15)} 挂钩钓饵（${BAITS.length} 种 · 点击切换）
            </div>
            <div class="card-grid-4 tackle-bait-grid">
              ${BAITS.map((b) => {
                const cnt = s.inventory.baits[b.id] || 0;
                const active = s.currentBait === b.id;
                return `
                  <div class="gear-card ${active ? 'equipped' : ''}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <span style="font-weight:900;font-size:13px;color:${b.accentColor};">${escapeHtml(b.name)}</span>
                      <span class="num-val" style="font-size:11px;font-weight:800;color:var(--text-dim);">${
                        b.infinite ? '常备无限' : `×${cnt}`
                      }</span>
                    </div>
                    ${renderEffectRows(buildBaitEffectRows(b), true)}
                    <div style="display:flex;gap:7px;margin-top:auto;padding-top:4px;">
                      <button class="${active ? 'btn-emerald' : 'btn-outline'}" style="flex:1;padding:6px;font-size:12px;" data-action="set-bait" data-bait="${b.id}">
                        ${active ? `${icon('check', 12)} 挂钩中` : '挂钩选用'}
                      </button>
                      ${
                        b.infinite
                          ? ''
                          : `<button class="btn-gold num-val" style="padding:6px 8px;font-size:11px;" data-action="buy-bait" data-id="${b.id}">+${b.packSize} ${icon('coin', 11)}${b.cost}</button>`
                      }
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-family:var(--font-display);font-size:14.5px;font-weight:900;color:var(--compass-teal);margin-bottom:9px;">
              ${icon('chum', 15)}
              <span>聚鱼窝料（${CHUMS.length} 种）</span>
              <span style="font-family:var(--font-sans);font-size:12px;font-weight:700;color:var(--text-dim);">
                ${
                  s.activeChum && activeChumCfg
                    ? `当前生效：${escapeHtml(activeChumCfg.name)} · 剩 <strong class="num-hl">${s.activeChum.remainingCasts}</strong> 竿`
                    : '点击立即向钓点撒窝'
                }
              </span>
            </div>
            <div class="card-grid-3">
              ${CHUMS.map((c) => {
                const cnt = s.inventory.chums[c.id] || 0;
                const isActive = s.activeChum?.id === c.id;
                return `
                  <div class="gear-card ${isActive ? 'equipped' : ''}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <span style="display:inline-flex;align-items:center;gap:5px;font-weight:900;font-size:13.5px;color:${c.particleColor};">
                        ${icon('chum', 14)} ${escapeHtml(c.name)}
                      </span>
                      <span class="num-val" style="font-size:11px;color:var(--text-dim);">库存 ×${cnt}</span>
                    </div>
                    ${renderEffectRows(buildChumEffectRows(c), true)}
                    <div style="display:flex;gap:8px;margin-top:auto;padding-top:4px;">
                      <button class="btn-gold num-val" style="flex:1;padding:7px;font-size:12px;" data-action="throw-chum" data-id="${c.id}">
                        ${cnt > 0 ? '立即撒窝' : `${icon('coin', 12)} ${c.cost} 购并撒窝`}
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-family:var(--font-display);font-size:14.5px;font-weight:900;color:var(--brass-bright);margin-bottom:9px;">
              ${icon('brew', 15)}
              <span>船舱秘酿与补给（${POTIONS.length} 种 · 可与窝料及海域天象叠加）</span>
            </div>
            <div class="card-grid-3 tackle-potion-grid">
              ${POTIONS.map((p) => {
                const cnt = s.inventory.potions[p.id] || 0;
                const rem = ctrl.getPotionRemainingSec(p.id);
                const pIco = POTION_ICONS[p.id] ?? 'brew';
                return `
                  <div class="gear-card" style="border-color:${p.accent}88;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <span style="display:inline-flex;align-items:center;gap:5px;font-weight:900;font-size:13.5px;color:${p.accent};">
                        ${icon(pIco, 14)} ${escapeHtml(p.name)}
                      </span>
                      <span class="num-val" style="font-size:11px;color:var(--text-dim);">库存 ×${cnt}</span>
                    </div>
                    ${renderEffectRows(buildPotionEffectRows(p), true)}
                    ${
                      rem > 0
                        ? `<div class="num-val" style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--verdigris);font-weight:800;">
                             ${icon('clock', 11)} 生效中 · 剩余 ${formatCountdown(rem)}
                           </div>`
                        : ''
                    }
                    <div style="display:flex;gap:8px;margin-top:auto;padding-top:4px;">
                      <button class="btn-outline num-val" style="flex:1;padding:6px;font-size:12px;" data-action="buy-potion" data-id="${p.id}">
                        购入 ${icon('coin', 11)}${p.cost}
                      </button>
                      <button class="btn-gold num-val" style="flex:1;padding:6px;font-size:12px;" data-action="use-potion" data-id="${p.id}">
                        ${cnt > 0 ? '立即启用' : `${icon('coin', 11)}${p.cost} 购并启用`}
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// =========================================================
// 4. Livewell Modal
// =========================================================

export function renderLivewellModal(ctrl: GameController): string {
  const s = ctrl.state;
  const lw = s.livewell;
  const preview = ctrl.getLivewellSettlePreview();
  const rates = ctrl.getLiveGradeRates();
  const buffs = ctrl.getActiveBuffs();
  const offlineHours = Math.round(ctrl.getGearStats().offlineCapHours);
  const activeTrends = s.marketTrends.filter((t) => t.expiresAt > Date.now());
  const totalChests =
    (lw.chestDrops.silver || 0) + (lw.chestDrops.gold || 0) + (lw.chestDrops.legendary || 0);

  const stacks = Object.values(lw.stacks).sort((a, b) => {
    const gd = GRADE_ORDER.indexOf(b.grade) - GRADE_ORDER.indexOf(a.grade);
    return gd !== 0 ? gd : b.totalValue - a.totalValue;
  });
  const elapsedMin = Math.max(1, Math.round((Date.now() - lw.startedAt) / 60000));

  const marketCalloutHtml =
    preview.passBonus > 0 || activeTrends.length > 0
      ? `
        <div class="market-bonus-callout">
          <span style="color:#8f5c14;flex-shrink:0;">${icon('market', 19)}</span>
          <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:3px;">
            ${
              activeTrends.length > 0
                ? `<div style="font-weight:800;color:var(--ink-espresso);">
                     港市风向生效：${activeTrends
                       .map(
                         (t) =>
                           `「${escapeHtml(t.headline)}」<strong class="num-hl">×${t.priceMult.toFixed(2)}</strong>`
                       )
                       .join(' · ')}
                   </div>`
                : ''
            }
            ${
              preview.passBonus > 0
                ? `<div style="font-size:11.5px;color:#7d231c;font-weight:800;">
                     鱼市优先收购函加持中：本次收竿结算额外溢价 <strong class="num-hl">+${preview.passBonus.toLocaleString()}</strong> 渔币
                   </div>`
                : `<div style="font-size:11.5px;color:var(--ink-sepia);">
                     对口鱼获入护时已按最新港市行情计价；使用「鱼市优先收购函」还可追加结算溢价。
                   </div>`
            }
          </div>
        </div>
      `
      : '';

  const stackCards =
    stacks.length === 0
      ? `<div style="padding:36px;text-align:center;color:var(--text-dim);background:rgba(243,234,216,0.03);border:1px dashed var(--brass-border);border-radius:10px;">
           活水渔护当前为空，抛竿手钓或开启「悠闲守竿」即可陆续入护。
         </div>`
      : `<div class="card-grid-4">
          ${stacks
            .map((st) => {
              const sp = FISH_MAP[st.fishId];
              if (!sp) return '';
              const gm = FISH_GRADES[st.grade];
              const recentBadge =
                st.recentAdded > 0
                  ? `<span style="color:var(--verdigris);font-size:11px;margin-left:4px;">(+${st.recentAdded})</span>`
                  : '';
              return `
                <div class="livewell-card" style="--card-border:${gm.border};--card-glow:${gm.glow};">
                  <div class="livewell-card-top">
                    <span class="grade-tag" style="background:${gm.color};">${gm.label}</span>
                    <span class="num-val" style="font-weight:900;font-size:13px;color:var(--text-main);">
                      ×${st.count}${recentBadge}
                    </span>
                  </div>
                  <div class="livewell-sprite-wrap">
                    <img class="pixel-img ${st.shinyCount > 0 ? 'shiny-sprite' : ''}" src="${getFishAssetUrl(st.fishId)}" alt="${escapeHtml(sp.name)}" />
                  </div>
                  <div style="font-weight:800;font-size:13px;display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <span style="display:inline-flex;align-items:center;gap:3px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                      ${escapeHtml(sp.name)}${
                        st.shinyCount > 0
                          ? `<span style="color:var(--brass-bright);">${icon('sparkle', 12)}</span>`
                          : ''
                      }
                    </span>
                    <span class="num-val" style="font-size:11px;color:var(--text-dim);flex-shrink:0;">${st.bestWeightKg.toFixed(1)} kg</span>
                  </div>
                  <div class="num-val" style="display:flex;justify-content:space-between;font-size:11px;color:var(--brass-bright);">
                    <span>均价 ${st.unitPrice.toLocaleString()}</span>
                    <span style="display:inline-flex;align-items:center;gap:3px;">${icon('coin', 11)} ${st.totalValue.toLocaleString()}</span>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>`;

  const starSection =
    lw.starFishes.length > 0
      ? `
        <div style="margin-top:18px;">
          <div style="display:flex;align-items:center;gap:6px;font-family:var(--font-display);font-weight:900;font-size:14.5px;color:var(--rose-star);margin-bottom:10px;">
            ${icon('star', 15)} 本轮编号星鱼（${lw.starFishes.length} 尾 · 已同步归档）
          </div>
          <div class="card-grid-3">
            ${lw.starFishes
              .map((sf) => {
                const tier = getStarScoreTier(sf.score);
                return `
                  <div class="star-card" style="--star-border:${tier.border};--star-glow:${tier.glow};">
                    <img class="pixel-img shiny-sprite" src="${getFishAssetUrl(sf.baseFishId)}" alt="${escapeHtml(sf.name)}" />
                    <div style="min-width:0;flex:1;">
                      <div class="num-val" style="font-weight:900;font-size:12px;color:${tier.color};">
                        ${escapeHtml(sf.serial)} · [${sf.score}分 · ${escapeHtml(tier.label)}]
                      </div>
                      <div style="font-weight:800;font-size:14px;margin:2px 0;color:var(--text-main);">${escapeHtml(sf.name)}</div>
                      <div class="num-val" style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--brass-bright);">
                        <span>${sf.weightKg.toFixed(1)} kg</span>
                        <span>·</span>
                        <span style="display:inline-flex;align-items:center;gap:3px;">${icon('coin', 11)} ${sf.valueCoins.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `
      : '';

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel">
        <div class="modal-header">
          <div class="modal-title">${icon('livewell', 18)} 活水渔护 · 本轮渔获清单</div>
          <button class="modal-close-btn" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="modal-body">
          <div class="summary-strip">
            <div class="summary-box">
              <div class="s-label">${icon('coin', 12)} 本轮总估值</div>
              <div class="s-val" style="color:var(--brass-bright);">
                ${preview.totalValue.toLocaleString()}
                ${
                  preview.passBonus > 0
                    ? `<span style="font-size:11px;color:var(--verdigris);font-weight:700;"> (+${preview.passBonus.toLocaleString()})</span>`
                    : ''
                }
              </div>
            </div>
            <div class="summary-box">
              <div class="s-label">${icon('fish', 12)} 入护总数</div>
              <div class="s-val" style="color:var(--compass-teal);">${lw.totalCaught} 尾</div>
            </div>
            <div class="summary-box">
              <div class="s-label">${icon('star', 12)} 星鱼与沉箱</div>
              <div class="s-val" style="color:var(--rose-star);">
                ${lw.starFishes.length} 星 · ${totalChests} 箱
              </div>
            </div>
            <div class="summary-box">
              <div class="s-label">${icon('clock', 12)} 本轮耗时</div>
              <div class="s-val" style="color:var(--verdigris);">${elapsedMin} 分钟</div>
            </div>
          </div>

          ${marketCalloutHtml}

          <div class="rail-card" style="margin-bottom:14px;">
            <div class="rail-title">
              <span style="display:inline-flex;align-items:center;gap:5px;">
                ${icon('compass', 13)} 当前海域实时遇口分布（随渔具 / 钓饵 / 窝料 / 秘酿 / 天象联动）
              </span>
              <span class="num-val" style="color:var(--rose-star);">编号星鱼 ${rates.starFishPct.toFixed(1)}%</span>
            </div>
            <div class="rate-row" style="gap:7px;margin-bottom:9px;">
              <span class="rate-pill" style="color:${FISH_GRADES.N.color};border-color:${FISH_GRADES.N.border};">N ${rates.N.toFixed(1)}%</span>
              <span class="rate-pill" style="color:${FISH_GRADES.R.color};border-color:${FISH_GRADES.R.border};">R ${rates.R.toFixed(1)}%</span>
              <span class="rate-pill" style="color:${FISH_GRADES.SR.color};border-color:${FISH_GRADES.SR.border};">SR ${rates.SR.toFixed(1)}%</span>
              <span class="rate-pill" style="color:${FISH_GRADES.SSR.color};border-color:${FISH_GRADES.SSR.border};">SSR ${rates.SSR.toFixed(1)}%</span>
              <span class="rate-pill" style="color:${FISH_GRADES.UR.color};border-color:${FISH_GRADES.UR.border};">UR ${rates.UR.toFixed(1)}%</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
              <div class="pity-item">
                <span class="pity-label">${icon('chest', 12)} 沉箱保底</span>
                <div class="pity-track"><div class="pity-fill" style="width:${(s.pity.chest / PITY_MAX.chest) * 100}%;background:var(--compass-teal);"></div></div>
                <span class="pity-num">${s.pity.chest}/${PITY_MAX.chest}</span>
              </div>
              <div class="pity-item">
                <span class="pity-label">${icon('star', 12)} SSR保底</span>
                <div class="pity-track"><div class="pity-fill" style="width:${(s.pity.ssr / PITY_MAX.ssr) * 100}%;background:var(--amber-lantern);"></div></div>
                <span class="pity-num">${s.pity.ssr}/${PITY_MAX.ssr}</span>
              </div>
              <div class="pity-item">
                <span class="pity-label">${icon('sparkle', 12)} UR/星鱼</span>
                <div class="pity-track"><div class="pity-fill" style="width:${(s.pity.urStar / PITY_MAX.urStar) * 100}%;background:var(--rose-star);"></div></div>
                <span class="pity-num">${s.pity.urStar}/${PITY_MAX.urStar}</span>
              </div>
            </div>
            ${
              buffs.length > 0
                ? `<div class="buff-list" style="margin-top:9px;">
                    ${buffs
                      .map(
                        (b) =>
                          `<span class="buff-chip" style="--accent:${b.accent};">
                             ${icon(resolveIconName(b.iconKey), 12)} ${escapeHtml(b.label)}
                             <span class="buff-time">${escapeHtml(b.detail)}</span>
                           </span>`
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </div>

          <div style="display:flex;align-items:center;gap:6px;font-family:var(--font-display);font-weight:900;font-size:14.5px;color:var(--brass-bright);margin-bottom:10px;">
            ${icon('fish', 15)} 本轮品阶鱼获（共 ${stacks.length} 组）
          </div>
          ${stackCards}
          ${starSection}
        </div>
        <div class="modal-footer">
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <span style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--text-dim);">
              ${icon('moon', 13)} 离港守竿最长 <strong class="num-hl">${offlineHours}</strong> 小时自动入护
            </span>
            <button class="btn-subtle-link" data-action="export-livewell-poster">
              ${icon('camera', 12)} 保存记录图
            </button>
          </div>
          <button class="btn-gold num-val" data-action="settle-livewell">
            ${icon('coin', 14)} 收竿结算入账 (+${preview.totalValue.toLocaleString()})
          </button>
        </div>
      </div>
    </div>
  `;
}

// =========================================================
// 5. Hall & Naturalist Codex Modal (48-Species Parchment Guide)
// =========================================================

export function renderHallModal(
  ctrl: GameController,
  tab: HallTab,
  codexSeaFilter: SeaId | 'all' = 'all',
  codexSearch = '',
  inspectedAquariumUid: string | null = null
): string {
  const s = ctrl.state;
  const discoveredCount = Object.keys(s.codex).length;
  const shinySpeciesCount = Object.values(s.codex).filter((c) => c.shinyCount > 0).length;

  let content = '';
  if (tab === 'codex') {
    const drZhou = HARBOR_NPCS.dr_zhou;
    const drNote = drZhou.seaTips[s.currentSea] || drZhou.greetings[s.timeOfDay];
    const query = codexSearch.trim().toLowerCase();

    const filteredSpecies = FISH_SPECIES.filter((sp) => {
      if (codexSeaFilter !== 'all' && sp.seaId !== codexSeaFilter) return false;
      if (!query) return true;
      const entry = s.codex[sp.id];
      const seaName = SEA_MAP[sp.seaId].name.toLowerCase();
      const depthText = DEPTH_LAYER_LABELS[sp.depthLayer].toLowerCase();
      const behaviorText = BEHAVIOR_LABELS[sp.fightBehavior].toLowerCase();
      const styleText = FISHING_STYLE_META[sp.preferredStyle].name.toLowerCase();
      const timeText = formatActiveTimes(sp.activeTimes).toLowerCase();
      const rarityText = RARITIES[sp.baseRarity].name.toLowerCase();

      if (
        seaName.includes(query) ||
        depthText.includes(query) ||
        behaviorText.includes(query) ||
        styleText.includes(query) ||
        timeText.includes(query) ||
        rarityText.includes(query)
      ) {
        return true;
      }
      if (entry) {
        return (
          sp.name.toLowerCase().includes(query) ||
          sp.enName.toLowerCase().includes(query) ||
          sp.habitatNote.toLowerCase().includes(query) ||
          sp.anglerTip.toLowerCase().includes(query)
        );
      }
      return false;
    });

    const seaCounts: Record<SeaId, { found: number; total: number }> = {} as Record<
      SeaId,
      { found: number; total: number }
    >;
    for (const sea of SEAS) {
      const list = FISH_SPECIES.filter((f) => f.seaId === sea.id);
      seaCounts[sea.id] = {
        found: list.filter((f) => Boolean(s.codex[f.id])).length,
        total: list.length
      };
    }

    content = `
      <div class="harbor-greeting">
        ${npcPortraitSvg('dr_zhou')}
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;">
            <div>
              <span class="npc-name">${escapeHtml(drZhou.name)}</span>
              <span class="npc-role" style="margin-left:6px;">${escapeHtml(drZhou.role)}</span>
            </div>
            <div class="stat-chip-row">
              <span class="stat-chip">已录图鉴 <strong class="num-hl">${discoveredCount}/${FISH_SPECIES.length}</strong></span>
              <span class="stat-chip">异色标本 <strong class="num-hl">${shinySpeciesCount}/${FISH_SPECIES.length}</strong></span>
            </div>
          </div>
          <div class="npc-quote">「${escapeHtml(drNote)}」</div>
        </div>
      </div>

      <div class="codex-toolbar">
        <div class="filter-chips">
          <button class="filter-chip ${codexSeaFilter === 'all' ? 'active' : ''}" data-action="codex-filter" data-sea="all">
            全部海域 (${discoveredCount}/${FISH_SPECIES.length})
          </button>
          ${SEAS.map(
            (sea) => `
              <button class="filter-chip ${codexSeaFilter === sea.id ? 'active' : ''}" data-action="codex-filter" data-sea="${sea.id}">
                ${escapeHtml(sea.name)} (${seaCounts[sea.id].found}/${seaCounts[sea.id].total})
              </button>
            `
          ).join('')}
        </div>
        <input
          id="codex-search-input"
          class="codex-search-input"
          type="text"
          placeholder="搜索鱼名、栖息水层..."
          value="${escapeHtml(codexSearch)}"
        />
      </div>

      ${
        filteredSpecies.length === 0
          ? `<div style="padding:36px;text-align:center;color:var(--text-dim);border:1px dashed var(--brass-border);border-radius:10px;">
               未检索到符合条件的鱼种手记，可清空搜索词或切换海域查看。
             </div>`
          : `<div class="card-grid-3">
              ${filteredSpecies
                .map((sp) => {
                  const entry = s.codex[sp.id];
                  const rm = RARITIES[sp.baseRarity];
                  const seaName = SEA_MAP[sp.seaId].name;
                  const timeLabel = formatActiveTimes(sp.activeTimes);
                  const depthLabel = DEPTH_LAYER_LABELS[sp.depthLayer];
                  const behaviorLabel = BEHAVIOR_LABELS[sp.fightBehavior];
                  const styleLabel = FISHING_STYLE_META[sp.preferredStyle].name;

                  if (!entry) {
                    return `
                      <div class="codex-card locked">
                        <div class="livewell-card-top">
                          <span class="rarity-badge r-${sp.baseRarity}">${escapeHtml(rm.name)}</span>
                          <span style="font-size:10.5px;font-weight:700;color:var(--ink-muted);">${escapeHtml(seaName)}</span>
                        </div>
                        <div class="livewell-sprite-wrap">
                          <img class="pixel-img" style="filter:brightness(0.18) sepia(0.8);opacity:0.32;" src="${getFishAssetUrl(sp.id)}" alt="未收录鱼种" />
                        </div>
                        <div class="codex-fish-name">未登记鱼种 #${String(sp.index + 1).padStart(2, '0')}</div>
                        <div class="stat-chip-row">
                          <span class="stat-chip">${escapeHtml(depthLabel)}</span>
                          <span class="stat-chip">${escapeHtml(timeLabel)}</span>
                          <span class="stat-chip">${escapeHtml(styleLabel)}</span>
                        </div>
                        <div style="font-size:11px;color:var(--ink-muted);margin-top:auto;padding-top:4px;">
                          前往「${escapeHtml(seaName)}」按水层与时段探索收录
                        </div>
                      </div>
                    `;
                  }

                  return `
                    <div class="codex-card">
                      <div class="livewell-card-top">
                        <span class="rarity-badge r-${sp.baseRarity}">${escapeHtml(rm.name)}</span>
                        <span style="font-size:10.5px;font-weight:700;color:var(--ink-muted);">${escapeHtml(seaName)} · #${String(
                          sp.index + 1
                        ).padStart(2, '0')}</span>
                      </div>
                      <div class="livewell-sprite-wrap">
                        <img class="pixel-img" src="${getFishAssetUrl(sp.id)}" alt="${escapeHtml(sp.name)}" />
                      </div>
                      <div>
                        <div class="codex-fish-name">${escapeHtml(sp.name)}</div>
                        <div class="codex-en-name">${escapeHtml(sp.enName)}</div>
                      </div>
                      <div class="stat-chip-row">
                        <span class="stat-chip">${icon('clock', 10)} ${escapeHtml(timeLabel)}</span>
                        <span class="stat-chip">${escapeHtml(depthLabel)}</span>
                        <span class="stat-chip">${escapeHtml(styleLabel)}</span>
                      </div>
                      <div style="font-size:11px;line-height:1.45;color:#185161;">
                        <strong>要诀：</strong>${escapeHtml(sp.anglerTip)}
                      </div>
                      <div class="flavor-line compact">${escapeHtml(sp.lore)}</div>
                      <div class="num-val" style="margin-top:auto;padding-top:6px;border-top:1px solid rgba(125,95,60,0.28);font-size:11px;font-weight:800;color:#7c470b;display:flex;align-items:center;flex-wrap:wrap;gap:6px;">
                        <span>捕获 ${entry.caughtCount}</span>
                        <span>·</span>
                        <span>最重 ${entry.bestWeightKg.toFixed(1)} kg</span>
                        <span>·</span>
                        <span style="display:inline-flex;align-items:center;gap:2px;">${icon('crown', 11)} ${entry.bestCrown}</span>
                        ${
                          entry.shinyCount > 0
                            ? `<span>·</span><span style="display:inline-flex;align-items:center;gap:2px;color:#185161;">${icon('sparkle', 11)} 异色 ${entry.shinyCount}</span>`
                            : ''
                        }
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
      }
    `;
  } else if (tab === 'aquarium') {
    content = renderAquariumTabContent(ctrl, inspectedAquariumUid);
  } else if (tab === 'wall') {
    content =
      s.trophyWall.length === 0
        ? `<div style="padding:40px;text-align:center;color:var(--text-dim);border:1px dashed var(--brass-border);border-radius:10px;">
             标本陈列墙暂无藏品（0 / ${TROPHY_WALL_MAX}）。钓获心仪大鱼时在鉴定页点击「挂标本墙」即可装裱留念。
           </div>`
        : `<div class="card-grid-4">
            ${s.trophyWall
              .map((rec) => {
                const sp = FISH_MAP[rec.fishId];
                if (!sp) return '';
                const gm = FISH_GRADES[rec.grade || 'R'];
                const rm = RARITIES[rec.rarity];
                const alreadyInTank = s.aquarium.tankFish.some((f) => f.uid === rec.uid);
                return `
                  <div class="livewell-card" style="--card-border:${gm.border};--card-glow:${rm.glow};">
                    <div class="livewell-card-top">
                      <span class="grade-tag" style="background:${gm.color};">${gm.label}</span>
                      <span class="num-val" style="display:inline-flex;align-items:center;gap:3px;font-size:11px;color:var(--brass-bright);font-weight:800;">
                        ${icon('crown', 12)} ${rec.crown}
                      </span>
                    </div>
                    <div class="livewell-sprite-wrap" style="height:96px;">
                      <img class="pixel-img ${rec.isShiny ? 'shiny-sprite' : ''}" src="${getFishAssetUrl(rec.fishId)}" alt="${escapeHtml(sp.name)}" />
                    </div>
                    <div style="font-family:var(--font-display);font-weight:900;font-size:14px;display:flex;align-items:center;gap:4px;">
                      <span>${escapeHtml(sp.name)}</span>
                      ${rec.isShiny ? `<span style="color:var(--brass-bright);">${icon('sparkle', 12)}</span>` : ''}
                    </div>
                    <div class="num-val" style="font-size:11px;color:var(--text-dim);">
                      ${rec.weightKg.toFixed(1)} kg · ${rec.lengthCm.toFixed(1)} cm
                    </div>
                    <div style="font-size:11px;color:var(--text-muted);">
                      ${escapeHtml(SEA_MAP[rec.seaId].name)} · 遇口率 ${rec.dropRatePct.toFixed(2)}%
                    </div>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:auto;padding-top:4px;flex-wrap:wrap;">
                      <button class="btn-subtle-link" data-action="poster-record" data-uid="${rec.uid}">
                        ${icon('camera', 11)} 标本图
                      </button>
                      <div style="display:flex;align-items:center;gap:5px;">
                        ${
                          !alreadyInTank
                            ? `<button class="btn-outline" style="padding:5px 8px;font-size:11px;" data-action="add-record-aquarium" data-uid="${rec.uid}">${icon('aquarium', 11)} 入缸</button>`
                            : ''
                        }
                        <button class="btn-danger" style="padding:5px 8px;font-size:11px;" data-action="remove-wall" data-uid="${rec.uid}">撤下</button>
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>`;
  } else if (tab === 'star') {
    content =
      s.starVault.length === 0
        ? `<div style="padding:40px;text-align:center;color:var(--text-dim);border:1px dashed var(--brass-border);border-radius:10px;">
             尚未收录唯一 6 位编号星鱼。饮用船长朗姆秘酿、遇上极光或朔月天象，或推进 UR/星鱼保底即可邂逅 0~12 分星鳞个体。
           </div>`
        : `<div class="card-grid-3">
            ${s.starVault
              .map((sf) => {
                const tier = getStarScoreTier(sf.score);
                return `
                  <div class="star-card" style="--star-border:${tier.border};--star-glow:${tier.glow};">
                    <img class="pixel-img shiny-sprite" src="${getFishAssetUrl(sf.baseFishId)}" alt="${escapeHtml(sf.name)}" />
                    <div style="flex:1;min-width:0;">
                      <div class="num-val" style="font-weight:900;font-size:12px;color:${tier.color};">
                        ${escapeHtml(sf.serial)} · [${sf.score}分 / 12分 · ${escapeHtml(tier.label)}]
                      </div>
                      <div style="font-family:var(--font-display);font-weight:900;font-size:14px;margin:2px 0;color:var(--text-main);">
                        ${escapeHtml(sf.name)}
                      </div>
                      <div class="num-val" style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;font-size:11px;color:var(--text-dim);">
                        <span>${escapeHtml(SEA_MAP[sf.seaId].name)}</span>
                        <span>·</span>
                        <span>${sf.weightKg.toFixed(1)} kg</span>
                        <span>·</span>
                        <span style="display:inline-flex;align-items:center;gap:2px;color:var(--brass-bright);">${icon('coin', 11)} ${sf.valueCoins.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>`;
  } else {
    content =
      s.topRecords.length === 0
        ? `<div style="padding:40px;text-align:center;color:var(--text-dim);border:1px dashed var(--brass-border);border-radius:10px;">
             重量风云榜暂无纪录，抛竿起获你的第一尾重物吧。
           </div>`
        : `<div class="table-scroll-wrap"><table class="table-list">
            <thead>
              <tr>
                <th>#</th>
                <th>品阶 / 鱼种</th>
                <th>实测体重</th>
                <th>实测体长</th>
                <th>体型冠级</th>
                <th>海域</th>
                <th>标本图</th>
              </tr>
            </thead>
            <tbody>
              ${s.topRecords
                .map((rec, i) => {
                  const sp = FISH_MAP[rec.fishId];
                  if (!sp) return '';
                  const gm = FISH_GRADES[rec.grade || 'R'];
                  return `
                    <tr>
                      <td class="num-val" style="font-weight:900;color:${
                        i < 3 ? 'var(--brass-bright)' : 'var(--text-muted)'
                      };">${i + 1}</td>
                      <td>
                        <span class="grade-tag" style="background:${gm.color};margin-right:6px;">${gm.label}</span>
                        <b>${escapeHtml(sp.name)}</b>${
                          rec.isShiny
                            ? ` <span style="color:var(--brass-bright);">${icon('sparkle', 12)}</span>`
                            : ''
                        }
                      </td>
                      <td class="num-val" style="color:var(--brass-bright);font-weight:800;">${rec.weightKg.toFixed(1)} kg</td>
                      <td class="num-val">${rec.lengthCm.toFixed(1)} cm</td>
                      <td><span style="display:inline-flex;align-items:center;gap:3px;">${icon('crown', 12)} ${rec.crown}</span></td>
                      <td>${escapeHtml(SEA_MAP[rec.seaId].name)}</td>
                      <td>
                        <button class="btn-subtle-link" data-action="poster-record" data-uid="${rec.uid}">
                          ${icon('camera', 11)} 保存记录图
                        </button>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table></div>`;
  }

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel wide">
        <div class="modal-header">
          <div class="modal-title">${icon('book', 18)} 博物鱼图鉴与标本展厅</div>
          <button class="modal-close-btn" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="modal-tabs">
          <button class="tab-btn ${tab === 'codex' ? 'active' : ''}" data-action="hall-tab" data-tab="codex">
            ${icon('book', 14)} 博物鱼图鉴 (${discoveredCount}/${FISH_SPECIES.length})
          </button>
          <button class="tab-btn ${tab === 'aquarium' ? 'active' : ''}" data-action="hall-tab" data-tab="aquarium">${icon('aquarium', 14)} 活体水族馆 (${s.aquarium.tankFish.length}/12)</button>
          <button class="tab-btn ${tab === 'wall' ? 'active' : ''}" data-action="hall-tab" data-tab="wall">
            ${icon('trophy', 14)} 标本陈列墙 (${s.trophyWall.length}/${TROPHY_WALL_MAX})
          </button>
          <button class="tab-btn ${tab === 'star' ? 'active' : ''}" data-action="hall-tab" data-tab="star">
            ${icon('star', 14)} 编号星鱼录 (${s.starVault.length})
          </button>
          <button class="tab-btn ${tab === 'top50' ? 'active' : ''}" data-action="hall-tab" data-tab="top50">
            ${icon('medal', 14)} 重量风云榜
          </button>
        </div>
        <div class="modal-body">${content}</div>
      </div>
    </div>
  `;
}

// =========================================================
// 6. Workshop & Shipyard Modal (Loadout, Boat, Chests, Supplies)
// =========================================================

export function renderWorkshopModal(
  ctrl: GameController,
  tab: WorkshopTab,
  activeSlot: 'rod' | 'reel' | 'line' | 'charm'
): string {
  const s = ctrl.state;
  const stats = ctrl.getGearStats();
  const eqRod = ROD_MAP[s.gear.equippedRod] || ROD_MAP.bamboo;
  const eqReel = REEL_MAP[s.gear.equippedReel] || REEL_MAP.wood_reel;
  const eqLine = LINE_MAP[s.gear.equippedLine] || LINE_MAP.nylon;
  const eqCharm = CHARM_MAP[s.gear.equippedCharm] || CHARM_MAP.reed_float;
  const masterChen = HARBOR_NPCS.master_chen;
  const chenTip = masterChen.seaTips[s.currentSea] || masterChen.greetings[s.timeOfDay];

  let content = '';
  if (tab === 'loadout') {
    const slotDefs: {
      slot: 'rod' | 'reel' | 'line' | 'charm';
      label: string;
      iconName: IconName;
      name: string;
      lv: number;
      perk: string;
      rodSprite?: string;
    }[] = [
      {
        slot: 'rod',
        label: '钓竿（前景持竿）',
        iconName: 'rod',
        name: eqRod.name,
        lv: s.gear.rods[eqRod.id] || 1,
        perk: eqRod.perkTag,
        rodSprite: `./assets/rods/${eqRod.rodSpriteKey || 'bamboo'}.png`
      },
      {
        slot: 'reel',
        label: '渔轮（收线与流派）',
        iconName: 'reel',
        name: eqReel.name,
        lv: s.gear.reels[eqReel.id] || 1,
        perk: eqReel.perkTag
      },
      {
        slot: 'line',
        label: '主线（防咬与容错）',
        iconName: 'line',
        name: eqLine.name,
        lv: s.gear.lines[eqLine.id] || 1,
        perk: eqLine.perkTag
      },
      {
        slot: 'charm',
        label: '浮漂与挂饰（专精）',
        iconName: 'float',
        name: eqCharm.name,
        lv: s.gear.charms?.[eqCharm.id] || 1,
        perk: eqCharm.perkTag
      }
    ];

    const pool: GearItemConfig[] =
      activeSlot === 'rod'
        ? RODS
        : activeSlot === 'reel'
          ? REELS
          : activeSlot === 'line'
            ? LINES
            : CHARMS;
    const equippedId =
      activeSlot === 'rod'
        ? s.gear.equippedRod
        : activeSlot === 'reel'
          ? s.gear.equippedReel
          : activeSlot === 'line'
            ? s.gear.equippedLine
            : s.gear.equippedCharm;
    const levels: Record<string, number> =
      activeSlot === 'rod'
        ? s.gear.rods
        : activeSlot === 'reel'
          ? s.gear.reels
          : activeSlot === 'line'
            ? s.gear.lines
            : s.gear.charms;

    const slotMetaMap: Record<'rod' | 'reel' | 'line' | 'charm', { ico: IconName; title: string }> = {
      rod: { ico: 'rod', title: '钓竿库（8 阶手作竿 · 换装后前景持竿实时变更）' },
      reel: { ico: 'reel', title: '渔轮库（8 阶纺车与电绞轮 · 自由搭配收线与反制流派）' },
      line: { ico: 'line', title: '鱼线库（8 阶防磨与防咬线 · 兼顾绿区容错与隐蔽性）' },
      charm: { ico: 'float', title: '浮漂与挂饰库（8 阶海员佩饰 · 强化刺鱼、估价与星鱼）' }
    };

    const perksActive: string[] = [];
    if (stats.lureBonus > 0) perksActive.push(`路亚掠食 +${Math.round(stats.lureBonus * 100)}%`);
    if (stats.deepBonus > 0) perksActive.push(`深海寻宝 +${Math.round(stats.deepBonus * 100)}%`);
    if (stats.coinBonus > 0) perksActive.push(`渔获估值 +${Math.round(stats.coinBonus * 100)}%`);
    if (stats.starShinyBonus > 0)
      perksActive.push(`星鱼/异色 +${Math.round(stats.starShinyBonus * 100)}%`);
    if (stats.perfectHookBonus > 0)
      perksActive.push(`完美刺鱼 +${Math.round(stats.perfectHookBonus * 100)}%`);
    if (stats.counterBonus > 0)
      perksActive.push(`压竿反制 +${Math.round(stats.counterBonus * 100)}%`);

    const activeSynergies = ctrl.getActiveSynergies();
    const activeSynergyIds = new Set(activeSynergies.map((syn) => syn.id));
    const activeTuning = s.tackleTuning ? TACKLE_TUNING_MAP[s.tackleTuning] : null;
    const tuningCost = ctrl.getTackleTuningCost();
    const canAffordTuning = s.coins >= tuningCost.coins && (s.essence || 0) >= tuningCost.essence;

    content = `
      <div class="harbor-greeting">
        ${npcPortraitSvg('master_chen')}
        <div style="min-width:0;flex:1;">
          <div>
            <span class="npc-name">${escapeHtml(masterChen.name)}</span>
            <span class="npc-role" style="margin-left:6px;">${escapeHtml(masterChen.role)} · ${escapeHtml(
              SEA_MAP[s.currentSea].name
            )}配装建议</span>
          </div>
          <div class="npc-quote">「${escapeHtml(chenTip)}」</div>
        </div>
      </div>

      <div class="loadout-summary-bar">
        <div class="loadout-stat"><span>${icon('compass', 12)} 总战力</span><b>${stats.power}</b></div>
        <div class="loadout-stat"><span>${icon('bolt', 12)} 收线倍率</span><b>×${stats.reelSpeed.toFixed(2)}</b></div>
        <div class="loadout-stat"><span>${icon('shield', 12)} 绿区容错</span><b>+${Math.round(stats.tensionBonus)}</b></div>
        <div class="loadout-stat"><span>${icon('sparkle', 12)} 幸运倍率</span><b>×${stats.rarityLuck.toFixed(2)}</b></div>
        <div class="loadout-stat"><span>${icon('flame', 12)} 爆气充能</span><b>×${stats.furyGain.toFixed(2)}</b></div>
      </div>

      <div class="synergy-strip">
        <div style="flex:1 0 100%;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:2px;">
          <span style="display:inline-flex;align-items:center;gap:5px;font-family:var(--font-display);font-size:12.5px;font-weight:900;color:var(--brass-bright);">
            ${icon('synergy', 13)} 装备流派共鸣（${activeSynergies.length}/${GEAR_SYNERGIES.length} 已激活）
          </span>
          <span style="font-size:11px;color:var(--text-muted);">悬停查看激活条件与连携效果</span>
        </div>
        ${GEAR_SYNERGIES.map((syn) => {
          const isActive = activeSynergyIds.has(syn.id);
          const tooltip = `${syn.name}（${syn.tag}）\n条件：${syn.requirementDesc}\n效果：${syn.effectDesc}`;
          return `
            <span
              class="synergy-badge ${isActive ? 'active' : ''}"
              style="--synergy-accent:${syn.accent};"
              title="${escapeHtml(tooltip)}"
            >
              ${icon(isActive ? 'check' : 'synergy', 12)}
              <span>${escapeHtml(syn.name)}</span>
              <span style="font-size:10px;opacity:0.78;">${escapeHtml(syn.tag)}</span>
            </span>
          `;
        }).join('')}
        ${
          activeSynergies.length > 0
            ? `<div style="flex:1 0 100%;padding-top:6px;margin-top:2px;border-top:1px solid rgba(201,164,92,0.18);font-size:11.5px;line-height:1.48;color:var(--text-dim);display:flex;flex-direction:column;gap:3px;">
                 ${activeSynergies
                   .map(
                     (syn) =>
                       `<div><strong style="color:${syn.accent};">${escapeHtml(syn.name)}：</strong>${highlightStatNums(
                         syn.effectDesc
                       )}</div>`
                   )
                   .join('')}
               </div>`
            : ''
        }
      </div>

      <div class="tuning-bench-card">
        <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;">
            <span style="display:inline-flex;align-items:center;gap:6px;font-family:var(--font-display);font-size:14px;font-weight:900;color:var(--brass-bright);">
              ${icon('workshop', 14)} 陈师傅手作调校台
            </span>
            ${
              activeTuning
                ? `<span class="tuning-roll-badge ${activeTuning.rarity}" style="--tuning-accent:${activeTuning.accent};">
                     ${icon('sparkle', 12)} ${escapeHtml(activeTuning.name)}
                     <span style="font-family:var(--font-sans);font-size:10.5px;opacity:0.84;">· ${TUNING_RARITY_LABELS[activeTuning.rarity]}</span>
                   </span>`
                : `<span class="tuning-roll-badge empty">尚未调校</span>`
            }
          </div>
          <div style="font-size:12px;line-height:1.45;color:${activeTuning ? 'var(--text-main)' : 'var(--text-dim)'};">
            ${
              activeTuning
                ? highlightStatNums(activeTuning.effectDesc)
                : '消耗渔币与精粹，由陈师傅为整套出钓线组施加 1 条手作调校词条（重调将替换为新词条）。'
            }
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex-shrink:0;">
          <span class="num-val" style="font-size:11px;color:var(--text-dim);">
            单次调校：${tuningCost.coins} 渔币 · ${tuningCost.essence} 精粹
          </span>
          <button class="${canAffordTuning ? 'btn-gold' : 'btn-outline btn-muted-cost'} num-val" data-action="roll-tuning">${icon('workshop', 13)} 匠心调校 (${tuningCost.coins}币 · ${tuningCost.essence}精粹)</button>
        </div>
      </div>

      ${
        perksActive.length > 0
          ? `<div class="buff-list" style="margin-bottom:12px;">
               ${perksActive
                 .map(
                   (p) =>
                     `<span class="buff-chip" style="--accent:var(--brass-main);">${icon('sparkle', 11)} ${escapeHtml(
                       p
                     )}</span>`
                 )
                 .join('')}
             </div>`
          : ''
      }

      <div style="font-size:12.5px;font-weight:800;color:var(--brass-bright);margin-bottom:8px;">
        当前 4 槽出钓配装（点选槽位查看对应装备库）
      </div>
      <div class="loadout-slots-4">
        ${slotDefs
          .map((sd) => {
            const isSelected = activeSlot === sd.slot;
            return `
              <button class="loadout-slot-card ${isSelected ? 'selected' : ''}" data-action="loadout-slot" data-slot="${sd.slot}">
                <div class="slot-kicker">${icon(sd.iconName, 12)} ${escapeHtml(sd.label)}</div>
                <div style="display:flex;align-items:center;gap:8px;width:100%;">
                  ${
                    sd.rodSprite
                      ? `<div class="rod-mini-thumb"><img class="pixel-img" src="${sd.rodSprite}" alt="${escapeHtml(
                          sd.name
                        )}" /></div>`
                      : ''
                  }
                  <div style="min-width:0;text-align:left;">
                    <div class="slot-item-name">${escapeHtml(sd.name)} <span class="slot-lv">Lv.${sd.lv}</span></div>
                    <div class="slot-item-perk">${escapeHtml(sd.perk)}</div>
                  </div>
                </div>
              </button>
            `;
          })
          .join('')}
      </div>

      <div style="display:flex;align-items:center;gap:6px;font-family:var(--font-display);font-size:14.5px;font-weight:900;color:var(--compass-teal);margin:16px 0 9px;">
        ${icon(slotMetaMap[activeSlot].ico, 15)} ${escapeHtml(slotMetaMap[activeSlot].title)}
      </div>
      <div class="card-grid-3">
        ${pool
          .map((item) => {
            const lv = levels[item.id] || 0;
            const isEquipped = equippedId === item.id;
            const cost = ctrl.getGearUpgradeCost(activeSlot, item.id);
            const isRod = activeSlot === 'rod';
            const rodSpritePath = isRod ? `./assets/rods/${item.rodSpriteKey || 'bamboo'}.png` : '';
            const tierColor = GEAR_TIER_COLORS[item.tier] ?? '#c9a45c';
            const swatch = item.rodPalette
              ? `linear-gradient(90deg, ${item.rodPalette.grip}, ${item.rodPalette.shaft}, ${item.rodPalette.shaftHighlight})`
              : `linear-gradient(90deg, #1b242c, ${tierColor})`;

            return `
              <div class="gear-card ${isEquipped ? 'equipped' : ''}">
                ${
                  isRod
                    ? `<div class="rod-card-preview">
                         <img class="pixel-img" src="${rodSpritePath}" alt="${escapeHtml(item.name)}" />
                       </div>`
                    : `<div class="gear-swatch" style="background:${swatch};"></div>`
                }
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span style="font-family:var(--font-display);font-weight:900;font-size:14.5px;color:var(--text-main);">${escapeHtml(
                    item.name
                  )}</span>
                  <span class="num-val" style="font-size:11px;font-weight:800;color:${
                    lv > 0 ? 'var(--verdigris)' : 'var(--text-muted)'
                  };">
                    ${lv > 0 ? `Lv.${lv}` : `T${item.tier + 1} · 未解锁`}
                  </span>
                </div>
                ${renderPerkTags(item.perkTag)}
                ${renderEffectRows(buildGearEffectRows(item, lv), true)}
                <div class="flavor-line compact">${escapeHtml(item.description)}</div>
                <div style="display:flex;gap:8px;margin-top:auto;padding-top:4px;">
                  ${
                    lv > 0 && !isEquipped
                      ? `<button class="btn-emerald" style="flex:1;padding:6px 8px;font-size:12px;" data-action="equip-gear" data-slot="${activeSlot}" data-id="${item.id}">换上此件</button>`
                      : isEquipped
                        ? `<span style="flex:1;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:6px;font-size:12px;color:var(--verdigris);font-weight:800;">${icon('check', 12)} 正在佩戴</span>`
                        : ''
                  }
                  <button class="btn-gold num-val" style="flex:1;padding:6px 8px;font-size:12px;" data-action="upgrade-gear" data-slot="${activeSlot}" data-id="${item.id}">
                    ${lv > 0 ? '强化' : '打造解锁'} ${icon('coin', 11)}${cost.toLocaleString()}
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  } else if (tab === 'boat') {
    content = `
      <div class="harbor-greeting">
        ${npcPortraitSvg('master_chen')}
        <div style="min-width:0;flex:1;">
          <div>
            <span class="npc-name">船坞渔船改装</span>
            <span class="npc-role" style="margin-left:6px;">永久船舱升级 · 七海通用</span>
          </div>
          <div class="npc-quote">
            「好马配好鞍，跑远洋光靠手里一根竿可不够。把鱼舱、声呐、集鱼灯和碎冰舱慢慢置办齐全，夜钓、离港续航与鱼市议价都会厚实得多。」
          </div>
        </div>
      </div>

      <div class="boat-upgrade-grid">
        ${BOAT_UPGRADES.map((u) => {
          const lv = s.boatUpgrades[u.id] || 0;
          const isMax = lv >= u.maxLevel;
          const cost = ctrl.getBoatUpgradeCost(u.id);
          const canAfford = !isMax && s.coins >= cost;
          const icoName = resolveIconName(u.iconKey, 'boat');

          return `
            <div class="boat-upgrade-card">
              <div class="boat-upgrade-head">
                <div class="boat-upgrade-icon">${icon(icoName, 20)}</div>
                <div style="min-width:0;flex:1;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                    <span style="font-family:var(--font-display);font-size:15px;font-weight:900;color:var(--text-main);">
                      ${escapeHtml(u.name)}
                    </span>
                    <span class="num-val" style="font-size:12px;font-weight:900;color:${
                      isMax ? 'var(--verdigris)' : 'var(--brass-bright)'
                    };">Lv.${lv}/${u.maxLevel}</span>
                  </div>
                  <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${escapeHtml(u.subtitle)}</div>
                </div>
              </div>

              <div class="upgrade-pips" aria-label="改装进度 ${lv}/${u.maxLevel}">
                ${Array.from(
                  { length: u.maxLevel },
                  (_, idx) => `<span class="upgrade-pip ${idx < lv ? 'filled' : ''}"></span>`
                ).join('')}
              </div>

              ${renderPerkTags(u.perLevelTag)}
              <div class="flavor-line compact">${escapeHtml(u.description)}</div>

              <div style="margin-top:auto;padding-top:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <span class="num-val" style="font-size:11px;color:var(--text-dim);">
                  ${isMax ? '所有舱室模块已臻满配' : `下一级：Lv.${lv + 1}`}
                </span>
                ${
                  isMax
                    ? `<span class="stat-chip tone-emerald">${icon('check', 12)} 已满级</span>`
                    : `<button class="${canAfford ? 'btn-gold' : 'btn-outline btn-muted-cost'} num-val" style="padding:7px 13px;font-size:12px;" data-action="upgrade-boat" data-id="${u.id}">
                         ${icon('boat', 13)} 改装 ${icon('coin', 11)}${cost.toLocaleString()}
                       </button>`
                }
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (tab === 'chests') {
    content = `
      <div style="margin-bottom:12px;font-size:12.5px;color:var(--text-dim);">
        开启沉海货箱有机会直接解锁或强化 4 大槽位各阶钓竿、渔轮、主线与海员佩饰，并附带稀有钓饵、窝料及船舱秘酿。
      </div>
      <div class="card-grid-3">
        ${CHESTS.map((ch) => {
          const owned = s.inventory.chests[ch.id] || 0;
          return `
            <div class="gear-card" style="border-color:${ch.accent};">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span style="display:inline-flex;align-items:center;gap:6px;font-family:var(--font-display);font-size:16px;font-weight:900;color:${ch.accent};">
                  ${icon('chest', 17)} ${escapeHtml(ch.name)}
                </span>
                <span class="num-val" style="font-size:12px;font-weight:800;color:var(--text-main);">库存 ×${owned}</span>
              </div>
              ${renderEffectRows(buildChestEffectRows(ch), true)}
              <div class="flavor-line compact">${escapeHtml(ch.description)}</div>
              <div class="num-val" style="display:flex;align-items:center;gap:4px;font-size:12px;color:var(--brass-bright);">
                ${icon('coin', 12)} 单价 ${ch.cost.toLocaleString()} 渔币（优先消耗库存）
              </div>
              <div style="display:flex;gap:8px;margin-top:auto;padding-top:4px;">
                <button class="btn-outline" style="flex:1;" data-action="open-chest" data-tier="${ch.id}" data-count="1">开启 ×1</button>
                <button class="btn-gold" style="flex:1;" data-action="open-chest" data-tier="${ch.id}" data-count="5">五连开 ×5</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else {
    content = `
      <div style="display:flex;align-items:center;gap:6px;font-family:var(--font-display);font-size:14.5px;font-weight:900;color:var(--brass-bright);margin-bottom:9px;">
        ${icon('brew', 15)} 船舱秘酿与补给（${POTIONS.length} 种）
      </div>
      <div class="card-grid-3" style="margin-bottom:18px;">
        ${POTIONS.map((p) => {
          const owned = s.inventory.potions[p.id] || 0;
          const rem = ctrl.getPotionRemainingSec(p.id);
          const pIco = POTION_ICONS[p.id] ?? 'brew';
          return `
            <div class="gear-card" style="border-color:${p.accent}88;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span style="display:inline-flex;align-items:center;gap:5px;font-weight:900;color:${p.accent};">
                  ${icon(pIco, 14)} ${escapeHtml(p.name)}
                </span>
                <span class="num-val" style="font-size:11px;color:var(--text-dim);">库存 ×${owned}</span>
              </div>
              ${renderEffectRows(buildPotionEffectRows(p), true)}
              ${
                rem > 0
                  ? `<div class="num-val" style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--verdigris);font-weight:800;">
                       ${icon('clock', 11)} 生效中 · 剩余 ${formatCountdown(rem)}
                     </div>`
                  : ''
              }
              <div style="display:flex;gap:8px;margin-top:auto;padding-top:4px;">
                <button class="btn-outline num-val" style="flex:1;padding:6px;font-size:12px;" data-action="buy-potion" data-id="${p.id}">
                  购入 ${icon('coin', 11)}${p.cost}
                </button>
                <button class="btn-gold" style="flex:1;padding:6px;font-size:12px;" data-action="use-potion" data-id="${p.id}">
                  立即启用
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div style="display:flex;align-items:center;gap:6px;font-family:var(--font-display);font-size:14.5px;font-weight:900;color:var(--compass-teal);margin-bottom:9px;">
        ${icon('chum', 15)} 聚鱼窝料（${CHUMS.length} 种）
      </div>
      <div class="card-grid-3" style="margin-bottom:18px;">
        ${CHUMS.map((c) => {
          const owned = s.inventory.chums[c.id] || 0;
          return `
            <div class="gear-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span style="display:inline-flex;align-items:center;gap:5px;font-weight:900;color:${c.particleColor};">
                  ${icon('chum', 14)} ${escapeHtml(c.name)}
                </span>
                <span class="num-val" style="font-size:11px;color:var(--text-dim);">库存 ×${owned}</span>
              </div>
              ${renderEffectRows(buildChumEffectRows(c), true)}
              <div style="display:flex;gap:8px;margin-top:auto;padding-top:4px;">
                <button class="btn-outline num-val" style="flex:1;padding:6px;font-size:12px;" data-action="buy-chum" data-id="${c.id}">
                  购入 ${icon('coin', 11)}${c.cost}
                </button>
                <button class="btn-gold" style="flex:1;padding:6px;font-size:12px;" data-action="throw-chum" data-id="${c.id}">
                  立即撒窝
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div style="display:flex;align-items:center;gap:6px;font-family:var(--font-display);font-size:14.5px;font-weight:900;color:var(--amber-lantern);margin-bottom:9px;">
        ${icon('bait', 15)} 挂钩钓饵补给（${BAITS.filter((b) => !b.infinite).length} 种）
      </div>
      <div class="card-grid-3">
        ${BAITS.filter((b) => !b.infinite)
          .map((b) => {
            const owned = s.inventory.baits[b.id] || 0;
            return `
              <div class="gear-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span style="display:inline-flex;align-items:center;gap:5px;font-weight:900;color:${b.accentColor};">
                    ${icon('bait', 14)} ${escapeHtml(b.name)}
                  </span>
                  <span class="num-val" style="font-size:11px;color:var(--text-dim);">库存 ×${owned}</span>
                </div>
                ${renderEffectRows(buildBaitEffectRows(b), true)}
                <button class="btn-gold num-val" style="padding:7px;font-size:12px;margin-top:auto;" data-action="buy-bait" data-id="${b.id}">
                  补给 ${b.packSize} 颗 · ${icon('coin', 11)}${b.cost}
                </button>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel wide">
        <div class="modal-header">
          <div class="modal-title">
            ${icon('workshop', 18)}
            <span>渔具工坊与船坞</span>
            <span class="stat-chip tone-gold" style="margin-left:4px;font-family:var(--font-sans);">
              ${icon('coin', 12)} <span id="workshop-coins-val" class="num-val">${s.coins.toLocaleString()}</span>
            </span>
            <span class="essence-pill" style="font-family:var(--font-sans);">
              ${icon('sparkle', 12)} 精粹 <span id="workshop-essence-val" class="num-val">${s.essence}</span>
            </span>
          </div>
          <button class="modal-close-btn" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="modal-tabs">
          <button class="tab-btn ${tab === 'loadout' ? 'active' : ''}" data-action="workshop-tab" data-tab="loadout">
            ${icon('rod', 14)} 装备搭配 (4槽)
          </button>
          <button class="tab-btn ${tab === 'boat' ? 'active' : ''}" data-action="workshop-tab" data-tab="boat">
            ${icon('boat', 14)} 渔船改装
          </button>
          <button class="tab-btn ${tab === 'chests' ? 'active' : ''}" data-action="workshop-tab" data-tab="chests">
            ${icon('chest', 14)} 深海沉箱
          </button>
          <button class="tab-btn ${tab === 'supplies' ? 'active' : ''}" data-action="workshop-tab" data-tab="supplies">
            ${icon('brew', 14)} 秘酿 / 窝料 / 钓饵
          </button>
        </div>
        <div class="modal-body">${content}</div>
      </div>
    </div>
  `;
}

// =========================================================
// 7. Catch Appraisal Modal (Naturalist Archival Specimen Plate)
// =========================================================

export function renderAppraisalModal(
  record: CatchRecord,
  bonusChest: ChestTier | null,
  alreadyMounted: boolean,
  autoCloseSec: number | null,
  isReviewMode = false,
  marketLabel: string | null = null,
  alreadyInAquarium = false
): string {
  const sp = FISH_MAP[record.fishId];
  const rm = RARITIES[record.rarity];
  const gm = FISH_GRADES[record.grade || 'R'];
  const sf = record.starFish;
  const sfTier = sf ? getStarScoreTier(sf.score) : null;
  const bossCfg = record.bossId ? SEA_BOSS_MAP[record.bossId] : null;
  const bossTitleText = record.bossTitle || bossCfg?.name || '';
  const timeLabel = record.timeOfDay ? TIME_OF_DAY_META[record.timeOfDay].name : '';
  const totalSellCoins = record.valueCoins + (sf ? sf.valueCoins : 0);

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="appraisal-panel" style="--appraisal-color:${gm.color};--appraisal-glow:${rm.glow};">
        <div class="appraisal-beam"></div>
        <div class="appraisal-layout" style="position:relative;z-index:2;">
          <div class="appraisal-visual-col">
            <div class="appraisal-meta-line">
              ${escapeHtml(SEA_MAP[record.seaId].name)} · ${escapeHtml(FISHING_STYLE_META[record.style].name)}${
                timeLabel ? ` · ${escapeHtml(timeLabel)}` : ''
              }
            </div>
            <div class="appraisal-title-row">
              <span class="${getWaxSealClass(record.grade || 'R')}">${escapeHtml(gm.sealName)} ${gm.label}</span>
              <span>${escapeHtml(sp.name)}</span>
              ${
                record.isShiny
                  ? `<span class="kw-tag tone-cyan" style="font-size:11.5px;padding:2px 8px;">${icon('sparkle', 12)} 稀世异色</span>`
                  : ''
              }
            </div>
            <div class="appraisal-sub-row">
              ${escapeHtml(sp.enName)} · ${renderRarityStars(rm.stars)} ${escapeHtml(rm.name)}
            </div>

            <div class="appraisal-stage">
              <img class="pixel-img ${record.isShiny ? 'shiny-sprite' : ''}" src="${getFishAssetUrl(record.fishId)}" alt="${escapeHtml(sp.name)}" />
            </div>

            <div class="stamp-row">
              <span class="stamp-pill">${icon('crown', 12)} ${record.crown} 级体型</span>
              ${
                record.isNewSpecies
                  ? `<span class="stamp-pill" style="border-color:#267353;background:rgba(34,116,82,0.14);color:#144d35;">${icon('book', 12)} 图鉴新收录</span>`
                  : ''
              }
              ${
                record.isNewRecord
                  ? `<span class="stamp-pill" style="border-color:#9e6a1d;background:rgba(168,112,28,0.16);color:#6e4309;">${icon('medal', 12)} 刷新纪录</span>`
                  : ''
              }
              ${
                bonusChest
                  ? `<span class="stamp-pill" style="border-color:#2b6378;background:rgba(45,99,120,0.14);color:#174252;">${icon('chest', 12)} ${escapeHtml(
                      CHEST_MAP[bonusChest].name
                    )}</span>`
                  : ''
              }
              ${
                marketLabel
                  ? `<span class="stamp-pill" style="border-color:#992a23;background:rgba(166,50,43,0.14);color:#781f19;">${icon('market', 12)} ${escapeHtml(
                      marketLabel
                    )}</span>`
                  : ''
              }
            </div>
          </div>

          <div class="appraisal-info-col">
            ${
              sf && sfTier
                ? `<div class="starfish-banner" style="border-color:${sfTier.border};">
                     <div style="min-width:0;">
                       <div class="num-val" style="display:flex;align-items:center;gap:4px;font-size:12px;font-weight:900;color:${sfTier.color};">
                         ${icon('star', 13)} 编号星鱼 · ${escapeHtml(sf.serial)} [${sf.score}分 / 12分 · ${escapeHtml(
                           sfTier.label
                         )}]
                       </div>
                       <div style="font-family:var(--font-display);font-size:15px;font-weight:900;margin-top:2px;">${escapeHtml(
                         sf.name
                       )}</div>
                     </div>
                     <div class="num-val" style="display:inline-flex;align-items:center;gap:3px;font-weight:900;color:var(--brass-bright);font-size:15px;flex-shrink:0;">
                       +${icon('coin', 13)} ${sf.valueCoins.toLocaleString()}
                     </div>
                   </div>`
                : ''
            }

            ${
              bossTitleText
                ? `<div style="margin:0 0 12px;padding:11px 14px;border-radius:var(--radius-sm);background:linear-gradient(135deg,#6f1a19 0%,#3a1014 58%,#221113 100%);border:1.5px solid #e8cb88;box-shadow:0 4px 16px rgba(111,26,25,0.42),inset 0 1px 0 rgba(255,232,175,0.34);color:#fbf0d6;display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;">
                     <div style="min-width:0;display:flex;flex-direction:column;gap:3px;">
                       <div style="display:inline-flex;align-items:center;gap:6px;font-family:var(--font-display);font-size:13.5px;font-weight:900;letter-spacing:0.04em;color:#f5d58c;">
                         ${icon('boss', 15)} 七海霸主猎获特证 · ${escapeHtml(bossTitleText)}
                       </div>
                       ${
                         bossCfg
                           ? `<div style="font-size:11.5px;color:rgba(251,240,214,0.88);line-height:1.4;">
                                ${escapeHtml(bossCfg.epithet)} · 海主遗物「${escapeHtml(bossCfg.relicName)}」已铭刻入档
                              </div>`
                           : ''
                       }
                     </div>
                     <span class="wax-seal" style="flex-shrink:0;">霸主特证</span>
                   </div>`
                : ''
            }

            <div class="metrics-4">
              <div class="metric-box">
                <div class="m-label">实测体重</div>
                <div class="m-val" data-roll-target="${record.weightKg.toFixed(1)}" data-roll-suffix=" kg">${record.weightKg.toFixed(1)} kg</div>
              </div>
              <div class="metric-box">
                <div class="m-label">实测体长</div>
                <div class="m-val" data-roll-target="${record.lengthCm.toFixed(1)}" data-roll-suffix=" cm">${record.lengthCm.toFixed(1)} cm</div>
              </div>
              <div class="metric-box">
                <div class="m-label">港口估值</div>
                <div class="m-val val-coin" style="display:flex;align-items:center;justify-content:center;gap:3px;">
                  ${icon('coin', 13)} ${record.valueCoins.toLocaleString()}
                </div>
              </div>
              <div class="metric-box">
                <div class="m-label">捕获钓法</div>
                <div class="m-val" style="font-size:14.5px;">${escapeHtml(
                  FISHING_STYLE_META[record.style].name
                )}</div>
              </div>
            </div>

            <div class="trophy-lore-card">
              <div class="trophy-lore-tags">
                <span class="kw-tag tone-cyan">偏好 · ${escapeHtml(FISHING_STYLE_META[sp.preferredStyle].name)}</span>
                <span class="kw-tag tone-gold">${escapeHtml(DEPTH_LAYER_LABELS[sp.depthLayer])}</span>
                <span class="kw-tag tone-emerald">${escapeHtml(formatActiveTimes(sp.activeTimes))}</span>
              </div>
              <div style="font-size:11.5px;line-height:1.45;color:var(--ink-sepia);">
                <strong style="color:var(--ink-espresso);">栖息与要诀：</strong>${escapeHtml(sp.anglerTip)}
              </div>
              <div class="flavor-line compact">${escapeHtml(sp.lore)}</div>
            </div>

            <div class="appraisal-actions">
              ${
                isReviewMode || record.sold || record.inLivewell
                  ? `
                    <span style="font-size:12px;font-weight:700;color:var(--ink-sepia);display:inline-flex;align-items:center;gap:4px;padding:0 6px;">
                      ${icon('check', 13)} ${record.sold ? '已落秤售出' : '已收入活水渔护'}
                    </span>
                    ${
                      !record.sold
                        ? `<button class="btn-outline" data-action="appraisal-mount">
                             ${alreadyMounted ? `${icon('check', 13)} 已陈列标本墙` : `${icon('trophy', 13)} 挂标本墙 (上限${TROPHY_WALL_MAX})`}
                           </button>
                           <button class="btn-outline" data-action="appraisal-aquarium">${alreadyInAquarium ? `${icon('check', 13)} 已入水族馆` : `${icon('aquarium', 13)} 放入水族馆`}</button>`
                        : ''
                    }
                    <button class="btn-outline" data-action="appraisal-poster">
                      ${icon('camera', 13)} 保存标本证书
                    </button>
                    <button class="btn-gold" data-action="close-modal">收起详情</button>
                  `
                  : `
                    <button class="btn-gold" data-action="appraisal-livewell">
                      ${icon('livewell', 13)} 收入渔护
                    </button>
                    <button class="btn-outline num-val" data-action="appraisal-sell">
                      ${icon('coin', 13)} 落秤售卖 (+${totalSellCoins.toLocaleString()})
                    </button>
                    <button class="btn-outline" data-action="appraisal-mount">
                      ${alreadyMounted ? `${icon('check', 13)} 已挂标本墙` : `${icon('trophy', 13)} 挂标本墙`}
                    </button>
                    <button class="btn-outline" data-action="appraisal-aquarium">${alreadyInAquarium ? `${icon('check', 13)} 已入水族馆` : `${icon('aquarium', 13)} 放入水族馆`}</button>
                    <button class="btn-outline" data-action="appraisal-poster">
                      ${icon('camera', 13)} 标本证书
                    </button>
                  `
              }
            </div>
            ${
              autoCloseSec !== null
                ? `<div id="appraisal-auto-close" class="num-val" style="margin-top:8px;font-size:12px;font-weight:700;color:var(--ink-sepia);">
                     守竿中 · ${autoCloseSec} 秒后自动收入渔护并收起
                   </div>`
                : ''
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

// =========================================================
// 8. Chest Result Modal
// =========================================================

export function renderChestResultModal(tier: ChestTier, rewards: ChestReward[]): string {
  const cfg = CHEST_MAP[tier];
  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div class="modal-title" style="color:${cfg.accent};">
            ${icon('chest', 18)} ${escapeHtml(cfg.name)} 开启收获（×${rewards.length}）
          </div>
          <button class="modal-close-btn" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="modal-body">
          <div class="card-grid-3" style="grid-template-columns:repeat(auto-fill,minmax(175px,1fr));">
            ${rewards
              .map(
                (r) => `
                  <div class="livewell-card" style="--card-border:${r.accent};--card-glow:${r.accent}44;">
                    <div style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:800;color:${r.accent};">
                      ${icon('star', 11)} ${escapeHtml(RARITIES[r.rarity].name)}
                    </div>
                    <div style="font-family:var(--font-display);font-size:14.5px;font-weight:900;color:var(--text-main);">
                      ${escapeHtml(r.title)}
                    </div>
                    <div style="font-size:11px;color:var(--text-dim);">${escapeHtml(r.subtitle)}</div>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>
        <div class="modal-footer">
          <span style="font-size:12px;color:var(--text-dim);">新解锁的高阶钓具已收入工坊，随时可更换配装与前景持竿。</span>
          <button class="btn-gold" data-action="close-modal">收入船舱</button>
        </div>
      </div>
    </div>
  `;
}

// =========================================================
// 9. Save, Audio & Accessibility Settings Modal
// =========================================================

export function renderSaveModal(
  ctrl: GameController,
  exportCode: string,
  exportCodeVersion: 1 | 2,
  importPreview: SaveState | null,
  importError: string | null,
  resetConfirming: boolean
): string {
  const s = ctrl.state;
  const ambPct = Math.round(s.settings.ambienceVolume * 100);
  const sfxPct = Math.round(s.settings.sfxVolume * 100);
  const fmtLabel = exportCodeVersion === 2 ? 'ANGLER2 压缩存档码' : 'ANGLER1 单行存档码';
  const charCountLabel = exportCode ? `共 ${exportCode.length} 字符` : '生成中…';

  const previewRankTitle = importPreview
    ? ANGLER_RANKS.find((r) => r.rank === importPreview.anglerRank)?.title ?? '出海钓手'
    : '';

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div class="modal-title">${icon('settings', 18)} 船舱设置与跨端存档</div>
          <button class="modal-close-btn" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="settings-section">
            <div style="display:flex;align-items:center;gap:6px;font-family:var(--font-display);font-size:14px;font-weight:900;color:var(--brass-bright);">
              ${icon('sliders', 14)} 声景与视觉设置
            </div>

            <div class="settings-row">
              <label for="setting-ambience-vol" style="display:inline-flex;align-items:center;gap:6px;">
                ${icon('tide', 14)} 海洋环境音量
              </label>
              <div class="audio-slider-wrap">
                <input
                  id="setting-ambience-vol"
                  class="audio-slider"
                  type="range"
                  min="0"
                  max="100"
                  value="${ambPct}"
                />
                <span class="audio-slider-val">${ambPct}%</span>
              </div>
            </div>

            <div class="settings-row">
              <label for="setting-sfx-vol" style="display:inline-flex;align-items:center;gap:6px;">
                ${icon(s.soundEnabled ? 'soundOn' : 'soundOff', 14)} 拟音与反馈音量
              </label>
              <div class="audio-slider-wrap">
                <input
                  id="setting-sfx-vol"
                  class="audio-slider"
                  type="range"
                  min="0"
                  max="100"
                  value="${sfxPct}"
                />
                <span class="audio-slider-val">${sfxPct}%</span>
              </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:4px;border-top:1px solid rgba(201,164,92,0.18);">
              <button
                class="toggle-pill ${s.settings.showSonar ? 'on' : ''}"
                data-action="toggle-setting"
                data-key="showSonar"
              >
                ${icon('sonar', 13)} 船载声呐雷达：${s.settings.showSonar ? '开启' : '关闭'}
              </button>
              <button
                class="toggle-pill ${s.settings.reduceShake ? 'on' : ''}"
                data-action="toggle-setting"
                data-key="reduceShake"
              >
                ${icon('shield', 13)} 减弱镜头震动：${s.settings.reduceShake ? '开启' : '关闭'}
              </button>
              <button
                class="toggle-pill ${s.settings.reduceFlash ? 'on' : ''}"
                data-action="toggle-setting"
                data-key="reduceFlash"
              >
                ${icon('lamp', 13)} 减弱高亮闪烁：${s.settings.reduceFlash ? '开启' : '关闭'}
              </button>
            </div>
          </div>

          <div>
            <div style="font-size:13px;font-weight:800;color:var(--brass-bright);margin-bottom:6px;">
              1. 导出当前进度（${fmtLabel} · ${charCountLabel} · FNV-1a 校验）
            </div>
            <textarea class="save-textarea" id="export-save-code" readonly>${escapeHtml(exportCode)}</textarea>
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
              <button class="btn-gold" data-action="copy-save-code">${icon('copy', 13)} 复制存档码</button>
              <button class="btn-outline" data-action="download-save-json">${icon('download', 13)} 导出 .json 文件</button>
            </div>
          </div>

          <div style="border-top:1px solid rgba(201,164,92,0.2);padding-top:12px;">
            <div style="font-size:13px;font-weight:800;color:var(--compass-teal);margin-bottom:6px;">
              2. 导入存档（支持 ANGLER2:、旧版 ANGLER1: 存档码或 .json 文件）
            </div>
            <textarea class="save-textarea" id="import-save-input" placeholder="在此粘贴 ANGLER2:... 或旧版 ANGLER1:... 存档码"></textarea>
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
              <button class="btn-outline" data-action="parse-import-code">${icon('refresh', 13)} 校验并预览</button>
              <label class="btn-outline" style="display:inline-flex;align-items:center;cursor:pointer;">
                ${icon('save', 13)} 选择 .json 文件
                <input type="file" accept=".json,application/json,text/plain" id="import-json-file" style="display:none;" />
              </label>
            </div>
            ${
              importError
                ? `<div style="margin-top:8px;padding:9px 12px;border-radius:8px;background:rgba(166,50,43,0.22);border:1px solid var(--vermilion);color:#ffd5d1;font-size:12px;display:flex;align-items:center;gap:6px;">
                     ${icon('warning', 14)} <span>${escapeHtml(importError)}</span>
                   </div>`
                : ''
            }
            ${
              importPreview
                ? `<div style="margin-top:10px;padding:12px;border-radius:10px;background:rgba(72,199,142,0.1);border:1.5px solid var(--verdigris);font-size:12px;">
                     <div style="display:flex;align-items:center;gap:5px;font-weight:900;color:var(--verdigris);margin-bottom:7px;">
                       ${icon('check', 14)} 校验通过，请核对将要覆盖导入的航行档案：
                     </div>
                     <div class="num-val" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-bottom:10px;">
                       <div>渔币余额：<b>${importPreview.coins.toLocaleString()}</b></div>
                       <div>钓具战力：<b>${computeGearPower(importPreview)}</b></div>
                       <div>钓手等级：<b>Lv.${importPreview.anglerRank} ${escapeHtml(previewRankTitle)}</b></div>
                       <div>累计捕获：<b>${importPreview.totalCatches} 尾</b></div>
                       <div>博物图鉴：<b>${Object.keys(importPreview.codex).length} / ${FISH_SPECIES.length}</b></div>
                       <div>标本陈列墙：<b>${importPreview.trophyWall.length} / ${TROPHY_WALL_MAX}</b></div>
                       <div>编号星鱼：<b>${importPreview.starVault.length} 尾</b></div>
                     </div>
                     <button class="btn-emerald" data-action="confirm-import-save">确认覆盖当前进度并导入</button>
                   </div>`
                : ''
            }
          </div>

          <div style="border-top:1px solid rgba(201,164,92,0.2);padding-top:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span style="font-size:12px;color:var(--text-muted);">神竿钓王 Trophy Angler ${APP_VERSION} · ${AUTHOR_SIGNATURE}</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              ${
                isFullscreenSupported()
                  ? `<button class="btn-outline" data-action="toggle-fullscreen">
                       ${
                         isFullscreenActive()
                           ? `${icon('fullscreenOff', 14)} 退出全屏`
                           : `${icon('fullscreenOn', 14)} 全屏显示`
                       }
                     </button>`
                  : ''
              }
              ${
                resetConfirming
                  ? `<button class="btn-outline" data-action="cancel-reset">取消</button>
                     <button class="btn-danger" data-action="confirm-reset">确认清空存档</button>`
                  : `<button class="btn-danger" data-action="ask-reset">重置本地存档</button>`
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// =========================================================
// 10. Poster Preview Modal
// =========================================================

export function renderPosterModal(dataUrl: string, filename: string, titleText: string): string {
  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel" style="width:min(860px,100%);">
        <div class="modal-header">
          <div class="modal-title">${icon('camera', 18)} ${escapeHtml(titleText)}</div>
          <button class="modal-close-btn" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="modal-body" style="text-align:center;">
          <img class="poster-preview-img" src="${dataUrl}" alt="渔获标本记录图" />
          <div style="margin-top:9px;font-size:12px;color:var(--text-dim);">
            手机端可直接长按图片保存相册，电脑端点击下方按钮下载高清 PNG。
          </div>
        </div>
        <div class="modal-footer">
          <span style="font-size:12px;color:var(--brass-bright);">${APP_VERSION} · ${AUTHOR_SIGNATURE}</span>
          <div style="display:flex;gap:8px;">
            <button class="btn-outline" data-action="close-modal">关闭</button>
            <button class="btn-gold" data-action="download-poster" data-filename="${escapeHtml(filename)}">
              ${icon('download', 14)} 保存高清 PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// =========================================================
// 11. Offline Auto-Fishing Report Modal
// =========================================================

export function renderOfflineModal(summary: OfflineSummary): string {
  const mins = Math.max(1, Math.round(summary.elapsedSec / 60));
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  const durStr = hrs > 0 ? `${hrs} 小时 ${remMins} 分钟` : `${mins} 分钟`;

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div class="modal-title">${icon('moon', 18)} 离港守竿收获报告</div>
          <button class="modal-close-btn" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="modal-body" style="text-align:center;">
          <div style="font-size:14px;color:var(--text-main);margin-bottom:14px;line-height:1.6;">
            在你离开船舷的 <strong class="num-hl">${durStr}</strong> 里，悠闲守竿为你自动起获并收纳渔获，已全部存入活水渔护。
          </div>
          <div class="summary-strip">
            <div class="summary-box">
              <div class="s-label">${icon('fish', 12)} 离港起获</div>
              <div class="s-val" style="color:var(--compass-teal);">+${summary.caughtCount} 尾</div>
            </div>
            <div class="summary-box">
              <div class="s-label">${icon('coin', 12)} 累计新增估值</div>
              <div class="s-val" style="color:var(--brass-bright);">+${summary.totalValue.toLocaleString()}</div>
            </div>
            <div class="summary-box">
              <div class="s-label">${icon('star', 12)} 星鱼与沉箱</div>
              <div class="s-val" style="color:var(--rose-star);">${summary.starFishCount} 星 · ${summary.chestsFound} 箱</div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-outline" data-action="close-modal">继续守竿</button>
          <button class="btn-gold" data-action="open-livewell-from-offline">
            ${icon('livewell', 14)} 查看活水渔护
          </button>
        </div>
      </div>
    </div>
  `;
}
