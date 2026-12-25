import './style.css';
import {
  APP_VERSION,
  AUTHOR_SIGNATURE,
  BAITS,
  CHUMS,
  FISH_GRADES,
  FISHING_STYLE_META,
  PITY_MAX,
  POTIONS,
  ROD_MAP,
  SEAS
} from './data/gameData';
import { FishingCanvas } from './engine/FishingCanvas';
import { GameController, OfflineSummary } from './engine/GameController';
import {
  ActiveFishFight,
  BaitId,
  CatchRecord,
  ChestReward,
  ChestTier,
  ChumId,
  FishingStyle,
  PotionId,
  SaveState,
  SeaId
} from './types';
import {
  ActiveModalType,
  escapeHtml,
  renderAppraisalModal,
  renderChestResultModal,
  renderHallModal,
  renderLivewellModal,
  renderOfflineModal,
  renderPosterModal,
  renderSaveModal,
  renderWorkshopModal
} from './ui/modals';
import { preloadAllFishSprites } from './utils/fishArt';
import {
  generateLivewellReportDataUrl,
  generateTrophyPosterDataUrl,
  triggerDownloadDataUrl
} from './utils/poster';
import {
  computeGearPower,
  createInitialSave,
  exportSaveCode,
  exportSaveJson,
  loadLocalSave,
  parseSaveImport
} from './utils/storage';

const root = document.getElementById('app')!;
root.innerHTML = `
  <div class="game-root">
    <canvas id="fishing-canvas" class="stage-canvas"></canvas>
    <div id="hud-top" class="top-hud"></div>
    <div id="side-rail" class="side-rail"></div>
    <div id="fight-hud" class="fight-hud" style="display:none;"></div>
    <div id="bottom-dock" class="bottom-dock"></div>
    <div id="modal-layer"></div>
    <div id="toast-container" class="toast-container"></div>
  </div>
`;

const canvasEl = document.getElementById('fishing-canvas') as HTMLCanvasElement;
const hudTopEl = document.getElementById('hud-top')!;
const sideRailEl = document.getElementById('side-rail')!;
const fightHudEl = document.getElementById('fight-hud')!;
const bottomDockEl = document.getElementById('bottom-dock')!;
const modalLayerEl = document.getElementById('modal-layer')!;
const toastContainerEl = document.getElementById('toast-container')!;

const fishingCanvas = new FishingCanvas(canvasEl);
preloadAllFishSprites();

// UI State
let activeModal: ActiveModalType = null;
let hallTab: 'wall' | 'star' | 'codex' | 'top50' = 'wall';
let workshopTab: 'chests' | 'gear' | 'supplies' = 'chests';

let pendingAppraisal: { record: CatchRecord; bonusChest: ChestTier | null } | null = null;
let pendingChestResult: { tier: ChestTier; rewards: ChestReward[] } | null = null;
let pendingPoster: { dataUrl: string; filename: string; title: string } | null = null;
let pendingOffline: OfflineSummary | null = null;
let importPreview: SaveState | null = null;
let importError: string | null = null;
let resetConfirming = false;
let sideRailCollapsed = false;

function showToast(message: string, tone: 'gold' | 'info' | 'danger' | 'epic' = 'gold'): void {
  const el = document.createElement('div');
  el.className = `toast-item ${tone}`;
  el.textContent = message;
  toastContainerEl.appendChild(el);
  while (toastContainerEl.children.length > 4) {
    toastContainerEl.removeChild(toastContainerEl.firstChild!);
  }
  window.setTimeout(() => {
    el.style.transition = 'opacity 0.25s, transform 0.25s';
    el.style.opacity = '0';
    el.style.transform = 'translateX(14px)';
    window.setTimeout(() => el.remove(), 260);
  }, 3200);
}

const initialSave = loadLocalSave();

