import './style.css';
import {
  BAIT_MAP,
  DRIFT_BOTTLE_MAP,
  FISH_GRADES,
  FISH_MAP,
  FISHING_STYLE_META,
  PITY_MAX,
  SEA_BOSS_MAP,
  SEA_MAP,
  STANCE_META,
  TIDE_PHASE_META,
  TIME_OF_DAY_META,
  TOURNAMENT_MAP
} from './data/gameData';
import { AquariumCanvas } from './engine/AquariumCanvas';
import { FishingCanvas } from './engine/FishingCanvas';
import { GameController, OfflineSummary } from './engine/GameController';
import {
  ActiveFishFight,
  ActiveTournamentState,
  AquariumFishEntry,
  AquariumThemeId,
  BaitId,
  BoatUpgradeId,
  CatchRecord,
  ChestReward,
  ChestTier,
  ChumId,
  DriftBottleEntry,
  FishingStyle,
  MasteryPerkId,
  PotionId,
  SaveState,
  SeaId,
  TimeOfDay,
  TournamentConfig
} from './types';
import { soundEngine } from './utils/audio';
import {
  CareerSubTab,
  HarborTab,
  renderBottleReadModal,
  renderHarborModal,
  renderIntroModal,
  renderTournamentResultModal
} from './ui/harborModals';
import { IconName, icon } from './ui/icons';
import {
  ActiveModalType,
  HallTab,
  WorkshopTab,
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

const TIME_OF_DAY_ICON: Record<TimeOfDay, IconName> = {
  dawn: 'sunrise',
  day: 'sun',
  dusk: 'sunset',
  night: 'moon'
};

const STYLE_ICON: Record<FishingStyle, IconName> = {
  float: 'float',
  lure: 'rod',
  bottom: 'anchor'
};

const ALL_POTION_IDS: PotionId[] = [
  'luck_potion',
  'speed_potion',
  'giant_brew',
  'calm_tonic',
  'market_pass'
];

const root = document.getElementById('app')!;
root.innerHTML = `
  <div class="game-root">
    <canvas id="fishing-canvas" class="stage-canvas"></canvas>
    <div id="hud-top" class="top-hud"></div>
    <div id="side-rail" class="side-rail"></div>
    <div id="fight-hud" class="fight-hud" style="display:none;"></div>
    <div id="bottom-dock" class="bottom-dock"></div>
    <button id="scenic-exit-btn" class="scenic-exit-btn" data-action="toggle-scenic" style="display:none;">${icon('eyeOff', 14)} <span>退出观海 [H]</span></button>
    <div id="modal-layer"></div>
    <div id="toast-container" class="toast-container"></div>
  </div>
`;

const canvasEl = document.getElementById('fishing-canvas') as HTMLCanvasElement;
const hudTopEl = document.getElementById('hud-top')!;
const sideRailEl = document.getElementById('side-rail')!;
const fightHudEl = document.getElementById('fight-hud')!;
const bottomDockEl = document.getElementById('bottom-dock')!;
const scenicExitBtnEl = document.getElementById('scenic-exit-btn') as HTMLButtonElement;
const modalLayerEl = document.getElementById('modal-layer')!;
const toastContainerEl = document.getElementById('toast-container')!;

const fishingCanvas = new FishingCanvas(canvasEl);
const initialSave = loadLocalSave();
preloadAllFishSprites(initialSave.currentSea);

// ===== UI State =====
let activeModal: ActiveModalType = null;
let hallTab: HallTab = 'codex';
let codexSeaFilter: SeaId | 'all' = 'all';
let codexSearch = '';
let isCodexComposing = false;

let workshopTab: WorkshopTab = 'loadout';
let workshopSlot: 'rod' | 'reel' | 'line' | 'charm' = 'rod';

let harborTab: HarborTab = 'contracts';
let careerSubTab: CareerSubTab = 'mastery';
let galleySeaFilter: SeaId | 'all' = 'all';

let aquariumCanvas: AquariumCanvas | null = null;
let aquariumCanvasEl: HTMLCanvasElement | null = null;
let aquariumPointerHandler: ((ev: PointerEvent) => void) | null = null;
let inspectedAquariumUid: string | null = null;

let scenicMode = false;

let pendingAppraisal: { record: CatchRecord; bonusChest: ChestTier | null } | null = null;
let appraisalOpenedAt = 0;
let lastCaughtRecord: CatchRecord | null = null;
let appraisalAutoCloseTimer: number | null = null;
let appraisalAutoCloseSec: number | null = null;

let pendingChestResult: { tier: ChestTier; rewards: ChestReward[] } | null = null;
let pendingPoster: { dataUrl: string; filename: string; title: string } | null = null;
let pendingOffline: OfflineSummary | null = null;
let pendingBottle: { entry: DriftBottleEntry; rewardCoins: number; isNew: boolean } | null = null;
let bottleReturnToHarbor = false;

interface TournamentResultPayload {
  config: TournamentConfig;
  result: ActiveTournamentState;
  prizeCoins: number;
}
let pendingTournamentResult: TournamentResultPayload | null = null;
let queuedTournamentResult: TournamentResultPayload | null = null;

let importPreview: SaveState | null = null;
let importError: string | null = null;
let resetConfirming = false;
let cachedSaveCode = '';
let cachedSaveCodeVersion: 1 | 2 = 2;
let saveCodeSeq = 0;

// Default collapsed to keep sky & ocean view wide open
let sideRailCollapsed = true;
let renderedFightRef: ActiveFishFight | null = null;

function syncBodySettings(): void {
  document.body.classList.toggle('reduce-flash', Boolean(ctrl.state.settings.reduceFlash));
}

function setScenicMode(next: boolean): void {
  scenicMode = next;
  document.body.classList.toggle('scenic-mode', scenicMode);
  scenicExitBtnEl.style.display = scenicMode ? 'inline-flex' : 'none';
}

function destroyAquariumCanvas(): void {
  if (aquariumCanvasEl && aquariumPointerHandler) {
    aquariumCanvasEl.removeEventListener('pointerdown', aquariumPointerHandler);
  }
  aquariumCanvasEl = null;
  aquariumPointerHandler = null;
  if (aquariumCanvas) {
    aquariumCanvas.destroy();
    aquariumCanvas = null;
  }
}

function updateAquariumOverlayBar(entry: AquariumFishEntry): void {
  const bar = document.getElementById('aquarium-overlay-bar');
  if (!bar) return;
  const sp = FISH_MAP[entry.fishId];
  const sea = SEA_MAP[entry.seaId];
  const gm = FISH_GRADES[entry.grade];
  const name = sp ? sp.name : entry.fishId;
  const details: string[] = [`${entry.weightKg}kg`, `${entry.lengthCm}cm`, `${entry.crown}冠`];
  if (entry.isShiny) details.push('异色');
  if (entry.starSerial) details.push(`星鱼 ${entry.starSerial}`);
  bar.innerHTML = `
    <span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">
      <span class="grade-tag" style="background:${gm.color};">${gm.label}</span>
      <strong>${escapeHtml(name)}</strong>
      <span style="color:var(--text-dim);">${escapeHtml(sea?.name || '')} · ${escapeHtml(details.join(' · '))}</span>
    </span>
    <span style="color:var(--brass-bright);font-size:11px;">点击空白水域投喂金饵</span>
  `;
}

function mountAquariumCanvasIfOpen(): void {
  if (activeModal !== 'hall' || hallTab !== 'aquarium') {
    destroyAquariumCanvas();
    return;
  }
  destroyAquariumCanvas();
  const el = document.getElementById('aquarium-canvas') as HTMLCanvasElement | null;
  if (!el) return;
  aquariumCanvas = new AquariumCanvas(el, (entry) => {
    inspectedAquariumUid = entry.uid;
    updateAquariumOverlayBar(entry);
  });
  aquariumCanvas.setData(ctrl.state.aquarium.theme, ctrl.state.aquarium.tankFish);
  aquariumCanvas.start();
  aquariumCanvasEl = el;
  aquariumPointerHandler = (ev: PointerEvent) => {
    if (!aquariumCanvas) return;
    const res = aquariumCanvas.dropFoodAt(ev.clientX, ev.clientY);
    if (!res.inspectedFish) {
      soundEngine.playFeedSplash();
    }
  };
  el.addEventListener('pointerdown', aquariumPointerHandler);
  if (inspectedAquariumUid) {
    const current = ctrl.state.aquarium.tankFish.find((f) => f.uid === inspectedAquariumUid);
    if (current) {
      updateAquariumOverlayBar(current);
    } else {
      inspectedAquariumUid = null;
    }
  }
}

function isTextInputElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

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
      el.textContent = `守竿挂机中 · ${appraisalAutoCloseSec} 秒后自动收入渔护并收起`;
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
    el.style.transform = 'translateY(-8px)';
    window.setTimeout(() => el.remove(), 260);
  }, 3200);
}

