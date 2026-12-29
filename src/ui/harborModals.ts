import {
  ACHIEVEMENTS,
  ANGLER_RANKS,
  BAIT_MAP,
  CHEST_MAP,
  DRIFT_BOTTLES,
  FISH_MAP,
  FISH_SPECIES,
  GALLEY_RECIPES,
  HARBOR_NPCS,
  MASTERY_PERKS,
  POTION_MAP,
  SEA_MAP,
  TIME_OF_DAY_META,
  TOURNAMENT_MAP,
  TOURNAMENTS
} from '../data/gameData';
import type { GameController } from '../engine/GameController';
import type {
  AchievementConfig,
  ActiveContract,
  ActiveTournamentState,
  AnglerRankConfig,
  DriftBottleEntry,
  FishSpecies,
  MarketTrend,
  MasteryBranch,
  MasteryPerkConfig,
  SeaId,
  TournamentConfig
} from '../types';
import { getFishAssetUrl } from '../utils/fishArt';
import { renderBossTabContent, renderGalleyTabContent } from './galleyAquariumModals';
import { icon, npcPortraitSvg, type IconName } from './icons';

export type HarborTab =
  | 'contracts'
  | 'market'
  | 'galley'
  | 'bosses'
  | 'tournaments'
  | 'career';
export type CareerSubTab = 'mastery' | 'achievements' | 'bottles';

const MARKET_REFRESH_COST = 60;

const TOURNAMENT_METRIC_LABELS: Record<TournamentConfig['metric'], string> = {
  total_weight: '总重赛',
  heaviest_single: '单尾最重',
  total_value: '渔获总值'
};

const MARKET_TRAIT_LABELS: Record<NonNullable<MarketTrend['trait']>, string> = {
  predator: '掠食鱼类专场',
  deep: '深海鱼种特收',
  night: '夜间鲜捕溢价',
  giant: '大规格重物赏金',
  shiny: '稀世异色收藏'
};

const MASTERY_BRANCH_META: { id: MasteryBranch; title: string; iconName: IconName; subtitle: string }[] = [
  { id: 'technique', title: '精准控竿', iconName: 'counter', subtitle: '落点、反制与泄力' },
  { id: 'discovery', title: '深海寻珍', iconName: 'compass', subtitle: '声呐、沉宝与星鳞' },
  { id: 'commerce', title: '远洋商道', iconName: 'market', subtitle: '议价、省窝与续航' }
];

const ACHIEVEMENT_CATEGORY_ICON: Record<AchievementConfig['category'], IconName> = {
  catch: 'fish',
  explore: 'compass',
  skill: 'counter',
  collection: 'book',
  wealth: 'coin'
};

const ACHIEVEMENT_CATEGORY_LABEL: Record<AchievementConfig['category'], string> = {
  catch: '渔获',
  explore: '航行',
  skill: '技法',
  collection: '博物',
  wealth: '港务'
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.ceil(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatTournamentScore(metric: TournamentConfig['metric'], score: number): string {
  if (metric === 'total_value') {
    return `${Math.round(score).toLocaleString()} 渔币`;
  }
  return `${score.toFixed(1)} kg`;
}

function getCurrentRankConfig(rank: number): AnglerRankConfig {
  return ANGLER_RANKS.find((r) => r.rank === rank) ?? ANGLER_RANKS[0];
}

function getNextRankConfig(rank: number): AnglerRankConfig | null {
  return ANGLER_RANKS.find((r) => r.rank === rank + 1) ?? null;
}

function buildSortedLeaderboard(
  active: ActiveTournamentState,
  playerTitle: string
): { name: string; title: string; score: number; isPlayer: boolean }[] {
  const rows: { name: string; title: string; score: number; isPlayer: boolean }[] = [
    {
      name: '我（本船）',
      title: playerTitle,
      score: active.playerScore,
      isPlayer: true
    },
    ...active.rivalScores.map((r) => ({
      name: r.name,
      title: r.title,
      score: r.score,
      isPlayer: false
    }))
  ];

  rows.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.isPlayer ? -1 : b.isPlayer ? 1 : 0;
  });

  return rows;
}

function getTrendSampleSpecies(ctrl: GameController, trend: MarketTrend): FishSpecies[] {
  if (trend.speciesId) {
    const sp = FISH_MAP[trend.speciesId];
    return sp ? [sp] : [];
  }

  if (trend.seaId) {
    return FISH_SPECIES.filter((f) => f.seaId === trend.seaId)
      .slice()
      .sort((a, b) => b.basePrice - a.basePrice)
      .slice(0, 4);
  }

  const unlockedSet = new Set(ctrl.state.unlockedSeas);
  const currentSea = ctrl.state.currentSea;
  const unlockedPool = FISH_SPECIES.filter((f) => unlockedSet.has(f.seaId));
  const pool = unlockedPool.length > 0 ? unlockedPool : FISH_SPECIES;

  const prioritizeCurrentSea = (list: FishSpecies[], cmp: (a: FishSpecies, b: FishSpecies) => number) =>
    list
      .slice()
      .sort((a, b) => {
        const aCur = a.seaId === currentSea ? 1 : 0;
        const bCur = b.seaId === currentSea ? 1 : 0;
        if (aCur !== bCur) return bCur - aCur;
        return cmp(a, b);
      })
      .slice(0, 4);

  if (trend.trait === 'predator') {
    return prioritizeCurrentSea(
      pool.filter((f) => f.isPredator),
      (a, b) => b.basePrice - a.basePrice
    );
  }
  if (trend.trait === 'deep') {
    return prioritizeCurrentSea(
      pool.filter((f) => f.isDeepSea),
      (a, b) => b.basePrice - a.basePrice
    );
  }
  if (trend.trait === 'night') {
    return prioritizeCurrentSea(
      pool.filter((f) => f.activeTimes.includes('night')),
      (a, b) => b.basePrice - a.basePrice
    );
  }
  if (trend.trait === 'giant') {
    return prioritizeCurrentSea(pool, (a, b) => b.maxWeightKg - a.maxWeightKg);
  }
  if (trend.trait === 'shiny') {
    return prioritizeCurrentSea(pool, (a, b) => b.basePrice - a.basePrice);
  }
  return [];
}

