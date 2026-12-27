import {
  APP_VERSION,
  AUTHOR_SIGNATURE,
  BAITS,
  CHARM_MAP,
  CHARMS,
  CHEST_MAP,
  CHESTS,
  CHUMS,
  FISH_GRADES,
  FISH_MAP,
  FISH_SPECIES,
  FISHING_STYLE_META,
  GRADE_ORDER,
  LINE_MAP,
  LINES,
  PITY_MAX,
  POTIONS,
  RARITIES,
  REEL_MAP,
  REELS,
  ROD_MAP,
  RODS,
  SEA_MAP,
  SEAS,
  getStarScoreTier
} from '../data/gameData';
import { GameController, OfflineSummary } from '../engine/GameController';
import { CatchRecord, ChestReward, ChestTier, FishingStyle, SaveState } from '../types';
import { getFishAssetUrl } from '../utils/fishArt';
import { isFullscreenActive, isFullscreenSupported } from '../utils/fullscreen';
import { computeGearPower } from '../utils/storage';

export type ActiveModalType =
  | null
  | 'sea_picker'
  | 'style_picker'
  | 'tackle'
  | 'livewell'
  | 'hall'
  | 'workshop'
  | 'save'
  | 'appraisal'
  | 'poster'
  | 'offline'
  | 'chest_result';

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function highlightStatNums(text: string): string {
  const safe = escapeHtml(text);
  return safe.replace(
    /([+\-×]\d+(?:\.\d+)?%?(?:~[+\-]?\d+(?:\.\d+)?%?)?|\d+(?:\.\d+)?(?:%|倍|竿|分钟|小时|秒|颗|阶|~\d+阶))/g,
    '<strong class="num-hl">$1</strong>'
  );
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
        .map((p, idx) => `<span class="kw-tag tone-${idx === 0 ? 'gold' : 'cyan'}">${highlightStatNums(p)}</span>`)
        .join('')}
    </div>
  `;
}

function buildGearEffectRows(item: (typeof RODS)[number] | (typeof REELS)[number] | (typeof LINES)[number] | (typeof CHARMS)[number], lv: number): EffectRow[] {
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
  if (item.coinBonus) extras.push(`渔获售价 +${Math.round(item.coinBonus * 100)}%`);
  if (item.starShinyBonus) extras.push(`星鱼/异色 +${Math.round(item.starShinyBonus * 100)}%`);
  if (item.perfectHookBonus) extras.push(`完美刺鱼 +${Math.round(item.perfectHookBonus * 100)}%`);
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
      { tag: '续航', tone: 'emerald', text: '免费无限使用，永不断粮' },
      { tag: '适用', tone: 'cyan', text: '均衡百搭四海全部鱼种' }
    ];
  }
  const rows: EffectRow[] = [];
  if (b.predatorBonus > 1.15) {
    rows.push({ tag: '掠食', tone: 'amber', text: `旗鱼/金枪/巨鲨咬口 ×${b.predatorBonus.toFixed(2)}` });
  }
  if (b.deepSeaBonus > 1.15) {
    rows.push({ tag: '深海', tone: 'cyan', text: `深海古鱼与秘箱概率 ×${b.deepSeaBonus.toFixed(2)}` });
  }
  if (b.rarityBonus > 1) {
    rows.push({ tag: '稀有', tone: 'gold', text: `高品阶出货 ×${b.rarityBonus.toFixed(2)} · 体重 +${Math.round((b.weightBonus - 1) * 100)}%` });
  }
  if (b.shinyBonus > 1.2) {
    rows.push({ tag: '异色', tone: 'pink', text: `稀世异色闪光概率 ×${b.shinyBonus.toFixed(2)}` });
  }
  return rows;
}

function buildChumEffectRows(c: (typeof CHUMS)[number]): EffectRow[] {
  const rows: EffectRow[] = [
    { tag: '持续', tone: 'cyan', text: `生效 ${c.casts} 竿 · 咬口提速 +${Math.round((c.biteSpeedMult - 1) * 100)}%` },
    { tag: '体型', tone: 'gold', text: `鱼体重量 +${Math.round((c.weightMult - 1) * 100)}% · 高阶概率 ×${c.highRarityMult.toFixed(2)}` }
  ];
  if (c.shinyCrownMult > 1.1) {
    rows.push({ tag: '异色', tone: 'pink', text: `异色与 S+/SSS 皇冠概率 ×${c.shinyCrownMult.toFixed(1)}` });
  } else if (c.id === 'goldfoil') {
    rows.push({ tag: '巨影', tone: 'amber', text: '水面必召金色巨物鱼影' });
  }
  return rows;
}

function buildPotionEffectRows(p: (typeof POTIONS)[number]): EffectRow[] {
  const mins = Math.round(p.durationSec / 60);
  const rows: EffectRow[] = [
    { tag: '时效', tone: 'cyan', text: `持续 ${mins} 分钟，可与窝料及天象叠加` }
  ];
  if (p.rarityBoost > 1.2) {
    rows.push({ tag: '掉率', tone: 'gold', text: `SR/SSR/UR 与星鱼概率 ×${p.rarityBoost.toFixed(2)}` });
  }
  if (p.speedBoost > 1.05) {
    rows.push({ tag: '提速', tone: 'emerald', text: `咬钩与自动守竿速率 +${Math.round((p.speedBoost - 1) * 100)}%` });
  }
  return rows;
}

function buildChestEffectRows(ch: (typeof CHESTS)[number]): EffectRow[] {
  if (ch.id === 'silver') {
    return [
      { tag: '装备', tone: 'cyan', text: '有机会解锁或强化 1~3 阶渔具' },
      { tag: '补给', tone: 'gold', text: '附带渔币、窝料与高级鱼饵' }
    ];
  }
  if (ch.id === 'gold') {
    return [
      { tag: '高阶', tone: 'gold', text: '高概率解锁或升阶 2~4 阶主力装备' },
      { tag: '珍稀', tone: 'amber', text: '附赠金箔诱王窝与至尊黄金神饵' }
    ];
  }
  return [
    { tag: '保底', tone: 'pink', text: '保底高阶渔具突破或神竿解锁' },
    { tag: '神话', tone: 'gold', text: '有机会直接开出星渊神话神竿' }
  ];
}

export function renderSeaPickerModal(ctrl: GameController): string {
  const s = ctrl.state;
  const power = computeGearPower(s);

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel" style="width:min(820px,100%);">
        <div class="modal-header">
          <div class="modal-title">📍 选择钓场 · 当前战力 ⚔ ${power}</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body">
          <div class="sea-picker-grid">
            ${SEAS.map((sea) => {
              const unlocked = s.unlockedSeas.includes(sea.id);
              const isCurrent = s.currentSea === sea.id;
              const seaFishes = FISH_SPECIES.filter((f) => f.seaId === sea.id);
              const canUnlockFree = !unlocked && power >= sea.unlockPower;
              const canUnlockCoin = !unlocked && s.coins >= sea.unlockCoins;

              return `
                <div class="sea-card ${isCurrent ? 'active' : ''} ${unlocked ? '' : 'locked'}">
                  <div class="sea-card-banner" style="background-image:url('${sea.bgAsset}');">
                    <div class="sea-card-banner-overlay">
                      <span class="sea-card-name">${unlocked ? '' : '🔒 '}${sea.name}</span>
                      <span class="sea-card-sub">${sea.subtitle}</span>
                    </div>
                  </div>
                  <div class="sea-card-body">
                    <div class="flavor-line">${escapeHtml(sea.description)}</div>
                    <div class="sea-fish-preview">
                      ${seaFishes
                        .map(
                          (f) => `
                            <div class="sea-fish-chip">
                              <img class="pixel-img" src="${getFishAssetUrl(f.id)}" alt="${escapeHtml(f.name)}" />
                              <span>${escapeHtml(f.name)}</span>
                            </div>
                          `
                        )
                        .join('')}
                    </div>
                    <div class="sea-card-foot">
                      <div class="stat-chip-row">
                        <span class="stat-chip tone-gold">收益 <strong class="num-hl">×${sea.rewardMult}</strong></span>
                        ${
                          unlocked
                            ? `<span class="stat-chip tone-emerald">已解锁</span>`
                            : `<span class="stat-chip tone-cyan">战力 <strong class="num-hl">${sea.unlockPower}</strong> / 💰 <strong class="num-hl">${sea.unlockCoins}</strong></span>`
                        }
                      </div>
                      ${
                        isCurrent
                          ? `<span class="sea-current-badge">✓ 当前钓场</span>`
                          : unlocked
                            ? `<button class="btn-gold sea-action-btn" data-action="pick-sea" data-sea="${sea.id}">前往垂钓</button>`
                            : canUnlockFree
                              ? `<button class="btn-emerald sea-action-btn" data-action="pick-sea" data-sea="${sea.id}">战力达标 · 免费解锁</button>`
                              : `<button class="${canUnlockCoin ? 'btn-gold' : 'btn-outline'} sea-action-btn" data-action="pick-sea" data-sea="${sea.id}">💰 ${sea.unlockCoins} 解锁</button>`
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

export function renderStylePickerModal(ctrl: GameController): string {
  const s = ctrl.state;
  const styles: { id: FishingStyle; icon: string; effects: EffectRow[] }[] = [
    {
      id: 'float',
      icon: '🎯',
      effects: [
        { tag: '落点加成', tone: 'gold', text: '抛入水面金圈，稀有鱼出货率 +25%' },
        { tag: '完美刺鱼', tone: 'emerald', text: '黑漂瞬间点击提竿，先手直削鱼体耐力 -25%' }
      ]
    },
    {
      id: 'lure',
      icon: '⚡',
      effects: [
        { tag: '连击诱鱼', tone: 'cyan', text: '入水后节奏点击「抽竿诱鱼」叠连击，咬口更迅捷' },
        { tag: '掠食专精', tone: 'amber', text: '大幅吸引旗鱼、蓝鳍金枪、巨鲨等大型掠食巨物' }
      ]
    },
    {
      id: 'bottom',
      icon: '📡',
      effects: [
        { tag: '深海专精', tone: 'violet', text: '沉底专攻远古腔棘鱼、提灯鮟鱇、皇带鱼等古鱼' },
        { tag: '寻宝加成', tone: 'gold', text: '沉底稳守显著提升深海秘箱额外捞取概率' }
      ]
    }
  ];

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div class="modal-title">🎣 选择钓法与守竿设置</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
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
                      <span style="font-size:15px;font-weight:900;color:${active ? '#ffd866' : '#f5f2ea'};">
                        ${item.icon} ${meta.name}
                      </span>
                      <span class="style-tag" style="background:${active ? 'rgba(255,216,102,0.22)' : 'rgba(255,255,255,0.1)'};color:${active ? '#ffd866' : '#cfd8ea'};">
                        ${active ? '✓ 使用中' : meta.badge}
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
                <div style="font-weight:800;font-size:14px;color:#7dffba;margin-bottom:4px;">🌙 悠闲守竿（自动挂机）</div>
                ${renderEffectRows(
                  [
                    { tag: '自动收鱼', tone: 'emerald', text: '自动抛竿、提竿并将渔获收入本轮渔护' },
                    { tag: '离线收益', tone: 'cyan', text: '离开网页最长 12 小时仍可持续累积渔获' }
                  ],
                  true
                )}
              </div>
              <button class="${s.autoFishing ? 'btn-emerald' : 'btn-outline'}" style="flex-shrink:0;" data-action="toggle-auto">
                ${s.autoFishing ? '已开启' : '去开启'}
              </button>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;border-top:1px solid rgba(255,255,255,0.08);padding-top:8px;margin-top:4px;">
              <span style="font-size:12px;color:#cfd8ea;">遇史诗及以上大鱼 / 编号星鱼时提醒接管</span>
              <button class="btn-outline" style="padding:6px 12px;font-size:12px;flex-shrink:0;" data-action="toggle-auto-pause">
                ${s.autoPauseOnEpic ? '🔔 已开启提醒' : '⚙ 自动慢收'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderTackleModal(ctrl: GameController): string {
  const s = ctrl.state;
  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel" style="width:min(820px,100%);">
        <div class="modal-header">
          <div class="modal-title">🪱 饵料 · 打窝 · 药水配置 · 💰 ${s.coins.toLocaleString()}</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:18px;">
          <div>
            <div style="font-size:14px;font-weight:900;color:var(--gold-main);margin-bottom:8px;">🪝 挂钩鱼饵（点击切换）</div>
            <div class="card-grid-4 tackle-bait-grid">
              ${BAITS.map((b) => {
                const cnt = s.inventory.baits[b.id] || 0;
                const active = s.currentBait === b.id;
                return `
                  <div class="gear-card ${active ? 'equipped' : ''}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <span style="font-weight:900;font-size:13px;color:${b.accentColor};">${b.name}</span>
                      <span class="num-val" style="font-size:11px;font-weight:800;">${b.infinite ? '无限' : `×${cnt}`}</span>
                    </div>
                    ${renderEffectRows(buildBaitEffectRows(b), true)}
                    <div style="display:flex;gap:8px;margin-top:auto;padding-top:4px;">
                      <button class="${active ? 'btn-emerald' : 'btn-outline'}" style="flex:1;padding:6px;font-size:12px;" data-action="set-bait" data-bait="${b.id}">
                        ${active ? '✓ 挂钩中' : '选用'}
                      </button>
                      ${
                        b.infinite
                          ? ''
                          : `<button class="btn-gold num-val" style="padding:6px 8px;font-size:11px;" data-action="buy-bait" data-id="${b.id}">+${b.packSize} 💰${b.cost}</button>`
                      }
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div>
            <div style="font-size:14px;font-weight:900;color:#64efff;margin-bottom:8px;">
              🫧 抛洒窝料${
                s.activeChum
                  ? `（当前生效中 · 剩 <span class="num-val">${s.activeChum.remainingCasts}</span> 竿）`
                  : '（点击立即向水面撒窝）'
              }
            </div>
            <div class="card-grid-3">
              ${CHUMS.map((c) => {
                const cnt = s.inventory.chums[c.id] || 0;
                const isActive = s.activeChum?.id === c.id;
                return `
                  <div class="gear-card ${isActive ? 'equipped' : ''}">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <span style="font-weight:900;color:${c.particleColor};">🫧 ${c.name}</span>
                      <span class="num-val" style="font-size:11px;">库存 ×${cnt}</span>
                    </div>
                    ${renderEffectRows(buildChumEffectRows(c), true)}
                    <div style="display:flex;gap:8px;margin-top:auto;padding-top:4px;">
                      <button class="btn-gold num-val" style="flex:1;padding:7px;font-size:12px;" data-action="throw-chum" data-id="${c.id}">
                        ${cnt > 0 ? '立即撒窝' : `💰${c.cost} 购并撒窝`}
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div>
            <div style="font-size:14px;font-weight:900;color:#ffd147;margin-bottom:8px;">🧪 限时增益药水（可与窝料和天象叠加）</div>
            <div class="card-grid-3 tackle-potion-grid">
              ${POTIONS.map((p) => {
                const cnt = s.inventory.potions[p.id] || 0;
                const rem = ctrl.getPotionRemainingSec(p.id);
                return `
                  <div class="gear-card" style="border-color:${p.accent};">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <span style="font-weight:900;color:${p.accent};">🧪 ${p.name}</span>
                      <span class="num-val" style="font-size:11px;">库存 ×${cnt}</span>
                    </div>
                    ${renderEffectRows(buildPotionEffectRows(p), true)}
                    ${
                      rem > 0
                        ? `<div class="num-val" style="font-size:11px;color:#6effb0;font-weight:800;">● 生效中（剩 ${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}）</div>`
                        : ''
                    }
                    <div style="display:flex;gap:8px;margin-top:auto;padding-top:4px;">
                      <button class="btn-outline num-val" style="flex:1;padding:6px;font-size:12px;" data-action="buy-potion" data-id="${p.id}">购买 💰${p.cost}</button>
                      <button class="btn-gold num-val" style="flex:1;padding:6px;font-size:12px;" data-action="use-potion" data-id="${p.id}">
                        ${cnt > 0 ? '立即使用' : `💰${p.cost} 购并使用`}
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

export function renderLivewellModal(ctrl: GameController): string {
  const s = ctrl.state;
  const lw = s.livewell;
  const rates = ctrl.getLiveGradeRates();
  const buffs = ctrl.getActiveBuffs();
  const stacks = Object.values(lw.stacks).sort((a, b) => {
    const gd = GRADE_ORDER.indexOf(b.grade) - GRADE_ORDER.indexOf(a.grade);
    return gd !== 0 ? gd : b.totalValue - a.totalValue;
  });
  const elapsedMin = Math.max(1, Math.round((Date.now() - lw.startedAt) / 60000));

  const stackCards =
    stacks.length === 0
      ? `<div style="padding:36px;text-align:center;color:#9aa8c4;background:rgba(255,255,255,0.03);border-radius:12px;">
           当前本轮渔护为空，抛竿手钓或开启「挂机」即可陆续入护。
         </div>`
      : `<div class="card-grid-4">
          ${stacks
            .map((st) => {
              const sp = FISH_MAP[st.fishId];
              const gm = FISH_GRADES[st.grade];
              const recentBadge =
                st.recentAdded > 0
                  ? `<span style="color:#6effb0;font-size:11px;margin-left:4px;">(+${st.recentAdded})</span>`
                  : '';
              return `
                <div class="livewell-card" style="--card-border:${gm.border};--card-glow:${gm.glow};">
                  <div class="livewell-card-top">
                    <span class="grade-tag" style="background:${gm.color};">${gm.label}</span>
                    <span style="font-family:Consolas,monospace;font-weight:900;font-size:13px;color:#fff6d6;">
                      ×${st.count}${recentBadge}
                    </span>
                  </div>
                  <div class="livewell-sprite-wrap">
                    <img class="pixel-img ${st.shinyCount > 0 ? 'shiny-sprite' : ''}" src="${getFishAssetUrl(st.fishId)}" alt="${escapeHtml(sp.name)}" />
                  </div>
                  <div style="font-weight:800;font-size:13px;display:flex;justify-content:space-between;align-items:center;">
                    <span>${escapeHtml(sp.name)}${st.shinyCount > 0 ? ' ✨' : ''}</span>
                    <span style="font-size:11px;color:#9db0cc;">${st.bestWeightKg.toFixed(1)}kg</span>
                  </div>
                  <div style="display:flex;justify-content:space-between;font-size:11px;color:#ffd866;font-family:Consolas,monospace;">
                    <span>均价 ${st.unitPrice}</span>
                    <span>总计 💰${st.totalValue.toLocaleString()}</span>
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
          <div style="font-weight:900;font-size:14px;color:#ff7ab8;margin-bottom:10px;">
            ✨ 本轮编号星鱼（${lw.starFishes.length} 条 · 已同步收录）
          </div>
          <div class="card-grid-3">
            ${lw.starFishes
              .map((sf) => {
                const tier = getStarScoreTier(sf.score);
                return `
                  <div class="star-card" style="--star-border:${tier.border};--star-glow:${tier.glow};">
                    <img class="pixel-img shiny-sprite" src="${getFishAssetUrl(sf.baseFishId)}" alt="${escapeHtml(sf.name)}" />
                    <div style="min-width:0;flex:1;">
                      <div style="font-family:Consolas,monospace;font-weight:900;font-size:12px;color:${tier.color};">
                        ${sf.serial} · [${sf.score}分 · ${tier.label}]
                      </div>
                      <div style="font-weight:800;font-size:14px;margin:2px 0;">${escapeHtml(sf.name)}</div>
                      <div style="font-size:11px;color:#ffd866;font-family:Consolas,monospace;">
                        ${sf.weightKg.toFixed(1)}kg · 💰 ${sf.valueCoins.toLocaleString()}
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
          <div class="modal-title">📦 本轮渔护记录</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body">
          <div class="summary-strip">
            <div class="summary-box">
              <div class="s-label">💰 本轮总估值</div>
              <div class="s-val" style="color:#ffd866;">${lw.totalValue.toLocaleString()}</div>
            </div>
            <div class="summary-box">
              <div class="s-label">🐟 入护总数</div>
              <div class="s-val" style="color:#6ef0ff;">${lw.totalCaught} 条</div>
            </div>
            <div class="summary-box">
              <div class="s-label">✨ 星鱼 / 宝箱</div>
              <div class="s-val" style="color:#ff7ab8;">
                ${lw.starFishes.length} 星 · ${lw.chestDrops.silver + lw.chestDrops.gold + lw.chestDrops.legendary} 箱
              </div>
            </div>
            <div class="summary-box">
              <div class="s-label">⏱ 本轮耗时</div>
              <div class="s-val" style="color:#a8e6cf;">${elapsedMin} 分钟</div>
            </div>
          </div>

          <div class="rail-card" style="margin-bottom:12px;">
            <div class="rail-title">
              <span>📊 当前实时掉率（随渔具 / 饵料 / 窝料 / 药水 / 天象变化）</span>
              <span>编号星鱼 ${rates.starFishPct.toFixed(1)}%</span>
            </div>
            <div class="rate-row" style="gap:8px;margin-bottom:8px;">
              <span class="rate-pill" style="color:${FISH_GRADES.N.color};border-color:${FISH_GRADES.N.border};">N ${rates.N.toFixed(1)}%</span>
              <span class="rate-pill" style="color:${FISH_GRADES.R.color};border-color:${FISH_GRADES.R.border};">R ${rates.R.toFixed(1)}%</span>
              <span class="rate-pill" style="color:${FISH_GRADES.SR.color};border-color:${FISH_GRADES.SR.border};">SR ${rates.SR.toFixed(1)}%</span>
              <span class="rate-pill" style="color:${FISH_GRADES.SSR.color};border-color:${FISH_GRADES.SSR.border};">SSR ${rates.SSR.toFixed(1)}%</span>
              <span class="rate-pill" style="color:${FISH_GRADES.UR.color};border-color:${FISH_GRADES.UR.border};">UR ${rates.UR.toFixed(1)}%</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
              <div class="pity-item">
                <span class="pity-label">🎁 秘箱保底</span>
                <div class="pity-track"><div class="pity-fill" style="width:${(s.pity.chest / PITY_MAX.chest) * 100}%;background:#64efff;"></div></div>
                <span class="pity-num">${s.pity.chest}/${PITY_MAX.chest}</span>
              </div>
              <div class="pity-item">
                <span class="pity-label">🌟 SSR保底</span>
                <div class="pity-track"><div class="pity-fill" style="width:${(s.pity.ssr / PITY_MAX.ssr) * 100}%;background:#ffb732;"></div></div>
                <span class="pity-num">${s.pity.ssr}/${PITY_MAX.ssr}</span>
              </div>
              <div class="pity-item">
                <span class="pity-label">🔥 UR/星鱼</span>
                <div class="pity-track"><div class="pity-fill" style="width:${(s.pity.urStar / PITY_MAX.urStar) * 100}%;background:#ff4d8d;"></div></div>
                <span class="pity-num">${s.pity.urStar}/${PITY_MAX.urStar}</span>
              </div>
            </div>
            ${
              buffs.length > 0
                ? `<div class="buff-list" style="margin-top:8px;">
                    ${buffs
                      .map(
                        (b) =>
                          `<span class="buff-chip" style="--accent:${b.accent};">${b.icon} ${escapeHtml(b.label)} <span class="buff-time">${b.detail}</span></span>`
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </div>

          <div style="font-weight:900;font-size:14px;color:var(--gold-main);margin-bottom:10px;">
            🎴 本轮品阶渔获（共 ${stacks.length} 组）
          </div>
          ${stackCards}
          ${starSection}
        </div>
        <div class="modal-footer">
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <span style="font-size:12px;color:#9aa8c4;">离线挂机最长 12 小时自动入护</span>
            <button class="btn-subtle-link" data-action="export-livewell-poster">保存记录图</button>
          </div>
          <button class="btn-gold" data-action="settle-livewell">💰 收竿结算入账 (+${lw.totalValue.toLocaleString()})</button>
        </div>
      </div>
    </div>
  `;
}

export function renderHallModal(
  ctrl: GameController,
  tab: 'wall' | 'star' | 'codex' | 'top50'
): string {
  const s = ctrl.state;
  const discoveredCount = Object.keys(s.codex).length;

  let content = '';
  if (tab === 'wall') {
    content =
      s.trophyWall.length === 0
        ? `<div style="padding:40px;text-align:center;color:#9aa8c4;">
             标本墙暂无藏品（0 / 8）。钓获喜欢的鱼时点击「挂标本墙」即可留念收藏。
           </div>`
        : `<div class="card-grid-4">
            ${s.trophyWall
              .map((rec) => {
                const sp = FISH_MAP[rec.fishId];
                const gm = FISH_GRADES[rec.grade || 'R'];
                const rm = RARITIES[rec.rarity];
                return `
                  <div class="livewell-card" style="--card-border:${gm.border};--card-glow:${rm.glow};">
                    <div class="livewell-card-top">
                      <span class="grade-tag" style="background:${gm.color};">${gm.label}</span>
                      <span style="font-size:11px;color:#ffd866;font-weight:800;">👑 ${rec.crown}</span>
                    </div>
                    <div class="livewell-sprite-wrap" style="height:96px;">
                      <img class="pixel-img ${rec.isShiny ? 'shiny-sprite' : ''}" src="${getFishAssetUrl(rec.fishId)}" alt="${escapeHtml(sp.name)}" />
                    </div>
                    <div style="font-weight:900;font-size:14px;">${escapeHtml(sp.name)}${rec.isShiny ? ' ✨' : ''}</div>
                    <div style="font-size:11px;color:#cfd8ea;font-family:Consolas,monospace;">
                      ${rec.weightKg.toFixed(1)} kg · ${rec.lengthCm.toFixed(1)} cm
                    </div>
                    <div style="font-size:11px;color:#9aa8c4;">
                      ${SEA_MAP[rec.seaId].name} · 掉率 ${rec.dropRatePct.toFixed(2)}%
                    </div>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:4px;">
                      <button class="btn-subtle-link" data-action="poster-record" data-uid="${rec.uid}">保存记录图</button>
                      <button class="btn-danger" style="padding:5px 8px;font-size:11px;" data-action="remove-wall" data-uid="${rec.uid}">撤下</button>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>`;
  } else if (tab === 'star') {
    content =
      s.starVault.length === 0
        ? `<div style="padding:40px;text-align:center;color:#9aa8c4;">
             尚未收录唯一 6 位编号星鱼。使用幸运药水、遇上极光天象或推进 UR/星鱼保底即可邂逅 0~12 分珍稀星鱼。
           </div>`
        : `<div class="card-grid-3">
            ${s.starVault
              .map((sf) => {
                const tier = getStarScoreTier(sf.score);
                return `
                  <div class="star-card" style="--star-border:${tier.border};--star-glow:${tier.glow};">
                    <img class="pixel-img shiny-sprite" src="${getFishAssetUrl(sf.baseFishId)}" alt="${escapeHtml(sf.name)}" />
                    <div style="flex:1;min-width:0;">
                      <div style="font-family:Consolas,monospace;font-weight:900;font-size:12px;color:${tier.color};">
                        ${sf.serial} · [${sf.score}分 / 12分]
                      </div>
                      <div style="font-weight:900;font-size:14px;margin:2px 0;">${escapeHtml(sf.name)}</div>
                      <div style="font-size:11px;color:#cfd8ea;">
                        ${SEA_MAP[sf.seaId].name} · ${sf.weightKg.toFixed(1)}kg · 💰 ${sf.valueCoins.toLocaleString()}
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>`;
  } else if (tab === 'codex') {
    content = `
      <div style="margin-bottom:10px;font-size:12px;color:#cfd8ea;">
        已点亮图鉴：<b>${discoveredCount} / ${FISH_SPECIES.length}</b> 种 · 异色收集：<b>${
          Object.values(s.codex).filter((c) => c.shinyCount > 0).length
        } / ${FISH_SPECIES.length}</b>
      </div>
      <div class="card-grid-4">
        ${FISH_SPECIES.map((sp) => {
          const entry = s.codex[sp.id];
          const rm = RARITIES[sp.baseRarity];
          return `
            <div class="livewell-card" style="--card-border:${entry ? rm.color : 'rgba(255,255,255,0.12)'};--card-glow:${entry ? rm.glow : 'transparent'};opacity:${entry ? 1 : 0.72};">
              <div class="livewell-card-top">
                <span style="font-size:11px;font-weight:800;color:${rm.color};">${rm.name}</span>
                <span style="font-size:10px;color:#9aa8c4;">${SEA_MAP[sp.seaId].name}</span>
              </div>
              <div class="livewell-sprite-wrap">
                <img class="pixel-img" style="${entry ? '' : 'filter:brightness(0.08) contrast(1.4);'}" src="${getFishAssetUrl(sp.id)}" alt="${escapeHtml(sp.name)}" />
              </div>
              <div style="font-weight:800;font-size:13px;">${entry ? escapeHtml(sp.name) : '？？？未解锁'}</div>
              <div class="stat-chip-row">
                <span class="stat-chip tone-cyan">${FISHING_STYLE_META[sp.preferredStyle].name}</span>
                <span class="stat-chip tone-gold">掉率 <strong class="num-hl">${sp.baseDropRate}%</strong></span>
              </div>
              ${
                entry
                  ? `<div class="flavor-line compact">${escapeHtml(sp.lore)}</div>
                     <div class="num-val" style="font-size:11px;color:#ffd866;">
                       捕获 ${entry.caughtCount} · 最重 ${entry.bestWeightKg.toFixed(1)}kg · 👑${entry.bestCrown}${
                         entry.shinyCount > 0 ? ` · ✨${entry.shinyCount}` : ''
                       }
                     </div>`
                  : `<div style="font-size:11px;color:#7a88a4;">前往「${SEA_MAP[sp.seaId].name}」探索解锁</div>`
              }
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else {
    content =
      s.topRecords.length === 0
        ? `<div style="padding:40px;text-align:center;color:#9aa8c4;">暂无重量纪录，去钓起第一条大鱼吧。</div>`
        : `<div class="table-scroll-wrap"><table class="table-list">
            <thead>
              <tr>
                <th>#</th>
                <th>品阶 / 鱼种</th>
                <th>体重</th>
                <th>体长</th>
                <th>评级</th>
                <th>钓场</th>
                <th>记录图</th>
              </tr>
            </thead>
            <tbody>
              ${s.topRecords
                .map((rec, i) => {
                  const sp = FISH_MAP[rec.fishId];
                  const gm = FISH_GRADES[rec.grade || 'R'];
                  return `
                    <tr>
                      <td class="num-val" style="font-weight:900;color:${i < 3 ? '#ffd866' : '#9aa8c4'};">${i + 1}</td>
                      <td>
                        <span class="grade-tag" style="background:${gm.color};margin-right:6px;">${gm.label}</span>
                        <b>${escapeHtml(sp.name)}</b>${rec.isShiny ? ' ✨' : ''}
                      </td>
                      <td class="num-val" style="color:#ffd866;font-weight:800;">${rec.weightKg.toFixed(1)} kg</td>
                      <td class="num-val">${rec.lengthCm.toFixed(1)} cm</td>
                      <td>👑 ${rec.crown}</td>
                      <td>${SEA_MAP[rec.seaId].name}</td>
                      <td>
                        <button class="btn-subtle-link" data-action="poster-record" data-uid="${rec.uid}">保存记录图</button>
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
      <div class="modal-panel">
        <div class="modal-header">
          <div class="modal-title">🏆 图鉴与标本展厅</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-tabs">
          <button class="tab-btn ${tab === 'codex' ? 'active' : ''}" data-action="hall-tab" data-tab="codex">📖 鱼类图鉴 (${discoveredCount}/16)</button>
          <button class="tab-btn ${tab === 'wall' ? 'active' : ''}" data-action="hall-tab" data-tab="wall">🖼 标本墙 (${s.trophyWall.length}/8)</button>
          <button class="tab-btn ${tab === 'star' ? 'active' : ''}" data-action="hall-tab" data-tab="star">✨ 编号星鱼墙 (${s.starVault.length})</button>
          <button class="tab-btn ${tab === 'top50' ? 'active' : ''}" data-action="hall-tab" data-tab="top50">🥇 Top 50 重量榜</button>
        </div>
        <div class="modal-body">${content}</div>
      </div>
    </div>
  `;
}

export function renderWorkshopModal(
  ctrl: GameController,
  tab: 'loadout' | 'chests' | 'supplies',
  activeSlot: 'rod' | 'reel' | 'line' | 'charm'
): string {
  const s = ctrl.state;
  const stats = ctrl.getGearStats();
  const eqRod = ROD_MAP[s.gear.equippedRod];
  const eqReel = REEL_MAP[s.gear.equippedReel];
  const eqLine = LINE_MAP[s.gear.equippedLine];
  const eqCharm = CHARM_MAP[s.gear.equippedCharm] || CHARM_MAP.reed_float;

  let content = '';
  if (tab === 'loadout') {
    const slotDefs: {
      slot: 'rod' | 'reel' | 'line' | 'charm';
      label: string;
      icon: string;
      name: string;
      lv: number;
      perk: string;
      rodSprite?: string;
    }[] = [
      {
        slot: 'rod',
        label: '钓竿（改变持竿外观）',
        icon: '🎣',
        name: eqRod.name,
        lv: s.gear.rods[eqRod.id] || 1,
        perk: eqRod.perkTag,
        rodSprite: `./assets/rods/${eqRod.rodSpriteKey || 'bamboo'}.png`
      },
      {
        slot: 'reel',
        label: '渔轮（收线与流派）',
        icon: '⚙',
        name: eqReel.name,
        lv: s.gear.reels[eqReel.id] || 1,
        perk: eqReel.perkTag
      },
      {
        slot: 'line',
        label: '鱼线（容错与隐蔽）',
        icon: '🧵',
        name: eqLine.name,
        lv: s.gear.lines[eqLine.id] || 1,
        perk: eqLine.perkTag
      },
      {
        slot: 'charm',
        label: '浮漂与挂饰（专属加成）',
        icon: '🎐',
        name: eqCharm.name,
        lv: s.gear.charms?.[eqCharm.id] || 1,
        perk: eqCharm.perkTag
      }
    ];

    const pool =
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

    const slotTitleMap = {
      rod: '🎣 钓竿库（点击自由切换，画面前景持竿实时变化）',
      reel: '⚙ 渔轮库（自由搭配路亚 / 深海 / 磁力爆气流派）',
      line: '🧵 鱼线库（自由搭配承重 / 防爆线 / 隐形星丝流派）',
      charm: '🎐 浮漂与挂饰库（自由搭配刺鱼 / 深海 / 招财 / 星鱼幸运流派）'
    };

    const perksActive: string[] = [];
    if (stats.lureBonus > 0) perksActive.push(`路亚掠食 +${Math.round(stats.lureBonus * 100)}%`);
    if (stats.deepBonus > 0) perksActive.push(`深海寻宝 +${Math.round(stats.deepBonus * 100)}%`);
    if (stats.coinBonus > 0) perksActive.push(`渔获售价 +${Math.round(stats.coinBonus * 100)}%`);
    if (stats.starShinyBonus > 0) perksActive.push(`星鱼/异色 +${Math.round(stats.starShinyBonus * 100)}%`);
    if (stats.perfectHookBonus > 0) perksActive.push(`完美刺鱼 +${Math.round(stats.perfectHookBonus * 100)}%`);

    content = `
      <div class="loadout-summary-bar">
        <div class="loadout-stat"><span>⚔ 总战力</span><b>${stats.power}</b></div>
        <div class="loadout-stat"><span>⚡ 收线倍率</span><b>×${stats.reelSpeed.toFixed(2)}</b></div>
        <div class="loadout-stat"><span>🛡 绿区容错</span><b>+${Math.round(stats.tensionBonus)}</b></div>
        <div class="loadout-stat"><span>🍀 幸运倍率</span><b>×${stats.rarityLuck.toFixed(2)}</b></div>
        <div class="loadout-stat"><span>🔥 爆气速度</span><b>×${stats.furyGain.toFixed(2)}</b></div>
      </div>
      ${
        perksActive.length > 0
          ? `<div class="buff-list" style="margin-bottom:12px;">
               ${perksActive
                 .map(
                   (p) =>
                     `<span class="buff-chip" style="--accent:#ffd147;">✦ ${escapeHtml(p)}</span>`
                 )
                 .join('')}
             </div>`
          : ''
      }

      <div style="font-size:13px;font-weight:800;color:var(--gold-main);margin-bottom:8px;">
        当前 4 槽出钓配装（点击槽位切换下方可选装备）
      </div>
      <div class="loadout-slots-4">
        ${slotDefs
          .map((sd) => {
            const isSelected = activeSlot === sd.slot;
            return `
              <button class="loadout-slot-card ${isSelected ? 'selected' : ''}" data-action="loadout-slot" data-slot="${sd.slot}">
                <div class="slot-kicker">${sd.icon} ${sd.label}</div>
                <div style="display:flex;align-items:center;gap:8px;width:100%;">
                  ${
                    sd.rodSprite
                      ? `<div class="rod-mini-thumb"><img class="pixel-img" src="${sd.rodSprite}" alt="${escapeHtml(sd.name)}" /></div>`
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

      <div style="font-size:14px;font-weight:900;color:#6ef0ff;margin:16px 0 8px;">${slotTitleMap[activeSlot]}</div>
      <div class="card-grid-3">
        ${pool
          .map((item) => {
            const lv = levels[item.id] || 0;
            const isEquipped = equippedId === item.id;
            const cost = ctrl.getGearUpgradeCost(activeSlot, item.id);
            const isRod = activeSlot === 'rod';
            const rodSpritePath = isRod ? `./assets/rods/${item.rodSpriteKey || 'bamboo'}.png` : '';
            const swatch = item.rodPalette
              ? `linear-gradient(90deg, ${item.rodPalette.grip}, ${item.rodPalette.shaft}, ${item.rodPalette.shaftHighlight})`
              : `linear-gradient(90deg, #1f2b44, ${['#8aa4c2', '#4fd1c5', '#ffd24d', '#ff6e26', '#9b8cff'][item.tier]})`;

            return `
              <div class="gear-card ${isEquipped ? 'equipped' : ''}">
                ${
                  isRod
                    ? `<div class="rod-card-preview">
                         <img class="pixel-img" style="${item.id === 'magma' ? 'filter:hue-rotate(155deg) saturate(1.45);' : ''}" src="${rodSpritePath}" alt="${escapeHtml(item.name)}" />
                       </div>`
                    : `<div class="gear-swatch" style="background:${swatch};"></div>`
                }
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span style="font-weight:900;font-size:14px;">${escapeHtml(item.name)}</span>
                  <span class="num-val" style="font-size:11px;font-weight:800;color:${lv > 0 ? '#6effb0' : '#9aa8c4'};">
                    ${lv > 0 ? `Lv.${lv}` : '未解锁'}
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
                        ? `<span style="flex:1;display:inline-flex;align-items:center;justify-content:center;padding:6px;font-size:12px;color:#6effb0;font-weight:800;">✓ 正在佩戴</span>`
                        : ''
                  }
                  <button class="btn-gold num-val" style="flex:1;padding:6px 8px;font-size:12px;" data-action="upgrade-gear" data-slot="${activeSlot}" data-id="${item.id}">
                    ${lv > 0 ? '强化' : '解锁'} 💰${cost.toLocaleString()}
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  } else if (tab === 'chests') {
    content = `
      <div style="margin-bottom:12px;font-size:12px;color:#cfd8ea;">
        开启深海宝箱有机会获得 4 大槽位各阶钓竿、渔轮、鱼线、浮漂挂饰及稀有药水与鱼饵。
      </div>
      <div class="card-grid-3">
        ${CHESTS.map((ch) => {
          const owned = s.inventory.chests[ch.id] || 0;
          return `
            <div class="gear-card" style="border-color:${ch.accent};box-shadow:0 0 18px ${ch.accent}33;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:16px;font-weight:900;color:${ch.accent};">🎁 ${ch.name}</span>
                <span class="num-val" style="font-size:12px;font-weight:800;color:#fff6d6;">库存 ×${owned}</span>
              </div>
              ${renderEffectRows(buildChestEffectRows(ch), true)}
              <div class="num-val" style="font-size:12px;color:#ffd866;">
                单价：${ch.cost.toLocaleString()} 渔币（优先消耗库存）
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
      <div style="font-size:14px;font-weight:900;color:#ffd147;margin-bottom:8px;">🧪 限时增益药水</div>
      <div class="card-grid-3" style="margin-bottom:18px;">
        ${POTIONS.map((p) => {
          const owned = s.inventory.potions[p.id] || 0;
          const rem = ctrl.getPotionRemainingSec(p.id);
          return `
            <div class="gear-card" style="border-color:${p.accent};">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:900;color:${p.accent};">🧪 ${p.name}</span>
                <span class="num-val" style="font-size:11px;color:#fff6d6;">库存 ×${owned}</span>
              </div>
              ${renderEffectRows(buildPotionEffectRows(p), true)}
              ${
                rem > 0
                  ? `<div class="num-val" style="font-size:11px;color:#6effb0;font-weight:800;">● 生效中（剩余 ${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}）</div>`
                  : ''
              }
              <div style="display:flex;gap:8px;margin-top:auto;padding-top:4px;">
                <button class="btn-outline num-val" style="flex:1;padding:6px;font-size:12px;" data-action="buy-potion" data-id="${p.id}">购买 💰${p.cost}</button>
                <button class="btn-gold" style="flex:1;padding:6px;font-size:12px;" data-action="use-potion" data-id="${p.id}">立即使用</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div style="font-size:14px;font-weight:900;color:#64efff;margin-bottom:8px;">🫧 聚鱼窝料</div>
      <div class="card-grid-3" style="margin-bottom:18px;">
        ${CHUMS.map((c) => {
          const owned = s.inventory.chums[c.id] || 0;
          return `
            <div class="gear-card">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:900;color:${c.particleColor};">🫧 ${c.name}</span>
                <span class="num-val" style="font-size:11px;">库存 ×${owned}</span>
              </div>
              ${renderEffectRows(buildChumEffectRows(c), true)}
              <div style="display:flex;gap:8px;margin-top:auto;padding-top:4px;">
                <button class="btn-outline num-val" style="flex:1;padding:6px;font-size:12px;" data-action="buy-chum" data-id="${c.id}">购入 💰${c.cost}</button>
                <button class="btn-gold" style="flex:1;padding:6px;font-size:12px;" data-action="throw-chum" data-id="${c.id}">立即撒窝</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div style="font-size:14px;font-weight:900;color:#ffb732;margin-bottom:8px;">🪝 挂钩鱼饵补给</div>
      <div class="card-grid-3">
        ${BAITS.filter((b) => !b.infinite)
          .map((b) => {
            const owned = s.inventory.baits[b.id] || 0;
            return `
              <div class="gear-card">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-weight:900;color:${b.accentColor};">🪝 ${b.name}</span>
                  <span class="num-val" style="font-size:11px;">库存 ×${owned}</span>
                </div>
                ${renderEffectRows(buildBaitEffectRows(b), true)}
                <button class="btn-gold num-val" style="padding:7px;font-size:12px;margin-top:auto;" data-action="buy-bait" data-id="${b.id}">补给 ${b.packSize} 颗 · 💰${b.cost}</button>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel">
        <div class="modal-header">
          <div class="modal-title">⚒ 渔具配装与宝箱 · <span id="workshop-coins-val">💰 ${s.coins.toLocaleString()}</span></div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-tabs">
          <button class="tab-btn ${tab === 'loadout' ? 'active' : ''}" data-action="workshop-tab" data-tab="loadout">🎣 装备搭配 (4槽)</button>
          <button class="tab-btn ${tab === 'chests' ? 'active' : ''}" data-action="workshop-tab" data-tab="chests">🎁 深海宝箱</button>
          <button class="tab-btn ${tab === 'supplies' ? 'active' : ''}" data-action="workshop-tab" data-tab="supplies">🧪 药水 / 窝料 / 鱼饵</button>
        </div>
        <div class="modal-body">${content}</div>
      </div>
    </div>
  `;
}

export function renderAppraisalModal(
  record: CatchRecord,
  bonusChest: ChestTier | null,
  alreadyMounted: boolean,
  autoCloseSec: number | null,
  isReviewMode = false
): string {
  const sp = FISH_MAP[record.fishId];
  const rm = RARITIES[record.rarity];
  const gm = FISH_GRADES[record.grade || 'R'];
  const sf = record.starFish;
  const sfTier = sf ? getStarScoreTier(sf.score) : null;

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="appraisal-panel" style="--appraisal-color:${gm.color};--appraisal-glow:${rm.glow};">
        <div class="appraisal-beam"></div>
        <div class="appraisal-layout" style="position:relative;z-index:2;">
          <div class="appraisal-visual-col">
            <div class="appraisal-meta-line" style="font-size:13px;font-weight:800;color:${gm.color};letter-spacing:0.6px;">
              ${SEA_MAP[record.seaId].name} · ${FISHING_STYLE_META[record.style].name}
            </div>
            <div class="appraisal-title-row">
              <span class="grade-tag" style="background:${gm.color};font-size:13px;padding:2px 9px;">${gm.label} 品质</span>
              <span>钓获 · ${escapeHtml(sp.name)}</span>
              ${record.isShiny ? '<span style="font-size:15px;color:#7ef9ff;">✨ 稀世异色</span>' : ''}
            </div>
            <div class="appraisal-sub-row">
              ${escapeHtml(sp.enName)} · 鱼种稀有度：${'★'.repeat(rm.stars)} ${rm.name}
            </div>

            <div class="appraisal-stage">
              <img class="pixel-img ${record.isShiny ? 'shiny-sprite' : ''}" src="${getFishAssetUrl(record.fishId)}" alt="${escapeHtml(sp.name)}" />
            </div>

            <div class="stamp-row">
              <span class="stamp-pill">👑 ${record.crown} 级体型</span>
              <span class="stamp-pill num-val" style="border-color:${rm.color};color:${rm.color};">掉率 ${record.dropRatePct.toFixed(2)}%</span>
              ${record.isNewSpecies ? '<span class="stamp-pill" style="border-color:#52f29c;color:#6effb0;">🆕 图鉴新收录</span>' : ''}
              ${record.isNewRecord ? '<span class="stamp-pill" style="border-color:#ffd866;color:#ffe484;">★ 刷新个人纪录</span>' : ''}
              ${bonusChest ? `<span class="stamp-pill" style="border-color:${CHEST_MAP[bonusChest].accent};color:${CHEST_MAP[bonusChest].accent};">🎁 附带 ${CHEST_MAP[bonusChest].name}</span>` : ''}
            </div>
          </div>

          <div class="appraisal-info-col">
            ${
              sf && sfTier
                ? `<div class="starfish-banner" style="border-color:${sfTier.border};">
                     <div>
                       <div class="num-val" style="font-size:12px;font-weight:900;color:${sfTier.color};">
                         ✨ 编号星鱼 · ${sf.serial} [${sf.score}分 / 12分 · ${sfTier.label}]
                       </div>
                       <div style="font-size:15px;font-weight:900;margin-top:2px;">${escapeHtml(sf.name)}</div>
                     </div>
                     <div class="num-val" style="font-weight:900;color:#ffd866;font-size:15px;">
                       +💰 ${sf.valueCoins.toLocaleString()}
                     </div>
                   </div>`
                : ''
            }

            <div class="metrics-4">
              <div class="metric-box">
                <div class="m-label">实测体重</div>
                <div class="m-val" style="color:#ffd866;" data-roll-target="${record.weightKg.toFixed(1)}" data-roll-suffix=" kg">${record.weightKg.toFixed(1)} kg</div>
              </div>
              <div class="metric-box">
                <div class="m-label">实测体长</div>
                <div class="m-val" style="color:#6ef0ff;" data-roll-target="${record.lengthCm.toFixed(1)}" data-roll-suffix=" cm">${record.lengthCm.toFixed(1)} cm</div>
              </div>
              <div class="metric-box">
                <div class="m-label">渔获估值</div>
                <div class="m-val" style="color:#52f29c;">💰 ${record.valueCoins.toLocaleString()}</div>
              </div>
              <div class="metric-box">
                <div class="m-label">捕获钓法</div>
                <div class="m-val" style="font-size:15px;color:#e5ebf7;">${FISHING_STYLE_META[record.style].name}</div>
              </div>
            </div>

            <div class="trophy-lore-card">
              <div class="trophy-lore-tags">
                <span class="kw-tag tone-cyan">偏好 · ${FISHING_STYLE_META[sp.preferredStyle].name}</span>
                ${sp.isPredator ? '<span class="kw-tag tone-amber">大型掠食</span>' : ''}
                ${sp.isDeepSea ? '<span class="kw-tag tone-violet">深海古鱼</span>' : ''}
              </div>
              <div class="flavor-line compact">${escapeHtml(sp.lore)}</div>
            </div>

            <div class="appraisal-actions">
              ${
                isReviewMode || record.sold || record.inLivewell
                  ? `
                    <span style="font-size:12px;color:#9db0cc;display:inline-flex;align-items:center;padding:0 8px;">
                      ${record.sold ? '✓ 已售出' : '✓ 已收入渔护'}
                    </span>
                    ${
                      !record.sold
                        ? `<button class="btn-outline" data-action="appraisal-mount">${alreadyMounted ? '✓ 已挂标本墙' : '🖼 挂标本墙'}</button>`
                        : ''
                    }
                    <button class="btn-gold" data-action="close-modal">收起详情</button>
                  `
                  : `
                    <button class="btn-emerald" data-action="appraisal-livewell">📦 收入渔护</button>
                    <button class="btn-outline" data-action="appraisal-mount">${alreadyMounted ? '✓ 已挂标本墙' : '🖼 挂标本墙'}</button>
                    <button class="btn-gold num-val" data-action="appraisal-sell">💰 直接售卖 (+${(record.valueCoins + (sf ? sf.valueCoins : 0)).toLocaleString()})</button>
                  `
              }
            </div>
            ${
              autoCloseSec !== null
                ? `<div id="appraisal-auto-close" class="num-val" style="margin-top:8px;font-size:12px;color:#9db0cc;">
                     挂机中 · ${autoCloseSec} 秒后自动收入渔护并收起
                   </div>`
                : ''
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderChestResultModal(tier: ChestTier, rewards: ChestReward[]): string {
  const cfg = CHEST_MAP[tier];
  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div class="modal-title" style="color:${cfg.accent};">🎁 ${cfg.name} 开启结果（×${rewards.length}）</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body">
          <div class="card-grid-3" style="grid-template-columns:repeat(auto-fill,minmax(175px,1fr));">
            ${rewards
              .map(
                (r) => `
                  <div class="livewell-card" style="--card-border:${r.accent};--card-glow:${r.accent}44;">
                    <div style="font-size:11px;font-weight:800;color:${r.accent};">★ ${RARITIES[r.rarity].name}</div>
                    <div style="font-size:14px;font-weight:900;color:#fff8e6;">${escapeHtml(r.title)}</div>
                    <div style="font-size:11px;color:#aebcd4;">${escapeHtml(r.subtitle)}</div>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>
        <div class="modal-footer">
          <span style="font-size:12px;color:#9aa8c4;">新获得的更高阶钓竿已自动入库并可实时替换持竿外观。</span>
          <button class="btn-gold" data-action="close-modal">收下物品</button>
        </div>
      </div>
    </div>
  `;
}

export function renderSaveModal(
  _ctrl: GameController,
  exportCode: string,
  exportCodeVersion: 1 | 2,
  importPreview: SaveState | null,
  importError: string | null,
  resetConfirming: boolean
): string {
  const fmtLabel = exportCodeVersion === 2 ? 'ANGLER2 压缩存档码' : 'ANGLER1 单行存档码';
  const charCountLabel = exportCode ? `共 ${exportCode.length} 字符` : '生成中…';
  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div class="modal-title">💾 跨浏览器 / 手机端存档管理</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
          <div>
            <div style="font-size:13px;font-weight:800;color:var(--gold-main);margin-bottom:6px;">
              1. 导出当前进度（${fmtLabel} · ${charCountLabel} · FNV-1a 校验）
            </div>
            <textarea class="save-textarea" id="export-save-code" readonly>${escapeHtml(exportCode)}</textarea>
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
              <button class="btn-gold" data-action="copy-save-code">📋 复制存档码</button>
              <button class="btn-outline" data-action="download-save-json">⬇ 导出 .json 文件</button>
            </div>
          </div>

          <div style="border-top:1px solid rgba(255,255,255,0.1);padding-top:12px;">
            <div style="font-size:13px;font-weight:800;color:#6ef0ff;margin-bottom:6px;">
              2. 导入存档（支持 ANGLER2:、旧版 ANGLER1: 存档码或 .json 文件）
            </div>
            <textarea class="save-textarea" id="import-save-input" placeholder="在此粘贴 ANGLER2:... 或旧版 ANGLER1:... 存档码"></textarea>
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
              <button class="btn-outline" data-action="parse-import-code">🔍 校验并预览</button>
              <label class="btn-outline" style="display:inline-flex;align-items:center;cursor:pointer;">
                📂 选择 .json 文件
                <input type="file" accept=".json,application/json,text/plain" id="import-json-file" style="display:none;" />
              </label>
            </div>
            ${
              importError
                ? `<div style="margin-top:8px;padding:9px 12px;border-radius:8px;background:rgba(255,68,92,0.16);border:1px solid #ff5468;color:#ffd0d6;font-size:12px;">
                     ⚠ ${escapeHtml(importError)}
                   </div>`
                : ''
            }
            ${
              importPreview
                ? `<div style="margin-top:10px;padding:12px;border-radius:10px;background:rgba(82,242,156,0.1);border:1.5px solid #52f29c;font-size:12px;">
                     <div style="font-weight:900;color:#6effb0;margin-bottom:6px;">✓ 校验通过！请核对将要覆盖导入的存档摘要：</div>
                     <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-bottom:10px;">
                       <div>渔币余额：<b>${importPreview.coins.toLocaleString()}</b></div>
                       <div>钓具战力：<b>${computeGearPower(importPreview)}</b></div>
                       <div>累计捕获：<b>${importPreview.totalCatches} 条</b></div>
                       <div>图鉴点亮：<b>${Object.keys(importPreview.codex).length} / 16</b></div>
                       <div>标本墙：<b>${importPreview.trophyWall.length} / 8</b></div>
                       <div>编号星鱼：<b>${importPreview.starVault.length} 条</b></div>
                     </div>
                     <button class="btn-emerald" data-action="confirm-import-save">确认覆盖当前进度并导入</button>
                   </div>`
                : ''
            }
          </div>

          <div style="border-top:1px solid rgba(255,255,255,0.1);padding-top:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span style="font-size:12px;color:#9aa8c4;">神竿钓王 Trophy Angler ${APP_VERSION} · ${AUTHOR_SIGNATURE}</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              ${
                isFullscreenSupported()
                  ? `<button class="btn-outline" data-action="toggle-fullscreen">${
                      isFullscreenActive() ? '✕ 退出全屏' : '⛶ 全屏显示'
                    }</button>`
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

export function renderPosterModal(dataUrl: string, filename: string, titleText: string): string {
  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel" style="width:min(860px,100%);">
        <div class="modal-header">
          <div class="modal-title">📸 ${escapeHtml(titleText)}</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body" style="text-align:center;">
          <img class="poster-preview-img" src="${dataUrl}" alt="渔获记录图" />
          <div style="margin-top:8px;font-size:12px;color:#9aa8c4;">手机端可直接长按图片保存，电脑端点击下方按钮下载 PNG。</div>
        </div>
        <div class="modal-footer">
          <span style="font-size:12px;color:#f5d26b;">${APP_VERSION} · ${AUTHOR_SIGNATURE}</span>
          <div style="display:flex;gap:8px;">
            <button class="btn-outline" data-action="close-modal">关闭</button>
            <button class="btn-gold" data-action="download-poster" data-filename="${escapeHtml(filename)}">⬇ 保存高清 PNG</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderOfflineModal(summary: OfflineSummary): string {
  const mins = Math.max(1, Math.round(summary.elapsedSec / 60));
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  const durStr = hrs > 0 ? `${hrs} 小时 ${remMins} 分钟` : `${mins} 分钟`;

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div class="modal-title">🌙 离线守竿收获</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body" style="text-align:center;">
          <div style="font-size:14px;color:#cfd8ea;margin-bottom:14px;">
            在你离开的 <b>${durStr}</b> 里，悠闲守竿为你自动收鱼，已全部存入「本轮渔护」。
          </div>
          <div class="summary-strip">
            <div class="summary-box">
              <div class="s-label">离线收获条数</div>
              <div class="s-val" style="color:#6ef0ff;">+${summary.caughtCount} 条</div>
            </div>
            <div class="summary-box">
              <div class="s-label">累计新增估值</div>
              <div class="s-val" style="color:#ffd866;">+${summary.totalValue.toLocaleString()}</div>
            </div>
            <div class="summary-box">
              <div class="s-label">星鱼 / 宝箱</div>
              <div class="s-val" style="color:#ff7ab8;">${summary.starFishCount} 星 · ${summary.chestsFound} 箱</div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-outline" data-action="close-modal">继续守竿</button>
          <button class="btn-gold" data-action="open-livewell-from-offline">📦 查看渔护记录</button>
        </div>
      </div>
    </div>
  `;
}
