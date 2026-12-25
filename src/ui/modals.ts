import {
  APP_VERSION,
  AUTHOR_SIGNATURE,
  BAITS,
  CHEST_MAP,
  CHESTS,
  CHUMS,
  FISH_GRADES,
  FISH_MAP,
  FISH_SPECIES,
  FISHING_STYLE_META,
  GRADE_ORDER,
  LINES,
  PITY_MAX,
  POTIONS,
  RARITIES,
  REELS,
  RODS,
  SEA_MAP,
  getStarScoreTier
} from '../data/gameData';
import { GameController, OfflineSummary } from '../engine/GameController';
import { CatchRecord, ChestReward, ChestTier, SaveState } from '../types';
import { getFishAssetUrl } from '../utils/fishArt';
import { computeGearPower, exportSaveCode } from '../utils/storage';

export type ActiveModalType =
  | null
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
           当前本轮渔护空空如也，快去抛竿手钓或开启「悠闲守竿」攒满一护爆护吧！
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
            ✨ 本轮唯一编号奇珍星鱼（${lw.starFishes.length} 条 · 已同步永久入库）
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
      <div class="modal-panel" onclick="event.stopPropagation()">
        <div class="modal-header">
          <div class="modal-title">📦 本轮渔护状态 · 爆护战报面板</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body">
          <div class="summary-strip">
            <div class="summary-box">
              <div class="s-label">💰 本轮渔护总估值</div>
              <div class="s-val" style="color:#ffd866;">${lw.totalValue.toLocaleString()}</div>
            </div>
            <div class="summary-box">
              <div class="s-label">🐟 入护总条数</div>
              <div class="s-val" style="color:#6ef0ff;">${lw.totalCaught} 条</div>
            </div>
            <div class="summary-box">
              <div class="s-label">✨ 编号星鱼 / 本轮宝箱</div>
              <div class="s-val" style="color:#ff7ab8;">
                ${lw.starFishes.length} 星 · ${lw.chestDrops.silver + lw.chestDrops.gold + lw.chestDrops.legendary} 箱
              </div>
            </div>
            <div class="summary-box">
              <div class="s-label">⏱ 本轮垂钓时长</div>
              <div class="s-val" style="color:#a8e6cf;">${elapsedMin} 分钟</div>
            </div>
          </div>

          <div class="rail-card" style="margin-bottom:12px;">
            <div class="rail-title">
              <span>📊 当前实时出货概率（随渔具 / 鱼饵 / 窝料 / 药水 / 天象动态更新）</span>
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
            🎴 彩色品阶出货卡墙（共 ${stacks.length} 组）
          </div>
          ${stackCards}
          ${starSection}
        </div>
        <div class="modal-footer">
          <div style="font-size:12px;color:#9aa8c4;">
            开启「悠闲守竿」后离线最长 12 小时也会自动累积渔获进入本轮渔护！
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn-outline" data-action="export-livewell-poster">📸 导出本轮爆护长图 PNG</button>
            <button class="btn-gold" data-action="settle-livewell">💰 一键收杆结算入账 (+${lw.totalValue.toLocaleString()})</button>
          </div>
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
             黑金标本墙暂为空位（0 / 8）。钓获心仪巨物后，点击「挂上标本墙」即可永恒陈列！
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
                    <div style="display:flex;gap:6px;margin-top:4px;">
                      <button class="btn-gold" style="flex:1;padding:6px 8px;font-size:11px;" data-action="poster-record" data-uid="${rec.uid}">📸 海报</button>
                      <button class="btn-danger" style="padding:6px 8px;font-size:11px;" data-action="remove-wall" data-uid="${rec.uid}">撤下</button>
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
             尚未捕获唯一 6 位编号奇珍星鱼。提升幸运药水、极光天象或推进 UR/星鱼保底即可猎获 0~12 分满星神鱼！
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
        已点亮图鉴：<b>${discoveredCount} / ${FISH_SPECIES.length}</b> 种 · 异色闪光收集：<b>${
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
              <div style="font-size:11px;color:#9db0cc;">
                偏好：${FISHING_STYLE_META[sp.preferredStyle].name} · 掉率 ${sp.baseDropRate}%
              </div>
              ${
                entry
                  ? `<div style="font-size:11px;color:#ffd866;font-family:Consolas,monospace;">
                       捕获 ${entry.caughtCount} · 最重 ${entry.bestWeightKg.toFixed(1)}kg · 👑${entry.bestCrown}${
                         entry.shinyCount > 0 ? ` · ✨${entry.shinyCount}` : ''
                       }
                     </div>`
                  : `<div style="font-size:11px;color:#7a88a4;">前往「${SEA_MAP[sp.seaId].name}」探索</div>`
              }
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else {
    content =
      s.topRecords.length === 0
        ? `<div style="padding:40px;text-align:center;color:#9aa8c4;">暂无巨物纪录，钓起你的第一条大鱼吧！</div>`
        : `<table class="table-list">
            <thead>
              <tr>
                <th>#</th>
                <th>品阶 / 鱼种</th>
                <th>实测体重</th>
                <th>体长</th>
                <th>皇冠</th>
                <th>钓场</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${s.topRecords
                .map((rec, i) => {
                  const sp = FISH_MAP[rec.fishId];
                  const gm = FISH_GRADES[rec.grade || 'R'];
                  return `
                    <tr>
                      <td style="font-weight:900;color:${i < 3 ? '#ffd866' : '#9aa8c4'};">${i + 1}</td>
                      <td>
                        <span class="grade-tag" style="background:${gm.color};margin-right:6px;">${gm.label}</span>
                        <b>${escapeHtml(sp.name)}</b>${rec.isShiny ? ' ✨' : ''}
                      </td>
                      <td style="font-family:Consolas,monospace;color:#ffd866;font-weight:800;">${rec.weightKg.toFixed(1)} kg</td>
                      <td style="font-family:Consolas,monospace;">${rec.lengthCm.toFixed(1)} cm</td>
                      <td>👑 ${rec.crown}</td>
                      <td>${SEA_MAP[rec.seaId].name}</td>
                      <td>
                        <button class="btn-outline" style="padding:4px 9px;font-size:11px;" data-action="poster-record" data-uid="${rec.uid}">📸 海报</button>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>`;
  }

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel" onclick="event.stopPropagation()">
        <div class="modal-header">
          <div class="modal-title">🏆 巨物标本展厅 · 图鉴与星鱼殿堂</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-tabs">
          <button class="tab-btn ${tab === 'wall' ? 'active' : ''}" data-action="hall-tab" data-tab="wall">🖼 标本墙 (${s.trophyWall.length}/8)</button>
          <button class="tab-btn ${tab === 'star' ? 'active' : ''}" data-action="hall-tab" data-tab="star">✨ 编号星鱼墙 (${s.starVault.length})</button>
          <button class="tab-btn ${tab === 'codex' ? 'active' : ''}" data-action="hall-tab" data-tab="codex">📖 鱼类图鉴 (${discoveredCount}/16)</button>
          <button class="tab-btn ${tab === 'top50' ? 'active' : ''}" data-action="hall-tab" data-tab="top50">🥇 Top 50 巨物榜</button>
        </div>
        <div class="modal-body">${content}</div>
      </div>
    </div>
  `;
}

export function renderWorkshopModal(
  ctrl: GameController,
  tab: 'chests' | 'gear' | 'supplies'
): string {
  const s = ctrl.state;
  const power = computeGearPower(s);

  let content = '';
  if (tab === 'chests') {
    content = `
      <div style="margin-bottom:12px;font-size:12px;color:#cfd8ea;">
        开启深海宝箱可直接抽中并解锁 / 升阶 5 档神竿、高速渔轮、强力鱼线及稀有药水/神饵！
      </div>
      <div class="card-grid-3">
        ${CHESTS.map((ch) => {
          const owned = s.inventory.chests[ch.id] || 0;
          return `
            <div class="gear-card" style="border-color:${ch.accent};box-shadow:0 0 18px ${ch.accent}33;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:16px;font-weight:900;color:${ch.accent};">🎁 ${ch.name}</span>
                <span style="font-size:12px;font-weight:800;color:#fff6d6;">库存 ×${owned}</span>
              </div>
              <div style="font-size:12px;color:#b8c4db;min-height:36px;">${ch.description}</div>
              <div style="font-size:12px;color:#ffd866;font-family:Consolas,monospace;">
                单价：${ch.cost.toLocaleString()} 渔币（优先消耗库存）
              </div>
              <div style="display:flex;gap:8px;margin-top:4px;">
                <button class="btn-outline" style="flex:1;" data-action="open-chest" data-tier="${ch.id}" data-count="1">单开 ×1</button>
                <button class="btn-gold" style="flex:1;" data-action="open-chest" data-tier="${ch.id}" data-count="5">五连爆开 ×5</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (tab === 'gear') {
    const renderSlotGroup = (
      title: string,
      slot: 'rod' | 'reel' | 'line',
      items: typeof RODS | typeof REELS | typeof LINES,
      equippedId: string,
      levels: Record<string, number>
    ) => `
      <div style="margin-bottom:18px;">
        <div style="font-size:14px;font-weight:900;color:var(--gold-main);margin-bottom:8px;">${title}</div>
        <div class="card-grid-3">
          ${items
            .map((item) => {
              const lv = levels[item.id] || 0;
              const isEquipped = equippedId === item.id;
              const cost = ctrl.getGearUpgradeCost(slot, item.id);
              const swatch =
                item.rodPalette
                  ? `linear-gradient(90deg, ${item.rodPalette.grip}, ${item.rodPalette.shaft}, ${item.rodPalette.shaftHighlight})`
                  : `linear-gradient(90deg, #1f2b44, ${['#8aa4c2', '#4fd1c5', '#ffd24d', '#ff6e26', '#9b8cff'][item.tier]})`;
              return `
                <div class="gear-card ${isEquipped ? 'equipped' : ''}">
                  <div class="gear-swatch" style="background:${swatch};"></div>
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-weight:900;font-size:14px;">${item.name}</span>
                    <span style="font-size:11px;font-weight:800;color:${lv > 0 ? '#6effb0' : '#9aa8c4'};">
                      ${lv > 0 ? `Lv.${lv}` : '未解锁'}
                    </span>
                  </div>
                  <div style="font-size:11px;color:#a8b6cf;">${item.description}</div>
                  <div style="font-size:11px;color:#ffd866;font-family:Consolas,monospace;">
                    战力 ${Math.round(item.power * (1 + Math.max(0, lv - 1) * 0.2))} · 幸运 ×${item.rarityLuck.toFixed(2)} · 绿区 +${item.tensionBonus}
                  </div>
                  <div style="display:flex;gap:6px;margin-top:4px;">
                    ${
                      lv > 0 && !isEquipped
                        ? `<button class="btn-outline" style="flex:1;padding:6px 8px;font-size:12px;" data-action="equip-gear" data-slot="${slot}" data-id="${item.id}">装备</button>`
                        : isEquipped
                          ? `<span style="flex:1;text-align:center;padding:6px;font-size:12px;color:#6effb0;font-weight:800;">✓ 正在使用</span>`
                          : ''
                    }
                    <button class="btn-gold" style="flex:1;padding:6px 8px;font-size:12px;" data-action="upgrade-gear" data-slot="${slot}" data-id="${item.id}">
                      ${lv > 0 ? '强化' : '锻造'} 💰${cost.toLocaleString()}
                    </button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    content =
      `<div style="margin-bottom:12px;font-size:12px;color:#6ef0ff;">当前总钓具战力：<b>${power}</b>（切换钓竿品阶后，第一人称持竿画布会实时变身！）</div>` +
      renderSlotGroup('🎣 5 档神竿（改变第一人称持竿外观与特效）', 'rod', RODS, s.gear.equippedRod, s.gear.rods) +
      renderSlotGroup('⚙ 高速渔轮（提升收线效率与爆气速度）', 'reel', REELS, s.gear.equippedReel, s.gear.reels) +
      renderSlotGroup('🧵 强力鱼线（拓宽张力绿区与抗暴冲能力）', 'line', LINES, s.gear.equippedLine, s.gear.lines);
  } else {
    content = `
      <div style="font-size:14px;font-weight:900;color:#ffd147;margin-bottom:8px;">🧪 限时增益药水（可与窝料、天象同屏叠加！）</div>
      <div class="card-grid-3" style="margin-bottom:18px;">
        ${POTIONS.map((p) => {
          const owned = s.inventory.potions[p.id] || 0;
          const rem = ctrl.getPotionRemainingSec(p.id);
          return `
            <div class="gear-card" style="border-color:${p.accent};">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:900;color:${p.accent};">🧪 ${p.name}</span>
                <span style="font-size:11px;color:#fff6d6;">库存 ×${owned}</span>
              </div>
              <div style="font-size:11px;color:#b8c4db;">${p.description}</div>
              ${
                rem > 0
                  ? `<div style="font-size:11px;color:#6effb0;font-weight:800;">● 生效中（剩余 ${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}）</div>`
                  : ''
              }
              <div style="display:flex;gap:6px;margin-top:4px;">
                <button class="btn-outline" style="flex:1;padding:6px;font-size:12px;" data-action="buy-potion" data-id="${p.id}">购买 💰${p.cost}</button>
                <button class="btn-gold" style="flex:1;padding:6px;font-size:12px;" data-action="use-potion" data-id="${p.id}">立即饮用</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div style="font-size:14px;font-weight:900;color:#64efff;margin-bottom:8px;">🫧 聚鱼窝料（抛洒水面炸出持久气泡鱼影）</div>
      <div class="card-grid-3" style="margin-bottom:18px;">
        ${CHUMS.map((c) => {
          const owned = s.inventory.chums[c.id] || 0;
          return `
            <div class="gear-card">
              <div style="display:flex;justify-content:space-between;">
                <span style="font-weight:900;color:${c.particleColor};">🫧 ${c.name}</span>
                <span style="font-size:11px;">库存 ×${owned}</span>
              </div>
              <div style="font-size:11px;color:#b8c4db;">${c.description}</div>
              <div style="display:flex;gap:6px;margin-top:4px;">
                <button class="btn-outline" style="flex:1;padding:6px;font-size:12px;" data-action="buy-chum" data-id="${c.id}">购入 💰${c.cost}</button>
                <button class="btn-gold" style="flex:1;padding:6px;font-size:12px;" data-action="throw-chum" data-id="${c.id}">立即撒窝</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div style="font-size:14px;font-weight:900;color:#ffb732;margin-bottom:8px;">🪝 挂钩神饵补给</div>
      <div class="card-grid-3">
        ${BAITS.filter((b) => !b.infinite)
          .map((b) => {
            const owned = s.inventory.baits[b.id] || 0;
            return `
              <div class="gear-card">
                <div style="display:flex;justify-content:space-between;">
                  <span style="font-weight:900;color:${b.accentColor};">🪝 ${b.name}</span>
                  <span style="font-size:11px;">库存 ×${owned}</span>
                </div>
                <div style="font-size:11px;color:#b8c4db;">${b.description}</div>
                <button class="btn-gold" style="padding:7px;font-size:12px;" data-action="buy-bait" data-id="${b.id}">补给 ${b.packSize} 颗 · 💰${b.cost}</button>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel" onclick="event.stopPropagation()">
        <div class="modal-header">
          <div class="modal-title">⚒ 渔具工坊 & 深海开箱 · 💰 ${s.coins.toLocaleString()}</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-tabs">
          <button class="tab-btn ${tab === 'chests' ? 'active' : ''}" data-action="workshop-tab" data-tab="chests">🎁 深海宝箱抽竿</button>
          <button class="tab-btn ${tab === 'gear' ? 'active' : ''}" data-action="workshop-tab" data-tab="gear">🎣 钓竿 / 渔轮 / 鱼线</button>
          <button class="tab-btn ${tab === 'supplies' ? 'active' : ''}" data-action="workshop-tab" data-tab="supplies">🧪 药水 / 窝料 / 神饵</button>
        </div>
        <div class="modal-body">${content}</div>
      </div>
    </div>
  `;
}

export function renderAppraisalModal(
  record: CatchRecord,
  bonusChest: ChestTier | null,
  alreadyMounted: boolean
): string {
  const sp = FISH_MAP[record.fishId];
  const rm = RARITIES[record.rarity];
  const gm = FISH_GRADES[record.grade || 'R'];
  const sf = record.starFish;
  const sfTier = sf ? getStarScoreTier(sf.score) : null;

  return `
    <div class="modal-backdrop">
      <div class="appraisal-panel" style="--appraisal-color:${gm.color};--appraisal-glow:${rm.glow};">
        <div class="appraisal-beam"></div>
        <div style="position:relative;z-index:2;">
          <div style="font-size:13px;font-weight:800;color:${gm.color};letter-spacing:1px;">
            ★ 巨物官方鉴证开奖 · ${SEA_MAP[record.seaId].name} ★
          </div>
          <div style="font-size:28px;font-weight:900;color:#fff8e6;margin-top:4px;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;">
            <span class="grade-tag" style="background:${gm.color};font-size:15px;padding:2px 10px;">${gm.label}</span>
            <span>${escapeHtml(sp.name)}</span>
            ${record.isShiny ? '<span style="font-size:16px;color:#7ef9ff;">✨ 稀世异色</span>' : ''}
          </div>
          <div style="font-size:13px;color:#c7b994;">${escapeHtml(sp.enName)} · ${'★'.repeat(rm.stars)} ${rm.name}</div>

          <div class="appraisal-stage">
            <img class="pixel-img ${record.isShiny ? 'shiny-sprite' : ''}" src="${getFishAssetUrl(record.fishId)}" alt="${escapeHtml(sp.name)}" />
          </div>

          <div class="stamp-row">
            <span class="stamp-pill">👑 ${record.crown} ${record.crown === 'SSS' ? '金冠巨无霸' : record.crown === 'S+' ? '超重金冠' : '认证体型'}</span>
            <span class="stamp-pill" style="border-color:${rm.color};color:${rm.color};">掉率 ${record.dropRatePct.toFixed(2)}%</span>
            ${record.isNewSpecies ? '<span class="stamp-pill" style="border-color:#52f29c;color:#6effb0;">🆕 图鉴首获！</span>' : ''}
            ${record.isNewRecord ? '<span class="stamp-pill" style="border-color:#ff6a88;color:#ff9bb0;">🔥 刷新最重纪录！</span>' : ''}
            ${bonusChest ? `<span class="stamp-pill" style="border-color:${CHEST_MAP[bonusChest].accent};color:${CHEST_MAP[bonusChest].accent};">🎁 额外掉落 ${CHEST_MAP[bonusChest].name}！</span>` : ''}
          </div>

          ${
            sf && sfTier
              ? `<div class="starfish-banner" style="border-color:${sfTier.border};">
                   <div>
                     <div style="font-size:12px;font-family:Consolas,monospace;font-weight:900;color:${sfTier.color};">
                       ✨ 触发唯一编号奇珍星鱼 · ${sf.serial} [${sf.score}分 / 12分 · ${sfTier.label}]
                     </div>
                     <div style="font-size:16px;font-weight:900;margin-top:2px;">${escapeHtml(sf.name)}</div>
                   </div>
                   <div style="font-family:Consolas,monospace;font-weight:900;color:#ffd866;font-size:15px;">
                     +💰 ${sf.valueCoins.toLocaleString()}
                   </div>
                 </div>`
              : ''
          }

          <div class="metrics-4">
            <div class="metric-box">
              <div class="m-label">实测体重</div>
              <div class="m-val" style="color:#ffd866;" data-roll-target="${record.weightKg.toFixed(1)}" data-roll-suffix=" kg">0.0 kg</div>
            </div>
            <div class="metric-box">
              <div class="m-label">实测体长</div>
              <div class="m-val" style="color:#6ef0ff;" data-roll-target="${record.lengthCm.toFixed(1)}" data-roll-suffix=" cm">0.0 cm</div>
            </div>
            <div class="metric-box">
              <div class="m-label">鉴证估值</div>
              <div class="m-val" style="color:#52f29c;">💰 ${record.valueCoins.toLocaleString()}</div>
            </div>
            <div class="metric-box">
              <div class="m-label">捕获钓法</div>
              <div class="m-val" style="font-size:15px;color:#e5ebf7;">${FISHING_STYLE_META[record.style].name}</div>
            </div>
          </div>

          <div class="appraisal-actions">
            <button class="btn-emerald" data-action="appraisal-livewell">📦 收入本轮渔护</button>
            <button class="btn-outline" data-action="appraisal-mount">${alreadyMounted ? '✓ 已挂标本墙' : '🖼 挂上标本墙'}</button>
            <button class="btn-outline" data-action="appraisal-poster">📸 生成炫耀海报 PNG</button>
            <button class="btn-gold" data-action="appraisal-sell">💰 立即售卖 (+${(record.valueCoins + (sf ? sf.valueCoins : 0)).toLocaleString()})</button>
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
      <div class="modal-panel narrow" onclick="event.stopPropagation()">
        <div class="modal-header">
          <div class="modal-title" style="color:${cfg.accent};">🎁 ${cfg.name} 开箱出货结果（×${rewards.length}）</div>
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
          <span style="font-size:12px;color:#9aa8c4;">抽到的更高阶钓竿已自动入库并可实时改变持竿外观！</span>
          <button class="btn-gold" data-action="close-modal">收入囊中</button>
        </div>
      </div>
    </div>
  `;
}

export function renderSaveModal(
  ctrl: GameController,
  importPreview: SaveState | null,
  importError: string | null,
  resetConfirming: boolean
): string {
  const code = exportSaveCode(ctrl.state);
  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel narrow" onclick="event.stopPropagation()">
        <div class="modal-header">
          <div class="modal-title">💾 跨浏览器 / 手机端存档管理</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
          <div>
            <div style="font-size:13px;font-weight:800;color:var(--gold-main);margin-bottom:6px;">
              1. 导出当前进度（ANGLER1 单行存档码 · 含 FNV-1a 防篡改校验）
            </div>
            <textarea class="save-textarea" id="export-save-code" readonly>${escapeHtml(code)}</textarea>
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
              <button class="btn-gold" data-action="copy-save-code">📋 一键复制存档码</button>
              <button class="btn-outline" data-action="download-save-json">⬇ 导出 .json 文件</button>
            </div>
          </div>

          <div style="border-top:1px solid rgba(255,255,255,0.1);padding-top:12px;">
            <div style="font-size:13px;font-weight:800;color:#6ef0ff;margin-bottom:6px;">
              2. 导入存档（粘贴 ANGLER1: 存档码或选择 .json 文件）
            </div>
            <textarea class="save-textarea" id="import-save-input" placeholder="在此粘贴 ANGLER1:... 存档码"></textarea>
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
              <button class="btn-outline" data-action="parse-import-code">🔍 校验并预览存档</button>
              <label class="btn-outline" style="display:inline-flex;align-items:center;cursor:pointer;">
                📂 选择 .json 存档文件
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
            ${
              resetConfirming
                ? `<div style="display:flex;gap:6px;">
                     <button class="btn-outline" data-action="cancel-reset">取消</button>
                     <button class="btn-danger" data-action="confirm-reset">确认清空全部存档</button>
                   </div>`
                : `<button class="btn-danger" data-action="ask-reset">重置本地存档</button>`
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderPosterModal(dataUrl: string, filename: string, titleText: string): string {
  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel" style="width:min(860px,100%);" onclick="event.stopPropagation()">
        <div class="modal-header">
          <div class="modal-title">📸 ${escapeHtml(titleText)}</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body" style="text-align:center;">
          <img class="poster-preview-img" src="${dataUrl}" alt="炫耀战利品海报" />
          <div style="margin-top:8px;font-size:12px;color:#9aa8c4;">手机端可直接长按图片保存，电脑端点击下方按钮下载高清 PNG！</div>
        </div>
        <div class="modal-footer">
          <span style="font-size:12px;color:#f5d26b;">${APP_VERSION} · ${AUTHOR_SIGNATURE}</span>
          <div style="display:flex;gap:8px;">
            <button class="btn-outline" data-action="close-modal">关闭</button>
            <button class="btn-gold" data-action="download-poster" data-filename="${escapeHtml(filename)}">⬇ 下载高清 PNG</button>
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
      <div class="modal-panel narrow" onclick="event.stopPropagation()">
        <div class="modal-header">
          <div class="modal-title">🌙 离线守竿爆护回归！</div>
          <button class="modal-close-btn" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body" style="text-align:center;">
          <div style="font-size:14px;color:#cfd8ea;margin-bottom:14px;">
            在你离开的 <b>${durStr}</b> 里，悠闲守竿持续为你自动收鱼，所有渔获已安全存入「本轮渔护」！
          </div>
          <div class="summary-strip">
            <div class="summary-box">
              <div class="s-label">离线爆护总数</div>
              <div class="s-val" style="color:#6ef0ff;">+${summary.caughtCount} 条</div>
            </div>
            <div class="summary-box">
              <div class="s-label">累计新增估值</div>
              <div class="s-val" style="color:#ffd866;">+${summary.totalValue.toLocaleString()}</div>
            </div>
            <div class="summary-box">
              <div class="s-label">星鱼 / 秘箱掉落</div>
              <div class="s-val" style="color:#ff7ab8;">${summary.starFishCount} 星 · ${summary.chestsFound} 箱</div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-outline" data-action="close-modal">继续挂机</button>
          <button class="btn-gold" data-action="open-livewell-from-offline">📦 立刻查看渔护状态</button>
        </div>
      </div>
    </div>
  `;
}