const ctrl = new GameController(initialSave, fishingCanvas, {
  onStateChange: () => {
    if (ctrl.lastCaughtRecord) {
      lastCaughtRecord = ctrl.lastCaughtRecord;
    }
    syncBodySettings();
    renderHud();
    // Preserve scroll and avoid disrupting modals with text inputs during background auto-fishing
    if (activeModal === 'livewell' || activeModal === 'harbor') {
      renderModal(true);
    } else if (activeModal === 'workshop') {
      const coinsEl = document.getElementById('workshop-coins-val');
      if (coinsEl) {
        const formatted = ctrl.state.coins.toLocaleString();
        if (coinsEl.querySelector('svg')) {
          coinsEl.innerHTML = `${icon('coin', 14)} <span>${formatted}</span>`;
        } else {
          coinsEl.textContent = formatted;
        }
      }
      const essenceEl = document.getElementById('workshop-essence-val');
      if (essenceEl) {
        const formattedEss = (ctrl.state.essence || 0).toLocaleString();
        if (essenceEl.querySelector('svg')) {
          essenceEl.innerHTML = `${icon('sparkle', 14)} <span>${formattedEss}</span>`;
        } else {
          essenceEl.textContent = formattedEss;
        }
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
    renderModal(false);
  },
  onBottleFound: (entry, rewardCoins, isNew) => {
    bottleReturnToHarbor = false;
    pendingBottle = { entry, rewardCoins, isNew };
    activeModal = 'bottle_read';
    renderHud();
    renderModal(false);
  },
  onTournamentFinished: (config, result, prizeCoins) => {
    const payload: TournamentResultPayload = { config, result, prizeCoins };
    if (activeModal === 'appraisal') {
      queuedTournamentResult = payload;
      return;
    }
    pendingTournamentResult = payload;
    activeModal = 'tournament_result';
    renderHud();
    renderModal(false);
  }
});

// ===== HUD Rendering =====

function renderHud(): void {
  const s = ctrl.state;
  const currentSea = SEA_MAP[s.currentSea];
  const lwCount = s.livewell.totalCaught;
  const unclaimedHarbor = ctrl.getUnclaimedHarborCount();
  const totalChests =
    (s.inventory.chests.silver || 0) +
    (s.inventory.chests.gold || 0) +
    (s.inventory.chests.legendary || 0);
  const timeMeta = TIME_OF_DAY_META[s.timeOfDay];
  const tideMeta = TIDE_PHASE_META[s.tidePhase];
  const fsActive = isFullscreenActive();
  const wornTitle = ctrl.getEquippedTitleLabel();

  // 1. Top Vessel Chrome HUD (Grouped: Sea/Time | Assets | Core | System)
  hudTopEl.innerHTML = `
    <div class="hud-left-clean">
      <button class="sea-picker-btn" data-action="open-modal" data-modal="sea_picker">
        ${icon('map', 15)}
        <span>${escapeHtml(currentSea.name)}</span>
        <span class="caret">${icon('chevronDown', 13)}</span>
      </button>
      <button class="time-tide-pill" data-action="advance-time" title="锚泊候潮 · 点击切换时段与潮汐">
        <span class="time-part">${icon(TIME_OF_DAY_ICON[s.timeOfDay], 13)} <span>${escapeHtml(timeMeta.shortLabel)}</span></span>
        <span class="pill-sep"></span>
        <span class="tide-part">${icon('tide', 13)} <span>${escapeHtml(tideMeta.shortLabel)}</span></span>
      </button>
    </div>

    <div class="hud-right-clean">
      <div class="stat-pill coins">${icon('coin', 14)} <span>${s.coins.toLocaleString()}</span></div>
      <button class="rank-pill" data-action="open-career" title="钓手生涯与专精">
        ${icon('rank', 14)}
        <span>Lv.${s.anglerRank}</span>${
          wornTitle ? `<span class="title-tag">${escapeHtml(wornTitle)}</span>` : ''
        }
      </button>
      <span class="hud-divider"></span>
      <button class="nav-btn harbor-btn" data-action="open-modal" data-modal="harbor">
        ${icon('harbor', 15, 'nav-ico')}<span class="nav-lbl">港口</span>${
          unclaimedHarbor > 0 ? `<span class="badge-dot">${unclaimedHarbor}</span>` : ''
        }
      </button>
      <button class="nav-btn livewell-btn" data-action="open-modal" data-modal="livewell">
        ${icon('livewell', 15, 'nav-ico')}<span class="nav-lbl">渔护</span>${
          lwCount > 0
            ? `<span class="badge-dot" style="background:var(--brass-mid);color:#1a1208;">${lwCount}</span>`
            : ''
        }
      </button>
      <button class="nav-btn" data-action="open-modal" data-modal="hall">
        ${icon('book', 15, 'nav-ico')}<span class="nav-lbl">博物志</span>
      </button>
      <button class="nav-btn" data-action="open-modal" data-modal="workshop">
        ${icon('workshop', 15, 'nav-ico')}<span class="nav-lbl">工坊</span>${
          totalChests > 0 ? `<span class="badge-dot">${totalChests}</span>` : ''
        }
      </button>
      <span class="hud-divider"></span>
      <button class="nav-btn icon-only-btn" data-action="toggle-sound" title="${s.soundEnabled ? '静音' : '开启音效'}" aria-label="${s.soundEnabled ? '静音' : '开启音效'}">
        ${icon(s.soundEnabled ? 'soundOn' : 'soundOff', 15)}
      </button>
      <button class="nav-btn icon-only-btn fs-toggle-btn" data-action="toggle-scenic" title="纯净观海模式（快捷键 H）" aria-label="纯净观海模式（快捷键 H）">
        ${icon('eye', 15)}
      </button>${
        isFullscreenSupported()
          ? `<button class="nav-btn icon-only-btn fs-toggle-btn ${fsActive ? 'is-fs-active' : ''}" data-action="toggle-fullscreen" title="${fsActive ? '退出全屏' : '全屏'}" aria-label="${fsActive ? '退出全屏' : '全屏'}">${icon(fsActive ? 'fullscreenOff' : 'fullscreenOn', 15)}</button>`
          : ''
      }
      <button class="nav-btn icon-only-btn" data-action="open-modal" data-modal="save" title="设置与存档" aria-label="设置与存档">
        ${icon('sliders', 15)}
      </button>
    </div>
  `;

  // 2. Side Rail (Rates, Buffs & Active Tournament Tracker)
  renderSideRail();

  // 3. Bottom Boat-Rail Action Dock
  const phase = ctrl.phase;
  let mainBtnClass = 'main-action-btn';
  let mainBtnHtml = `${icon('rod', 18)} <span>抛竿</span>`;
  let guideText = '按住「抛竿」蓄力，松手甩竿入水';

  if (phase === 'charging') {
    mainBtnClass += ' pressed';
    mainBtnHtml = `${icon('rod', 18)} <span>松手甩竿</span>`;
    guideText = '对准水面金圈松手，可触发精准落点加成';
  } else if (phase === 'casting') {
    mainBtnHtml = `${icon('tide', 17)} <span>抛线入水中…</span>`;
    guideText = '鱼线正在飞向标点…';
  } else if (phase === 'waiting') {
    if (s.currentStyle === 'lure') {
      mainBtnClass += ' lure-twitch';
      mainBtnHtml = `${icon('bolt', 17)} <span>抽竿诱鱼 ×${ctrl.lureCombo}</span>`;
      guideText = '有节奏点按「抽竿诱鱼」，吸引大型掠食鱼咬钩';
    } else if (s.currentStyle === 'bottom') {
      mainBtnHtml = `${icon('anchor', 17)} <span>沉底守候中…</span>`;
      guideText = '铅坠已沉底，耐心等待深海鱼或沉箱鱼讯';
    } else {
      mainBtnHtml = `${icon('float', 17)} <span>等待浮漂下沉…</span>`;
      guideText = '盯紧水面浮漂，黑漂闪光时立刻提竿';
    }
  } else if (phase === 'biting') {
    mainBtnClass += ' biting';
    mainBtnHtml = `${icon('bolt', 18)} <span>提竿刺鱼</span>`;
    guideText = '有鱼咬钩了，趁现在立刻点击提竿';
  } else if (phase === 'fighting') {
    mainBtnClass += ' fighting';
    mainBtnHtml = `${icon('reel', 18)} <span>按住收线</span>`;
    guideText = '按住收线、松手泄力，出现反制信号时按 Q / 点反制';
  }

  const inFight = phase === 'fighting';
  const counterReady = inFight && Boolean(ctrl.fight && ctrl.fight.counterWindow > 0);
  const furyVal = ctrl.fight ? Math.floor(ctrl.fight.fury) : 0;
  const furyReady = inFight && furyVal >= 100;
  const activeStyleMeta = FISHING_STYLE_META[s.currentStyle];
  const currentBait = BAIT_MAP[s.currentBait];
  const activeTackleCount =
    (s.activeChum ? 1 : 0) + ALL_POTION_IDS.filter((pid) => ctrl.isPotionActive(pid)).length;
  const offlineCapHours = Math.round(ctrl.getGearStats().offlineCapHours);

  bottomDockEl.innerHTML = `
    <div class="dock-clean-layout">
      <div class="dock-left-3">
        <button class="dock-big-btn" data-action="open-modal" data-modal="style_picker">
          <span class="big-btn-kicker">钓法</span>
          <span class="big-btn-val">${icon(STYLE_ICON[s.currentStyle], 14)} <span>${escapeHtml(activeStyleMeta.name)}</span> ${icon('chevronDown', 12)}</span>
        </button>

        <button class="dock-big-btn" data-action="open-modal" data-modal="tackle">
          <span class="big-btn-kicker">饵料与窝${activeTackleCount > 0 ? ` · ${activeTackleCount}生效` : ''}</span>
          <span class="big-btn-val">${icon('bait', 14)} <span>${escapeHtml(currentBait.name)}</span> ${icon('chevronDown', 12)}</span>
        </button>

        <button class="dock-big-btn auto-btn ${s.autoFishing ? 'auto-on' : ''}" data-action="toggle-auto">
          <span class="big-btn-kicker">${s.autoFishing ? '自动收鱼' : `离线${offlineCapHours}h`}</span>
          <span class="big-btn-val">${icon(s.autoFishing ? 'auto' : 'moon', 14)} <span>${s.autoFishing ? '守竿中' : '守竿挂机'}</span></span>
        </button>
      </div>

      <div class="dock-right-action">
        ${
          s.totalCatches < 2 || phase === 'biting' || phase === 'charging' || (phase === 'waiting' && s.currentStyle === 'lure')
            ? `<div class="guide-hint">${guideText}</div>`
            : ''
        }
        <div class="action-controls">
          <button id="main-action-btn" class="${mainBtnClass}" data-primary-action="1">${mainBtnHtml}</button>
          <button id="counter-pull-btn" class="counter-circle-btn ${counterReady ? 'ready' : ''} ${inFight ? 'in-fight' : ''}" data-action="counter-pull" title="压竿反制（快捷键 Q / W）">
            ${icon('counter', 17)}
            <span id="counter-btn-text">${counterReady ? '反制!' : '反制'}</span>
          </button>
          <button id="fury-burst-btn" class="fury-circle-btn ${furyReady ? 'ready' : ''} ${inFight ? 'in-fight' : ''}" data-action="fury-burst" title="爆气发力（快捷键 E / Shift）">
            ${icon('flame', 17)}
            <span id="fury-btn-text">${furyReady ? '爆气' : inFight ? `${furyVal}%` : '爆气'}</span>
          </button>
        </div>
      </div>
    </div>
  `;

  bindMainActionButton();
}

function renderTournamentLivePill(): string {
  const t = ctrl.state.activeTournament;
  if (!t || t.finished) return '';
  const cfg = TOURNAMENT_MAP[t.configId];
  if (!cfg) return '';

  const leaderScore = Math.max(t.playerScore, ...t.rivalScores.map((r) => r.score));
  const placement = 1 + t.rivalScores.filter((r) => r.score > t.playerScore).length;
  const formatScore = (val: number) =>
    cfg.metric === 'total_value' ? `${Math.round(val).toLocaleString()} 渔币` : `${val.toFixed(1)} kg`;

  return `
    <button class="tournament-live-pill" data-action="open-tournaments">
      <span class="tournament-live-head">
        <span>${icon('tournament', 13)} ${escapeHtml(cfg.name)}</span>
        <span>余 ${t.castsLeft} 竿</span>
      </span>
      <span class="tournament-live-meta">
        <span>我方 ${formatScore(t.playerScore)} · 第${placement}</span>
        <span>榜首 ${formatScore(leaderScore)}</span>
      </span>
    </button>
  `;
}

function renderSideRail(): void {
  const s = ctrl.state;
  const rates = ctrl.getLiveGradeRates();
  const buffs = ctrl.getActiveBuffs();
  const hideRailForFight =
    ctrl.phase === 'fighting' && (window.innerWidth <= 720 || window.innerHeight <= 540);
  sideRailEl.style.display = hideRailForFight ? 'none' : 'flex';

  const streak = s.flowStreak || 0;
  const streakInfo = ctrl.getFlowStreakBonus();
  const streakClass = `streak-pill${streak >= 6 ? ' blazing' : streak >= 3 ? ' hot' : ''}`;
  const streakHtml =
    streak >= 2
      ? `<span class="${streakClass}" title="连钓手感：咬口提速 ${Math.round((streakInfo.biteSpeedMult - 1) * 100)}%，稀有度 +${Math.round((streakInfo.rarityMult - 1) * 100)}%，经验 +${Math.round((streakInfo.xpMult - 1) * 100)}%">${icon('flame', 12)} <span>连获 ×${streak}${streakInfo.tierLabel ? ` · ${escapeHtml(streakInfo.tierLabel)}` : ''}</span></span>`
      : '';

  const tournamentHtml = renderTournamentLivePill();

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
          ${icon('compass', 13)}
          <span>潮汐海况</span>
          ${icon('chevronDown', 12)}
        </button>
        ${streakHtml}
        ${recentHtml}
        ${buffs
          .map(
            (b) =>
              `<span class="mini-buff-badge" style="--accent:${b.accent};">${icon(b.iconKey as IconName, 13)} <span>${escapeHtml(b.detail)}</span></span>`
          )
          .join('')}
      </div>
      ${tournamentHtml}
    `;
    return;
  }

  sideRailEl.innerHTML = `
    <div class="rail-card">
      <div class="rail-title">
        <span>${icon('compass', 13)} 实时掉率与三重保底</span>
        <button class="btn-subtle-link" data-action="toggle-rail">收起 ${icon('chevronUp', 12)}</button>
      </div>
      <div class="rate-row">
        <span class="rate-pill" style="color:${FISH_GRADES.N.color};">N ${rates.N}%</span>
        <span class="rate-pill" style="color:${FISH_GRADES.R.color};">R ${rates.R}%</span>
        <span class="rate-pill" style="color:${FISH_GRADES.SR.color};">SR ${rates.SR}%</span>
        <span class="rate-pill" style="color:${FISH_GRADES.SSR.color};">SSR ${rates.SSR}%</span>
        <span class="rate-pill" style="color:${FISH_GRADES.UR.color};">UR ${rates.UR}%</span>
        <span class="rate-pill" style="color:#df6c92;">星 ${rates.starFishPct}%</span>
      </div>
      <div class="pity-grid">
        <div class="pity-item">
          <span class="pity-label">${icon('chest', 12)} 秘箱保底</span>
          <div class="pity-track"><div class="pity-fill" style="width:${(s.pity.chest / PITY_MAX.chest) * 100}%;background:#58b8c8;"></div></div>
          <span class="pity-num">${s.pity.chest}/${PITY_MAX.chest}</span>
        </div>
        <div class="pity-item">
          <span class="pity-label">${icon('star', 12)} SSR保底</span>
          <div class="pity-track"><div class="pity-fill" style="width:${(s.pity.ssr / PITY_MAX.ssr) * 100}%;background:#e2a840;"></div></div>
          <span class="pity-num">${s.pity.ssr}/${PITY_MAX.ssr}</span>
        </div>
        <div class="pity-item">
          <span class="pity-label">${icon('sparkle', 12)} UR/星鱼</span>
          <div class="pity-track"><div class="pity-fill" style="width:${(s.pity.urStar / PITY_MAX.urStar) * 100}%;background:#df6c92;"></div></div>
          <span class="pity-num">${s.pity.urStar}/${PITY_MAX.urStar}</span>
        </div>
      </div>
      ${streakHtml ? `<div class="collapsed-rail-row" style="margin-top:8px;">${streakHtml}</div>` : ''}
      ${
        buffs.length > 0
          ? `<div class="buff-list" style="margin-top:8px;">
              ${buffs
                .map(
                  (b) =>
                    `<span class="buff-chip" style="--accent:${b.accent};">${icon(b.iconKey as IconName, 13)} ${escapeHtml(b.label)} <span class="buff-time">${escapeHtml(b.detail)}</span></span>`
                )
                .join('')}
            </div>`
          : ''
      }
    </div>
    ${tournamentHtml}
  `;
}

// ===== 60fps Tactical Fight HUD =====

function updateFightHudFrame(): void {
  const isFightingNow = ctrl.phase === 'fighting' && Boolean(ctrl.fight);
  document.body.classList.toggle('is-fighting', isFightingNow);
  if (!isFightingNow || !ctrl.fight) {
    fightHudEl.classList.remove('is-boss');
    if (fightHudEl.style.display !== 'none') {
      fightHudEl.style.display = 'none';
    }
    renderedFightRef = null;
    return;
  }

  const f = ctrl.fight;
  const isBoss = Boolean(f.bossId);
  fightHudEl.classList.toggle('is-boss', isBoss);

  const gm = FISH_GRADES[f.grade];
  const stanceMeta = STANCE_META[f.stance];
  const staminaPct = Math.max(0, Math.min(100, (f.stamina / Math.max(1, f.maxStamina)) * 100));
  const furyPct = Math.max(0, Math.min(100, f.fury));
  const bossPhase = f.bossPhase ?? 1;

  if (fightHudEl.style.display === 'none' || renderedFightRef !== f) {
    renderedFightRef = f;
    fightHudEl.style.display = 'block';
    const bossName = f.bossId ? SEA_BOSS_MAP[f.bossId]?.name || f.species.name : f.species.name;
    const bossHeaderHtml = isBoss
      ? `
      <div class="boss-title-strip">
        <span style="display:inline-flex;align-items:center;gap:6px;">
          ${icon('boss', 14)}
          <span>${escapeHtml(f.bossEpithet || '七海霸主')} · ${escapeHtml(bossName)}</span>
        </span>
        <span id="fh-boss-phase-txt">阶段 ${bossPhase === 3 ? 'III' : bossPhase === 2 ? 'II' : 'I'} / III</span>
      </div>
      <div class="boss-phase-pips" id="fh-boss-phase-pips">
        <span class="boss-phase-pip" data-phase="1">阶段 I</span>
        <span class="boss-phase-pip" data-phase="2">阶段 II</span>
        <span class="boss-phase-pip" data-phase="3">阶段 III</span>
      </div>`
      : '';
    fightHudEl.innerHTML = `
      ${bossHeaderHtml}
      <div class="fight-header">
        <div class="fight-fish-name">
          <span class="grade-tag" style="background:${gm.color};">${gm.label}</span>
          <span>${escapeHtml(f.species.name)}</span>
          ${
            f.isShiny
              ? `<span style="color:#8fd8e6;font-size:11.5px;display:inline-flex;align-items:center;gap:2px;">${icon('sparkle', 12)}异色</span>`
              : ''
          }
          ${
            f.starFish
              ? `<span style="color:#df6c92;font-size:11.5px;">${escapeHtml(f.starFish.serial)}</span>`
              : ''
          }
        </div>
        <span id="fh-stance-badge" class="stance-badge stance-${f.stance}">${escapeHtml(stanceMeta.shortTag)}</span>
      </div>
      <div id="fh-stagger-banner" class="boss-stagger-banner" style="display:none;">
        <span style="display:inline-flex;align-items:center;gap:6px;">
          ${icon('bolt', 14)}
          <span id="fh-stagger-text">破防虚弱 · 全力收线</span>
        </span>
      </div>
      <div id="fh-counter-banner" class="counter-banner" style="display:none;">
        <span style="display:inline-flex;align-items:center;gap:5px;">
          ${icon('counter', 14)}
          <span id="fh-counter-text"></span>
        </span>
        <span class="counter-banner-key">按 Q / 点击反制</span>
      </div>
      <div class="bar-label-row">
        <span>${icon('fish', 12)} 鱼体耐力</span>
        <span id="fh-stamina-txt">${Math.ceil(staminaPct)}%</span>
      </div>
      <div class="stamina-bar"><div id="fh-stamina-fill" class="stamina-fill" style="width:${staminaPct}%;"></div></div>
      <div class="bar-label-row">
        <span>${icon('bolt', 12)} 鱼线张力</span>
        <span id="fh-tension-txt">${Math.round(f.tension)}%</span>
      </div>
      <div class="tension-track">
        <div class="tension-sweet" style="left:${f.sweetMin}%;width:${f.sweetMax - f.sweetMin}%;"></div>
        <div id="fh-tension-marker" class="tension-marker" style="left:${f.tension}%;"></div>
      </div>
      <div class="bar-label-row">
        <span>${icon('flame', 12)} 爆气充能（满 100% 按 E / 爆气键）</span>
        <span id="fh-fury-txt">${Math.floor(furyPct)}%</span>
      </div>
      <div class="fury-track"><div id="fh-fury-fill" class="fury-fill" style="width:${furyPct}%;"></div></div>
      <div class="risk-row">
        <span id="fh-escape-txt">松线逃脱：0%</span>
        <span id="fh-break-txt">过载提醒：0%</span>
      </div>
    `;
  }

  if (isBoss) {
    const phaseTxt = document.getElementById('fh-boss-phase-txt');
    const phaseLabel = `阶段 ${bossPhase === 3 ? 'III' : bossPhase === 2 ? 'II' : 'I'} / III`;
    if (phaseTxt && phaseTxt.textContent !== phaseLabel) {
      phaseTxt.textContent = phaseLabel;
    }
    const pipsWrap = document.getElementById('fh-boss-phase-pips');
    if (pipsWrap) {
      pipsWrap.querySelectorAll<HTMLElement>('.boss-phase-pip').forEach((pip) => {
        const pNum = Number(pip.dataset.phase || '1');
        pip.classList.toggle('done', pNum < bossPhase);
        pip.classList.toggle('active', pNum === bossPhase);
      });
    }
  }

  const staggerBannerEl = document.getElementById('fh-stagger-banner');
  const staggerTextEl = document.getElementById('fh-stagger-text');
  const staggerActive = Boolean(f.staggerTimer && f.staggerTimer > 0);
  if (staggerBannerEl) {
    staggerBannerEl.style.display = staggerActive ? 'flex' : 'none';
  }
  if (staggerActive && staggerTextEl && f.staggerTimer) {
    const msg = `破防虚弱 · 全力收线 (${f.staggerTimer.toFixed(1)}s)`;
    if (staggerTextEl.textContent !== msg) staggerTextEl.textContent = msg;
  }

  const stanceEl = document.getElementById('fh-stance-badge');
  const counterBannerEl = document.getElementById('fh-counter-banner');
  const counterTextEl = document.getElementById('fh-counter-text');
  const stFill = document.getElementById('fh-stamina-fill');
  const stTxt = document.getElementById('fh-stamina-txt');
  const tnMark = document.getElementById('fh-tension-marker');
  const tnTxt = document.getElementById('fh-tension-txt');
  const fyFill = document.getElementById('fh-fury-fill');
  const fyTxt = document.getElementById('fh-fury-txt');
  const escTxt = document.getElementById('fh-escape-txt');
  const brkTxt = document.getElementById('fh-break-txt');

  if (stanceEl) {
    const nextClass = `stance-badge stance-${f.stance}`;
    if (stanceEl.className !== nextClass) stanceEl.className = nextClass;
    if (stanceEl.textContent !== stanceMeta.shortTag) stanceEl.textContent = stanceMeta.shortTag;
  }

  const counterActive = f.counterWindow > 0;
  if (counterBannerEl) {
    counterBannerEl.style.display = counterActive ? 'flex' : 'none';
  }
  if (counterActive && counterTextEl) {
    const prompt = f.counterPrompt || '抓住窗口压竿反制';
    if (counterTextEl.textContent !== prompt) counterTextEl.textContent = prompt;
  }

  if (stFill) stFill.style.width = `${staminaPct.toFixed(1)}%`;
  if (stTxt) stTxt.textContent = `${Math.ceil(staminaPct)}%`;
  if (tnMark) tnMark.style.left = `${f.tension.toFixed(1)}%`;
  if (tnTxt) tnTxt.textContent = `${Math.round(f.tension)}%`;
  if (fyFill) fyFill.style.width = `${furyPct.toFixed(1)}%`;
  if (fyTxt) fyTxt.textContent = furyPct >= 100 ? '已蓄满，可释放爆气' : `${Math.floor(furyPct)}%`;
  if (escTxt) escTxt.textContent = `松线逃脱：${Math.round(f.escapeProgress)}%`;
  if (brkTxt) brkTxt.textContent = `过载提醒：${Math.round(f.breakProgress)}%`;

  const counterBtn = document.getElementById('counter-pull-btn');
  const counterBtnText = document.getElementById('counter-btn-text');
  if (counterBtn && counterBtnText) {
    counterBtn.classList.toggle('ready', counterActive);
    counterBtn.classList.add('in-fight');
    counterBtnText.textContent = counterActive ? '反制!' : '反制';
  }

  const furyBtn = document.getElementById('fury-burst-btn');
  const furyBtnText = document.getElementById('fury-btn-text');
  if (furyBtn && furyBtnText) {
    const isReady = furyPct >= 100;
    furyBtn.classList.toggle('ready', isReady);
    furyBtn.classList.add('in-fight');
    furyBtnText.textContent = isReady ? '爆气' : `${Math.floor(furyPct)}%`;
  }
}

// ===== Modal Rendering =====

function renderModal(preserveScroll = true): void {
  destroyAquariumCanvas();
  if (!activeModal) {
    modalLayerEl.innerHTML = '';
    return;
  }

  const savedScrolls: { top: number; left: number }[] = [];
  if (preserveScroll) {
    modalLayerEl
      .querySelectorAll<HTMLElement>(
        '.modal-body, .appraisal-panel, .bottle-modal-panel, .intro-modal-panel'
      )
      .forEach((el) => {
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
    modalLayerEl.innerHTML = renderHallModal(
      ctrl,
      hallTab,
      codexSeaFilter,
      codexSearch,
      inspectedAquariumUid
    );
  } else if (activeModal === 'workshop') {
    modalLayerEl.innerHTML = renderWorkshopModal(ctrl, workshopTab, workshopSlot);
  } else if (activeModal === 'harbor') {
    modalLayerEl.innerHTML = renderHarborModal(ctrl, harborTab, careerSubTab, galleySeaFilter);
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
    const rec = pendingAppraisal.record;
    const alreadyMounted = ctrl.state.trophyWall.some((r) => r.uid === rec.uid);
    const alreadyInAquarium = ctrl.state.aquarium.tankFish.some((f) => f.uid === rec.uid);
    const species = FISH_MAP[rec.fishId];
    const marketLabel = species
      ? ctrl.getActiveMarketMatch(
          species,
          rec.isShiny,
          rec.weightKg,
          rec.timeOfDay ?? ctrl.state.timeOfDay
        )?.label ?? null
      : null;
    modalLayerEl.innerHTML = renderAppraisalModal(
      rec,
      pendingAppraisal.bonusChest,
      alreadyMounted,
      appraisalAutoCloseSec,
      Boolean(rec.sold || rec.inLivewell),
      marketLabel,
      alreadyInAquarium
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
  } else if (activeModal === 'bottle_read' && pendingBottle) {
    modalLayerEl.innerHTML = renderBottleReadModal(
      pendingBottle.entry,
      pendingBottle.rewardCoins,
      pendingBottle.isNew
    );
  } else if (activeModal === 'intro') {
    modalLayerEl.innerHTML = renderIntroModal(ctrl);
  } else if (activeModal === 'tournament_result' && pendingTournamentResult) {
    modalLayerEl.innerHTML = renderTournamentResultModal(
      pendingTournamentResult.config,
      pendingTournamentResult.result,
      pendingTournamentResult.prizeCoins
    );
  }

  if (preserveScroll && savedScrolls.length > 0) {
    modalLayerEl
      .querySelectorAll<HTMLElement>(
        '.modal-body, .appraisal-panel, .bottle-modal-panel, .intro-modal-panel'
      )
      .forEach((el, idx) => {
        const pos = savedScrolls[idx];
        if (pos) {
          el.scrollTop = pos.top;
          el.scrollLeft = pos.left;
        }
      });
  }

  mountAquariumCanvasIfOpen();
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
        renderModal(true);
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

function openQueuedTournamentIfAny(): boolean {
  if (!queuedTournamentResult) return false;
  pendingTournamentResult = queuedTournamentResult;
  queuedTournamentResult = null;
  activeModal = 'tournament_result';
  renderModal(false);
  renderHud();
  return true;
}

function closeModal(): void {
  destroyAquariumCanvas();
  stopAppraisalAutoClose();
  if (activeModal === 'intro') {
    ctrl.dismissIntro();
  }
  if (activeModal === 'appraisal' && pendingAppraisal) {
    if (!pendingAppraisal.record.sold && !pendingAppraisal.record.inLivewell) {
      ctrl.storeCatchToLivewell(pendingAppraisal.record);
    }
    pendingAppraisal = null;
  }
  if (activeModal === 'bottle_read') {
    pendingBottle = null;
    if (bottleReturnToHarbor) {
      bottleReturnToHarbor = false;
      activeModal = 'harbor';
      renderModal(false);
      renderHud();
      return;
    }
  }
  if (activeModal === 'tournament_result') {
    pendingTournamentResult = null;
  }

  activeModal = null;
  importPreview = null;
  importError = null;
  resetConfirming = false;

  if (openQueuedTournamentIfAny()) return;

  renderModal(false);
  renderHud();
}

async function openRecordPoster(record: CatchRecord): Promise<void> {
  showToast('正在生成渔获记录图…', 'info');
  const dataUrl = await generateTrophyPosterDataUrl(record, ctrl.getEquippedTitleLabel());
  pendingPoster = {
    dataUrl,
    filename: `trophy-angler-${record.fishId}-${record.weightKg}kg.png`,
    title: '神竿钓王 · 渔获记录'
  };
  activeModal = 'poster';
  renderModal(false);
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
  renderModal(false);
}

// ===== Global Audio Unlock, Pointer & Keyboard Input =====

function unlockAudioOnce(): void {
  ctrl.markSoundUnlocked();
}
window.addEventListener('pointerdown', unlockAudioOnce, { once: true });
window.addEventListener('keydown', unlockAudioOnce, { once: true });

canvasEl.addEventListener('pointerdown', (e) => {
  if (activeModal || scenicMode) return;
  e.preventDefault();
  ctrl.markSoundUnlocked();
  if (ctrl.tryClickSonar(e.clientX, e.clientY)) return;
  if (ctrl.tryCollectFloatingBottle(e.clientX, e.clientY)) return;
  ctrl.handleActionDown();
});

window.addEventListener('pointerup', () => {
  ctrl.handleActionUp();
});

window.addEventListener('pointercancel', () => {
  ctrl.handleActionUp();
});

window.addEventListener('keydown', (e) => {
  if (isTextInputElement(e.target)) return;

  if (e.key === 'Escape') {
    if (scenicMode) {
      e.preventDefault();
      setScenicMode(false);
      return;
    }
    if (activeModal && activeModal !== 'appraisal' && activeModal !== 'intro') {
      e.preventDefault();
      closeModal();
    }
    return;
  }

  if (activeModal) return;

  if (e.code === 'KeyH' && !e.repeat) {
    e.preventDefault();
    setScenicMode(!scenicMode);
    return;
  }

  if (scenicMode) return;

  if (e.code === 'KeyS' && !e.repeat) {
    e.preventDefault();
    ctrl.triggerSonarPing();
  } else if (e.code === 'Space' && !e.repeat) {
    e.preventDefault();
    ctrl.handleActionDown();
  } else if ((e.code === 'KeyQ' || e.code === 'KeyW') && !e.repeat) {
    e.preventDefault();
    ctrl.triggerCounterPull();
  } else if (
    (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') &&
    !e.repeat
  ) {
    e.preventDefault();
    ctrl.triggerFuryBurst();
  } else if (e.code === 'KeyT' && !e.repeat && ctrl.phase === 'idle') {
    e.preventDefault();
    ctrl.advanceTimeAndTide();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' && !isTextInputElement(e.target)) {
    ctrl.handleActionUp();
  }
});

// ===== Delegated Input Handling (Sliders & Codex Search) =====

function applyCodexSearchInput(inputEl: HTMLInputElement): void {
  const selStart = inputEl.selectionStart ?? inputEl.value.length;
  const selEnd = inputEl.selectionEnd ?? inputEl.value.length;
  codexSearch = inputEl.value;
  renderModal(false);
  const restored = document.getElementById('codex-search-input') as HTMLInputElement | null;
  if (restored) {
    restored.focus();
    try {
      restored.setSelectionRange(selStart, selEnd);
    } catch {
      // ignore non-selectable inputs
    }
  }
}

root.addEventListener('compositionstart', (e) => {
  if ((e.target as HTMLElement | null)?.id === 'codex-search-input') {
    isCodexComposing = true;
  }
});

root.addEventListener('compositionend', (e) => {
  const target = e.target as HTMLInputElement | null;
  if (target?.id === 'codex-search-input') {
    isCodexComposing = false;
    applyCodexSearchInput(target);
  }
});

root.addEventListener('input', (e) => {
  const target = e.target as HTMLInputElement | null;
  if (!target) return;

  if (target.id === 'setting-ambience-vol') {
    const val = Math.max(0, Math.min(100, Number(target.value) || 0));
    ctrl.updateSettings({ ambienceVolume: val / 100 });
    const valEl = target.parentElement?.querySelector<HTMLElement>('.audio-slider-val');
    if (valEl) valEl.textContent = `${Math.round(val)}%`;
    return;
  }

  if (target.id === 'setting-sfx-vol') {
    const val = Math.max(0, Math.min(100, Number(target.value) || 0));
    ctrl.updateSettings({ sfxVolume: val / 100 });
    const valEl = target.parentElement?.querySelector<HTMLElement>('.audio-slider-val');
    if (valEl) valEl.textContent = `${Math.round(val)}%`;
    return;
  }

  if (target.id === 'codex-search-input') {
    if (isCodexComposing) {
      codexSearch = target.value;
      return;
    }
    applyCodexSearchInput(target);
  }
});

// ===== Delegated Click Handling =====

root.addEventListener('click', (e) => {
  const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
    '[data-action], [data-close-modal]'
  );
  if (!target) return;

  if (target.dataset.closeModal === '1') {
    // Prevent accidental backdrop clicks from dismissing catch appraisal or intro
    if (activeModal === 'appraisal' || activeModal === 'intro') return;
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
    case 'dismiss-intro':
      ctrl.dismissIntro();
      closeModal();
      break;
    case 'open-modal': {
      const m = target.dataset.modal as ActiveModalType;
      activeModal = m;
      importPreview = null;
      importError = null;
      resetConfirming = false;
      pendingTournamentResult = null;
      if (m === 'save') {
        refreshSaveExportCode();
      }
      renderModal(false);
      break;
    }
    case 'open-career':
      harborTab = 'career';
      activeModal = 'harbor';
      pendingTournamentResult = null;
      renderModal(false);
      break;
    case 'open-tournaments':
      harborTab = 'tournaments';
      activeModal = 'harbor';
      pendingTournamentResult = null;
      renderModal(false);
      break;
    case 'open-livewell-from-offline':
      pendingOffline = null;
      activeModal = 'livewell';
      renderModal(false);
      break;
    case 'advance-time':
      ctrl.advanceTimeAndTide();
      break;
    case 'counter-pull':
      ctrl.triggerCounterPull();
      break;
    case 'fury-burst':
      ctrl.triggerFuryBurst();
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
      if (activeModal === 'save') renderModal(true);
      break;
    case 'toggle-scenic':
      setScenicMode(!scenicMode);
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
    case 'hall-tab':
      hallTab = target.dataset.tab as HallTab;
      renderModal(false);
      break;
    case 'set-aquarium-theme':
      if (target.dataset.theme) {
        ctrl.setAquariumTheme(target.dataset.theme as AquariumThemeId);
        renderModal(true);
      }
      break;
    case 'collect-aquarium':
      ctrl.collectAquariumRevenue();
      renderModal(true);
      break;
    case 'remove-aquarium':
      if (target.dataset.uid) {
        ctrl.removeFishFromAquarium(target.dataset.uid);
        if (inspectedAquariumUid === target.dataset.uid) {
          inspectedAquariumUid = null;
        }
        renderModal(true);
      }
      break;
    case 'add-record-aquarium': {
      const uid = target.dataset.uid;
      if (uid) {
        const rec =
          ctrl.state.trophyWall.find((r) => r.uid === uid) ||
          ctrl.state.topRecords.find((r) => r.uid === uid);
        if (rec) {
          ctrl.addCatchToAquarium(rec);
          renderModal(true);
        }
      }
      break;
    }
    case 'codex-filter':
      codexSeaFilter = (
        target.dataset.sea ||
        target.dataset.filter ||
        target.dataset.id ||
        'all'
      ) as SeaId | 'all';
      renderModal(false);
      break;
    case 'workshop-tab':
      workshopTab = target.dataset.tab as WorkshopTab;
      renderModal(false);
      break;
    case 'loadout-slot':
      workshopSlot = target.dataset.slot as 'rod' | 'reel' | 'line' | 'charm';
      renderModal(true);
      break;
    case 'equip-gear':
      ctrl.equipGear(
        target.dataset.slot as 'rod' | 'reel' | 'line' | 'charm',
        target.dataset.id!
      );
      if (activeModal === 'workshop') renderModal(true);
      break;
    case 'upgrade-gear':
      ctrl.unlockOrUpgradeGear(
        target.dataset.slot as 'rod' | 'reel' | 'line' | 'charm',
        target.dataset.id!
      );
      if (activeModal === 'workshop') renderModal(true);
      break;
    case 'upgrade-boat':
      if (target.dataset.id) {
        ctrl.upgradeBoat(target.dataset.id as BoatUpgradeId);
        renderModal(true);
      }
      break;
    case 'roll-tuning':
      ctrl.rollTackleTuning();
      renderModal(true);
      break;
    case 'open-chest': {
      const tier = target.dataset.tier as ChestTier;
      const cnt = Number(target.dataset.count) === 5 ? 5 : 1;
      const rewards = ctrl.openChests(tier, cnt, true);
      if (rewards) {
        pendingChestResult = { tier, rewards };
        activeModal = 'chest_result';
        renderModal(false);
      }
      break;
    }
    case 'harbor-tab':
      harborTab = target.dataset.tab as HarborTab;
      renderModal(false);
      break;
    case 'galley-filter':
      galleySeaFilter = (target.dataset.sea || 'all') as SeaId | 'all';
      renderModal(false);
      break;
    case 'cook-serve':
      if (target.dataset.id) {
        ctrl.cookAndServeDish(target.dataset.id);
        renderModal(true);
      }
      break;
    case 'cook-eat':
      if (target.dataset.id) {
        ctrl.cookAndEatMeal(target.dataset.id);
        renderModal(true);
      }
      break;
    case 'deploy-boss-bait':
      if (target.dataset.sea && ctrl.deployBossBait(target.dataset.sea as SeaId)) {
        closeModal();
      }
      break;
    case 'career-subtab': {
      const nextSub = (target.dataset.sub || target.dataset.subtab || target.dataset.tab) as
        | CareerSubTab
        | undefined;
      if (nextSub) {
        careerSubTab = nextSub;
        renderModal(false);
      }
      break;
    }
    case 'claim-contract':
      if (target.dataset.id) {
        ctrl.claimContract(target.dataset.id);
        renderModal(true);
      }
      break;
    case 'refresh-contracts':
      ctrl.refreshContracts();
      renderModal(true);
      break;
    case 'refresh-market':
      ctrl.refreshMarketTrends(false);
      renderModal(true);
      break;
    case 'start-tournament':
      if (target.dataset.id && ctrl.startTournament(target.dataset.id)) {
        closeModal();
      }
      break;
    case 'abandon-tournament':
      ctrl.abandonTournament();
      renderModal(true);
      break;
    case 'allocate-mastery':
      if (target.dataset.id) {
        ctrl.allocateMasteryPerk(target.dataset.id as MasteryPerkId);
        renderModal(true);
      }
      break;
    case 'claim-achievement':
      if (target.dataset.id) {
        ctrl.claimAchievement(target.dataset.id);
        renderModal(true);
      }
      break;
    case 'equip-title': {
      const id = target.dataset.id;
      if (id) {
        ctrl.equipTitle(ctrl.state.equippedTitleId === id ? null : id);
        renderModal(true);
      }
      break;
    }
    case 'open-bottle': {
      const bottleId = target.dataset.id;
      const entry = bottleId ? DRIFT_BOTTLE_MAP[bottleId] : undefined;
      if (entry) {
        bottleReturnToHarbor = activeModal === 'harbor';
        pendingBottle = { entry, rewardCoins: 0, isNew: false };
        activeModal = 'bottle_read';
        renderModal(false);
      }
      break;
    }
    case 'toggle-setting': {
      const key = (target.dataset.key || target.dataset.setting || target.dataset.id) as
        | 'showSonar'
        | 'reduceShake'
        | 'reduceFlash'
        | undefined;
      if (key === 'showSonar' || key === 'reduceShake' || key === 'reduceFlash') {
        ctrl.updateSettings({ [key]: !ctrl.state.settings[key] });
        syncBodySettings();
        renderModal(true);
      }
      break;
    }
    case 'settle-livewell':
      ctrl.settleLivewell();
      renderModal(true);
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
        if (!openQueuedTournamentIfAny()) {
          renderModal(false);
          renderHud();
        }
      }
      break;
    case 'appraisal-sell':
      stopAppraisalAutoClose();
      if (pendingAppraisal) {
        ctrl.sellCatchRecord(pendingAppraisal.record);
        pendingAppraisal = null;
        activeModal = null;
        if (!openQueuedTournamentIfAny()) {
          renderModal(false);
          renderHud();
        }
      }
      break;
    case 'appraisal-mount':
      stopAppraisalAutoClose();
      if (pendingAppraisal) {
        ctrl.mountToTrophyWall(pendingAppraisal.record);
        renderModal(true);
      }
      break;
    case 'appraisal-aquarium':
      stopAppraisalAutoClose();
      if (pendingAppraisal) {
        ctrl.addCatchToAquarium(pendingAppraisal.record);
        renderModal(true);
      }
      break;
    case 'appraisal-poster':
      stopAppraisalAutoClose();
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
      renderModal(true);
      break;
    case 'download-poster':
      if (pendingPoster) {
        triggerDownloadDataUrl(
          pendingPoster.dataUrl,
          target.dataset.filename || 'trophy-angler.png'
        );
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
          .then(() =>
            showToast(`已复制 ${prefixLabel} 存档码（${code.length} 字符）到剪贴板。`, 'gold')
          )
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
        renderModal(true);
      });
      break;
    }
    case 'confirm-import-save':
      if (importPreview) {
        ctrl.replaceSaveState(importPreview);
        importPreview = null;
        importError = null;
        activeModal = null;
        renderModal(false);
        showToast('存档导入成功，欢迎回到钓场。', 'gold');
      }
      break;
    case 'ask-reset':
      resetConfirming = true;
      renderModal(true);
      break;
    case 'cancel-reset':
      resetConfirming = false;
      renderModal(true);
      break;
    case 'confirm-reset':
      ctrl.replaceSaveState(createInitialSave());
      resetConfirming = false;
      activeModal = null;
      renderModal(false);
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

syncBodySettings();
renderHud();
ctrl.runStartupChecks();

if (!ctrl.state.seenIntro && ctrl.state.totalCatches === 0 && !activeModal) {
  activeModal = 'intro';
  renderModal(false);
}

let lastTime = performance.now();
function loop(now: number): void {
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  ctrl.update(dt);
  updateFightHudFrame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
