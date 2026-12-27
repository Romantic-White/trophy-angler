import './style.css';
import {
  APP_VERSION,
  AUTHOR_SIGNATURE,
  BAIT_MAP,
  FISH_GRADES,
  FISH_MAP,
  FISHING_STYLE_META,
  PITY_MAX,
  SEA_MAP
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
  renderSeaPickerModal,
  renderStylePickerModal,
  renderTackleModal,
  renderWorkshopModal
} from './ui/modals';
import { preloadAllFishSprites } from './utils/fishArt';
import {
  getFullscreenIconSvg,
  isFullscreenActive,
  isFullscreenSupported,
  onFullscreenChange,
  toggleFullscreen
} from './utils/fullscreen';
import {
  generateLivewellReportDataUrl,
  generateTrophyPosterDataUrl,
  triggerDownloadDataUrl
} from './utils/poster';
import {
  createInitialSave,
  exportSaveCodeAsync,
  exportSaveJson,
  loadLocalSave,
  parseSaveImportAsync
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
let hallTab: 'wall' | 'star' | 'codex' | 'top50' = 'codex';
let workshopTab: 'loadout' | 'chests' | 'supplies' = 'loadout';
let workshopSlot: 'rod' | 'reel' | 'line' | 'charm' = 'rod';

let pendingAppraisal: { record: CatchRecord; bonusChest: ChestTier | null } | null = null;
let appraisalOpenedAt = 0;
let lastCaughtRecord: CatchRecord | null = null;
let appraisalAutoCloseTimer: number | null = null;
let appraisalAutoCloseSec: number | null = null;
let pendingChestResult: { tier: ChestTier; rewards: ChestReward[] } | null = null;
let pendingPoster: { dataUrl: string; filename: string; title: string } | null = null;
let pendingOffline: OfflineSummary | null = null;
let importPreview: SaveState | null = null;
let importError: string | null = null;
let resetConfirming = false;
let cachedSaveCode = '';
let cachedSaveCodeVersion: 1 | 2 = 2;
let saveCodeSeq = 0;
// Default collapsed to keep sky & ocean view wide open!
let sideRailCollapsed = true;

function stopAppraisalAutoClose(): void {
  if (appraisalAutoCloseTimer !== null) {
    window.clearInterval(appraisalAutoCloseTimer);
    appraisalAutoCloseTimer = null;
  }
  appraisalAutoCloseSec = null;
  const el = document.getElementById('appraisal-auto-close');
  if (el) el.remove();
}

function startAppraisalAutoClose(): void {
  stopAppraisalAutoClose();
  if (!ctrl.state.autoFishing) return;
  appraisalAutoCloseSec = 4;
  appraisalAutoCloseTimer = window.setInterval(() => {
    if (activeModal !== 'appraisal' || !pendingAppraisal) {
      stopAppraisalAutoClose();
      return;
    }
    appraisalAutoCloseSec = (appraisalAutoCloseSec ?? 1) - 1;
    if (appraisalAutoCloseSec <= 0) {
      stopAppraisalAutoClose();
      closeModal();
      return;
    }
    const el = document.getElementById('appraisal-auto-close');
    if (el) {
      el.textContent = `挂机中 · ${appraisalAutoCloseSec} 秒后自动收入渔护并收起`;
    }
  }, 1000);
}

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
    // Preserve open modal scroll position & avoid tearing down static modals during background auto-fishing!
    if (activeModal === 'livewell') {
      renderModal(true);
    } else if (activeModal === 'workshop') {
      const coinsSpan = document.getElementById('workshop-coins-val');
      if (coinsSpan) {
        coinsSpan.textContent = `💰 ${ctrl.state.coins.toLocaleString()}`;
      }
    }
  },
  onBuffTick: () => {
    renderSideRail();
  },
  onToast: showToast,
  onCatchAppraisal: (record, bonusChest) => {
    pendingAppraisal = { record, bonusChest };
    lastCaughtRecord = record;
    appraisalOpenedAt = performance.now();
    activeModal = 'appraisal';
    appraisalAutoCloseSec = ctrl.state.autoFishing ? 4 : null;
    renderHud();
    renderModal(false);
    runAppraisalRollAnimation();
    if (ctrl.state.autoFishing) {
      startAppraisalAutoClose();
    }
  },
  onAutoEpicAlert: (fight: ActiveFishFight) => {
    showToast(
      `大鱼上钩提醒：遇到「${fight.species.name}」[${fight.grade}]${
        fight.starFish ? ` ${fight.starFish.serial}` : ''
      }，已暂停自动慢收，请按住收线接管。`,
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
  const currentSea = SEA_MAP[s.currentSea];
  const lwCount = s.livewell.totalCaught;
  const totalChests =
    (s.inventory.chests.silver || 0) +
    (s.inventory.chests.gold || 0) +
    (s.inventory.chests.legendary || 0);

  // 1. Clean Minimal Top HUD: Left = Brand + 1 Sea Picker Pill; Right = 6 Clean Items
  hudTopEl.innerHTML = `
    <div class="hud-left-clean">
      <div class="brand-badge">
        <span class="brand-title">神竿钓王</span>
        <span class="brand-sub">${APP_VERSION} · ${AUTHOR_SIGNATURE}</span>
      </div>
      <button class="sea-picker-btn" data-action="open-modal" data-modal="sea_picker">
        <span>📍 ${currentSea.name}</span>
        <span class="caret">▾</span>
      </button>
    </div>

    <div class="hud-right-clean">
      <div class="stat-pill coins">💰 ${s.coins.toLocaleString()}</div>
      <button class="nav-btn livewell-btn" data-action="open-modal" data-modal="livewell">
        <span class="nav-ico">📦</span><span class="nav-lbl">渔护</span>${
          lwCount > 0 ? `<span class="badge-dot" style="background:#1bc97a;color:#061a10;">${lwCount}</span>` : ''
        }
      </button>
      <button class="nav-btn" data-action="open-modal" data-modal="hall">
        <span class="nav-ico">🏆</span><span class="nav-lbl">图鉴</span>
      </button>
      <button class="nav-btn" data-action="open-modal" data-modal="workshop">
        <span class="nav-ico">⚒</span><span class="nav-lbl">渔具</span>${
          totalChests > 0 ? `<span class="badge-dot">${totalChests}</span>` : ''
        }
      </button>
      <button class="nav-btn icon-only-btn" data-action="toggle-sound" aria-label="${s.soundEnabled ? '静音' : '开启音效'}">${s.soundEnabled ? '🔊' : '🔇'}</button>${
        isFullscreenSupported()
          ? `<button class="nav-btn icon-only-btn fs-toggle-btn ${isFullscreenActive() ? 'is-fs-active' : ''}" data-action="toggle-fullscreen" title="${isFullscreenActive() ? '退出全屏' : '全屏'}" aria-label="${isFullscreenActive() ? '退出全屏' : '全屏'}">${getFullscreenIconSvg(isFullscreenActive())}</button>`
          : ''
      }
      <button class="nav-btn icon-only-btn" data-action="open-modal" data-modal="save" aria-label="存档与设置">💾</button>
    </div>
  `;

  // 2. Left Top Capsule (Collapsed by default so sky & sea stay wide open!)
  renderSideRail();

  // 3. Clean Bottom Action Dock: 3 Large Clear Buttons + 1 Guided Primary Cast/Reel Button + Fury
  const phase = ctrl.phase;
  let mainBtnClass = 'main-action-btn';
  let mainBtnLabel = '🎣 抛竿';
  let guideText = '按住「抛竿」蓄力，松手甩竿入水';

  if (phase === 'charging') {
    mainBtnClass += ' pressed';
    mainBtnLabel = '松手甩竿';
    guideText = '对准水面金圈松手，可触发完美落点加成';
  } else if (phase === 'casting') {
    mainBtnLabel = '抛线入水中…';
    guideText = '鱼线正在飞向钓点…';
  } else if (phase === 'waiting') {
    if (s.currentStyle === 'lure') {
      mainBtnClass += ' lure-twitch';
      mainBtnLabel = `⚡ 抽竿诱鱼 ×${ctrl.lureCombo}`;
      guideText = '有节奏点按「抽竿诱鱼」，吸引大型掠食鱼咬钩';
    } else if (s.currentStyle === 'bottom') {
      mainBtnLabel = '沉底守候中…';
      guideText = '铅坠已沉底，耐心等待深海鱼或宝箱鱼讯';
    } else {
      mainBtnLabel = '等待浮漂下沉…';
      guideText = '盯紧水面浮漂，黑漂闪光时立刻点击提竿';
    }
  } else if (phase === 'biting') {
    mainBtnClass += ' biting';
    mainBtnLabel = '⚡ 提竿刺鱼！';
    guideText = '有鱼咬钩了！趁现在立刻点击提竿！';
  } else if (phase === 'fighting') {
    mainBtnClass += ' fighting';
    mainBtnLabel = '🎣 按住收线';
    guideText = '按住收线、松手泄力，将张力稳在绿区消耗体力';
  }

  const furyVal = ctrl.fight ? Math.floor(ctrl.fight.fury) : 0;
  const furyReady = phase === 'fighting' && furyVal >= 100;
  const activeStyleMeta = FISHING_STYLE_META[s.currentStyle];
  const currentBait = BAIT_MAP[s.currentBait];
  const activeTackleCount =
    (s.activeChum ? 1 : 0) +
    (ctrl.isPotionActive('luck_potion') ? 1 : 0) +
    (ctrl.isPotionActive('speed_potion') ? 1 : 0);

  bottomDockEl.innerHTML = `
    <div class="dock-clean-layout">
      <div class="dock-left-3">
        <button class="dock-big-btn" data-action="open-modal" data-modal="style_picker">
          <span class="big-btn-kicker">钓法</span>
          <span class="big-btn-val">🎣 ${activeStyleMeta.name} ▾</span>
        </button>

        <button class="dock-big-btn" data-action="open-modal" data-modal="tackle">
          <span class="big-btn-kicker">饵料与打窝${activeTackleCount > 0 ? ` · ${activeTackleCount}生效` : ''}</span>
          <span class="big-btn-val">🪱 ${currentBait.name.slice(-4)} ▾</span>
        </button>

        <button class="dock-big-btn auto-btn ${s.autoFishing ? 'auto-on' : ''}" data-action="toggle-auto">
          <span class="big-btn-kicker">${s.autoFishing ? '自动收鱼' : '离线12h'}</span>
          <span class="big-btn-val">${s.autoFishing ? '● 挂机中' : '🌙 挂机'}</span>
        </button>
      </div>

      <div class="dock-right-action">
        <div class="guide-hint">${guideText}</div>
        <div class="action-controls">
          <button id="main-action-btn" class="${mainBtnClass}" data-primary-action="1">${mainBtnLabel}</button>
          <button id="fury-burst-btn" class="fury-circle-btn ${furyReady ? 'ready' : ''} ${phase === 'fighting' ? 'in-fight' : ''}" data-action="fury-burst">
            <span style="font-size:17px;line-height:1;">🔥</span>
            <span id="fury-btn-text">${furyReady ? '爆气' : phase === 'fighting' ? `${furyVal}%` : '爆气'}</span>
          </button>
        </div>
      </div>
    </div>
  `;

  bindMainActionButton();
}

function renderSideRail(): void {
  const s = ctrl.state;
  const rates = ctrl.getLiveGradeRates();
  const buffs = ctrl.getActiveBuffs();
  const hideRailForFight =
    ctrl.phase === 'fighting' && (window.innerWidth <= 720 || window.innerHeight <= 540);
  sideRailEl.style.display = hideRailForFight ? 'none' : 'flex';

  if (sideRailCollapsed) {
    const recentName = lastCaughtRecord
      ? escapeHtml(FISH_MAP[lastCaughtRecord.fishId]?.name ?? lastCaughtRecord.fishId)
      : '';
    const recentHtml = lastCaughtRecord
      ? `<button class="last-catch-pill" data-action="reopen-last-catch" style="border-color:${FISH_GRADES[lastCaughtRecord.grade].color}88;">
          <span class="lc-grade" style="color:${FISH_GRADES[lastCaughtRecord.grade].color};">${lastCaughtRecord.grade}</span>
          <span>最近：${recentName} ${lastCaughtRecord.weightKg}kg</span>
        </button>`
      : '';
    sideRailEl.innerHTML = `
      <div class="collapsed-rail-row">
        <button class="rate-capsule-btn" data-action="toggle-rail">
          <span>📊 掉率与保底 ▾</span>
        </button>
        ${recentHtml}
        ${buffs
          .map(
            (b) =>
              `<span class="mini-buff-badge" style="--accent:${b.accent};">${b.icon} ${b.detail}</span>`
          )
          .join('')}
      </div>
    `;
    return;
  }

  sideRailEl.innerHTML = `
    <div class="rail-card">
      <div class="rail-title">
        <span>📊 实时掉率与三重保底</span>
        <button style="color:#cfd8ea;font-size:11px;font-weight:700;" data-action="toggle-rail">收起 ▴</button>
      </div>
      <div class="rate-row">
        <span class="rate-pill" style="color:${FISH_GRADES.N.color};">N ${rates.N}%</span>
        <span class="rate-pill" style="color:${FISH_GRADES.R.color};">R ${rates.R}%</span>
        <span class="rate-pill" style="color:${FISH_GRADES.SR.color};">SR ${rates.SR}%</span>
        <span class="rate-pill" style="color:${FISH_GRADES.SSR.color};">SSR ${rates.SSR}%</span>
        <span class="rate-pill" style="color:${FISH_GRADES.UR.color};">UR ${rates.UR}%</span>
        <span class="rate-pill" style="color:#ff85c0;">星 ${rates.starFishPct}%</span>
      </div>
      <div class="pity-grid">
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
        <span style="font-size:11px;color:#ffd866;font-weight:800;">稳在绿区控力收线</span>
      </div>
      <div class="bar-label-row">
        <span>🐟 鱼体耐力</span>
        <span id="fh-stamina-txt">${Math.ceil(staminaPct)}%</span>
      </div>
      <div class="stamina-bar"><div id="fh-stamina-fill" class="stamina-fill" style="width:${staminaPct}%;"></div></div>
      <div class="bar-label-row">
        <span>⚡ 鱼线张力</span>
        <span id="fh-tension-txt">${Math.round(f.tension)}%</span>
      </div>
      <div class="tension-track">
        <div class="tension-sweet" style="left:${f.sweetMin}%;width:${f.sweetMax - f.sweetMin}%;"></div>
        <div id="fh-tension-marker" class="tension-marker" style="left:${f.tension}%;"></div>
      </div>
      <div class="bar-label-row">
        <span>🔥 爆气充能（满 100% 按 E / 爆气键）</span>
        <span id="fh-fury-txt">${Math.floor(furyPct)}%</span>
      </div>
      <div class="fury-track"><div id="fh-fury-fill" class="fury-fill" style="width:${furyPct}%;"></div></div>
      <div class="risk-row">
        <span id="fh-escape-txt">松线逃脱：0%</span>
        <span id="fh-break-txt">过载提醒：0%</span>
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
    if (fyTxt) fyTxt.textContent = furyPct >= 100 ? '🔥 已蓄满，可点击爆气！' : `${Math.floor(furyPct)}%`;
    if (escTxt) escTxt.textContent = `松线逃脱：${Math.round(f.escapeProgress)}%`;
    if (brkTxt) brkTxt.textContent = `过载提醒：${Math.round(f.breakProgress)}%`;
  }

  const furyBtn = document.getElementById('fury-burst-btn');
  const furyBtnText = document.getElementById('fury-btn-text');
  if (furyBtn && furyBtnText) {
    const isReady = furyPct >= 100;
    furyBtn.classList.toggle('ready', isReady);
    furyBtnText.textContent = isReady ? '爆气' : `${Math.floor(furyPct)}%`;
  }
}

function renderModal(preserveScroll = true): void {
  if (!activeModal) {
    modalLayerEl.innerHTML = '';
    return;
  }

  // Capture existing scroll positions across all scrollable containers before updating DOM
  const savedScrolls: { top: number; left: number }[] = [];
  if (preserveScroll) {
    modalLayerEl.querySelectorAll<HTMLElement>('.modal-body, .appraisal-panel').forEach((el) => {
      savedScrolls.push({ top: el.scrollTop, left: el.scrollLeft });
    });
  }

  if (activeModal === 'sea_picker') {
    modalLayerEl.innerHTML = renderSeaPickerModal(ctrl);
  } else if (activeModal === 'style_picker') {
    modalLayerEl.innerHTML = renderStylePickerModal(ctrl);
  } else if (activeModal === 'tackle') {
    modalLayerEl.innerHTML = renderTackleModal(ctrl);
  } else if (activeModal === 'livewell') {
    modalLayerEl.innerHTML = renderLivewellModal(ctrl);
  } else if (activeModal === 'hall') {
    modalLayerEl.innerHTML = renderHallModal(ctrl, hallTab);
  } else if (activeModal === 'workshop') {
    modalLayerEl.innerHTML = renderWorkshopModal(ctrl, workshopTab, workshopSlot);
  } else if (activeModal === 'save') {
    modalLayerEl.innerHTML = renderSaveModal(
      ctrl,
      cachedSaveCode,
      cachedSaveCodeVersion,
      importPreview,
      importError,
      resetConfirming
    );
    bindSaveFileInput();
  } else if (activeModal === 'appraisal' && pendingAppraisal) {
    const alreadyMounted = ctrl.state.trophyWall.some(
      (r) => r.uid === pendingAppraisal!.record.uid
    );
    modalLayerEl.innerHTML = renderAppraisalModal(
      pendingAppraisal.record,
      pendingAppraisal.bonusChest,
      alreadyMounted,
      appraisalAutoCloseSec,
      Boolean(pendingAppraisal.record.sold || pendingAppraisal.record.inLivewell)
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

  // Restore scroll positions synchronously so background catches NEVER jump scroll back to top!
  if (preserveScroll && savedScrolls.length > 0) {
    modalLayerEl.querySelectorAll<HTMLElement>('.modal-body, .appraisal-panel').forEach((el, idx) => {
      const pos = savedScrolls[idx];
      if (pos) {
        el.scrollTop = pos.top;
        el.scrollLeft = pos.left;
      }
    });
  }
}

function runAppraisalRollAnimation(): void {
  const nodes = modalLayerEl.querySelectorAll<HTMLElement>('[data-roll-target]');
  const start = performance.now();
  const duration = 620;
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

function refreshSaveExportCode(): void {
  const seq = ++saveCodeSeq;
  cachedSaveCode = '';
  void exportSaveCodeAsync(ctrl.state).then(({ code, version }) => {
    if (seq !== saveCodeSeq || activeModal !== 'save') return;
    cachedSaveCode = code;
    cachedSaveCodeVersion = version;
    const ta = document.getElementById('export-save-code') as HTMLTextAreaElement | null;
    if (ta) {
      ta.value = code;
    }
    const header = ta?.previousElementSibling as HTMLElement | null;
    if (header) {
      const fmtLabel = version === 2 ? 'ANGLER2 压缩存档码' : 'ANGLER1 单行存档码';
      header.textContent = `1. 导出当前进度（${fmtLabel} · 共 ${code.length} 字符 · FNV-1a 校验）`;
    }
  });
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
      void parseSaveImportAsync(text).then((res) => {
        if (activeModal !== 'save') return;
        if (!res.ok || !res.state) {
          importPreview = null;
          importError = res.error || '导入失败。';
        } else {
          importPreview = res.state;
          importError = null;
        }
        renderModal();
      });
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
  stopAppraisalAutoClose();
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
  renderModal(false);
  renderHud();
}

async function openRecordPoster(record: CatchRecord): Promise<void> {
  showToast('正在生成渔获记录图…', 'info');
  const dataUrl = await generateTrophyPosterDataUrl(record);
  pendingPoster = {
    dataUrl,
    filename: `trophy-angler-${record.fishId}-${record.weightKg}kg.png`,
    title: '神竿钓王 · 渔获记录'
  };
  activeModal = 'poster';
  renderModal();
}

async function openLivewellPoster(): Promise<void> {
  showToast('正在生成本轮渔护记录图…', 'info');
  const dataUrl = await generateLivewellReportDataUrl(ctrl.state, ctrl.getLiveGradeRates());
  pendingPoster = {
    dataUrl,
    filename: `trophy-angler-livewell-${Date.now()}.png`,
    title: '神竿钓王 · 渔护记录'
  };
  activeModal = 'poster';
  renderModal();
}

// ===== Delegated Click Handling =====

root.addEventListener('click', (e) => {
  const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action], [data-close-modal]');
  if (!target) return;

  if (target.dataset.closeModal === '1') {
    // NEVER dismiss catch appraisal by frantic clicking on the backdrop while reeling!
    if (activeModal === 'appraisal') return;
    if (e.target === target) {
      closeModal();
    }
    return;
  }

  const action = target.dataset.action;
  if (!action) return;

  // 700ms input grace lockout on newly popped catch appraisal to prevent frantic reel clicks from closing it
  if (
    activeModal === 'appraisal' &&
    performance.now() - appraisalOpenedAt < 700 &&
    (action === 'close-modal' || action === 'appraisal-livewell' || action === 'appraisal-sell')
  ) {
    return;
  }

  switch (action) {
    case 'reopen-last-catch':
      if (lastCaughtRecord) {
        pendingAppraisal = { record: lastCaughtRecord, bonusChest: null };
        appraisalOpenedAt = 0;
        appraisalAutoCloseSec = null;
        activeModal = 'appraisal';
        renderModal(false);
      }
      break;
    case 'close-modal':
      closeModal();
      break;
    case 'open-modal': {
      const m = target.dataset.modal as ActiveModalType;
      activeModal = m;
      importPreview = null;
      importError = null;
      resetConfirming = false;
      if (m === 'save') {
        refreshSaveExportCode();
      }
      renderModal(false);
      break;
    }
    case 'open-livewell-from-offline':
      pendingOffline = null;
      activeModal = 'livewell';
      renderModal();
      break;
    case 'pick-sea':
    case 'switch-sea': {
      const seaId = target.dataset.sea as SeaId;
      const before = ctrl.state.currentSea;
      ctrl.switchSea(seaId);
      if (ctrl.state.currentSea === seaId && activeModal === 'sea_picker') {
        if (before !== seaId || ctrl.state.unlockedSeas.includes(seaId)) {
          closeModal();
        }
      }
      break;
    }
    case 'pick-style':
    case 'set-style':
      ctrl.setStyle(target.dataset.style as FishingStyle);
      if (activeModal === 'style_picker') {
        closeModal();
      }
      break;
    case 'set-bait':
      ctrl.setBait(target.dataset.bait as BaitId);
      if (activeModal === 'tackle') renderModal(true);
      break;
    case 'toggle-auto':
      ctrl.toggleAutoFishing();
      if (activeModal === 'style_picker') renderModal(true);
      break;
    case 'toggle-auto-pause':
      ctrl.toggleAutoPauseOnEpic();
      if (activeModal === 'style_picker') renderModal(true);
      break;
    case 'toggle-sound':
      ctrl.toggleSound();
      break;
    case 'toggle-fullscreen':
      void toggleFullscreen();
      break;
    case 'toggle-rail':
      sideRailCollapsed = !sideRailCollapsed;
      renderSideRail();
      break;
    case 'throw-chum':
      ctrl.throwChum(target.dataset.id as ChumId);
      if (activeModal === 'tackle' || activeModal === 'workshop') renderModal(true);
      break;
    case 'buy-chum':
      ctrl.buyChum(target.dataset.id as ChumId);
      if (activeModal === 'tackle' || activeModal === 'workshop') renderModal(true);
      break;
    case 'buy-bait':
      ctrl.buyBaitPack(target.dataset.id as BaitId);
      if (activeModal === 'tackle' || activeModal === 'workshop') renderModal(true);
      break;
    case 'buy-potion':
      ctrl.buyPotion(target.dataset.id as PotionId);
      if (activeModal === 'tackle' || activeModal === 'workshop') renderModal(true);
      break;
    case 'use-potion':
      ctrl.useOrBuyPotion(target.dataset.id as PotionId);
      if (activeModal === 'tackle' || activeModal === 'workshop') renderModal(true);
      break;
    case 'fury-burst':
      ctrl.triggerFuryBurst();
      break;
    case 'hall-tab':
      hallTab = target.dataset.tab as typeof hallTab;
      renderModal(false);
      break;
    case 'workshop-tab':
      workshopTab = target.dataset.tab as typeof workshopTab;
      renderModal(false);
      break;
    case 'loadout-slot':
      workshopSlot = target.dataset.slot as typeof workshopSlot;
      renderModal(true);
      break;
    case 'equip-gear':
      ctrl.equipGear(target.dataset.slot as 'rod' | 'reel' | 'line' | 'charm', target.dataset.id!);
      if (activeModal === 'workshop') renderModal(true);
      break;
    case 'upgrade-gear':
      ctrl.unlockOrUpgradeGear(target.dataset.slot as 'rod' | 'reel' | 'line' | 'charm', target.dataset.id!);
      if (activeModal === 'workshop') renderModal(true);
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
      stopAppraisalAutoClose();
      if (pendingAppraisal) {
        ctrl.storeCatchToLivewell(pendingAppraisal.record);
        pendingAppraisal = null;
        activeModal = null;
        renderModal(false);
        renderHud();
      }
      break;
    case 'appraisal-sell':
      stopAppraisalAutoClose();
      if (pendingAppraisal) {
        ctrl.sellCatchRecord(pendingAppraisal.record);
        pendingAppraisal = null;
        activeModal = null;
        renderModal(false);
        renderHud();
      }
      break;
    case 'appraisal-mount':
      stopAppraisalAutoClose();
      if (pendingAppraisal) {
        ctrl.mountToTrophyWall(pendingAppraisal.record);
        renderModal(true);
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
        showToast('记录图已开始下载。', 'gold');
      }
      break;
    case 'copy-save-code': {
      void (cachedSaveCode
        ? Promise.resolve({ code: cachedSaveCode, version: cachedSaveCodeVersion })
        : exportSaveCodeAsync(ctrl.state)
      ).then(({ code, version }) => {
        const prefixLabel = version === 2 ? 'ANGLER2:' : 'ANGLER1:';
        navigator.clipboard
          ?.writeText(code)
          .then(() => showToast(`已复制 ${prefixLabel} 存档码（${code.length} 字符）到剪贴板。`, 'gold'))
          .catch(() => {
            const ta = document.getElementById('export-save-code') as HTMLTextAreaElement | null;
            if (ta) {
              ta.value = code;
              ta.select();
            }
            document.execCommand('copy');
            showToast('已复制存档码。', 'gold');
          });
      });
      break;
    }
    case 'download-save-json': {
      const jsonStr = exportSaveJson(ctrl.state);
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      triggerDownloadDataUrl(url, `trophy-angler-save-${Date.now()}.json`);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('已导出 ANGLER 存档 .json 文件。', 'gold');
      break;
    }
    case 'parse-import-code': {
      const ta = document.getElementById('import-save-input') as HTMLTextAreaElement | null;
      const rawVal = ta?.value || '';
      void parseSaveImportAsync(rawVal).then((res) => {
        if (activeModal !== 'save') return;
        if (!res.ok || !res.state) {
          importPreview = null;
          importError = res.error || '解析失败。';
        } else {
          importPreview = res.state;
          importError = null;
        }
        renderModal();
      });
      break;
    }
    case 'confirm-import-save':
      if (importPreview) {
        ctrl.replaceSaveState(importPreview);
        importPreview = null;
        importError = null;
        activeModal = null;
        renderModal();
        showToast('存档导入成功，欢迎回到钓场。', 'gold');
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
      showToast('已重置为初始进度。', 'info');
      break;
  }
});

// ===== Main 60fps Loop & Resize =====

window.addEventListener('resize', () => {
  fishingCanvas.resize();
  renderHud();
});

onFullscreenChange(() => {
  fishingCanvas.resize();
  renderHud();
  if (activeModal === 'save') {
    renderModal(true);
  }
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
