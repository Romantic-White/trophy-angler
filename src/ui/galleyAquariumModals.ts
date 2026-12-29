import {
  AQUARIUM_THEMES,
  CHEF_RANKS,
  FISH_GRADES,
  FISH_MAP,
  GALLEY_RECIPES,
  HARBOR_NPCS,
  SEA_BOSSES,
  SEA_MAP,
  SEAS
} from '../data/gameData';
import type { GameController } from '../engine/GameController';
import type {
  AquariumFishEntry,
  CatchRecord,
  GalleyDishCategory,
  GalleyRecipeConfig,
  SeaId
} from '../types';
import { getFishAssetUrl } from '../utils/fishArt';
import { icon, npcPortraitSvg } from './icons';

const AQUARIUM_CAPACITY = 12;
const BOSS_BAIT_COINS = 120;
const BOSS_BAIT_ESSENCE = 12;

const RECIPE_CATEGORY_LABELS: Record<GalleyDishCategory, string> = {
  grill: '炭烤',
  stew: '浓汤',
  sashimi: '刺身',
  feast: '海宴'
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getChefXpProgress(level: number, xp: number, nextXp: number): {
  pct: number;
  label: string;
} {
  const maxRank = CHEF_RANKS[CHEF_RANKS.length - 1];
  if (level >= maxRank.level || nextXp <= xp) {
    return {
      pct: 100,
      label: `已臻顶阶 · 累计 ${xp.toLocaleString()} 厨艺`
    };
  }
  const curRank = CHEF_RANKS.find((r) => r.level === level) ?? CHEF_RANKS[0];
  const floorXp = curRank.xpRequired;
  const span = Math.max(1, nextXp - floorXp);
  const pct = Math.max(0, Math.min(100, Math.round(((xp - floorXp) / span) * 100)));
  return {
    pct,
    label: `${xp.toLocaleString()} / ${nextXp.toLocaleString()} 厨艺`
  };
}

function renderRecipeIngredients(
  recipe: GalleyRecipeConfig,
  availableCount: number,
  requiredCount: number
): string {
  const ready = availableCount >= requiredCount;
  const tagStateClass = ready ? 'ready' : 'missing';
  const countText = `${availableCount}/${requiredCount}`;

  if (recipe.requiredFishIds.length > 0) {
    const fishTags = recipe.requiredFishIds
      .map((fishId) => {
        const sp = FISH_MAP[fishId];
        const fishName = sp ? sp.name : fishId;
        return `
          <span class="recipe-ing-tag ${tagStateClass}">
            <img class="pixel-img" src="${getFishAssetUrl(fishId)}" alt="${escapeHtml(fishName)}" loading="lazy" />
            <span>${escapeHtml(fishName)}</span>
            <span class="num-val">${countText}</span>
          </span>
        `;
      })
      .join('');
    return fishTags;
  }

  const targetSeaId = recipe.requiredAnyFromSea ?? recipe.seaId;
  const targetSeaName = SEA_MAP[targetSeaId]?.name ?? '本海域';
  return `
    <span class="recipe-ing-tag ${tagStateClass}">
      ${icon('fish', 12)}
      <span>${escapeHtml(targetSeaName)}任意鱼种</span>
      <span class="num-val">${countText}</span>
    </span>
  `;
}

export function renderGalleyTabContent(ctrl: GameController, seaFilter: SeaId | 'all'): string {
  const chef = ctrl.getChefRankInfo();
  const galley = ctrl.state.galley;
  const auntLin = HARBOR_NPCS.aunt_lin;
  const profitBonusPct = Math.round((chef.profitMult - 1) * 100);
  const xpProgress = getChefXpProgress(chef.level, chef.xp, chef.nextXp);
  const activeMeal = galley.activeMeal;

  const filteredRecipes =
    seaFilter === 'all'
      ? GALLEY_RECIPES
      : GALLEY_RECIPES.filter((r) => r.seaId === seaFilter);

  const items = filteredRecipes.map((recipe, idx) => ({
    recipe,
    idx,
    avail: ctrl.getRecipeAvailability(recipe.id)
  }));

  items.sort((a, b) => {
    const rankOf = (item: (typeof items)[number]): number => {
      if (item.avail.canCook) return 0;
      if (item.avail.unlocked) return 1;
      return 2;
    };
    const diff = rankOf(a) - rankOf(b);
    if (diff !== 0) return diff;
    if (a.recipe.minChefLevel !== b.recipe.minChefLevel) {
      return a.recipe.minChefLevel - b.recipe.minChefLevel;
    }
    return a.idx - b.idx;
  });

  const seaRecipeCounts: Record<SeaId, number> = {
    coral: 0,
    mangrove: 0,
    storm: 0,
    wreck: 0,
    abyss: 0,
    aurora: 0,
    celestial: 0
  };
  for (const r of GALLEY_RECIPES) {
    seaRecipeCounts[r.seaId] += 1;
  }

  return `
    <div class="harbor-greeting parchment-surface" style="flex-wrap:wrap;">
      ${npcPortraitSvg('aunt_lin')}
      <div style="flex:1;min-width:220px;">
        <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
          <span class="npc-name">${escapeHtml(auntLin.name)} · 港湾灶房</span>
          <span class="stat-chip">${icon('chef', 12)} Lv.${chef.level} ${escapeHtml(chef.title)}</span>
          <span class="stat-chip num-val">${icon('coin', 12)} 堂食溢价 +${profitBonusPct}%</span>
        </div>
        <div class="npc-quote">
          鲜货从活水舱直进灶房，既能趁夜市热火上桌赚高价，也能炖一锅船员硬菜带出海添底气。
        </div>
        <div class="stat-chip-row" style="margin-top:6px;">
          <span class="stat-chip num-val">${icon('chef', 12)} 已上菜 ${galley.dishesServed.toLocaleString()} 份</span>
          <span class="stat-chip num-val">${icon('coin', 12)} 夜市累计入账 ${galley.totalDinerCoins.toLocaleString()} 渔币</span>
        </div>
        <div style="margin-top:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;font-weight:700;margin-bottom:4px;">
            <span>${escapeHtml(chef.perkSummary)}</span>
            <span class="num-val" style="white-space:nowrap;">${escapeHtml(xpProgress.label)}</span>
          </div>
          <div class="galley-xp-track">
            <div class="galley-xp-fill" style="width:${xpProgress.pct}%;"></div>
          </div>
        </div>
      </div>
    </div>

    ${
      activeMeal
        ? `
          <div class="active-meal-banner">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              ${icon('chef', 16)}
              <strong>当前船员餐：${escapeHtml(activeMeal.name)}</strong>
              <span class="stat-chip tone-emerald num-val">${icon('clock', 11)} 剩余 ${activeMeal.remainingCasts} 竿</span>
            </div>
            <div style="font-size:12px;color:#d6f5e3;font-weight:700;">
              ${escapeHtml(activeMeal.summary)}
            </div>
          </div>
        `
        : ''
    }

    <div class="filter-chips" style="margin-bottom:12px;">
      <button
        class="filter-chip ${seaFilter === 'all' ? 'active' : ''}"
        data-action="galley-filter"
        data-sea="all"
      >
        全部菜系 (${GALLEY_RECIPES.length})
      </button>
      ${SEAS.map(
        (sea) => `
          <button
            class="filter-chip ${seaFilter === sea.id ? 'active' : ''}"
            data-action="galley-filter"
            data-sea="${sea.id}"
          >
            ${escapeHtml(sea.name)} (${seaRecipeCounts[sea.id]})
          </button>
        `
      ).join('')}
    </div>

    <div class="recipe-grid">
      ${items
        .map(({ recipe: r, avail }) => {
          const cardClass = [
            'recipe-card',
            avail.canCook ? 'cookable' : '',
            !avail.unlocked ? 'locked' : ''
          ]
            .filter(Boolean)
            .join(' ');
          const catLabel = RECIPE_CATEGORY_LABELS[r.category];
          const seaName = SEA_MAP[r.seaId]?.name ?? '';

          return `
            <div class="${cardClass}">
              <div class="recipe-head">
                <div style="min-width:0;flex:1;">
                  <div class="recipe-name">${escapeHtml(r.name)}</div>
                  <div style="font-size:11px;font-weight:700;color:var(--ink-muted);margin-top:2px;">
                    ${escapeHtml(seaName)} · 需主厨 Lv.${r.minChefLevel}
                  </div>
                </div>
                <span class="recipe-cat-ribbon cat-${r.category}">
                  ${icon('chef', 11)} ${catLabel}
                </span>
              </div>

              <div class="recipe-ingredients">
                ${renderRecipeIngredients(r, avail.availableCount, avail.requiredCount)}
              </div>

              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                <span class="recipe-payout-badge">
                  ${icon('coin', 12)} 夜市售价约 ${avail.estimatedServeCoins.toLocaleString()} 渔币 (×${r.servePriceMult})
                </span>
                <span class="stat-chip num-val">${icon('xp', 11)} +${r.chefXp} 厨艺</span>
              </div>

              <div class="recipe-meal-box">
                ${icon('sparkle', 12)} 船员餐：${r.mealBuff.casts} 竿 · ${escapeHtml(r.mealBuff.summary)}
              </div>

              <div class="flavor-line compact">${escapeHtml(r.flavorText)}</div>

              <div class="recipe-actions">
                ${
                  !avail.unlocked
                    ? `
                      <span class="stat-chip" style="width:100%;justify-content:center;padding:6px 10px;">
                        ${icon('lock', 12)} 需主厨 Lv.${r.minChefLevel} 解锁
                      </span>
                    `
                    : `
                      <button
                        class="${avail.canCook ? 'btn-gold' : 'btn-outline btn-muted-cost'} num-val"
                        data-action="cook-serve"
                        data-id="${r.id}"
                      >
                        ${icon('coin', 12)} 夜市上菜
                      </button>
                      <button
                        class="${avail.canCook ? 'btn-outline' : 'btn-outline btn-muted-cost'}"
                        data-action="cook-eat"
                        data-id="${r.id}"
                      >
                        ${icon('chef', 12)} 船员享用
                      </button>
                    `
                }
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export function renderBossTabContent(ctrl: GameController): string {
  const captain = HARBOR_NPCS.captain_ahai;
  const defeatedCount = SEA_BOSSES.filter((b) => Boolean(ctrl.state.bossRecords[b.id])).length;
  const essence = ctrl.state.essence || 0;
  const canAffordBossBait = ctrl.state.coins >= BOSS_BAIT_COINS && essence >= BOSS_BAIT_ESSENCE;

  return `
    <div class="harbor-greeting parchment-surface" style="flex-wrap:wrap;">
      ${npcPortraitSvg('captain_ahai')}
      <div style="flex:1;min-width:220px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
            <span class="npc-name">${escapeHtml(captain.name)} · 七海霸主悬赏</span>
            <span class="stat-chip num-val">${icon('boss', 12)} 已伏霸主 ${defeatedCount}/7</span>
          </div>
          <span class="essence-pill">${icon('sparkle', 12)} 海钓精粹 ${essence}</span>
        </div>
        <div class="npc-quote">
          七片海域各有一头称霸多年的老巨物。对准时段、钓法与诱窝即可层层抬升遇口率，若想直面交锋，也可以消耗渔币与精粹投放引诱信号直接锁海惊动它们。
        </div>
      </div>
    </div>

    <div class="boss-grid">
      ${SEA_BOSSES.map((b) => {
        const status = ctrl.getSeaBossStatus(b.seaId);
        const record = status.record;
        const seaUnlocked = ctrl.state.unlockedSeas.includes(b.seaId);
        const seaName = SEA_MAP[b.seaId]?.name ?? b.seaId;

        const cardClass = [
          'boss-card',
          record ? 'defeated' : '',
          !seaUnlocked ? 'locked' : ''
        ]
          .filter(Boolean)
          .join(' ');

        return `
          <div class="${cardClass}">
            <div class="boss-card-head">
              <div class="boss-sprite-stage">
                <img
                  class="pixel-img"
                  src="${getFishAssetUrl(b.speciesId)}"
                  alt="${escapeHtml(b.name)}"
                  loading="lazy"
                />
              </div>
              <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:5px;">
                <div style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;">
                  <span class="boss-epithet-badge">${icon('boss', 11)} ${escapeHtml(b.epithet)}</span>
                  <span class="stat-chip">${icon('compass', 11)} ${escapeHtml(seaName)}</span>
                  ${
                    record
                      ? `<span class="stat-chip tone-emerald">${icon('check', 11)} 已伏魔</span>`
                      : seaUnlocked
                        ? `<span class="stat-chip num-val">${icon('sonar', 11)} 当前遇口 ${status.chancePct}%</span>`
                        : `<span class="stat-chip">${icon('lock', 11)} 未解锁</span>`
                  }
                </div>
                <div class="boss-card-name">${escapeHtml(b.name)}</div>
                ${
                  record && seaUnlocked
                    ? `<div style="font-size:11px;color:var(--text-dim);" class="num-val">当前遇口 ${status.chancePct}% · 达成条件 ${status.conditionsMet}/${status.totalConditions}</div>`
                    : ''
                }
              </div>
            </div>

            <div class="boss-checklist">
              ${status.hintChecklist
                .map(
                  (row) => `
                    <div class="boss-check-row ${row.met ? 'met' : 'unmet'}">
                      <span class="boss-check-dot"></span>
                      <span>${escapeHtml(row.label)}</span>
                    </div>
                  `
                )
                .join('')}
              <div style="margin-top:4px;padding-top:5px;border-top:1px dashed rgba(201,164,92,0.22);font-size:11px;line-height:1.45;color:var(--text-muted);">
                ${escapeHtml(b.summonHint)}
              </div>
            </div>

            <div class="boss-relic-box ${record ? 'active' : ''}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                <strong style="display:inline-flex;align-items:center;gap:4px;font-size:12px;">
                  ${icon('medal', 12)} 霸主信物 · ${escapeHtml(b.relicName)}
                </strong>
                <span class="stat-chip ${record ? 'tone-emerald' : ''}" style="font-size:10.5px;">
                  ${record ? `${icon('check', 11)} 已激活永久光环` : `${icon('lock', 11)} 首次伏魔解锁`}
                </span>
              </div>
              <div>${escapeHtml(b.relicDesc)}</div>
            </div>

            <div style="margin-top:auto;padding-top:6px;border-top:1px solid rgba(201,164,92,0.2);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <div class="boss-record-row" style="font-size:11.5px;color:var(--text-dim);">
                ${
                  record
                    ? `${icon('trophy', 12)} 已击败 ${record.defeatedCount} 次 · 最重 ${record.bestWeightKg.toFixed(1)} kg`
                    : `${icon('coin', 12)} 讨伐赏金 ${b.rewardCoins.toLocaleString()} 币 · +${b.rewardEssence} 精粹`
                }
              </div>
              <div>
                ${
                  !seaUnlocked
                    ? `<span class="stat-chip">${icon('lock', 12)} 需先解锁「${escapeHtml(seaName)}」</span>`
                    : status.guaranteedActive
                      ? `<span class="stat-chip tone-emerald">${icon('boss', 12)} 引诱信号已生效</span>`
                      : `
                        <button
                          class="${canAffordBossBait ? 'btn-gold' : 'btn-outline btn-muted-cost'} num-val"
                          style="padding:6px 11px;font-size:11.5px;"
                          data-action="deploy-boss-bait"
                          data-sea="${b.seaId}"
                        >
                          ${icon('boss', 13)} 投放引诱 (${BOSS_BAIT_COINS}币 · ${BOSS_BAIT_ESSENCE}精粹)
                        </button>
                      `
                }
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderAquariumOverlayText(
  tankFish: AquariumFishEntry[],
  inspectedUid: string | null
): string {
  if (inspectedUid) {
    const entry = tankFish.find((f) => f.uid === inspectedUid);
    if (entry) {
      const sp = FISH_MAP[entry.fishId];
      const name = sp ? sp.name : entry.fishId;
      const seaName = SEA_MAP[entry.seaId]?.name ?? '';
      const shinyPart = entry.isShiny ? ' 异色' : '';
      const starPart = entry.starSerial ? ` ${entry.starSerial}` : '';
      return `
        <span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">
          ${icon('fish', 13)}
          <span>${escapeHtml(name)} · ${entry.weightKg}kg · ${escapeHtml(entry.crown)} · [${entry.grade}]${escapeHtml(shinyPart)}${escapeHtml(starPart)}</span>
        </span>
        <span style="font-size:11px;color:var(--text-dim);">${escapeHtml(seaName)}</span>
      `;
    }
  }
  return `
    <span style="display:inline-flex;align-items:center;gap:6px;">
      ${icon('sparkle', 13)}
      <span>点击水体抛洒鱼食投喂 · 点击游鱼查看标本详情</span>
    </span>
  `;
}

function collectQuickAddCandidates(
  ctrl: GameController,
  tankFish: AquariumFishEntry[],
  limit = 8
): CatchRecord[] {
  const placedUids = new Set(tankFish.map((f) => f.uid));
  const seenUids = new Set<string>();
  const result: CatchRecord[] = [];

  const sources: CatchRecord[] = [
    ...ctrl.state.trophyWall,
    ...ctrl.state.topRecords
  ];

  for (const rec of sources) {
    if (result.length >= limit) break;
    if (placedUids.has(rec.uid) || seenUids.has(rec.uid)) continue;
    if (!FISH_MAP[rec.fishId]) continue;
    seenUids.add(rec.uid);
    result.push(rec);
  }

  return result;
}

export function renderAquariumTabContent(
  ctrl: GameController,
  inspectedUid: string | null
): string {
  const aq = ctrl.state.aquarium;
  const tankFish = aq.tankFish;
  const hourly = ctrl.getAquariumHourlyRevenue();
  const pending = ctrl.getPendingAquariumRevenue();
  const totalEarned = aq.totalRevenueEarned || 0;
  const quickCandidates =
    tankFish.length < AQUARIUM_CAPACITY ? collectQuickAddCandidates(ctrl, tankFish, 8) : [];

  return `
    <div class="aquarium-revenue-card">
      <div style="display:flex;flex-direction:column;gap:5px;min-width:210px;flex:1;">
        <div style="display:flex;align-items:center;gap:7px;font-family:var(--font-display);font-size:15px;font-weight:900;color:var(--brass-bright);">
          ${icon('aquarium', 16)}
          <span>海港活水生态馆</span>
          <span class="stat-chip num-val" style="font-family:var(--font-sans);">馆藏活鱼 ${tankFish.length}/${AQUARIUM_CAPACITY}</span>
        </div>
        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:10px;font-size:12px;color:var(--text-dim);">
          <span>每小时门票分红 <strong style="color:var(--brass-bright);">+${hourly.toLocaleString()}</strong> 渔币</span>
          <span>累计门票营收 <strong style="color:var(--text-main);">${totalEarned.toLocaleString()}</strong> 渔币</span>
        </div>
      </div>

      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <div style="text-align:right;">
          <div style="font-size:10.5px;color:var(--text-muted);">待领门票分红</div>
          <div class="aquarium-revenue-val">+${pending.toLocaleString()}</div>
        </div>
        <button
          class="${pending > 0 ? 'btn-gold' : 'btn-outline btn-muted-cost'} num-val"
          data-action="collect-aquarium"
        >
          ${icon('coin', 13)} 收取门票分红
        </button>
      </div>
    </div>

    <div class="aquarium-theme-chips">
      ${AQUARIUM_THEMES.map(
        (t) => `
          <button
            class="aquarium-theme-chip ${aq.theme === t.id ? 'active' : ''}"
            data-action="set-aquarium-theme"
            data-theme="${t.id}"
            title="${escapeHtml(t.description)}"
          >
            ${icon('sparkle', 12)} ${escapeHtml(t.name)} · ${escapeHtml(t.subtitle)}
          </button>
        `
      ).join('')}
    </div>

    <div class="aquarium-stage-wrap">
      <canvas id="aquarium-canvas" class="aquarium-canvas"></canvas>
      <div class="aquarium-overlay-bar" id="aquarium-overlay-bar">
        ${renderAquariumOverlayText(tankFish, inspectedUid)}
      </div>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
      <div style="display:inline-flex;align-items:center;gap:6px;font-family:var(--font-display);font-size:13.5px;font-weight:800;color:var(--brass-bright);">
        ${icon('fish', 14)} 展缸活鱼名录 (${tankFish.length}/${AQUARIUM_CAPACITY})
      </div>
      <span style="font-size:11px;color:var(--text-muted);">品阶、冠级、异色与编号星鱼均会抬升门票收益</span>
    </div>

    <div class="aquarium-roster-grid">
      ${
        tankFish.length === 0
          ? `
            <div class="aquarium-fish-chip empty" style="grid-column:1 / -1;">
              ${icon('aquarium', 14)} 展缸尚空，起获珍稀大鱼后可在鉴定页放养，或从下方藏品一键入缸。
            </div>
          `
          : tankFish
              .map((f) => {
                const sp = FISH_MAP[f.fishId];
                const fishName = sp ? sp.name : f.fishId;
                const gradeMeta = FISH_GRADES[f.grade];
                const isSelected = inspectedUid === f.uid;
                return `
                  <div class="aquarium-fish-chip ${isSelected ? 'selected' : ''}">
                    <img
                      class="pixel-img"
                      src="${getFishAssetUrl(f.fishId)}"
                      alt="${escapeHtml(fishName)}"
                      loading="lazy"
                    />
                    <div style="min-width:0;flex:1;">
                      <div style="font-size:12.5px;font-weight:800;color:var(--text-main);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        ${escapeHtml(fishName)}
                      </div>
                      <div class="num-val" style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;font-size:11px;color:var(--text-dim);margin-top:2px;">
                        <span style="color:${gradeMeta.color};font-weight:800;">[${f.grade}]</span>
                        <span>${f.weightKg.toFixed(1)}kg</span>
                        <span>${escapeHtml(f.crown)}</span>
                        ${f.isShiny ? `<span style="color:#f5d57a;">异色</span>` : ''}
                        ${f.starSerial ? `<span style="color:#c9a6ff;">${escapeHtml(f.starSerial)}</span>` : ''}
                      </div>
                    </div>
                    <button
                      class="btn-outline"
                      style="padding:4px 8px;font-size:11px;flex-shrink:0;"
                      data-action="remove-aquarium"
                      data-uid="${escapeHtml(f.uid)}"
                    >
                      移出
                    </button>
                  </div>
                `;
              })
              .join('')
      }
    </div>

    ${
      tankFish.length < AQUARIUM_CAPACITY
        ? `
          <div style="margin-top:16px;padding-top:12px;border-top:1px solid rgba(201,164,92,0.22);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
              <div style="display:inline-flex;align-items:center;gap:6px;font-family:var(--font-display);font-size:13.5px;font-weight:800;color:var(--text-main);">
                ${icon('trophy', 14)} 珍藏快选入缸
              </div>
              <span style="font-size:11px;color:var(--text-muted);">从奖杯墙与历史大物中挑选展示（还可放养 ${AQUARIUM_CAPACITY - tankFish.length} 尾）</span>
            </div>
            ${
              quickCandidates.length === 0
                ? `
                  <div class="aquarium-fish-chip empty">
                    暂无可追加的奖杯墙或历史大物记录，出海起获新珍品后再来入缸。
                  </div>
                `
                : `
                  <div class="aquarium-roster-grid">
                    ${quickCandidates
                      .map((rec) => {
                        const sp = FISH_MAP[rec.fishId];
                        const fishName = sp ? sp.name : rec.fishId;
                        const gradeMeta = FISH_GRADES[rec.grade];
                        return `
                          <div class="aquarium-fish-chip">
                            <img
                              class="pixel-img"
                              src="${getFishAssetUrl(rec.fishId)}"
                              alt="${escapeHtml(fishName)}"
                              loading="lazy"
                            />
                            <div style="min-width:0;flex:1;">
                              <div style="font-size:12px;font-weight:800;color:var(--text-main);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                                ${escapeHtml(fishName)}
                              </div>
                              <div class="num-val" style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;font-size:10.5px;color:var(--text-dim);margin-top:2px;">
                                <span style="color:${gradeMeta.color};font-weight:800;">[${rec.grade}]</span>
                                <span>${rec.weightKg.toFixed(1)}kg</span>
                                <span>${escapeHtml(rec.crown)}</span>
                                ${rec.isShiny ? `<span style="color:#f5d57a;">异色</span>` : ''}
                              </div>
                            </div>
                            <button
                              class="btn-outline"
                              style="padding:4px 8px;font-size:11px;flex-shrink:0;"
                              data-action="add-record-aquarium"
                              data-uid="${escapeHtml(rec.uid)}"
                            >
                              入缸展示
                            </button>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>
                `
            }
          </div>
        `
        : ''
    }
  `;
}