function renderContractCard(c: ActiveContract): string {
  const npc = HARBOR_NPCS[c.npcId];
  const isComplete = c.progress >= c.targetCount;
  const canClaim = isComplete && !c.claimed;
  const pct = Math.min(100, Math.round((c.progress / Math.max(1, c.targetCount)) * 100));
  const progressUnitLabel = c.goalKind === 'catch_weight' ? '委托进度（公斤）' : '委托进度';

  const cardClasses = [
    'contract-card',
    'parchment-card',
    isComplete ? 'completed' : '',
    c.claimed ? 'claimed' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return `
    <div class="${cardClasses}">
      <div class="contract-head">
        ${npcPortraitSvg(c.npcId)}
        <div style="min-width:0;flex:1;">
          <div class="contract-title">${escapeHtml(c.title)}</div>
          <div class="npc-role">${escapeHtml(npc.name)} · ${escapeHtml(npc.role)}</div>
        </div>
        ${
          canClaim
            ? `<span class="wax-seal">${icon('sparkle', 11)} 可交单</span>`
            : c.claimed
              ? `<span class="wax-seal slate">${icon('check', 11)} 已核销</span>`
              : ''
        }
      </div>

      <div class="contract-desc">${escapeHtml(c.description)}</div>

      <div class="contract-progress-wrap">
        <div class="contract-progress-text">
          <span>${progressUnitLabel}</span>
          <span class="num-val">${c.progress}/${c.targetCount}</span>
        </div>
        <div class="contract-progress-track">
          <div class="contract-progress-fill" style="width:${pct}%;"></div>
        </div>
      </div>

      <div class="contract-rewards">
        <span class="stat-chip">${icon('coin', 12)} <strong class="num-hl">+${c.rewardCoins.toLocaleString()}</strong> 渔币</span>
        <span class="stat-chip">${icon('xp', 12)} <strong class="num-hl">+${c.rewardXp}</strong> 经验</span>
        ${
          c.rewardChest
            ? `<span class="stat-chip">${icon('chest', 12)} ${escapeHtml(CHEST_MAP[c.rewardChest].name)} ×1</span>`
            : ''
        }
        ${
          c.rewardBait
            ? `<span class="stat-chip">${icon('bait', 12)} ${escapeHtml(BAIT_MAP[c.rewardBait.id].name)} ×${c.rewardBait.amount}</span>`
            : ''
        }
      </div>

      <div class="contract-foot">
        <span style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:700;color:var(--ink-muted);">
          ${
            canClaim
              ? `${icon('check', 13)} 渔获已齐，随时结算`
              : c.claimed
                ? `${icon('check', 13)} 赏金已入账`
                : `${icon('anchor', 13)} 正在出海执行`
          }
        </span>
        ${
          canClaim
            ? `<button class="btn-gold" data-action="claim-contract" data-id="${escapeHtml(c.id)}">领取赏金</button>`
            : c.claimed
              ? `<span class="stat-chip">${icon('check', 12)} 已领取</span>`
              : `<span class="stat-chip">${icon('clock', 12)} 进行中</span>`
        }
      </div>
    </div>
  `;
}

function renderContractsTab(ctrl: GameController): string {
  const s = ctrl.state;
  const ahai = HARBOR_NPCS.captain_ahai;
  const currentSea = SEA_MAP[s.currentSea];
  const greeting = ahai.greetings[s.timeOfDay];
  const seaTip = ahai.seaTips[s.currentSea] ?? currentSea.captainNote;
  const refreshCost = ctrl.getContractRefreshCost();
  const canAffordRefresh = refreshCost === 0 || s.coins >= refreshCost;

  return `
    <div class="harbor-greeting parchment-surface" style="flex-wrap:wrap;">
      ${npcPortraitSvg('captain_ahai')}
      <div style="flex:1;min-width:210px;">
        <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
          <span class="npc-name">${escapeHtml(ahai.name)}</span>
          <span class="npc-role">${escapeHtml(ahai.role)} · ${escapeHtml(TIME_OF_DAY_META[s.timeOfDay].name)}</span>
        </div>
        <div class="npc-quote">${escapeHtml(greeting)}</div>
        <div class="flavor-line compact" style="margin-top:6px;">
          <strong>${escapeHtml(currentSea.name)}海况嘱咐：</strong>${escapeHtml(seaTip)}
        </div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex-shrink:0;">
        <button class="${canAffordRefresh ? 'btn-gold' : 'btn-outline'}" data-action="refresh-contracts">
          ${icon('refresh', 14)}
          ${
            refreshCost === 0
              ? '免费换批委托'
              : `刷新委托（${icon('coin', 12)} <span class="num-val">${refreshCost}</span>）`
          }
        </button>
        <span style="font-size:10.5px;color:var(--ink-muted);">已完成委托不会因刷新丢失</span>
      </div>
    </div>

    ${
      s.activeContracts.length > 0
        ? `<div class="contract-grid">${s.activeContracts.map((c) => renderContractCard(c)).join('')}</div>`
        : `
          <div class="gear-card" style="align-items:center;text-align:center;padding:24px;">
            <div style="font-size:14px;font-weight:800;color:var(--brass-bright);">当前布告栏暂无新委托</div>
            <div style="font-size:12px;color:var(--text-dim);">点击上方刷新按钮，让阿海叔为你张贴新一轮码头急单。</div>
          </div>
        `
    }
  `;
}

function renderMarketTrendCard(ctrl: GameController, trend: MarketTrend, nowMs: number): string {
  const stats = ctrl.getGearStats();
  const effectiveMult = 1 + (trend.priceMult - 1) * (1 + stats.marketBonus);
  const bonusPct = Math.round((effectiveMult - 1) * 100);
  const remainingSec = Math.max(0, Math.ceil((trend.expiresAt - nowMs) / 1000));
  const samples = getTrendSampleSpecies(ctrl, trend);

  let scopeLabel = '港市特选收购';
  if (trend.speciesId && FISH_MAP[trend.speciesId]) {
    scopeLabel = `指定鱼种：${FISH_MAP[trend.speciesId].name}`;
  } else if (trend.seaId && SEA_MAP[trend.seaId]) {
    scopeLabel = `对口海域：${SEA_MAP[trend.seaId].name}`;
  } else if (trend.trait) {
    scopeLabel = MARKET_TRAIT_LABELS[trend.trait];
  }

  return `
    <div class="market-trend-card parchment-card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <span class="market-mult-badge${bonusPct >= 42 ? ' surge' : ''}">
          ${icon('market', 12)} +${bonusPct}% 溢价
        </span>
        <span class="stat-chip num-val">${icon('clock', 12)} 剩 ${formatMmSs(remainingSec)}</span>
      </div>

      <div style="font-family:var(--font-display);font-size:15.5px;font-weight:900;color:var(--ink-espresso);">
        ${escapeHtml(trend.headline)}
      </div>

      <div class="stat-chip-row">
        <span class="stat-chip">${icon('anchor', 11)} ${escapeHtml(scopeLabel)}</span>
        ${
          stats.marketBonus > 0
            ? `<span class="stat-chip">${icon('sparkle', 11)} 商道与冰舱加成 +${Math.round(stats.marketBonus * 100)}%</span>`
            : ''
        }
      </div>

      <div class="flavor-line">「${escapeHtml(trend.npcQuote)}」</div>

      ${
        samples.length > 0
          ? `
            <div style="display:grid;grid-template-columns:repeat(${Math.min(4, Math.max(2, samples.length))}, 1fr);gap:6px;margin-top:auto;padding-top:4px;">
              ${samples
                .map(
                  (sp) => `
                    <div class="sea-fish-chip" style="border-color:rgba(125,95,60,0.42);">
                      <img class="pixel-img" src="${getFishAssetUrl(sp.id)}" alt="${escapeHtml(sp.name)}" />
                      <span style="text-align:center;line-height:1.2;">${escapeHtml(sp.name)}</span>
                    </div>
                  `
                )
                .join('')}
            </div>
          `
          : ''
      }
    </div>
  `;
}

function renderMarketTab(ctrl: GameController): string {
  const s = ctrl.state;
  const auntLin = HARBOR_NPCS.aunt_lin;
  const currentSea = SEA_MAP[s.currentSea];
  const greeting = auntLin.greetings[s.timeOfDay];
  const seaTip = auntLin.seaTips[s.currentSea] ?? currentSea.captainNote;
  const canAffordRefresh = s.coins >= MARKET_REFRESH_COST;
  const nowMs = Date.now();

  const preview = ctrl.getLivewellSettlePreview();
  const marketPassActive = ctrl.isPotionActive('market_pass');
  const marketPassSec = ctrl.getPotionRemainingSec('market_pass');
  const passPct = Math.round((POTION_MAP.market_pass.marketBoost ?? 0.25) * 100);
  const livewellCount = s.livewell.totalCaught;
  const starCount = s.livewell.starFishes.length;
  const hasSettleable = livewellCount > 0 || preview.totalValue > 0;

  return `
    <div class="harbor-greeting parchment-surface" style="flex-wrap:wrap;">
      ${npcPortraitSvg('aunt_lin')}
      <div style="flex:1;min-width:210px;">
        <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
          <span class="npc-name">${escapeHtml(auntLin.name)}</span>
          <span class="npc-role">${escapeHtml(auntLin.role)} · 当日秤台风向</span>
        </div>
        <div class="npc-quote">${escapeHtml(greeting)}</div>
        <div class="flavor-line compact" style="margin-top:6px;">
          <strong>${escapeHtml(currentSea.name)}行市参考：</strong>${escapeHtml(seaTip)}
        </div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex-shrink:0;">
        <button class="${canAffordRefresh ? 'btn-gold' : 'btn-outline'}" data-action="refresh-market">
          ${icon('refresh', 14)} 刷新风向（${icon('coin', 12)} <span class="num-val">${MARKET_REFRESH_COST}</span>）
        </button>
        <span style="font-size:10.5px;color:var(--ink-muted);">行情每 10 分钟随船队轮换</span>
      </div>
    </div>

    <div class="market-board">
      ${
        marketPassActive
          ? `
            <div class="market-bonus-callout" style="margin-bottom:0;">
              ${icon('scroll', 16)}
              <div style="flex:1;">
                <strong>鱼市优先收购函生效中</strong>：全部渔获享额外 +${passPct}% 溢价，剩余 <strong class="num-hl">${formatMmSs(marketPassSec)}</strong>。
              </div>
            </div>
          `
          : ''
      }

      ${
        s.marketTrends.length > 0
          ? `
            <div class="market-grid">
              ${s.marketTrends.map((trend) => renderMarketTrendCard(ctrl, trend, nowMs)).join('')}
            </div>
          `
          : `
            <div class="gear-card" style="align-items:center;text-align:center;padding:20px;">
              <div style="font-size:13.5px;font-weight:800;color:var(--brass-bright);">今日行情牌正在挂价</div>
              <div style="font-size:12px;color:var(--text-dim);">可点击右上角刷新风向，立即获取新一轮溢价收购单。</div>
            </div>
          `
      }

      <div class="career-rank-card" style="margin-bottom:0;margin-top:4px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:8px;">
            ${icon('livewell', 18)}
            <div>
              <div style="font-family:var(--font-display);font-size:15.5px;font-weight:900;color:var(--brass-bright);">
                活水渔护落秤台
              </div>
              <div style="font-size:11.5px;color:var(--text-dim);">
                当前在舱 <strong class="num-hl">${livewellCount}</strong> 尾渔获${starCount > 0 ? `（含编号星鱼 <strong class="num-hl">${starCount}</strong> 尾）` : ''}，符合风向的渔获已按溢价计入估值。
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button class="btn-outline" data-action="open-modal" data-modal="livewell">
              ${icon('livewell', 14)} 查看渔护明细
            </button>
            ${
              hasSettleable
                ? `
                  <button class="btn-gold" data-action="settle-livewell">
                    ${icon('coin', 14)} 立即落秤结算
                  </button>
                `
                : `
                  <span class="stat-chip" style="color:var(--text-muted);">${icon('anchor', 12)} 暂无待结算渔获</span>
                `
            }
          </div>
        </div>

        <div class="summary-strip" style="margin-bottom:0;margin-top:4px;">
          <div class="summary-box">
            <div class="s-label">${icon('fish', 12)} 渔护基础估值</div>
            <div class="s-val">${preview.baseValue.toLocaleString()}</div>
          </div>
          <div class="summary-box">
            <div class="s-label">${icon('scroll', 12)} 优先收购函溢价</div>
            <div class="s-val" style="color:${preview.passBonus > 0 ? 'var(--verdigris)' : 'var(--text-dim)'};">
              ${preview.passBonus > 0 ? `+${preview.passBonus.toLocaleString()}` : marketPassActive ? '已计入单价' : '未激活'}
            </div>
          </div>
          <div class="summary-box">
            <div class="s-label">${icon('coin', 12)} 本次落秤实得</div>
            <div class="s-val">${preview.totalValue.toLocaleString()}</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderActiveTournamentBanner(ctrl: GameController, active: ActiveTournamentState): string {
  const cfg = TOURNAMENT_MAP[active.configId];
  if (!cfg) return '';

  const s = ctrl.state;
  const sea = SEA_MAP[cfg.seaId];
  const rankCfg = getCurrentRankConfig(s.anglerRank);
  const leaderboard = buildSortedLeaderboard(active, rankCfg.title);
  const playerRank = leaderboard.findIndex((row) => row.isPlayer) + 1;
  const metricLabel = TOURNAMENT_METRIC_LABELS[cfg.metric];
  const wrongSea = !active.finished && s.currentSea !== cfg.seaId;

  return `
    <div class="tournament-card active" style="margin-bottom:14px;">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="wax-seal brass">${icon('tournament', 12)} ${active.finished ? '本场已完赛' : '赛事进行中'}</span>
            <span class="tournament-name">${escapeHtml(cfg.name)}</span>
          </div>
          <div class="stat-chip-row" style="margin-top:7px;">
            <span class="stat-chip tone-cyan">${icon('map', 12)} ${escapeHtml(sea.name)}</span>
            <span class="stat-chip tone-gold">${icon('trophy', 12)} ${metricLabel}</span>
            <span class="stat-chip">
              ${icon('clock', 12)}
              ${
                active.finished
                  ? `最终名次：第 <strong class="num-hl">${active.placement ?? playerRank}</strong> 名`
                  : `剩余 <strong class="num-hl">${active.castsLeft}</strong> / ${cfg.durationCasts} 竿`
              }
            </span>
            <span class="stat-chip tone-emerald">
              ${icon('fish', 12)} 最佳渔获：${active.bestFishName ? escapeHtml(active.bestFishName) : '暂未起鱼'}
            </span>
          </div>
        </div>
        <button class="btn-danger" data-action="abandon-tournament">
          ${icon('close', 13)} ${active.finished ? '收起战报' : '放弃本场赛事'}
        </button>
      </div>

      ${
        wrongSea
          ? `
            <div style="display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:var(--radius-sm);background:rgba(217,82,74,0.16);border:1px solid rgba(217,82,74,0.45);font-size:11.5px;color:#ffd8d2;">
              ${icon('warning', 14)}
              <span>当前位于「${escapeHtml(SEA_MAP[s.currentSea].name)}」，本场杯赛仅统计「${escapeHtml(sea.name)}」起获的渔获。</span>
            </div>
          `
          : ''
      }

      <div class="tournament-rivals">
        ${leaderboard
          .map(
            (row, idx) => `
              <div class="rival-row${row.isPlayer ? ' is-player' : ''}">
                <span style="display:inline-flex;align-items:center;gap:7px;min-width:0;">
                  <strong class="num-val" style="width:24px;color:${idx === 0 ? 'var(--brass-bright)' : 'inherit'};">#${idx + 1}</strong>
                  <span>${escapeHtml(row.name)}</span>
                  <span style="font-size:10.5px;color:${row.isPlayer ? 'var(--brass-main)' : 'var(--text-muted)'};">${escapeHtml(row.title)}</span>
                </span>
                <span class="num-val" style="font-weight:800;">${formatTournamentScore(cfg.metric, row.score)}</span>
              </div>
            `
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderTournamentsTab(ctrl: GameController): string {
  const s = ctrl.state;
  const activeT = s.activeTournament;
  const hasRunningTournament = Boolean(activeT && !activeT.finished);

  return `
    ${activeT ? renderActiveTournamentBanner(ctrl, activeT) : ''}

    <div class="tournament-grid">
      ${TOURNAMENTS.map((t) => {
        const sea = SEA_MAP[t.seaId];
        const seaUnlocked = s.unlockedSeas.includes(t.seaId);
        const isThisRunning = Boolean(activeT && !activeT.finished && activeT.configId === t.id);
        const anotherRunning = hasRunningTournament && !isThisRunning;
        const wins = s.tournamentWins[t.id] || 0;
        const metricLabel = TOURNAMENT_METRIC_LABELS[t.metric];
        const canAfford = s.coins >= t.entryFee;

        let actionHtml = '';
        if (isThisRunning) {
          actionHtml = `
            <button class="btn-outline" disabled style="opacity:0.75;cursor:not-allowed;">
              ${icon('clock', 13)} 正在角逐（剩 ${activeT!.castsLeft} 竿）
            </button>
          `;
        } else if (!seaUnlocked) {
          actionHtml = `
            <button class="btn-outline" disabled style="opacity:0.65;cursor:not-allowed;">
              ${icon('lock', 13)} 需先解锁${escapeHtml(sea.name)}
            </button>
          `;
        } else if (anotherRunning) {
          actionHtml = `
            <button class="btn-outline" disabled style="opacity:0.65;cursor:not-allowed;">
              ${icon('clock', 13)} 已有进行中赛事
            </button>
          `;
        } else {
          actionHtml = `
            <button class="${canAfford ? 'btn-gold' : 'btn-outline'}" data-action="start-tournament" data-id="${escapeHtml(t.id)}">
              ${icon('tournament', 14)} 报名开赛（${icon('coin', 12)} <span class="num-val">${t.entryFee.toLocaleString()}</span>）
            </button>
          `;
        }

        return `
          <div class="tournament-card${isThisRunning ? ' active' : ''}" style="${seaUnlocked ? '' : 'opacity:0.78;'}">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
              <div>
                <div class="tournament-name">${escapeHtml(t.name)}</div>
                <div style="display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap;">
                  <span class="kw-tag tone-${seaUnlocked ? 'cyan' : 'amber'}">
                    ${icon(seaUnlocked ? 'map' : 'lock', 11)} ${escapeHtml(sea.name)}${seaUnlocked ? '' : ' · 未解锁'}
                  </span>
                  <span class="kw-tag tone-gold">${metricLabel}</span>
                </div>
              </div>
              <span class="stat-chip${wins > 0 ? ' tone-gold' : ''}">
                ${icon('crown', 12)} <strong class="num-hl">${wins}</strong> 冠
              </span>
            </div>

            <div class="flavor-line compact">${escapeHtml(t.description)}</div>

            <div class="stat-chip-row">
              <span class="stat-chip">${icon('clock', 11)} 限 <strong class="num-hl">${t.durationCasts}</strong> 竿</span>
              <span class="stat-chip">${icon('coin', 11)} 报名 <strong class="num-hl">${t.entryFee.toLocaleString()}</strong></span>
              <span class="stat-chip tone-emerald">${icon('chest', 11)} 冠军赠 ${escapeHtml(CHEST_MAP[t.rewardChest].name)}</span>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:7px 9px;border-radius:var(--radius-sm);background:rgba(11,20,26,0.72);border:1px solid rgba(201,164,92,0.2);font-size:11px;">
              <div>
                <div style="color:var(--text-muted);">冠军赏金</div>
                <div class="num-val" style="font-weight:800;color:var(--brass-bright);margin-top:2px;">${t.prizeGold.toLocaleString()}</div>
              </div>
              <div>
                <div style="color:var(--text-muted);">亚军赏金</div>
                <div class="num-val" style="font-weight:800;color:#d6dfe8;margin-top:2px;">${t.prizeSilver.toLocaleString()}</div>
              </div>
              <div>
                <div style="color:var(--text-muted);">季军赏金</div>
                <div class="num-val" style="font-weight:800;color:#d9a679;margin-top:2px;">${t.prizeBronze.toLocaleString()}</div>
              </div>
            </div>

            <div style="margin-top:auto;padding-top:4px;display:flex;justify-content:flex-end;">
              ${actionHtml}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderMasteryPerkCard(
  perk: MasteryPerkConfig,
  currentRank: number,
  availablePoints: number
): string {
  const isMaxed = currentRank >= perk.maxRank;
  const canAlloc = availablePoints > 0 && !isMaxed;
  const cls = [
    'mastery-perk-card',
    isMaxed ? 'maxed' : '',
    canAlloc ? 'available' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const pips = Array.from({ length: perk.maxRank }, (_, i) => {
    return `<span class="mastery-pip${i < currentRank ? ' filled' : ''}"></span>`;
  }).join('');

  return `
    <div class="${cls}">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
        <span style="font-family:var(--font-display);font-size:13.5px;font-weight:900;color:var(--text-main);">
          ${escapeHtml(perk.name)}
        </span>
        <span class="num-val" style="font-size:11px;font-weight:800;color:${isMaxed ? 'var(--verdigris)' : 'var(--brass-bright)'};">
          Lv.${currentRank}/${perk.maxRank}
        </span>
      </div>

      <div class="mastery-pips">${pips}</div>

      <div style="font-size:11px;font-weight:700;color:var(--brass-bright);line-height:1.4;margin-top:2px;">
        ${escapeHtml(perk.perRankDesc)}
      </div>
      <div style="font-size:11px;color:var(--text-dim);line-height:1.45;">
        ${escapeHtml(perk.description)}
      </div>

      <div style="margin-top:auto;padding-top:5px;display:flex;justify-content:flex-end;">
        ${
          isMaxed
            ? `<span class="stat-chip tone-emerald">${icon('check', 11)} 已修满</span>`
            : canAlloc
              ? `<button class="btn-gold" style="padding:5px 11px;font-size:11.5px;" data-action="allocate-mastery" data-id="${escapeHtml(perk.id)}">${icon('sparkle', 12)} 投入 1 点</button>`
              : `<span style="font-size:10.5px;color:var(--text-muted);">需可用专精点</span>`
        }
      </div>
    </div>
  `;
}

function renderMasterySubTab(ctrl: GameController, availablePoints: number): string {
  const s = ctrl.state;
  return `
    <div class="mastery-grid">
      ${MASTERY_BRANCH_META.map((branch) => {
        const perks = MASTERY_PERKS.filter((p) => p.branch === branch.id);
        return `
          <div class="mastery-branch">
            <div class="mastery-branch-head">
              ${icon(branch.iconName, 16)}
              <span>${branch.title}</span>
              <span style="margin-left:auto;font-family:var(--font-sans);font-size:10.5px;font-weight:600;color:var(--text-muted);">
                ${branch.subtitle}
              </span>
            </div>
            ${perks
              .map((p) => renderMasteryPerkCard(p, s.masteryPerks[p.id] || 0, availablePoints))
              .join('')}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderAchievementsSubTab(ctrl: GameController): string {
  const s = ctrl.state;
  const unlockedSet = new Set(s.unlockedAchievements);
  const claimedSet = new Set(s.claimedAchievements);

  const sorted = ACHIEVEMENTS.map((a, idx) => {
    const unlocked = unlockedSet.has(a.id);
    const claimed = claimedSet.has(a.id);
    const order = unlocked && !claimed ? 0 : unlocked && claimed ? 1 : 2;
    return { a, idx, unlocked, claimed, order };
  }).sort((x, y) => x.order - y.order || x.idx - y.idx);

  return `
    <div class="achievement-grid">
      ${sorted
        .map(({ a, unlocked, claimed }) => {
          const canClaim = unlocked && !claimed;
          const cardCls = [
            'achievement-card',
            canClaim ? 'unlocked' : claimed ? 'claimed' : 'locked'
          ].join(' ');

          return `
            <div class="${cardCls}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span class="achievement-badge">
                  ${icon(ACHIEVEMENT_CATEGORY_ICON[a.category], 11)}
                  ${escapeHtml(a.badgeTitle)}
                </span>
                <span style="font-size:10.5px;font-weight:700;color:${
                  canClaim ? 'var(--brass-bright)' : claimed ? 'var(--verdigris)' : 'var(--text-muted)'
                };">
                  ${ACHIEVEMENT_CATEGORY_LABEL[a.category]} · ${canClaim ? '待领奖' : claimed ? '已归档' : '未达成'}
                </span>
              </div>

              <div style="font-family:var(--font-display);font-size:14px;font-weight:900;color:${
                unlocked ? 'var(--text-main)' : 'var(--text-dim)'
              };">
                ${escapeHtml(a.title)}
              </div>

              <div style="font-size:11.5px;line-height:1.45;color:var(--text-dim);">
                ${escapeHtml(a.description)}
              </div>

              <div class="stat-chip-row" style="margin-top:2px;">
                <span class="stat-chip">${icon('coin', 11)} <strong class="num-hl">+${a.rewardCoins.toLocaleString()}</strong></span>
                <span class="stat-chip">${icon('xp', 11)} <strong class="num-hl">+${a.rewardXp}</strong></span>
                ${
                  a.rewardChest
                    ? `<span class="stat-chip tone-gold">${icon('chest', 11)} ${escapeHtml(CHEST_MAP[a.rewardChest].name)}</span>`
                    : ''
                }
              </div>

              <div style="margin-top:auto;padding-top:6px;display:flex;flex-direction:column;gap:6px;">
                ${
                  (() => {
                    const isEquipped = s.equippedTitleId === a.id;
                    const titleBtn = `
                      <button class="title-select-btn ${isEquipped ? 'equipped' : ''}" data-action="equip-title" data-id="${escapeHtml(a.id)}">
                        ${icon(isEquipped ? 'check' : 'medal', 12)} ${
                          isEquipped ? `已佩戴「${escapeHtml(a.badgeTitle)}」` : '佩戴称号'
                        }
                      </button>
                    `;
                    if (canClaim) {
                      return `
                        <button class="btn-gold" style="width:100%;padding:6px 10px;font-size:12px;" data-action="claim-achievement" data-id="${escapeHtml(a.id)}">${icon('medal', 13)} 领取奖励</button>
                        <button class="title-select-btn ${isEquipped ? 'equipped' : ''}" style="width:100%;" data-action="equip-title" data-id="${escapeHtml(a.id)}">
                          ${icon(isEquipped ? 'check' : 'medal', 12)} ${
                            isEquipped ? `已佩戴「${escapeHtml(a.badgeTitle)}」` : '佩戴称号'
                          }
                        </button>
                      `;
                    }
                    if (claimed) {
                      return `
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                          <span style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:700;color:var(--verdigris);">${icon('check', 13)} 奖赏已收讫</span>
                          ${titleBtn}
                        </div>
                      `;
                    }
                    return `<span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--text-muted);">${icon('lock', 12)} 尚未达成</span>`;
                  })()
                }
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderBottlesSubTab(ctrl: GameController): string {
  const collectedSet = new Set(ctrl.state.collectedBottles);

  return `
    <div class="bottle-grid">
      ${DRIFT_BOTTLES.map((b) => {
        const sea = SEA_MAP[b.seaId];
        const collected = collectedSet.has(b.id);
        if (collected) {
          const snippet = b.body.length > 42 ? `${b.body.slice(0, 42)}…` : b.body;
          return `
            <button class="bottle-letter-card" data-action="open-bottle" data-id="${escapeHtml(b.id)}">
              <div class="bottle-meta">
                <span style="display:inline-flex;align-items:center;gap:4px;font-weight:800;color:#7a4e1b;">
                  ${icon('bottle', 12)} ${escapeHtml(sea.name)}
                </span>
                <span>${escapeHtml(b.dateLabel)}</span>
              </div>
              <div class="bottle-title">${escapeHtml(b.title)}</div>
              <div style="font-size:11.5px;line-height:1.48;color:var(--ink-sepia);">
                ${escapeHtml(snippet)}
              </div>
              <div class="bottle-meta" style="margin-top:auto;padding-top:4px;border-top:1px solid rgba(125,95,60,0.24);">
                <span>${escapeHtml(b.author)}</span>
                <span style="font-weight:800;color:#8c5215;">展卷细读</span>
              </div>
            </button>
          `;
        }

        return `
          <div class="bottle-letter-card locked">
            <div class="bottle-meta" style="color:var(--text-muted);">
              <span style="display:inline-flex;align-items:center;gap:4px;">
                ${icon('lock', 12)} 未拾获海记
              </span>
              <span>${escapeHtml(sea.name)}</span>
            </div>
            <div class="bottle-title">漂流中的封蜡玻璃瓶</div>
            <div style="font-size:11.5px;line-height:1.48;color:var(--text-muted);">
              此信正随洋流漂浮于「${escapeHtml(sea.name)}」，垂钓时留意海面浮过的玻璃瓶并点击打捞。
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderCareerTab(ctrl: GameController, careerSubTab: CareerSubTab): string {
  const s = ctrl.state;
  const rankCfg = getCurrentRankConfig(s.anglerRank);
  const nextRankCfg = getNextRankConfig(s.anglerRank);
  const availablePoints = ctrl.getAvailableMasteryPoints();
  const equippedTitle = ctrl.getEquippedTitleLabel();

  const claimedSet = new Set(s.claimedAchievements);
  const unlockedAchCount = s.unlockedAchievements.length;
  const unclaimedAchCount = s.unlockedAchievements.filter((id) => !claimedSet.has(id)).length;

  let xpPct = 100;
  let xpDetail = `已达最高执照等级 MAX · 累计 ${s.anglerXp.toLocaleString()} XP`;
  if (nextRankCfg) {
    const tierSpan = Math.max(1, nextRankCfg.xpRequired - rankCfg.xpRequired);
    const tierProg = Math.max(0, s.anglerXp - rankCfg.xpRequired);
    xpPct = Math.min(100, Math.round((tierProg / tierSpan) * 100));
    const remain = Math.max(0, nextRankCfg.xpRequired - s.anglerXp);
    xpDetail = `${s.anglerXp.toLocaleString()} / ${nextRankCfg.xpRequired.toLocaleString()} XP · 距 Lv.${nextRankCfg.rank} ${nextRankCfg.title} 还差 ${remain.toLocaleString()}`;
  }

  let subBody = '';
  if (careerSubTab === 'mastery') {
    subBody = renderMasterySubTab(ctrl, availablePoints);
  } else if (careerSubTab === 'achievements') {
    subBody = renderAchievementsSubTab(ctrl);
  } else {
    subBody = renderBottlesSubTab(ctrl);
  }

  return `
    <div class="career-rank-card">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="wax-seal brass">${icon('rank', 12)} 执照 Lv.${rankCfg.rank}</span>
            <span class="rank-title-display">${escapeHtml(rankCfg.title)}</span>
            ${
              equippedTitle
                ? `<span class="title-tag">${icon('medal', 11)} ${escapeHtml(equippedTitle)}</span>`
                : ''
            }
          </div>
          <div style="font-size:12px;color:var(--text-dim);margin-top:4px;">
            ${escapeHtml(rankCfg.perkSummary)}
          </div>
        </div>
        <div class="stat-pill" style="${availablePoints > 0 ? 'border-color:var(--brass-bright);color:var(--brass-bright);' : 'color:var(--text-dim);'}">
          ${icon('sparkle', 14)} 可分配专精点：<strong class="num-val">${availablePoints}</strong>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:5px;margin-top:2px;">
        <div style="display:flex;justify-content:space-between;gap:8px;font-size:11px;color:var(--text-dim);flex-wrap:wrap;">
          <span>船长履历经验</span>
          <span class="num-val">${xpDetail}</span>
        </div>
        <div class="rank-progress-track">
          <div class="rank-progress-fill" style="width:${xpPct}%;"></div>
        </div>
      </div>

      <div class="stat-chip-row" style="margin-top:4px;">
        <span class="stat-chip">${icon('fish', 12)} 总捕获 <strong class="num-hl">${s.totalCatches.toLocaleString()}</strong></span>
        <span class="stat-chip tone-cyan">${icon('counter', 12)} 完美反制 <strong class="num-hl">${s.stats.perfectCounters.toLocaleString()}</strong></span>
        <span class="stat-chip tone-emerald">${icon('shield', 12)} 无过载完胜 <strong class="num-hl">${s.stats.cleanFights.toLocaleString()}</strong></span>
        <span class="stat-chip tone-gold">${icon('bottle', 12)} 收集漂流瓶 <strong class="num-hl">${s.collectedBottles.length}/${DRIFT_BOTTLES.length}</strong></span>
        <span class="stat-chip tone-gold">${icon('crown', 12)} 锦标赛夺冠 <strong class="num-hl">${s.stats.tournamentsWon}</strong></span>
        <span class="stat-chip">${icon('chef', 12)} 料理上菜 <strong class="num-hl">${s.stats.dishesCooked.toLocaleString()}</strong></span>
        <span class="stat-chip tone-gold">${icon('boss', 12)} 击败霸主 <strong class="num-hl">${s.stats.bossesDefeated.toLocaleString()}</strong></span>
        <span class="stat-chip tone-emerald">${icon('flame', 12)} 最高连获 <strong class="num-hl">${s.stats.bestStreak.toLocaleString()}</strong></span>
        <span class="stat-chip tone-cyan">${icon('sonar', 12)} 声呐探测 <strong class="num-hl">${s.stats.sonarPings.toLocaleString()}</strong></span>
      </div>
    </div>

    <div class="filter-chips" style="margin-bottom:13px;">
      <button class="filter-chip${careerSubTab === 'mastery' ? ' active' : ''}" data-action="career-subtab" data-sub="mastery">
        ${icon('sliders', 13)} 专精天赋
        ${availablePoints > 0 ? `<span class="badge-dot">${availablePoints}</span>` : ''}
      </button>
      <button class="filter-chip${careerSubTab === 'achievements' ? ' active' : ''}" data-action="career-subtab" data-sub="achievements">
        ${icon('medal', 13)} 海钓成就 <span class="num-val">${unlockedAchCount}/${ACHIEVEMENTS.length}</span>
        ${unclaimedAchCount > 0 ? `<span class="badge-dot">${unclaimedAchCount}</span>` : ''}
      </button>
      <button class="filter-chip${careerSubTab === 'bottles' ? ' active' : ''}" data-action="career-subtab" data-sub="bottles">
        ${icon('scroll', 13)} 沧溟航海志 <span class="num-val">${s.collectedBottles.length}/${DRIFT_BOTTLES.length}</span>
      </button>
    </div>

    ${subBody}
  `;
}

export function renderHarborModal(
  ctrl: GameController,
  tab: HarborTab,
  careerSubTab: CareerSubTab,
  galleySeaFilter: SeaId | 'all' = 'all'
): string {
  const s = ctrl.state;
  const unclaimedContracts = s.activeContracts.filter(
    (c) => !c.claimed && c.progress >= c.targetCount
  ).length;
  const cookableRecipes = GALLEY_RECIPES.filter(
    (r) => ctrl.getRecipeAvailability(r.id).canCook
  ).length;
  const defeatedBossCount = Object.keys(s.bossRecords).length;
  const hasRunningTournament = Boolean(s.activeTournament && !s.activeTournament.finished);
  const availablePoints = ctrl.getAvailableMasteryPoints();
  const claimedSet = new Set(s.claimedAchievements);
  const unclaimedAch = s.unlockedAchievements.filter((id) => !claimedSet.has(id)).length;
  const careerBadge = availablePoints + unclaimedAch;

  let bodyHtml = '';
  if (tab === 'contracts') {
    bodyHtml = renderContractsTab(ctrl);
  } else if (tab === 'market') {
    bodyHtml = renderMarketTab(ctrl);
  } else if (tab === 'galley') {
    bodyHtml = renderGalleyTabContent(ctrl, galleySeaFilter);
  } else if (tab === 'bosses') {
    bodyHtml = renderBossTabContent(ctrl);
  } else if (tab === 'tournaments') {
    bodyHtml = renderTournamentsTab(ctrl);
  } else {
    bodyHtml = renderCareerTab(ctrl, careerSubTab);
  }

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel wide">
        <div class="modal-header">
          <div class="modal-title">${icon('harbor', 20)} 苍澜港务大厅</div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
            <span class="stat-pill coins num-val">${icon('coin', 14)} ${s.coins.toLocaleString()}</span>
            <button class="modal-close-btn" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
          </div>
        </div>

        <div class="modal-tabs">
          <button class="tab-btn${tab === 'contracts' ? ' active' : ''}" data-action="harbor-tab" data-tab="contracts">
            ${icon('contract', 15)} 委托板
            ${unclaimedContracts > 0 ? `<span class="badge-dot">${unclaimedContracts}</span>` : ''}
          </button>
          <button class="tab-btn${tab === 'market' ? ' active' : ''}" data-action="harbor-tab" data-tab="market">
            ${icon('market', 15)} 码头鱼市
          </button>
          <button class="tab-btn${tab === 'galley' ? ' active' : ''}" data-action="harbor-tab" data-tab="galley">
            ${icon('chef', 14)} 海鲜灶台
            ${cookableRecipes > 0 ? `<span class="badge-dot">${cookableRecipes}</span>` : ''}
          </button>
          <button class="tab-btn${tab === 'bosses' ? ' active' : ''}" data-action="harbor-tab" data-tab="bosses">
            ${icon('boss', 14)} 七海霸主
            <span class="num-val" style="font-size:11px;opacity:0.86;">${defeatedBossCount}/7</span>
          </button>
          <button class="tab-btn${tab === 'tournaments' ? ' active' : ''}" data-action="harbor-tab" data-tab="tournaments">
            ${icon('tournament', 15)} 船长杯赛
            ${
              hasRunningTournament
                ? `<span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--amber-lantern);box-shadow:0 0 6px rgba(226,168,64,0.85);" title="赛事进行中"></span>`
                : ''
            }
          </button>
          <button class="tab-btn${tab === 'career' ? ' active' : ''}" data-action="harbor-tab" data-tab="career">
            ${icon('rank', 15)} 执照与海志
            ${careerBadge > 0 ? `<span class="badge-dot">${careerBadge}</span>` : ''}
          </button>
        </div>

        <div class="modal-body">
          ${bodyHtml}
        </div>
      </div>
    </div>
  `;
}

export function renderBottleReadModal(
  entry: DriftBottleEntry,
  rewardCoins?: number,
  isNew?: boolean
): string {
  const sea = SEA_MAP[entry.seaId];
  const cleanedHint = entry.bonusHint.replace(/^提示[：:]\s*/, '');

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="bottle-modal-panel">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <span class="wax-seal">${icon('bottle', 13)} ${escapeHtml(sea.name)}</span>
            ${isNew ? `<span class="wax-seal brass">${icon('sparkle', 12)} 新收录航海志</span>` : ''}
            ${
              rewardCoins && rewardCoins > 0
                ? `<span class="stat-chip" style="background:rgba(125,95,60,0.14);border-color:rgba(125,95,60,0.38);color:var(--ink-espresso);">${icon('coin', 12)} 打捞酬金 <strong class="num-hl">+${rewardCoins.toLocaleString()}</strong></span>`
                : ''
            }
          </div>
          <button class="modal-close-btn" style="background:rgba(125,95,60,0.12);border-color:rgba(125,95,60,0.38);color:var(--ink-espresso);" data-action="close-modal" aria-label="关闭">
            ${icon('close', 15)}
          </button>
        </div>

        <div style="font-family:var(--font-display);font-size:22px;font-weight:900;color:var(--ink-espresso);line-height:1.3;">
          ${escapeHtml(entry.title)}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:6px;font-size:12px;color:var(--ink-muted);">
          <span>落款：${escapeHtml(entry.author)}</span>
          <span>${escapeHtml(entry.dateLabel)}</span>
        </div>

        <div class="bottle-body-text">${escapeHtml(entry.body)}</div>

        <div class="bottle-hint-box">
          <span style="display:inline-flex;align-items:center;gap:5px;font-weight:800;color:#7a381b;">
            ${icon('compass', 14)} 航线线索：
          </span>
          <span>${escapeHtml(cleanedHint)}</span>
        </div>

        <div style="display:flex;justify-content:center;">
          <button class="btn-gold" style="min-width:168px;" data-action="close-modal">
            ${icon('scroll', 15)} 收进航海志
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderIntroModal(ctrl: GameController): string {
  const s = ctrl.state;
  const ahai = HARBOR_NPCS.captain_ahai;
  const sea = SEA_MAP[s.currentSea];
  const tod = TIME_OF_DAY_META[s.timeOfDay];

  return `
    <div class="modal-backdrop">
      <div class="intro-modal-panel">
        <div class="intro-crest">${icon('compass', 13)} 苍澜港务 · 启航授竿</div>
        <div class="intro-title">神竿钓王 · 沧溟海钓录</div>
        <div style="font-size:12px;color:var(--text-dim);">
          锚地：${escapeHtml(sea.name)} · ${escapeHtml(tod.name)}
        </div>

        <div class="intro-captain-row">
          ${npcPortraitSvg('captain_ahai')}
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
              <span class="npc-name">${escapeHtml(ahai.name)}</span>
              <span class="npc-role">${escapeHtml(ahai.role)}</span>
            </div>
            <div class="npc-quote">
              新船长，欢迎来到苍澜港。这根老竹竿先交给你在珊瑚湾试手——听声呐测鱼层、借弧线落点精准抛竿，黑漂刺鱼后顺势压竿搏斗；起获的鲜鱼既能入灶烹肴换餐食增益，也可养进水族馆观鱼生财，攒足战力一路征讨七海霸主，直探归墟星渊。
            </div>
          </div>
        </div>

        <div class="intro-features">
          <div class="intro-feature-item">
            <strong>${icon('boss', 14)} 七海四十八鱼与霸主挑战</strong>
            跨越七片昼夜潮汐海域，收集四十八种海洋鱼类与编号星鱼；循潮汐线索唤出七海霸主，赢取常驻海魂遗物。
          </div>
          <div class="intro-feature-item">
            <strong>${icon('sonar', 14)} 战术搏鱼、声呐与抛物弹道</strong>
            主动声呐脉冲锁定鱼群回波，抛物弧线瞄准精准落点；浮漂、路亚、底钓配反制压竿与连携工坊调校。
          </div>
          <div class="intro-feature-item">
            <strong>${icon('chef', 14)} 灶台料理与活体水族馆</strong>
            海鲜灶台鲜烹二十一道港味大餐，堂食领赏兼得出海增益；珍稀活鱼可移入活体水族馆游弋陈列并持续创收。
          </div>
        </div>

        <button class="btn-gold" style="min-width:196px;padding:10px 24px;font-size:15px;" data-action="dismiss-intro">
          ${icon('anchor', 16)} 扬帆起航
        </button>
      </div>
    </div>
  `;
}

export function renderTournamentResultModal(
  config: TournamentConfig,
  result: ActiveTournamentState,
  prizeCoins: number
): string {
  const sea = SEA_MAP[config.seaId];
  const metricLabel = TOURNAMENT_METRIC_LABELS[config.metric];
  const leaderboard = buildSortedLeaderboard(result, '参赛船长');
  const computedRank = leaderboard.findIndex((row) => row.isPlayer) + 1;
  const placement = result.placement ?? computedRank;
  const wonGold = placement === 1;
  const onPodium = placement <= 3;

  const placementTitle =
    placement === 1
      ? '海港杯夺魁'
      : placement === 2
        ? '银杯亚军'
        : placement === 3
          ? '铜杯季军'
          : '顺利完赛';

  const medalColor =
    placement === 1
      ? 'var(--brass-bright)'
      : placement === 2
        ? '#dce4ec'
        : placement === 3
          ? '#d9a679'
          : 'var(--text-dim)';

  return `
    <div class="modal-backdrop" data-close-modal="1">
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div class="modal-title">${icon('trophy', 18)} ${escapeHtml(config.name)} · 赛果公榜</div>
          <button class="modal-close-btn" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
        </div>

        <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="career-rank-card" style="margin-bottom:0;align-items:center;text-align:center;">
            <div style="display:inline-flex;align-items:center;gap:6px;color:${medalColor};">
              ${icon(wonGold ? 'crown' : 'medal', 24)}
              <span style="font-family:var(--font-display);font-size:24px;font-weight:900;">
                第 ${placement} 名 · ${placementTitle}
              </span>
            </div>
            <div class="stat-chip-row" style="justify-content:center;">
              <span class="stat-chip tone-cyan">${icon('map', 12)} ${escapeHtml(sea.name)}</span>
              <span class="stat-chip tone-gold">${icon('tournament', 12)} ${metricLabel}</span>
              <span class="stat-chip">
                ${icon('fish', 12)} 代表渔获：${result.bestFishName ? escapeHtml(result.bestFishName) : '无记录'}
              </span>
            </div>
          </div>

          <div class="tournament-rivals">
            ${leaderboard
              .map(
                (row, idx) => `
                  <div class="rival-row${row.isPlayer ? ' is-player' : ''}">
                    <span style="display:inline-flex;align-items:center;gap:7px;min-width:0;">
                      <strong class="num-val" style="width:24px;color:${idx === 0 ? 'var(--brass-bright)' : 'inherit'};">#${idx + 1}</strong>
                      <span>${escapeHtml(row.name)}</span>
                      <span style="font-size:10.5px;color:${row.isPlayer ? 'var(--brass-main)' : 'var(--text-muted)'};">${escapeHtml(row.title)}</span>
                    </span>
                    <span class="num-val" style="font-weight:800;">${formatTournamentScore(config.metric, row.score)}</span>
                  </div>
                `
              )
              .join('')}
          </div>

          <div class="gear-card" style="gap:8px;">
            <div style="font-family:var(--font-display);font-size:14px;font-weight:900;color:var(--brass-bright);display:flex;align-items:center;gap:6px;">
              ${icon('chest', 15)} 赛事奖赏结算
            </div>
            ${
              onPodium
                ? `
                  <div class="stat-chip-row">
                    <span class="stat-chip tone-gold">${icon('coin', 13)} 奖金 <strong class="num-hl">+${prizeCoins.toLocaleString()}</strong> 渔币</span>
                    ${
                      wonGold
                        ? `<span class="stat-chip tone-emerald">${icon('chest', 13)} 冠军秘箱：${escapeHtml(CHEST_MAP[config.rewardChest].name)} ×1</span>`
                        : ''
                    }
                  </div>
                `
                : `
                  <div style="font-size:12px;color:var(--text-dim);line-height:1.5;">
                    本次未能跻身前三甲，已记入海港杯历练经验。换上更趁手的渔具与窝料，下一轮卷土重来。
                  </div>
                `
            }
          </div>
        </div>

        <div class="modal-footer" style="justify-content:center;">
          <button class="btn-gold" style="min-width:168px;" data-action="close-modal">
            ${icon('medal', 15)} 收下荣誉
          </button>
        </div>
      </div>
    </div>
  `;
}