const ctrl = new GameController(initialSave, fishingCanvas, {
  onStateChange: () => {
    renderHud();
    // Only refresh modals whose live numbers genuinely change in background (avoid destroying user input or mid-click DOM)
    if (activeModal === 'livewell' || activeModal === 'workshop') {
      renderModal();
    }
  },
  onBuffTick: () => {
    renderSideRail();
  },
  onToast: showToast,
  onCatchAppraisal: (record, bonusChest) => {
    pendingAppraisal = { record, bonusChest };
    activeModal = 'appraisal';
    renderHud();
    renderModal();
    runAppraisalRollAnimation();
  },
  onAutoEpicAlert: (fight: ActiveFishFight) => {
    showToast(
      `🚨 巨物警报！挂机遇到「${fight.species.name}」[${fight.grade}]${
        fight.starFish ? ` ${fight.starFish.serial}` : ''
      }，已暂停自动慢收，请按住收线亲自接管！`,
      'epic'
    );
  },
  onOfflineCatchReport: (summary) => {
    pendingOffline = summary;
    activeModal = 'offline';
    renderHud();
    renderModal();
  }
});

// ===== HUD Rendering =====

function renderHud(): void {
  const s = ctrl.state;
  const power = computeGearPower(s);
  const lwCount = s.livewell.totalCaught;
  const totalChests =
    (s.inventory.chests.silver || 0) +
    (s.inventory.chests.gold || 0) +
    (s.inventory.chests.legendary || 0);

  // 1. Top HUD (Desktop: single row; Mobile <=720px: Row 1 stats+icons within 390px, Row 2 scrollable seas)
  hudTopEl.innerHTML = `
    <div class="hud-bar-main">
      <div class="brand-badge">
        <span class="brand-title">神竿钓王<span class="brand-en"> · TROPHY ANGLER</span></span>
        <span class="brand-sub">${APP_VERSION} · ${AUTHOR_SIGNATURE}</span>
      </div>
      <div class="hud-stats-compact">
        <div class="stat-pill coins">💰 ${s.coins.toLocaleString()}</div>
        <div class="stat-pill power">⚔ ${power}</div>
      </div>
      <div class="hud-nav-icons">
        <button class="nav-btn livewell-btn" data-action="open-modal" data-modal="livewell">
          <span class="nav-ico">📦</span><span class="nav-lbl">渔护</span>${lwCount > 0 ? `<span class="badge-dot" style="background:#1bc97a;color:#061a10;">${lwCount}</span>` : ''}
        </button>
        <button class="nav-btn" data-action="open-modal" data-modal="hall"><span class="nav-ico">🏆</span><span class="nav-lbl">展厅</span></button>
        <button class="nav-btn" data-action="open-modal" data-modal="workshop">
          <span class="nav-ico">⚒</span><span class="nav-lbl">工坊</span>${totalChests > 0 ? `<span class="badge-dot">${totalChests}</span>` : ''}
        </button>
        <button class="nav-btn icon-only-mobile" data-action="toggle-sound">${s.soundEnabled ? '🔊' : '🔇'}</button>
        <button class="nav-btn icon-only-mobile" data-action="open-modal" data-modal="save">💾</button>
      </div>
    </div>
    <div class="sea-tabs">
      ${SEAS.map((sea) => {
        const unlocked = s.unlockedSeas.includes(sea.id);
        const isActive = s.currentSea === sea.id;
        return `
          <button class="sea-btn ${isActive ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-action="switch-sea" data-sea="${sea.id}">
            <span class="sea-name">${unlocked ? '' : '🔒 '}${sea.name}</span>
            <span class="sea-req">${
              unlocked
                ? sea.subtitle.split('·')[0].trim()
                : `战力${sea.unlockPower} 或 💰${sea.unlockCoins}`
            }</span>
          </button>
        `;
      }).join('')}
    </div>
  `;

  // 2. Left Side Rail (Buffs + Live Rates + Triple Pity)
  renderSideRail();

  // 3. Bottom Action Dock
  const phase = ctrl.phase;
  let mainBtnClass = 'main-action-btn';
  let mainBtnLabel = '🎣 按住蓄力 · 松手抛竿';
  if (phase === 'charging') {
    mainBtnClass += ' pressed';
    mainBtnLabel = '⚡ 瞄准金圈 · 松手挥竿！';
  } else if (phase === 'casting') {
    mainBtnLabel = '🌊 鱼线飞驰入水中…';
  } else if (phase === 'waiting') {
    if (s.currentStyle === 'lure') {
      mainBtnClass += ' lure-twitch';
      mainBtnLabel = `⚡ 抽竿收线诱巨物 (×${ctrl.lureCombo})`;
    } else if (s.currentStyle === 'bottom') {
      mainBtnLabel = '📡 沉底探测深海古鱼…';
    } else {
      mainBtnLabel = '👀 紧盯浮漂 · 等待黑漂顿口';
    }
  } else if (phase === 'biting') {
    mainBtnClass += ' biting';
    mainBtnLabel = '⚡ 咬钩了！快点刺鱼！';
  } else if (phase === 'fighting') {
    mainBtnClass += ' fighting';
    mainBtnLabel = '🎣 按住收线 · 松手卸力控绿区';
  }

  const furyVal = ctrl.fight ? Math.floor(ctrl.fight.fury) : 0;
  const furyReady = phase === 'fighting' && furyVal >= 100;
  const currentRod = ROD_MAP[s.gear.equippedRod];

  bottomDockEl.innerHTML = `
    <div class="dock-top-strip">
      <div class="style-group">
        ${(['float', 'lure', 'bottom'] as FishingStyle[])
          .map((st) => {
            const meta = FISHING_STYLE_META[st];
            return `
              <button class="style-pill ${s.currentStyle === st ? 'active' : ''}" data-action="set-style" data-style="${st}">
                <span>${meta.name}</span>
                <span class="style-tag">${meta.badge}</span>
              </button>
            `;
          })
          .join('')}
        <button class="style-pill ${s.autoFishing ? 'auto-on' : ''}" data-action="toggle-auto">
          <span>${s.autoFishing ? '● 悠闲守竿中' : '🌙 悠闲守竿'}</span>
        </button>
        ${
          s.autoFishing
            ? `<button class="style-pill" style="font-size:11px;" data-action="toggle-auto-pause">
                 ${s.autoPauseOnEpic ? '🔔 遇史诗+提醒接管' : '⚙ 全自动慢收'}
               </button>`
            : ''
        }
      </div>

      <div class="consumable-strip">
        ${BAITS.map((b) => {
          const cnt = s.inventory.baits[b.id] || 0;
          const active = s.currentBait === b.id;
          return `
            <button class="mini-chip-btn ${active ? 'active' : ''}" data-action="set-bait" data-bait="${b.id}">
              🪝 ${b.name} <span style="color:${b.accentColor};">${b.infinite ? '∞' : `×${cnt}`}</span>
            </button>
          `;
        }).join('')}
        ${CHUMS.map((c) => {
          const cnt = s.inventory.chums[c.id] || 0;
          return `
            <button class="mini-chip-btn chum-btn" data-action="throw-chum" data-id="${c.id}">
              🫧 ${c.name.slice(0, 4)} ${cnt > 0 ? `×${cnt}` : `💰${c.cost}`}
            </button>
          `;
        }).join('')}
        ${POTIONS.map((p) => {
          const cnt = s.inventory.potions[p.id] || 0;
          const rem = ctrl.getPotionRemainingSec(p.id);
          return `
            <button class="mini-chip-btn potion-btn" data-action="use-potion" data-id="${p.id}">
              🧪 ${p.id === 'luck_potion' ? '幸运药' : '极速药'} ${
                rem > 0 ? `<span style="color:#6effb0;">${Math.ceil(rem / 60)}m</span>` : cnt > 0 ? `×${cnt}` : `💰${p.cost}`
              }
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div class="dock-action-row">
      <div class="dock-footer-note">
        <span>持竿：<b style="color:#f5d26b;">${currentRod.name} Lv.${s.gear.rods[s.gear.equippedRod]}</b></span>
        <span>${FISHING_STYLE_META[s.currentStyle].shortDesc}</span>
      </div>
      <div class="action-controls">
        <button id="main-action-btn" class="${mainBtnClass}" data-primary-action="1">${mainBtnLabel}</button>
        <button id="fury-burst-btn" class="fury-circle-btn ${furyReady ? 'ready' : ''}" data-action="fury-burst">
          <span style="font-size:18px;line-height:1;">🔥</span>
          <span id="fury-btn-text">${furyReady ? '爆气狂拉' : `${furyVal}%`}</span>
        </button>
      </div>
    </div>
  `;

  bindMainActionButton();
}

function renderSideRail(): void {
  const s = ctrl.state;
  const rates = ctrl.getLiveGradeRates();
  const buffs = ctrl.getActiveBuffs();
  const hideRailForFight = ctrl.phase === 'fighting' && window.innerWidth <= 720;
  sideRailEl.style.display = hideRailForFight ? 'none' : 'flex';

  sideRailEl.innerHTML = `
    ${
      buffs.length > 0
        ? `<div class="rail-card">
             <div class="rail-title"><span>✨ 生效中 Buff 叠加</span><span>×${buffs.length}</span></div>
             <div class="buff-list">
               ${buffs
                 .map(
                   (b) =>
                     `<span class="buff-chip" style="--accent:${b.accent};">${b.icon} ${escapeHtml(b.label)} <span class="buff-time">${b.detail}</span></span>`
                 )
                 .join('')}
             </div>
           </div>`
        : ''
    }
    <div class="rail-card">
      <div class="rail-title">
        <span>📊 实时掉率 & 三重保底</span>
        <button style="color:#9db0cc;font-size:11px;" data-action="toggle-rail">${sideRailCollapsed ? '展开 ▾' : '收起 ▴'}</button>
      </div>
      <div class="rate-row">
        <span class="rate-pill" style="color:${FISH_GRADES.N.color};">N ${rates.N}%</span>
        <span class="rate-pill" style="color:${FISH_GRADES.R.color};">R ${rates.R}%</span>
        <span class="rate-pill" style="color:${FISH_GRADES.SR.color};">SR ${rates.SR}%</span>
        <span class="rate-pill" style="color:${FISH_GRADES.SSR.color};">SSR ${rates.SSR}%</span>
        <span class="rate-pill" style="color:${FISH_GRADES.UR.color};">UR ${rates.UR}%</span>
        <span class="rate-pill" style="color:#ff85c0;">星 ${rates.starFishPct}%</span>
      </div>
      ${
        sideRailCollapsed
          ? ''
          : `<div class="pity-grid">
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
             </div>`
      }
    </div>
  `;
}

function updateFightHudFrame(): void {
  if (ctrl.phase !== 'fighting' || !ctrl.fight) {
    if (fightHudEl.style.display !== 'none') {
      fightHudEl.style.display = 'none';
    }
    return;
  }

  const f = ctrl.fight;
  const gm = FISH_GRADES[f.grade];
  const staminaPct = Math.max(0, Math.min(100, (f.stamina / Math.max(1, f.maxStamina)) * 100));
  const furyPct = Math.max(0, Math.min(100, f.fury));

  if (fightHudEl.style.display === 'none') {
    fightHudEl.style.display = 'block';
    fightHudEl.innerHTML = `
      <div class="fight-header">
        <div class="fight-fish-name">
          <span class="grade-tag" style="background:${gm.color};">${gm.label}</span>
          <span style="color:#fff8e6;">${escapeHtml(f.species.name)}</span>
          ${f.isShiny ? '<span style="color:#7ef9ff;font-size:12px;">✨异色</span>' : ''}
          ${f.starFish ? `<span style="color:#ff7ab8;font-size:12px;">${f.starFish.serial}</span>` : ''}
        </div>
        <span style="font-size:12px;color:#ffd866;font-weight:800;">👑 疑似巨物 · 控线入绿区</span>
      </div>
      <div class="bar-label-row">
        <span>🐟 鱼体耐力</span>
        <span id="fh-stamina-txt">${Math.ceil(staminaPct)}%</span>
      </div>
      <div class="stamina-bar"><div id="fh-stamina-fill" class="stamina-fill" style="width:${staminaPct}%;"></div></div>
      <div class="bar-label-row">
        <span>⚡ 鱼线张力（绿区极速削耐力 + 充爆气）</span>
        <span id="fh-tension-txt">${Math.round(f.tension)}%</span>
      </div>
      <div class="tension-track">
        <div class="tension-sweet" style="left:${f.sweetMin}%;width:${f.sweetMax - f.sweetMin}%;"></div>
        <div id="fh-tension-marker" class="tension-marker" style="left:${f.tension}%;"></div>
      </div>
      <div class="bar-label-row">
        <span>🔥 爆气狂拉充能（满 100% 按 E / 爆气键）</span>
        <span id="fh-fury-txt">${Math.floor(furyPct)}%</span>
      </div>
      <div class="fury-track"><div id="fh-fury-fill" class="fury-fill" style="width:${furyPct}%;"></div></div>
      <div class="risk-row">
        <span id="fh-escape-txt">脱钩风险：0%</span>
        <span id="fh-break-txt">爆线风险：0%</span>
      </div>
    `;
  } else {
    const stFill = document.getElementById('fh-stamina-fill');
    const stTxt = document.getElementById('fh-stamina-txt');
    const tnMark = document.getElementById('fh-tension-marker');
    const tnTxt = document.getElementById('fh-tension-txt');
    const fyFill = document.getElementById('fh-fury-fill');
    const fyTxt = document.getElementById('fh-fury-txt');
    const escTxt = document.getElementById('fh-escape-txt');
    const brkTxt = document.getElementById('fh-break-txt');

    if (stFill) stFill.style.width = `${staminaPct.toFixed(1)}%`;
    if (stTxt) stTxt.textContent = `${Math.ceil(staminaPct)}%`;
    if (tnMark) tnMark.style.left = `${f.tension.toFixed(1)}%`;
    if (tnTxt) tnTxt.textContent = `${Math.round(f.tension)}%`;
    if (fyFill) fyFill.style.width = `${furyPct.toFixed(1)}%`;
    if (fyTxt) fyTxt.textContent = furyPct >= 100 ? '🔥 已就绪！快按爆气！' : `${Math.floor(furyPct)}%`;
    if (escTxt) escTxt.textContent = `脱钩风险：${Math.round(f.escapeProgress)}%`;
    if (brkTxt) brkTxt.textContent = `爆线风险：${Math.round(f.breakProgress)}%`;
  }

  // Also keep the circular Fury button live
  const furyBtn = document.getElementById('fury-burst-btn');
  const furyBtnText = document.getElementById('fury-btn-text');
  if (furyBtn && furyBtnText) {
    const isReady = furyPct >= 100;
    furyBtn.classList.toggle('ready', isReady);
    furyBtnText.textContent = isReady ? '爆气狂拉' : `${Math.floor(furyPct)}%`;
  }
}

function renderModal(): void {
  if (!activeModal) {
    modalLayerEl.innerHTML = '';
    return;
  }

  if (activeModal === 'livewell') {
    modalLayerEl.innerHTML = renderLivewellModal(ctrl);
  } else if (activeModal === 'hall') {
    modalLayerEl.innerHTML = renderHallModal(ctrl, hallTab);
  } else if (activeModal === 'workshop') {
    modalLayerEl.innerHTML = renderWorkshopModal(ctrl, workshopTab);
  } else if (activeModal === 'save') {
    modalLayerEl.innerHTML = renderSaveModal(ctrl, importPreview, importError, resetConfirming);
    bindSaveFileInput();
  } else if (activeModal === 'appraisal' && pendingAppraisal) {
    const alreadyMounted = ctrl.state.trophyWall.some(
      (r) => r.uid === pendingAppraisal!.record.uid
    );
    modalLayerEl.innerHTML = renderAppraisalModal(
      pendingAppraisal.record,
      pendingAppraisal.bonusChest,
      alreadyMounted
    );
  } else if (activeModal === 'chest_result' && pendingChestResult) {
    modalLayerEl.innerHTML = renderChestResultModal(
      pendingChestResult.tier,
      pendingChestResult.rewards
    );
  } else if (activeModal === 'poster' && pendingPoster) {
    modalLayerEl.innerHTML = renderPosterModal(
      pendingPoster.dataUrl,
      pendingPoster.filename,
      pendingPoster.title
    );
  } else if (activeModal === 'offline' && pendingOffline) {
    modalLayerEl.innerHTML = renderOfflineModal(pendingOffline);
  }
}

function runAppraisalRollAnimation(): void {
  const nodes = modalLayerEl.querySelectorAll<HTMLElement>('[data-roll-target]');
  const start = performance.now();
  const duration = 680;
  function step(now: number): void {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    nodes.forEach((node) => {
      const target = Number(node.dataset.rollTarget || '0');
      const suffix = node.dataset.rollSuffix || '';
      node.textContent = `${(target * eased).toFixed(1)}${suffix}`;
    });
    if (t < 1 && activeModal === 'appraisal') {
      requestAnimationFrame(step);
    }
  }
  requestAnimationFrame(step);
}

function bindSaveFileInput(): void {
  const input = document.getElementById('import-json-file') as HTMLInputElement | null;
  if (!input) return;
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = parseSaveImport(text);
      if (!res.ok || !res.state) {
        importPreview = null;
        importError = res.error || '导入失败。';
      } else {
        importPreview = res.state;
        importError = null;
      }
      renderModal();
    };
    reader.readAsText(file);
  };
}

function bindMainActionButton(): void {
  const btn = document.getElementById('main-action-btn');
  if (!btn) return;
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    ctrl.handleActionDown();
  });
}

// ===== Global Pointer & Keyboard Input =====

canvasEl.addEventListener('pointerdown', (e) => {
  if (activeModal) return;
  e.preventDefault();
  ctrl.handleActionDown();
});

window.addEventListener('pointerup', () => {
  ctrl.handleActionUp();
});

window.addEventListener('pointercancel', () => {
  ctrl.handleActionUp();
});

window.addEventListener('keydown', (e) => {
  if (activeModal) {
    if (e.key === 'Escape' && activeModal !== 'appraisal') {
      closeModal();
    }
    return;
  }
  if (e.code === 'Space' && !e.repeat) {
    e.preventDefault();
    ctrl.handleActionDown();
  } else if ((e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) {
    e.preventDefault();
    ctrl.triggerFuryBurst();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    ctrl.handleActionUp();
  }
});

function closeModal(): void {
  // If user closes appraisal without selling/mounting, safely store to livewell so nothing is lost!
  if (activeModal === 'appraisal' && pendingAppraisal) {
    if (!pendingAppraisal.record.sold && !pendingAppraisal.record.inLivewell) {
      ctrl.storeCatchToLivewell(pendingAppraisal.record);
    }
    pendingAppraisal = null;
  }
  activeModal = null;
  importPreview = null;
  importError = null;
  resetConfirming = false;
  renderModal();
  renderHud();
}

async function openRecordPoster(record: CatchRecord): Promise<void> {
  showToast('正在渲染 1200×720 黑金像素巨物鉴证海报…', 'info');
  const dataUrl = await generateTrophyPosterDataUrl(record);
  pendingPoster = {
    dataUrl,
    filename: `trophy-angler-${record.fishId}-${record.weightKg}kg.png`,
    title: '1200×720 巨物鉴证炫耀海报 PNG'
  };
  activeModal = 'poster';
  renderModal();
}

async function openLivewellPoster(): Promise<void> {
  showToast('正在生成本轮爆护长战报 PNG…', 'info');
  const dataUrl = await generateLivewellReportDataUrl(ctrl.state, ctrl.getLiveGradeRates());
  pendingPoster = {
    dataUrl,
    filename: `trophy-angler-livewell-${Date.now()}.png`,
    title: '本轮爆护战报长图 PNG'
  };
  activeModal = 'poster';
  renderModal();
}

// ===== Delegated Click Handling =====

root.addEventListener('click', (e) => {
  const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action], [data-close-modal]');
  if (!target) return;

  if (target.dataset.closeModal === '1') {
    if (e.target === target) {
      closeModal();
    }
    return;
  }

  const action = target.dataset.action;
  if (!action) return;

  switch (action) {
    case 'close-modal':
      closeModal();
      break;
    case 'open-modal': {
      const m = target.dataset.modal as ActiveModalType;
      activeModal = m;
      importPreview = null;
      importError = null;
      resetConfirming = false;
      renderModal();
      break;
    }
    case 'open-livewell-from-offline':
      pendingOffline = null;
      activeModal = 'livewell';
      renderModal();
      break;
    case 'switch-sea':
      ctrl.switchSea(target.dataset.sea as SeaId);
      break;
    case 'set-style':
      ctrl.setStyle(target.dataset.style as FishingStyle);
      break;
    case 'set-bait':
      ctrl.setBait(target.dataset.bait as BaitId);
      break;
    case 'toggle-auto':
      ctrl.toggleAutoFishing();
      break;
    case 'toggle-auto-pause':
      ctrl.toggleAutoPauseOnEpic();
      break;
    case 'toggle-sound':
      ctrl.toggleSound();
      break;
    case 'toggle-rail':
      sideRailCollapsed = !sideRailCollapsed;
      renderHud();
      break;
    case 'throw-chum':
      ctrl.throwChum(target.dataset.id as ChumId);
      break;
    case 'buy-chum':
      ctrl.buyChum(target.dataset.id as ChumId);
      break;
    case 'buy-bait':
      ctrl.buyBaitPack(target.dataset.id as BaitId);
      break;
    case 'buy-potion':
      ctrl.buyPotion(target.dataset.id as PotionId);
      break;
    case 'use-potion':
      ctrl.useOrBuyPotion(target.dataset.id as PotionId);
      break;
    case 'fury-burst':
      ctrl.triggerFuryBurst();
      break;
    case 'hall-tab':
      hallTab = target.dataset.tab as typeof hallTab;
      renderModal();
      break;
    case 'workshop-tab':
      workshopTab = target.dataset.tab as typeof workshopTab;
      renderModal();
      break;
    case 'equip-gear':
      ctrl.equipGear(target.dataset.slot as 'rod' | 'reel' | 'line', target.dataset.id!);
      break;
    case 'upgrade-gear':
      ctrl.unlockOrUpgradeGear(target.dataset.slot as 'rod' | 'reel' | 'line', target.dataset.id!);
      break;
    case 'open-chest': {
      const tier = target.dataset.tier as ChestTier;
      const cnt = Number(target.dataset.count) === 5 ? 5 : 1;
      const rewards = ctrl.openChests(tier, cnt, true);
      if (rewards) {
        pendingChestResult = { tier, rewards };
        activeModal = 'chest_result';
        renderModal();
      }
      break;
    }
    case 'settle-livewell':
      ctrl.settleLivewell();
      renderModal();
      break;
    case 'export-livewell-poster':
      void openLivewellPoster();
      break;
    case 'appraisal-livewell':
      if (pendingAppraisal) {
        ctrl.storeCatchToLivewell(pendingAppraisal.record);
        pendingAppraisal = null;
        activeModal = null;
        renderModal();
        renderHud();
      }
      break;
    case 'appraisal-sell':
      if (pendingAppraisal) {
        ctrl.sellCatchRecord(pendingAppraisal.record);
        pendingAppraisal = null;
        activeModal = null;
        renderModal();
        renderHud();
      }
      break;
    case 'appraisal-mount':
      if (pendingAppraisal) {
        ctrl.mountToTrophyWall(pendingAppraisal.record);
        renderModal();
      }
      break;
    case 'appraisal-poster':
      if (pendingAppraisal) {
        const rec = pendingAppraisal.record;
        if (!rec.sold && !rec.inLivewell) {
          ctrl.storeCatchToLivewell(rec);
        }
        pendingAppraisal = null;
        void openRecordPoster(rec);
      }
      break;
    case 'poster-record': {
      const uid = target.dataset.uid!;
      const rec =
        ctrl.state.trophyWall.find((r) => r.uid === uid) ||
        ctrl.state.topRecords.find((r) => r.uid === uid);
      if (rec) void openRecordPoster(rec);
      break;
    }
    case 'remove-wall':
      ctrl.removeFromTrophyWall(target.dataset.uid!);
      renderModal();
      break;
    case 'download-poster':
      if (pendingPoster) {
        triggerDownloadDataUrl(pendingPoster.dataUrl, target.dataset.filename || 'trophy-angler.png');
        showToast('高清 PNG 海报已触发下载！', 'gold');
      }
      break;
    case 'copy-save-code': {
      const code = exportSaveCode(ctrl.state);
      navigator.clipboard
        ?.writeText(code)
        .then(() => showToast('已复制 ANGLER1: 存档码到剪贴板！', 'gold'))
        .catch(() => {
          const ta = document.getElementById('export-save-code') as HTMLTextAreaElement | null;
          ta?.select();
          document.execCommand('copy');
          showToast('已复制存档码！', 'gold');
        });
      break;
    }
    case 'download-save-json': {
      const jsonStr = exportSaveJson(ctrl.state);
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      triggerDownloadDataUrl(url, `trophy-angler-save-${Date.now()}.json`);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('已导出 ANGLER1 校验存档 .json 文件！', 'gold');
      break;
    }
    case 'parse-import-code': {
      const ta = document.getElementById('import-save-input') as HTMLTextAreaElement | null;
      const res = parseSaveImport(ta?.value || '');
      if (!res.ok || !res.state) {
        importPreview = null;
        importError = res.error || '解析失败。';
      } else {
        importPreview = res.state;
        importError = null;
      }
      renderModal();
      break;
    }
    case 'confirm-import-save':
      if (importPreview) {
        ctrl.replaceSaveState(importPreview);
        importPreview = null;
        importError = null;
        activeModal = null;
        renderModal();
        showToast('存档导入成功！欢迎回归神竿钓王！', 'epic');
      }
      break;
    case 'ask-reset':
      resetConfirming = true;
      renderModal();
      break;
    case 'cancel-reset':
      resetConfirming = false;
      renderModal();
      break;
    case 'confirm-reset':
      ctrl.replaceSaveState(createInitialSave());
      resetConfirming = false;
      activeModal = null;
      renderModal();
      showToast('已重置为初始新档。', 'info');
      break;
  }
});

// ===== Main 60fps Loop & Resize =====

window.addEventListener('resize', () => {
  fishingCanvas.resize();
  renderHud();
});

renderHud();
ctrl.runStartupChecks();

let lastTime = performance.now();
function loop(now: number): void {
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  ctrl.update(dt);
  updateFightHudFrame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
