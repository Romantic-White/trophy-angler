import type { SeaId, TimeOfDay } from '../types';

type BusKind = 'ambience' | 'sfx' | 'ui';
type NoiseKind = 'white' | 'warm';

interface SeaAmbienceProfile {
  surfCutoff: number;
  surfQ: number;
  surfGain: number;
  lfo1Rate: number;
  lfo1FreqDepth: number;
  lfo1GainDepth: number;
  lfo2Rate: number;
  lfo2FreqDepth: number;
  lfo2GainDepth: number;
  subFreq1: number;
  subFreq2: number;
  subCutoff: number;
  subGain: number;
  accentMinMs: number;
  accentMaxMs: number;
}

interface ToneVoiceOptions {
  bus?: BusKind;
  type: OscillatorType;
  freq: number;
  endFreq?: number;
  duration: number;
  volume: number;
  delay?: number;
  attack?: number;
  filterType?: BiquadFilterType;
  filterFreq?: number;
  filterEndFreq?: number;
  filterQ?: number;
  pan?: number;
  priority?: boolean;
}

interface NoiseVoiceOptions {
  bus?: BusKind;
  kind?: NoiseKind;
  duration: number;
  volume: number;
  delay?: number;
  attack?: number;
  filterType?: BiquadFilterType;
  filterFreq: number;
  filterEndFreq?: number;
  filterQ?: number;
  pan?: number;
  priority?: boolean;
}

interface BellVoiceOptions {
  bus?: BusKind;
  freq: number;
  duration: number;
  volume: number;
  delay?: number;
  attack?: number;
  harmonicRatio?: number;
  harmonicGain?: number;
  partialRatio?: number;
  partialGain?: number;
  pan?: number;
  priority?: boolean;
}

interface BrassVoiceOptions {
  bus?: BusKind;
  type: 'sawtooth' | 'triangle' | 'sine';
  freq: number;
  endFreq?: number;
  pitchBendTime?: number;
  duration: number;
  volume: number;
  delay?: number;
  attack: number;
  hold?: number;
  filterStartFreq: number;
  filterPeakFreq: number;
  filterEndFreq: number;
  filterQ?: number;
  pan?: number;
  priority?: boolean;
}

const MASTER_NOMINAL_GAIN = 0.9;
const AMBIENCE_BUS_TRIM = 0.85;
const SFX_BUS_TRIM = 0.92;
const UI_BUS_TRIM = 0.78;
const LIMITER_THRESHOLD_DB = -6;
const LIMITER_KNEE_DB = 12;
const LIMITER_RATIO = 6;
const MAX_AMBIENT_VOICES = 24;
const MAX_SFX_VOICES = 48;

const SEA_PROFILES: Record<SeaId, SeaAmbienceProfile> = {
  coral: {
    surfCutoff: 520,
    surfQ: 0.7,
    surfGain: 0.19,
    lfo1Rate: 0.138,
    lfo1FreqDepth: 195,
    lfo1GainDepth: 0.065,
    lfo2Rate: 0.058,
    lfo2FreqDepth: 75,
    lfo2GainDepth: 0.025,
    subFreq1: 110,
    subFreq2: 165,
    subCutoff: 240,
    subGain: 0,
    accentMinMs: 5500,
    accentMaxMs: 10500
  },
  mangrove: {
    surfCutoff: 360,
    surfQ: 0.65,
    surfGain: 0.135,
    lfo1Rate: 0.116,
    lfo1FreqDepth: 115,
    lfo1GainDepth: 0.042,
    lfo2Rate: 0.049,
    lfo2FreqDepth: 48,
    lfo2GainDepth: 0.018,
    subFreq1: 98,
    subFreq2: 147,
    subCutoff: 220,
    subGain: 0,
    accentMinMs: 4500,
    accentMaxMs: 9000
  },
  storm: {
    surfCutoff: 470,
    surfQ: 0.95,
    surfGain: 0.25,
    lfo1Rate: 0.162,
    lfo1FreqDepth: 225,
    lfo1GainDepth: 0.09,
    lfo2Rate: 0.068,
    lfo2FreqDepth: 95,
    lfo2GainDepth: 0.038,
    subFreq1: 65,
    subFreq2: 98,
    subCutoff: 150,
    subGain: 0,
    accentMinMs: 4800,
    accentMaxMs: 9500
  },
  wreck: {
    surfCutoff: 345,
    surfQ: 1.35,
    surfGain: 0.185,
    lfo1Rate: 0.122,
    lfo1FreqDepth: 130,
    lfo1GainDepth: 0.06,
    lfo2Rate: 0.052,
    lfo2FreqDepth: 55,
    lfo2GainDepth: 0.024,
    subFreq1: 73.42,
    subFreq2: 110,
    subCutoff: 180,
    subGain: 0,
    accentMinMs: 6000,
    accentMaxMs: 11500
  },
  abyss: {
    surfCutoff: 245,
    surfQ: 0.85,
    surfGain: 0.155,
    lfo1Rate: 0.106,
    lfo1FreqDepth: 75,
    lfo1GainDepth: 0.045,
    lfo2Rate: 0.045,
    lfo2FreqDepth: 35,
    lfo2GainDepth: 0.018,
    subFreq1: 58.27,
    subFreq2: 87.31,
    subCutoff: 165,
    subGain: 0.055,
    accentMinMs: 4600,
    accentMaxMs: 9200
  },
  aurora: {
    surfCutoff: 630,
    surfQ: 0.62,
    surfGain: 0.145,
    lfo1Rate: 0.126,
    lfo1FreqDepth: 185,
    lfo1GainDepth: 0.046,
    lfo2Rate: 0.054,
    lfo2FreqDepth: 70,
    lfo2GainDepth: 0.018,
    subFreq1: 293.66,
    subFreq2: 440,
    subCutoff: 880,
    subGain: 0.022,
    accentMinMs: 5800,
    accentMaxMs: 12000
  },
  celestial: {
    surfCutoff: 490,
    surfQ: 0.74,
    surfGain: 0.155,
    lfo1Rate: 0.114,
    lfo1FreqDepth: 165,
    lfo1GainDepth: 0.05,
    lfo2Rate: 0.048,
    lfo2FreqDepth: 65,
    lfo2GainDepth: 0.02,
    subFreq1: 130.81,
    subFreq2: 196.0,
    subCutoff: 460,
    subGain: 0.04,
    accentMinMs: 5800,
    accentMaxMs: 11500
  }
};

const TIME_SHADING: Record<TimeOfDay, { cutoffMult: number; gainMult: number }> = {
  dawn: { cutoffMult: 0.96, gainMult: 0.9 },
  day: { cutoffMult: 1.08, gainMult: 1.0 },
  dusk: { cutoffMult: 0.9, gainMult: 0.94 },
  night: { cutoffMult: 0.76, gainMult: 0.84 }
};

const AURORA_PENTATONIC_HZ = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];
const CELESTIAL_SCALE_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77];
const LURE_PENTATONIC_RATIOS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3];
const STREAK_MARIMBA_HZ = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function clamp01(v: number): number {
  return Number.isFinite(v) ? clamp(v, 0, 1) : 0;
}

function perceptualGain(vol01: number): number {
  const v = clamp01(vol01);
  return v <= 0 ? 0 : v * v;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function jitter(base: number, spreadRatio: number): number {
  return base * (1 + (Math.random() * 2 - 1) * spreadRatio);
}

function smoothParam(param: AudioParam, target: number, now: number, tau: number): void {
  const current = param.value;
  param.cancelScheduledValues(now);
  param.setValueAtTime(current, now);
  if (tau <= 0) {
    param.setValueAtTime(target, now);
  } else {
    param.setTargetAtTime(target, now, tau);
  }
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext || win.webkitAudioContext || null;
}

/**
 * Generates a stereo seamlessly-looping pink noise buffer using Paul Kellet's
 * refined 7-stage filter with equal-power loop crossfade to prevent clicks.
 */
function createSeamlessPinkNoiseBuffer(ctx: AudioContext, durationSec = 8): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(sampleRate * 2, Math.floor(sampleRate * durationSec));
  const fadeSamples = Math.min(Math.floor(sampleRate * 0.5), Math.floor(length * 0.2));
  const warmupSamples = 2048;
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    const tail = new Float32Array(fadeSamples);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    const nextPink = (): number => {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      return pink * 0.11;
    };

    for (let i = 0; i < warmupSamples; i++) {
      nextPink();
    }
    for (let i = 0; i < length; i++) {
      out[i] = clamp(nextPink(), -1, 1);
    }
    for (let i = 0; i < fadeSamples; i++) {
      tail[i] = clamp(nextPink(), -1, 1);
    }
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const fadeIn = Math.sin(t * Math.PI * 0.5);
      const fadeOut = Math.cos(t * Math.PI * 0.5);
      out[i] = out[i] * fadeIn + tail[i] * fadeOut;
    }
  }

  return buffer;
}

function createWhiteNoiseBuffer(ctx: AudioContext, durationSec = 2): AudioBuffer {
  const length = Math.max(ctx.sampleRate, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function createWarmNoiseBuffer(ctx: AudioContext, durationSec = 2.5): AudioBuffer {
  const length = Math.max(ctx.sampleRate, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.96300 * b1 + white * 0.2965164;
    b2 = 0.57000 * b2 + white * 1.0526913;
    data[i] = clamp((b0 + b1 + b2 + white * 0.1848) * 0.2, -1, 1);
  }
  return buffer;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private ambienceDuckGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private uiBus: GainNode | null = null;
  private readonly persistentNodes: AudioNode[] = [];

  private pinkLoopBuffer: AudioBuffer | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;
  private warmNoiseBuffer: AudioBuffer | null = null;

  private surfStarted = false;
  private surfLowpass: BiquadFilterNode | null = null;
  private surfSwellGain: GainNode | null = null;
  private swellLfo1: OscillatorNode | null = null;
  private swellLfo2: OscillatorNode | null = null;
  private lfo1FreqDepth: GainNode | null = null;
  private lfo1GainDepth: GainNode | null = null;
  private lfo2FreqDepth: GainNode | null = null;
  private lfo2GainDepth: GainNode | null = null;
  private subOsc1: OscillatorNode | null = null;
  private subOsc2: OscillatorNode | null = null;
  private subFilter: BiquadFilterNode | null = null;
  private subGain: GainNode | null = null;

  private enabled = true;
  private ambienceVolume = 0.65;
  private sfxVolume = 0.85;
  private currentSea: SeaId = 'coral';
  private currentTimeOfDay: TimeOfDay = 'day';
  private ambienceConfigured = false;
  private hasUserGesture = false;

  private lastReelTick = 0;
  private lastAuroraNoteIdx = -1;
  private lastCelestialNoteIdx = -1;
  private activeVoices = 0;
  private accentTimer: number | null = null;
  private suspendTimer: number | null = null;
  private gestureListenersBound = false;

  private readonly handleVisibilityChange = (): void => {
    if (this.isDocumentHidden()) {
      this.suspendGracefully();
    } else if (this.enabled && this.hasUserGesture) {
      this.resumeGracefully();
    }
  };

  private readonly handleFirstGesture = (): void => {
    this.hasUserGesture = true;
    this.removeGestureListeners();
    if (this.enabled && !this.isDocumentHidden()) {
      this.unlock();
    }
  };

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
    this.bindGestureListeners();
  }

  setEnabled(flag: boolean): void {
    const next = Boolean(flag);
    if (this.enabled === next) return;
    this.enabled = next;

    if (!this.enabled) {
      this.suspendGracefully();
      return;
    }

    if (!this.isDocumentHidden() && (this.ctx || this.hasUserGesture)) {
      this.resumeGracefully();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setAmbienceVolume(vol01: number): void {
    const next = clamp01(vol01);
    this.ambienceVolume = next;
    this.applyBusVolumes(false);

    if (next <= 0) {
      this.clearAccentTimer();
    } else if (this.shouldPlayAmbience() && this.accentTimer === null) {
      this.scheduleNextAccent(true);
    }
  }

  setSfxVolume(vol01: number): void {
    this.sfxVolume = clamp01(vol01);
    this.applyBusVolumes(false);
  }

  unlock(): void {
    this.hasUserGesture = true;
    this.removeGestureListeners();
    if (!this.enabled || this.isDocumentHidden()) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    this.clearSuspendTimer();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    this.applyBusVolumes(false);
    if (this.ambienceConfigured) {
      this.ensureAmbienceRunning(ctx);
    }
  }

  setSeaAmbience(seaId: SeaId, timeOfDay: TimeOfDay): void {
    const seaChanged = this.currentSea !== seaId || !this.ambienceConfigured;
    this.currentSea = seaId;
    this.currentTimeOfDay = timeOfDay;
    this.ambienceConfigured = true;

    if (!this.ctx) {
      if (this.enabled && this.hasUserGesture && !this.isDocumentHidden()) {
        const ctx = this.ensureContext();
        if (ctx) {
          this.ensureAmbienceRunning(ctx);
        }
      }
      return;
    }

    if (!this.surfStarted && this.enabled && !this.isDocumentHidden()) {
      this.ensureAmbienceRunning(this.ctx);
      return;
    }

    if (this.surfStarted) {
      this.applyAmbienceProfile('morph');
    }

    if (seaChanged && this.shouldPlayAmbience()) {
      this.scheduleNextAccent(true);
    }
  }

  private bindGestureListeners(): void {
    if (this.gestureListenersBound || typeof window === 'undefined') return;
    this.gestureListenersBound = true;
    const opts: AddEventListenerOptions = { capture: true, passive: true };
    window.addEventListener('pointerdown', this.handleFirstGesture, opts);
    window.addEventListener('keydown', this.handleFirstGesture, opts);
    window.addEventListener('touchstart', this.handleFirstGesture, opts);
    window.addEventListener('click', this.handleFirstGesture, opts);
  }

  private removeGestureListeners(): void {
    if (!this.gestureListenersBound || typeof window === 'undefined') return;
    this.gestureListenersBound = false;
    const opts: EventListenerOptions = { capture: true };
    window.removeEventListener('pointerdown', this.handleFirstGesture, opts);
    window.removeEventListener('keydown', this.handleFirstGesture, opts);
    window.removeEventListener('touchstart', this.handleFirstGesture, opts);
    window.removeEventListener('click', this.handleFirstGesture, opts);
  }

  private isDocumentHidden(): boolean {
    return typeof document !== 'undefined' && Boolean(document.hidden);
  }

  private clearSuspendTimer(): void {
    if (this.suspendTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
  }

  private clearAccentTimer(): void {
    if (this.accentTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.accentTimer);
      this.accentTimer = null;
    }
  }

  private shouldPlayAmbience(): boolean {
    return (
      this.enabled &&
      this.ambienceConfigured &&
      this.ambienceVolume > 0 &&
      !this.isDocumentHidden() &&
      this.ctx !== null &&
      this.ctx.state !== 'closed'
    );
  }

  private suspendGracefully(): void {
    this.clearAccentTimer();
    if (!this.ctx || !this.masterGain || this.ctx.state === 'closed') return;

    const now = this.ctx.currentTime;
    smoothParam(this.masterGain.gain, 0, now, 0.025);

    this.clearSuspendTimer();
    if (typeof window !== 'undefined') {
      this.suspendTimer = window.setTimeout(() => {
        this.suspendTimer = null;
        if ((!this.enabled || this.isDocumentHidden()) && this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      }, 140);
    }
  }

  private resumeGracefully(): void {
    this.clearSuspendTimer();
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.applyBusVolumes(false);

    if (this.ambienceConfigured) {
      this.ensureAmbienceRunning(ctx);
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx && this.ctx.state !== 'closed') {
      return this.ctx;
    }

    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    this.ctx = ctx;
    this.initBusGraph(ctx);
    this.pinkLoopBuffer = createSeamlessPinkNoiseBuffer(ctx, 8);
    this.whiteNoiseBuffer = createWhiteNoiseBuffer(ctx, 2);
    this.warmNoiseBuffer = createWarmNoiseBuffer(ctx, 2.5);
    return ctx;
  }

  private initBusGraph(ctx: AudioContext): void {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(LIMITER_THRESHOLD_DB, ctx.currentTime);
    compressor.knee.setValueAtTime(LIMITER_KNEE_DB, ctx.currentTime);
    compressor.ratio.setValueAtTime(LIMITER_RATIO, ctx.currentTime);
    compressor.attack.setValueAtTime(0.005, ctx.currentTime);
    compressor.release.setValueAtTime(0.16, ctx.currentTime);

    const masterGain = ctx.createGain();
    const ambienceBus = ctx.createGain();
    const ambienceDuckGain = ctx.createGain();
    const sfxBus = ctx.createGain();
    const uiBus = ctx.createGain();

    ambienceDuckGain.gain.setValueAtTime(1, ctx.currentTime);

    // Bus routing:
    // ambienceDuckGain -> ambienceBus -> masterGain -> compressor -> destination
    // sfxBus -> masterGain -> compressor -> destination
    // uiBus -> masterGain -> compressor -> destination
    ambienceDuckGain.connect(ambienceBus);
    ambienceBus.connect(masterGain);
    sfxBus.connect(masterGain);
    uiBus.connect(masterGain);
    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    this.persistentNodes.push(compressor);
    this.masterGain = masterGain;
    this.ambienceBus = ambienceBus;
    this.ambienceDuckGain = ambienceDuckGain;
    this.sfxBus = sfxBus;
    this.uiBus = uiBus;

    this.applyBusVolumes(true);
  }

  private applyBusVolumes(immediate: boolean): void {
    if (!this.ctx || !this.masterGain || !this.ambienceBus || !this.sfxBus || !this.uiBus) {
      return;
    }
    const now = this.ctx.currentTime;
    const tau = immediate ? 0 : 0.035;
    const masterTarget = this.enabled && !this.isDocumentHidden() ? MASTER_NOMINAL_GAIN : 0;
    const ambTarget = perceptualGain(this.ambienceVolume) * AMBIENCE_BUS_TRIM;
    const sfxCurve = perceptualGain(this.sfxVolume);

    smoothParam(this.masterGain.gain, masterTarget, now, immediate ? 0 : 0.025);
    smoothParam(this.ambienceBus.gain, ambTarget, now, tau);
    smoothParam(this.sfxBus.gain, sfxCurve * SFX_BUS_TRIM, now, tau);
    smoothParam(this.uiBus.gain, sfxCurve * UI_BUS_TRIM, now, tau);
  }

  private getBusDestination(bus: BusKind): AudioNode | null {
    if (bus === 'ambience') return this.ambienceDuckGain;
    if (bus === 'ui') return this.uiBus;
    return this.sfxBus;
  }

  private ensureAmbienceRunning(ctx: AudioContext): void {
    if (!this.surfStarted && this.pinkLoopBuffer && this.ambienceDuckGain) {
      this.startAmbienceBed(ctx);
    } else if (this.surfStarted) {
      this.applyAmbienceProfile('morph');
    }

    if (this.shouldPlayAmbience() && this.accentTimer === null) {
      this.scheduleNextAccent(true);
    }
  }

  private startAmbienceBed(ctx: AudioContext): void {
    if (this.surfStarted || !this.pinkLoopBuffer || !this.ambienceDuckGain) return;
    const now = ctx.currentTime;

    const surfSource = ctx.createBufferSource();
    surfSource.buffer = this.pinkLoopBuffer;
    surfSource.loop = true;

    const surfHighpass = ctx.createBiquadFilter();
    surfHighpass.type = 'highpass';
    surfHighpass.frequency.setValueAtTime(42, now);
    surfHighpass.Q.setValueAtTime(0.6, now);

    const surfLowpass = ctx.createBiquadFilter();
    surfLowpass.type = 'lowpass';

    const surfSwellGain = ctx.createGain();
    surfSwellGain.gain.setValueAtTime(0.0001, now);

    // Two slow incommensurate LFOs create natural 6-9s rolling surf swells that never feel mechanical.
    const swellLfo1 = ctx.createOscillator();
    swellLfo1.type = 'sine';
    const lfo1FreqDepth = ctx.createGain();
    const lfo1GainDepth = ctx.createGain();

    const swellLfo2 = ctx.createOscillator();
    swellLfo2.type = 'sine';
    const lfo2FreqDepth = ctx.createGain();
    const lfo2GainDepth = ctx.createGain();

    swellLfo1.connect(lfo1FreqDepth);
    swellLfo1.connect(lfo1GainDepth);
    lfo1FreqDepth.connect(surfLowpass.frequency);
    lfo1GainDepth.connect(surfSwellGain.gain);

    swellLfo2.connect(lfo2FreqDepth);
    swellLfo2.connect(lfo2GainDepth);
    lfo2FreqDepth.connect(surfLowpass.frequency);
    lfo2GainDepth.connect(surfSwellGain.gain);

    surfSource.connect(surfHighpass);
    surfHighpass.connect(surfLowpass);
    surfLowpass.connect(surfSwellGain);
    surfSwellGain.connect(this.ambienceDuckGain);

    // Subtle tonal bed for abyss / aurora / celestial (kept muted at 0 for natural sunlit/storm seas).
    const subOsc1 = ctx.createOscillator();
    const subOsc2 = ctx.createOscillator();
    subOsc1.type = 'sine';
    subOsc2.type = 'sine';

    const subFilter = ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.Q.setValueAtTime(0.7, now);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0, now);

    subOsc1.connect(subFilter);
    subOsc2.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(this.ambienceDuckGain);

    this.persistentNodes.push(surfSource, surfHighpass);
    this.surfLowpass = surfLowpass;
    this.surfSwellGain = surfSwellGain;
    this.swellLfo1 = swellLfo1;
    this.swellLfo2 = swellLfo2;
    this.lfo1FreqDepth = lfo1FreqDepth;
    this.lfo1GainDepth = lfo1GainDepth;
    this.lfo2FreqDepth = lfo2FreqDepth;
    this.lfo2GainDepth = lfo2GainDepth;
    this.subOsc1 = subOsc1;
    this.subOsc2 = subOsc2;
    this.subFilter = subFilter;
    this.subGain = subGain;
    this.surfStarted = true;

    this.applyAmbienceProfile('fadeIn');

    surfSource.start(now);
    swellLfo1.start(now);
    swellLfo2.start(now);
    subOsc1.start(now);
    subOsc2.start(now);
  }

  private applyAmbienceProfile(mode: 'fadeIn' | 'morph'): void {
    if (
      !this.ctx ||
      !this.surfLowpass ||
      !this.surfSwellGain ||
      !this.swellLfo1 ||
      !this.swellLfo2 ||
      !this.lfo1FreqDepth ||
      !this.lfo1GainDepth ||
      !this.lfo2FreqDepth ||
      !this.lfo2GainDepth ||
      !this.subOsc1 ||
      !this.subOsc2 ||
      !this.subFilter ||
      !this.subGain
    ) {
      return;
    }

    const now = this.ctx.currentTime;
    const isFadeIn = mode === 'fadeIn';
    const freqTau = isFadeIn ? 0 : 0.75;
    const gainTau = 0.75;
    const profile = SEA_PROFILES[this.currentSea];
    const shade = TIME_SHADING[this.currentTimeOfDay];

    const cutoff = Math.max(120, profile.surfCutoff * shade.cutoffMult);
    const freqDepth1 = Math.min(profile.lfo1FreqDepth * shade.cutoffMult, cutoff * 0.42);
    const freqDepth2 = Math.min(profile.lfo2FreqDepth * shade.cutoffMult, cutoff * 0.18);

    const baseGain = profile.surfGain * shade.gainMult;
    const gainDepth1 = Math.min(profile.lfo1GainDepth * shade.gainMult, baseGain * 0.4);
    const gainDepth2 = Math.min(profile.lfo2GainDepth * shade.gainMult, baseGain * 0.16);
    const subGainTarget = profile.subGain * (0.85 + 0.15 * shade.gainMult);

    smoothParam(this.surfLowpass.frequency, cutoff, now, freqTau);
    smoothParam(this.surfLowpass.Q, profile.surfQ, now, freqTau);
    smoothParam(this.swellLfo1.frequency, profile.lfo1Rate, now, freqTau);
    smoothParam(this.swellLfo2.frequency, profile.lfo2Rate, now, freqTau);
    smoothParam(this.lfo1FreqDepth.gain, freqDepth1, now, freqTau);
    smoothParam(this.lfo2FreqDepth.gain, freqDepth2, now, freqTau);
    smoothParam(this.subOsc1.frequency, profile.subFreq1, now, freqTau);
    smoothParam(this.subOsc2.frequency, profile.subFreq2, now, freqTau);
    smoothParam(this.subFilter.frequency, profile.subCutoff, now, freqTau);

    if (isFadeIn) {
      // Anchor all gain paths at exact 0 before blooming in so swell LFOs never invert phase.
      for (const [param, target] of [
        [this.surfSwellGain.gain, baseGain],
        [this.lfo1GainDepth.gain, gainDepth1],
        [this.lfo2GainDepth.gain, gainDepth2],
        [this.subGain.gain, subGainTarget]
      ] as const) {
        param.cancelScheduledValues(now);
        param.setValueAtTime(0, now);
        param.setTargetAtTime(target, now, gainTau);
      }
    } else {
      smoothParam(this.surfSwellGain.gain, baseGain, now, gainTau);
      smoothParam(this.lfo1GainDepth.gain, gainDepth1, now, gainTau);
      smoothParam(this.lfo2GainDepth.gain, gainDepth2, now, gainTau);
      smoothParam(this.subGain.gain, subGainTarget, now, gainTau);
    }
  }

  private duckAmbience(duckLevel: number, holdSec: number, releaseTau = 0.28): void {
    if (!this.ctx || !this.ambienceDuckGain) return;
    const now = this.ctx.currentTime;
    const target = clamp(duckLevel, 0.25, 1);
    const current = this.ambienceDuckGain.gain.value;
    this.ambienceDuckGain.gain.cancelScheduledValues(now);
    this.ambienceDuckGain.gain.setValueAtTime(current, now);
    this.ambienceDuckGain.gain.setTargetAtTime(target, now, 0.04);
    this.ambienceDuckGain.gain.setTargetAtTime(1, now + holdSec, releaseTau);
  }

  private scheduleNextAccent(initialShortDelay = false): void {
    this.clearAccentTimer();
    if (!this.shouldPlayAmbience() || typeof window === 'undefined') return;

    const profile = SEA_PROFILES[this.currentSea];
    const delayMs = initialShortDelay
      ? randRange(1800, 3600)
      : randRange(profile.accentMinMs, profile.accentMaxMs);

    this.accentTimer = window.setTimeout(() => {
      this.accentTimer = null;
      if (!this.shouldPlayAmbience()) return;
      if (this.ctx && this.ctx.state === 'running') {
        this.triggerSeaAccent();
      }
      this.scheduleNextAccent(false);
    }, delayMs);
  }

  private triggerSeaAccent(): void {
    const pan = randRange(-0.65, 0.65);

    switch (this.currentSea) {
      case 'coral': {
        const isDayOrDawn = this.currentTimeOfDay === 'day' || this.currentTimeOfDay === 'dawn';
        if (isDayOrDawn && Math.random() < 0.62) {
          this.playDistantSeagull(pan);
        } else {
          this.playGentleWaterLap(pan, 0.038);
        }
        break;
      }
      case 'mangrove': {
        if (Math.random() < 0.55) {
          this.playGentleWaterLap(pan, 0.042);
        } else {
          this.playSoftBreezeSwell(pan, 260, 440, 2.2, 0.032);
        }
        break;
      }
      case 'storm': {
        if (Math.random() < 0.72) {
          this.playSoftBreezeSwell(pan, 310, 720, 2.8, 0.052);
        } else {
          // Distant muffled deep swell roll
          this.playNoise({
            bus: 'ambience',
            kind: 'warm',
            duration: 2.3,
            volume: jitter(0.06, 0.15),
            attack: 0.55,
            filterType: 'bandpass',
            filterFreq: jitter(95, 0.12),
            filterEndFreq: 62,
            filterQ: 1.4,
            pan
          });
        }
        break;
      }
      case 'wreck': {
        if (Math.random() < 0.6) {
          this.playDistantHullCreak(pan);
        } else {
          this.playGentleWaterLap(pan, 0.036);
        }
        break;
      }
      case 'abyss': {
        const count = Math.random() < 0.45 ? 3 : 2;
        let offset = 0;
        for (let i = 0; i < count; i++) {
          this.playWaterPlop(randRange(210, 340), offset, randRange(0.022, 0.034), pan, 'ambience');
          offset += randRange(0.09, 0.18);
        }
        break;
      }
      case 'aurora': {
        this.playAuroraIceBell(pan);
        break;
      }
      case 'celestial': {
        this.playCelestialShimmer(pan);
        break;
      }
    }
  }

  private playDistantSeagull(pan: number): void {
    const calls = Math.random() < 0.45 ? 2 : 1;
    let delay = 0;
    for (let i = 0; i < calls; i++) {
      const ctx = this.ctx;
      const dest = this.getBusDestination('ambience');
      if (!ctx || !dest || this.activeVoices >= MAX_AMBIENT_VOICES) return;

      const start = ctx.currentTime + delay;
      const dur = randRange(0.46, 0.68);
      const peakFreq = randRange(1380, 1680);
      const endFreq = peakFreq * randRange(0.68, 0.78);
      const vol = randRange(0.018, 0.028) * (i === 0 ? 1 : 0.72);

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const mix = ctx.createGain();
      const osc2Gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(peakFreq * 0.84, start);
      osc1.frequency.exponentialRampToValueAtTime(peakFreq, start + dur * 0.28);
      osc1.frequency.exponentialRampToValueAtTime(endFreq, start + dur);

      osc2.frequency.setValueAtTime(peakFreq * 1.68, start);
      osc2.frequency.exponentialRampToValueAtTime(peakFreq * 2.0, start + dur * 0.28);
      osc2.frequency.exponentialRampToValueAtTime(endFreq * 2.0, start + dur);
      osc2Gain.gain.setValueAtTime(0.16, start);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1500, start);
      filter.Q.setValueAtTime(2.0, start);

      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(vol, start + dur * 0.22);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.96);
      env.gain.linearRampToValueAtTime(0, start + dur);

      osc1.connect(mix);
      osc2.connect(osc2Gain);
      osc2Gain.connect(mix);
      mix.connect(filter);
      filter.connect(env);

      const cleanupNodes: AudioNode[] = [osc1, osc2, osc2Gain, mix, filter, env];
      this.connectWithPan(ctx, env, dest, pan, cleanupNodes);

      this.trackVoiceCleanup(osc1, cleanupNodes);
      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + dur + 0.02);
      osc2.stop(start + dur + 0.02);

      delay += dur + randRange(0.22, 0.42);
    }
  }

  private playGentleWaterLap(pan: number, baseVol: number): void {
    const laps = Math.random() < 0.5 ? 2 : 1;
    let offset = 0;
    for (let i = 0; i < laps; i++) {
      this.playNoise({
        bus: 'ambience',
        kind: 'warm',
        duration: randRange(0.32, 0.52),
        volume: jitter(baseVol, 0.18),
        delay: offset,
        attack: 0.08,
        filterType: 'bandpass',
        filterFreq: randRange(380, 620),
        filterEndFreq: randRange(210, 320),
        filterQ: 1.5,
        pan
      });
      if (i === 0 && Math.random() < 0.65) {
        this.playWaterPlop(randRange(260, 380), offset + 0.05, baseVol * 0.45, pan, 'ambience');
      }
      offset += randRange(0.24, 0.42);
    }
  }

  private playSoftBreezeSwell(
    pan: number,
    lowFreq: number,
    highFreq: number,
    duration: number,
    volume: number
  ): void {
    const ctx = this.ctx;
    const dest = this.getBusDestination('ambience');
    if (!ctx || !dest || !this.warmNoiseBuffer || this.activeVoices >= MAX_AMBIENT_VOICES) return;

    const start = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.warmNoiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.6, start);
    filter.frequency.setValueAtTime(lowFreq, start);
    filter.frequency.exponentialRampToValueAtTime(highFreq, start + duration * 0.45);
    filter.frequency.exponentialRampToValueAtTime(lowFreq * 0.88, start + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(jitter(volume, 0.15), start + duration * 0.38);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.96);
    env.gain.linearRampToValueAtTime(0, start + duration);

    src.connect(filter);
    filter.connect(env);

    const cleanupNodes: AudioNode[] = [src, filter, env];
    this.connectWithPan(ctx, env, dest, pan, cleanupNodes);
    this.trackVoiceCleanup(src, cleanupNodes);

    const offset = Math.random() * Math.max(0.1, this.warmNoiseBuffer.duration - 0.2);
    src.start(start, offset);
    src.stop(start + duration + 0.02);
  }

  private playDistantHullCreak(pan: number): void {
    const base = randRange(122, 168);
    const end = base * randRange(0.74, 0.86);
    const dur = randRange(0.68, 1.05);
    const vol = randRange(0.02, 0.03);

    this.playTone({
      bus: 'ambience',
      type: 'triangle',
      freq: base,
      endFreq: end,
      duration: dur,
      volume: vol,
      attack: dur * 0.28,
      filterType: 'bandpass',
      filterFreq: base * 2.5,
      filterEndFreq: end * 2.1,
      filterQ: 4.2,
      pan
    });
    this.playTone({
      bus: 'ambience',
      type: 'sine',
      freq: base * 1.045,
      endFreq: end * 1.03,
      duration: dur * 0.92,
      volume: vol * 0.7,
      delay: 0.03,
      attack: dur * 0.3,
      filterType: 'bandpass',
      filterFreq: base * 2.3,
      filterQ: 3.5,
      pan
    });
  }

  private playAuroraIceBell(pan: number): void {
    let idx = Math.floor(Math.random() * AURORA_PENTATONIC_HZ.length);
    if (idx === this.lastAuroraNoteIdx) {
      idx = (idx + 1) % AURORA_PENTATONIC_HZ.length;
    }
    this.lastAuroraNoteIdx = idx;
    const freq = AURORA_PENTATONIC_HZ[idx];

    this.playBell({
      bus: 'ambience',
      freq,
      duration: randRange(2.1, 2.9),
      volume: randRange(0.017, 0.025),
      attack: 0.02,
      harmonicRatio: 2.0,
      harmonicGain: 0.14,
      partialRatio: 2.756,
      partialGain: 0.12,
      pan
    });
  }

  private playCelestialShimmer(pan: number): void {
    let idx = Math.floor(Math.random() * (CELESTIAL_SCALE_HZ.length - 2));
    if (idx === this.lastCelestialNoteIdx) {
      idx = (idx + 1) % (CELESTIAL_SCALE_HZ.length - 2);
    }
    this.lastCelestialNoteIdx = idx;
    const f1 = CELESTIAL_SCALE_HZ[idx];
    const f2 = CELESTIAL_SCALE_HZ[idx + 2];
    const dur = randRange(2.4, 3.2);
    const vol = randRange(0.016, 0.024);

    this.playTone({
      bus: 'ambience',
      type: 'sine',
      freq: f1,
      duration: dur,
      volume: vol,
      attack: 0.6,
      pan: clamp(pan - 0.18, -0.85, 0.85)
    });
    this.playTone({
      bus: 'ambience',
      type: 'triangle',
      freq: f2 * 1.002,
      duration: dur * 0.95,
      volume: vol * 0.65,
      delay: 0.14,
      attack: 0.65,
      filterType: 'lowpass',
      filterFreq: 1800,
      pan: clamp(pan + 0.18, -0.85, 0.85)
    });
  }

  private prepareSfxPlayback(bus: BusKind = 'sfx'): AudioContext | null {
    if (!this.enabled || this.isDocumentHidden()) return null;
    if (bus !== 'ambience' && this.sfxVolume <= 0) return null;
    if (!this.hasUserGesture && !this.ctx && bus !== 'ui') {
      // Avoid creating an autoplay-locked AudioContext before the first user interaction.
      return null;
    }

    const ctx = this.ensureContext();
    if (!ctx) return null;

    if (ctx.state === 'suspended') {
      if (!this.hasUserGesture && bus !== 'ui') {
        return null;
      }
      ctx.resume().catch(() => {});
    }

    if (this.ambienceConfigured && !this.surfStarted && this.hasUserGesture) {
      this.ensureAmbienceRunning(ctx);
    }
    return ctx;
  }

  private connectWithPan(
    ctx: AudioContext,
    source: AudioNode,
    dest: AudioNode,
    pan: number | undefined,
    cleanupNodes: AudioNode[]
  ): void {
    if (pan !== undefined && Math.abs(pan) > 0.01 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(clamp(pan, -1, 1), ctx.currentTime);
      source.connect(panner);
      panner.connect(dest);
      cleanupNodes.push(panner);
    } else {
      source.connect(dest);
    }
  }

  private trackVoiceCleanup(source: AudioScheduledSourceNode, nodes: AudioNode[]): void {
    this.activeVoices += 1;
    let cleaned = false;
    source.onended = () => {
      if (cleaned) return;
      cleaned = true;
      source.onended = null;
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {
          // Ignore nodes already disconnected during shutdown.
        }
      }
    };
  }

  private playTone(opts: ToneVoiceOptions): void {
    const bus = opts.bus ?? 'sfx';
    const ctx = bus === 'ambience' ? this.ctx : this.prepareSfxPlayback(bus);
    const dest = this.getBusDestination(bus);
    if (!ctx || !dest) return;

    const voiceCap = opts.priority ? MAX_SFX_VOICES : bus === 'ambience' ? MAX_AMBIENT_VOICES : MAX_SFX_VOICES - 8;
    if (this.activeVoices >= voiceCap) return;

    const start = Math.max(ctx.currentTime, ctx.currentTime + (opts.delay ?? 0));
    const dur = Math.max(0.012, opts.duration);
    const attack = clamp(opts.attack ?? Math.min(0.012, dur * 0.18), 0.002, dur * 0.65);
    const peakVol = Math.max(0.0002, opts.volume);

    const osc = ctx.createOscillator();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(20, opts.freq), start);
    if (opts.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), start + dur);
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peakVol, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.96);
    env.gain.linearRampToValueAtTime(0, start + dur);

    const cleanupNodes: AudioNode[] = [osc, env];
    let tail: AudioNode = osc;

    if (opts.filterType && opts.filterFreq !== undefined) {
      const filter = ctx.createBiquadFilter();
      filter.type = opts.filterType;
      filter.frequency.setValueAtTime(Math.max(30, opts.filterFreq), start);
      if (opts.filterEndFreq !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(30, opts.filterEndFreq), start + dur);
      }
      if (opts.filterQ !== undefined) {
        filter.Q.setValueAtTime(opts.filterQ, start);
      }
      tail.connect(filter);
      tail = filter;
      cleanupNodes.push(filter);
    }

    tail.connect(env);
    this.connectWithPan(ctx, env, dest, opts.pan, cleanupNodes);
    this.trackVoiceCleanup(osc, cleanupNodes);

    osc.start(start);
    osc.stop(start + dur + 0.015);
  }

  private playNoise(opts: NoiseVoiceOptions): void {
    const bus = opts.bus ?? 'sfx';
    const ctx = bus === 'ambience' ? this.ctx : this.prepareSfxPlayback(bus);
    const dest = this.getBusDestination(bus);
    if (!ctx || !dest) return;

    const buffer = opts.kind === 'warm' ? this.warmNoiseBuffer : this.whiteNoiseBuffer;
    if (!buffer) return;

    const voiceCap = opts.priority ? MAX_SFX_VOICES : bus === 'ambience' ? MAX_AMBIENT_VOICES : MAX_SFX_VOICES - 8;
    if (this.activeVoices >= voiceCap) return;

    const start = Math.max(ctx.currentTime, ctx.currentTime + (opts.delay ?? 0));
    const dur = Math.max(0.01, opts.duration);
    const attack = clamp(opts.attack ?? Math.min(0.012, dur * 0.2), 0.0015, dur * 0.65);
    const peakVol = Math.max(0.0002, opts.volume);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    if (dur >= buffer.duration - 0.05) {
      src.loop = true;
    }

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType ?? 'bandpass';
    filter.frequency.setValueAtTime(Math.max(30, opts.filterFreq), start);
    if (opts.filterEndFreq !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(30, opts.filterEndFreq), start + dur);
    }
    filter.Q.setValueAtTime(opts.filterQ ?? 1.2, start);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peakVol, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.96);
    env.gain.linearRampToValueAtTime(0, start + dur);

    src.connect(filter);
    filter.connect(env);

    const cleanupNodes: AudioNode[] = [src, filter, env];
    this.connectWithPan(ctx, env, dest, opts.pan, cleanupNodes);
    this.trackVoiceCleanup(src, cleanupNodes);

    const maxOffset = Math.max(0, buffer.duration - Math.min(dur, buffer.duration - 0.05) - 0.02);
    const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;
    src.start(start, offset);
    src.stop(start + dur + 0.015);
  }

  private playBell(opts: BellVoiceOptions): void {
    const bus = opts.bus ?? 'sfx';
    const attack = opts.attack ?? 0.005;
    this.playTone({
      bus,
      type: 'sine',
      freq: opts.freq,
      duration: opts.duration,
      volume: opts.volume,
      delay: opts.delay,
      attack,
      pan: opts.pan,
      priority: opts.priority
    });

    if (opts.harmonicRatio && opts.harmonicGain) {
      this.playTone({
        bus,
        type: 'triangle',
        freq: opts.freq * opts.harmonicRatio,
        duration: opts.duration * 0.72,
        volume: opts.volume * opts.harmonicGain,
        delay: opts.delay,
        attack,
        filterType: 'lowpass',
        filterFreq: Math.min(6200, opts.freq * opts.harmonicRatio * 1.8),
        pan: opts.pan,
        priority: opts.priority
      });
    }

    if (opts.partialRatio && opts.partialGain) {
      this.playTone({
        bus,
        type: 'sine',
        freq: opts.freq * opts.partialRatio,
        duration: opts.duration * 0.45,
        volume: opts.volume * opts.partialGain,
        delay: opts.delay,
        attack: attack * 0.8,
        pan: opts.pan,
        priority: opts.priority
      });
    }
  }

  private playHarpPluck(
    freq: number,
    delay: number,
    duration: number,
    volume: number,
    pan?: number,
    priority = true
  ): void {
    this.playTone({
      type: 'sine',
      freq,
      duration,
      volume,
      delay,
      attack: 0.006,
      pan,
      priority
    });
    this.playTone({
      type: 'triangle',
      freq: freq * 2,
      duration: duration * 0.52,
      volume: volume * 0.24,
      delay,
      attack: 0.004,
      filterType: 'lowpass',
      filterFreq: Math.min(4400, freq * 3.4),
      pan,
      priority
    });
  }

  private playWaterPlop(
    baseFreq: number,
    delay: number,
    volume: number,
    pan?: number,
    bus: BusKind = 'sfx'
  ): void {
    this.playTone({
      bus,
      type: 'sine',
      freq: baseFreq,
      endFreq: baseFreq * randRange(2.05, 2.45),
      duration: randRange(0.048, 0.07),
      volume,
      delay,
      attack: 0.005,
      filterType: 'lowpass',
      filterFreq: 1800,
      pan
    });
  }

  private playBrassVoice(opts: BrassVoiceOptions): void {
    const bus = opts.bus ?? 'sfx';
    const ctx = this.prepareSfxPlayback(bus);
    const dest = this.getBusDestination(bus);
    if (!ctx || !dest) return;

    const voiceCap = opts.priority ? MAX_SFX_VOICES : MAX_SFX_VOICES - 8;
    if (this.activeVoices >= voiceCap) return;

    const start = Math.max(ctx.currentTime, ctx.currentTime + (opts.delay ?? 0));
    const dur = Math.max(0.08, opts.duration);
    const attack = clamp(opts.attack, 0.008, dur * 0.65);
    const hold = clamp(opts.hold ?? 0, 0, Math.max(0, dur * 0.82 - attack));
    const releaseStart = start + attack + hold;
    const peakTime = start + attack + hold * 0.65;
    const peakVol = Math.max(0.0002, opts.volume);

    const osc = ctx.createOscillator();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(20, opts.freq), start);
    if (opts.endFreq !== undefined) {
      const glideEnd =
        opts.pitchBendTime !== undefined
          ? start + clamp(opts.pitchBendTime, 0.01, dur)
          : start + dur;
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), glideEnd);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(opts.filterQ ?? 0.95, start);
    filter.frequency.setValueAtTime(Math.max(30, opts.filterStartFreq), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, opts.filterPeakFreq), peakTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, opts.filterEndFreq), start + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peakVol, start + attack);
    if (hold > 0.005) {
      env.gain.linearRampToValueAtTime(peakVol * 0.92, releaseStart);
    }
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.96);
    env.gain.linearRampToValueAtTime(0, start + dur);

    osc.connect(filter);
    filter.connect(env);

    const cleanupNodes: AudioNode[] = [osc, filter, env];
    this.connectWithPan(ctx, env, dest, opts.pan, cleanupNodes);
    this.trackVoiceCleanup(osc, cleanupNodes);

    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private playMarimbaNote(
    freq: number,
    delay: number,
    duration: number,
    volume: number,
    pan?: number
  ): void {
    this.playTone({
      bus: 'ui',
      type: 'sine',
      freq,
      duration,
      volume,
      delay,
      attack: 0.003,
      pan,
      priority: true
    });
    // Signature wooden marimba 4th-harmonic knock overtone
    this.playTone({
      bus: 'ui',
      type: 'triangle',
      freq: freq * 3.98,
      duration: Math.min(0.048, duration * 0.24),
      volume: volume * 0.25,
      delay,
      attack: 0.002,
      filterType: 'lowpass',
      filterFreq: Math.min(4600, freq * 5.2),
      pan,
      priority: true
    });
    this.playNoise({
      bus: 'ui',
      kind: 'warm',
      duration: 0.013,
      volume: volume * 0.2,
      delay,
      attack: 0.0015,
      filterType: 'bandpass',
      filterFreq: 1120,
      filterQ: 2.0,
      pan,
      priority: true
    });
  }

  // ==================== Public Tactile Foley SFX ====================

  playCast(): void {
    const pitch = jitter(1, 0.05);
    const gain = jitter(1, 0.08);

    // Woody rod-flex thump
    this.playTone({
      type: 'triangle',
      freq: 178 * pitch,
      endFreq: 76 * pitch,
      duration: 0.115,
      volume: 0.13 * gain,
      attack: 0.008,
      filterType: 'lowpass',
      filterFreq: 520
    });

    // Crisp swept rod whip whoosh
    this.playNoise({
      kind: 'white',
      duration: 0.21,
      volume: 0.11 * gain,
      delay: 0.015,
      attack: 0.065,
      filterType: 'bandpass',
      filterFreq: 520 * pitch,
      filterEndFreq: 2650 * pitch,
      filterQ: 2.4
    });

    // Subtle nylon line release air zip
    this.playNoise({
      kind: 'white',
      duration: 0.12,
      volume: 0.032 * gain,
      delay: 0.085,
      attack: 0.015,
      filterType: 'bandpass',
      filterFreq: 3400 * pitch,
      filterEndFreq: 1800 * pitch,
      filterQ: 1.8
    });
  }

  playSplash(perfect = false): void {
    const pitch = jitter(1, 0.06);
    const gain = jitter(1, 0.08);

    // Submerged cavity plunge thump
    this.playTone({
      type: 'sine',
      freq: 275 * pitch,
      endFreq: 88 * pitch,
      duration: 0.135,
      volume: 0.13 * gain,
      attack: 0.006
    });

    // Water entry spray
    this.playNoise({
      kind: 'warm',
      duration: 0.3,
      volume: 0.16 * gain,
      attack: 0.012,
      filterType: 'bandpass',
      filterFreq: 1450 * pitch,
      filterEndFreq: 420 * pitch,
      filterQ: 1.05
    });

    // Rising water bubble drop
    this.playWaterPlop(330 * pitch, 0.058, 0.095 * gain);

    if (perfect) {
      // Clean warm bell harmonic confirmation
      this.playBell({
        freq: 783.99, // G5
        duration: 0.3,
        volume: 0.09,
        delay: 0.055,
        harmonicRatio: 2,
        harmonicGain: 0.2,
        partialRatio: 3,
        partialGain: 0.08,
        priority: true
      });
      this.playBell({
        freq: 1174.66, // D6
        duration: 0.42,
        volume: 0.085,
        delay: 0.125,
        harmonicRatio: 2,
        harmonicGain: 0.18,
        priority: true
      });
    }
  }

  playChum(): void {
    const count = 4 + (Math.random() < 0.5 ? 1 : 0);
    // Light scatter rustle
    this.playNoise({
      kind: 'white',
      duration: 0.08,
      volume: 0.04,
      attack: 0.01,
      filterType: 'bandpass',
      filterFreq: 1950,
      filterEndFreq: 1200,
      filterQ: 1.5
    });

    let offset = 0.015;
    for (let i = 0; i < count; i++) {
      const pan = randRange(-0.35, 0.35);
      const base = randRange(235, 395);
      this.playWaterPlop(base, offset, randRange(0.068, 0.095), pan);
      this.playNoise({
        kind: 'warm',
        duration: 0.075,
        volume: randRange(0.04, 0.062),
        delay: offset,
        attack: 0.008,
        filterType: 'bandpass',
        filterFreq: randRange(750, 1250),
        filterEndFreq: 380,
        filterQ: 1.3,
        pan
      });
      offset += randRange(0.048, 0.078);
    }
  }

  playLureTwitch(combo: number): void {
    const step = clamp(Math.floor(Number.isFinite(combo) ? combo : 0), 0, LURE_PENTATONIC_RATIOS.length - 1);
    const musicalFreq = 329.63 * LURE_PENTATONIC_RATIOS[step] * jitter(1, 0.012);
    const gain = jitter(1, 0.07);

    // Popper cup water bloop
    this.playTone({
      type: 'sine',
      freq: musicalFreq * 0.72,
      endFreq: musicalFreq * 1.16,
      duration: 0.085,
      volume: 0.1 * gain,
      attack: 0.006
    });

    // Crisp surface water rip
    this.playNoise({
      kind: 'white',
      duration: 0.095,
      volume: 0.068 * gain,
      attack: 0.008,
      filterType: 'bandpass',
      filterFreq: 1150 + step * 145,
      filterEndFreq: 680 + step * 80,
      filterQ: 1.5
    });

    if (step >= 2) {
      this.playTone({
        type: 'triangle',
        freq: musicalFreq * 2,
        duration: 0.13,
        volume: Math.min(0.065, 0.024 + step * 0.005) * gain,
        delay: 0.015,
        attack: 0.005,
        filterType: 'lowpass',
        filterFreq: 3200
      });
    }
  }

  playNibble(): void {
    const pitch = jitter(1, 0.07);
    const gain = jitter(1, 0.12);

    // Soft submerged bobber dip thump
    this.playTone({
      type: 'sine',
      freq: 225 * pitch,
      endFreq: 128 * pitch,
      duration: 0.09,
      volume: 0.085 * gain,
      attack: 0.007,
      filterType: 'lowpass',
      filterFreq: 640
    });
    this.playNoise({
      kind: 'warm',
      duration: 0.065,
      volume: 0.036 * gain,
      delay: 0.01,
      attack: 0.008,
      filterType: 'bandpass',
      filterFreq: 520 * pitch,
      filterEndFreq: 280 * pitch,
      filterQ: 1.3
    });
  }

  playBiteAlert(): void {
    this.duckAmbience(0.62, 0.35, 0.25);

    // Energetic strike splash
    this.playNoise({
      kind: 'warm',
      duration: 0.19,
      volume: 0.14,
      attack: 0.008,
      filterType: 'bandpass',
      filterFreq: 1380,
      filterEndFreq: 480,
      filterQ: 1.1,
      priority: true
    });
    this.playTone({
      type: 'sine',
      freq: 250,
      endFreq: 95,
      duration: 0.105,
      volume: 0.12,
      attack: 0.004,
      priority: true
    });

    // Urgent crisp double nautical brass-bell ping (pure sine + triangle bell partials, no square waves)
    this.playBell({
      freq: 880, // A5
      duration: 0.24,
      volume: 0.14,
      delay: 0.0,
      attack: 0.003,
      harmonicRatio: 2.0,
      harmonicGain: 0.3,
      partialRatio: 2.756,
      partialGain: 0.14,
      priority: true
    });
    this.playBell({
      freq: 1318.51, // E6
      duration: 0.34,
      volume: 0.155,
      delay: 0.092,
      attack: 0.003,
      harmonicRatio: 2.0,
      harmonicGain: 0.28,
      partialRatio: 2.756,
      partialGain: 0.13,
      priority: true
    });
  }

  playFishOn(perfect = false): void {
    const pitch = jitter(1, 0.025);

    // Heavy strike water eruption
    this.playTone({
      type: 'sine',
      freq: 165 * pitch,
      endFreq: 56 * pitch,
      duration: 0.2,
      volume: 0.18,
      attack: 0.005,
      priority: true
    });
    this.playNoise({
      kind: 'warm',
      duration: 0.31,
      volume: 0.19,
      attack: 0.01,
      filterType: 'bandpass',
      filterFreq: 1120,
      filterEndFreq: 340,
      filterQ: 1.0,
      priority: true
    });
    this.playNoise({
      kind: 'white',
      duration: 0.16,
      volume: 0.075,
      delay: 0.02,
      attack: 0.008,
      filterType: 'bandpass',
      filterFreq: 2600,
      filterEndFreq: 1150,
      filterQ: 1.4,
      priority: true
    });

    // Taut rod & line hookset chord (warm rising fifth)
    this.playTone({
      type: 'triangle',
      freq: 277.18 * pitch,
      endFreq: 293.66 * pitch, // settles into D4
      duration: 0.28,
      volume: 0.125,
      delay: 0.02,
      attack: 0.01,
      filterType: 'lowpass',
      filterFreq: 1650,
      priority: true
    });
    this.playTone({
      type: 'triangle',
      freq: 415.3 * pitch,
      endFreq: 440.0 * pitch, // settles into A4
      duration: 0.32,
      volume: 0.12,
      delay: 0.055,
      attack: 0.01,
      filterType: 'lowpass',
      filterFreq: 2200,
      priority: true
    });

    if (perfect) {
      this.playBell({
        freq: 587.33, // D5
        duration: 0.32,
        volume: 0.1,
        delay: 0.09,
        harmonicRatio: 2,
        harmonicGain: 0.22,
        priority: true
      });
      this.playBell({
        freq: 880.0, // A5
        duration: 0.42,
        volume: 0.115,
        delay: 0.145,
        harmonicRatio: 2,
        harmonicGain: 0.24,
        partialRatio: 2.756,
        partialGain: 0.09,
        priority: true
      });
    }
  }

  playReelTick(tension: number, sprinting = false): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const clampedTension = clamp(Number.isFinite(tension) ? tension : 0, 0, 100);
    const tNorm = clampedTension / 100;

    const minInterval = sprinting
      ? 46 - tNorm * 14 + randRange(-3, 3)
      : 108 - tNorm * 34 + randRange(-5, 5);

    if (nowMs - this.lastReelTick < minInterval) return;
    this.lastReelTick = nowMs;

    const pitchVar = jitter(1, 0.035);
    const volVar = jitter(1, 0.1);

    if (sprinting) {
      // Crisp high-speed mechanical drag-clicker ratchet
      const clickFreq = (1420 + tNorm * 780) * pitchVar;
      this.playTone({
        type: 'triangle',
        freq: clickFreq,
        endFreq: clickFreq * 0.84,
        duration: 0.02,
        volume: (0.068 + tNorm * 0.025) * volVar,
        attack: 0.002,
        filterType: 'bandpass',
        filterFreq: clickFreq * 1.15,
        filterQ: 2.6
      });
      this.playNoise({
        kind: 'white',
        duration: 0.011,
        volume: (0.042 + tNorm * 0.016) * volVar,
        attack: 0.002,
        filterType: 'highpass',
        filterFreq: 3400 + tNorm * 900,
        filterQ: 1.2
      });
    } else {
      // Softer physical brass/alloy gear click during normal reeling
      const gearFreq = (560 + tNorm * 380) * pitchVar;
      this.playTone({
        type: 'sine',
        freq: gearFreq,
        endFreq: gearFreq * 0.78,
        duration: 0.024,
        volume: (0.046 + tNorm * 0.02) * volVar,
        attack: 0.0025
      });
      this.playNoise({
        kind: 'white',
        duration: 0.012,
        volume: (0.022 + tNorm * 0.012) * volVar,
        attack: 0.002,
        filterType: 'bandpass',
        filterFreq: 2100 + tNorm * 700,
        filterQ: 2.4
      });
    }
  }

  playCounterSuccess(): void {
    this.duckAmbience(0.58, 0.45, 0.3);

    // Deep resonant wood & brass parry impact
    this.playTone({
      type: 'sine',
      freq: 205,
      endFreq: 68,
      duration: 0.16,
      volume: 0.19,
      attack: 0.004,
      priority: true
    });
    this.playNoise({
      kind: 'warm',
      duration: 0.055,
      volume: 0.12,
      attack: 0.003,
      filterType: 'bandpass',
      filterFreq: 1650,
      filterEndFreq: 820,
      filterQ: 2.4,
      priority: true
    });

    // Crisp rising harmonic chime (E5 -> B5 -> E6)
    this.playBell({
      freq: 659.25,
      duration: 0.28,
      volume: 0.125,
      delay: 0.02,
      harmonicRatio: 2.0,
      harmonicGain: 0.25,
      priority: true
    });
    this.playBell({
      freq: 987.77,
      duration: 0.36,
      volume: 0.135,
      delay: 0.085,
      harmonicRatio: 2.0,
      harmonicGain: 0.24,
      partialRatio: 2.756,
      partialGain: 0.1,
      priority: true
    });
    this.playBell({
      freq: 1318.51,
      duration: 0.46,
      volume: 0.1,
      delay: 0.145,
      harmonicRatio: 2.0,
      harmonicGain: 0.16,
      priority: true
    });
  }

  playFuryBurst(): void {
    this.duckAmbience(0.48, 0.65, 0.4);

    // Mighty ocean surge + deep sub boom
    this.playTone({
      type: 'sine',
      freq: 118,
      endFreq: 46,
      duration: 0.38,
      volume: 0.21,
      attack: 0.012,
      priority: true
    });
    this.playNoise({
      kind: 'warm',
      duration: 0.56,
      volume: 0.22,
      attack: 0.09,
      filterType: 'bandpass',
      filterFreq: 260,
      filterEndFreq: 980,
      filterQ: 1.0,
      priority: true
    });

    // Warm triumphant brass fifth + ninth swell (smoothly lowpassed, never buzzy)
    const chord = [
      { freq: 130.81, vol: 0.11, pan: -0.15 }, // C3
      { freq: 196.0, vol: 0.115, pan: 0.15 }, // G3
      { freq: 261.63, vol: 0.105, pan: -0.25 }, // C4
      { freq: 392.0, vol: 0.095, pan: 0.25 } // G4
    ];
    for (const note of chord) {
      this.playTone({
        type: 'sawtooth',
        freq: note.freq * 0.996,
        endFreq: note.freq,
        duration: 0.66,
        volume: note.vol * 0.58,
        delay: 0.03,
        attack: 0.09,
        filterType: 'lowpass',
        filterFreq: 520,
        filterEndFreq: 1450,
        filterQ: 0.9,
        pan: note.pan,
        priority: true
      });
      this.playTone({
        type: 'triangle',
        freq: note.freq * 1.003,
        duration: 0.68,
        volume: note.vol,
        delay: 0.03,
        attack: 0.08,
        filterType: 'lowpass',
        filterFreq: 1650,
        pan: -note.pan,
        priority: true
      });
    }

    // Bright crowning fifth sparkle
    this.playBell({
      freq: 587.33, // D5
      duration: 0.44,
      volume: 0.09,
      delay: 0.1,
      harmonicRatio: 2,
      harmonicGain: 0.2,
      priority: true
    });
    this.playBell({
      freq: 783.99, // G5
      duration: 0.56,
      volume: 0.11,
      delay: 0.16,
      harmonicRatio: 2,
      harmonicGain: 0.22,
      priority: true
    });
  }

  playCatchFanfare(tierIndex: number): void {
    const tier = Math.max(0, Math.floor(Number.isFinite(tierIndex) ? tierIndex : 0));

    if (tier <= 1) {
      // Gentle, warm 3-note nautical marimba/harp chime for common/uncommon catches
      const notes = [392.0, 493.88, 587.33]; // G4, B4, D5
      notes.forEach((n, i) => {
        const isLast = i === notes.length - 1;
        this.playHarpPluck(n, i * 0.082, isLast ? 0.44 : 0.26, 0.115, (i - 1) * 0.15);
      });
      return;
    }

    if (tier === 2) {
      // Bright 4-note sunlit harp arpeggio (Rare)
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      this.playTone({
        type: 'sine',
        freq: 261.63,
        duration: 0.52,
        volume: 0.085,
        attack: 0.02,
        priority: true
      });
      notes.forEach((n, i) => {
        const isLast = i === notes.length - 1;
        this.playHarpPluck(n, i * 0.075, isLast ? 0.52 : 0.28, 0.12, (i - 1.5) * 0.15);
      });
      return;
    }

    if (tier === 3) {
      // Lush 5-note nautical harp + warm marimba fanfare (Epic)
      this.duckAmbience(0.65, 0.6, 0.35);
      const notes = [587.33, 739.99, 880.0, 987.77, 1174.66]; // D5, F#5, A5, B5, D6
      this.playTone({
        type: 'triangle',
        freq: 293.66, // D4 warm bass
        duration: 0.72,
        volume: 0.095,
        attack: 0.025,
        filterType: 'lowpass',
        filterFreq: 900,
        priority: true
      });
      notes.forEach((n, i) => {
        const isLast = i === notes.length - 1;
        this.playHarpPluck(n, i * 0.072, isLast ? 0.62 : 0.32, 0.125, (i - 2) * 0.14);
      });
      return;
    }

    if (tier === 4) {
      // Rich 6-note Legendary harmonic fanfare
      this.duckAmbience(0.55, 0.85, 0.4);
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98]; // C5, E5, G5, B5, D6, G6
      this.playTone({
        type: 'triangle',
        freq: 261.63,
        duration: 0.92,
        volume: 0.1,
        attack: 0.04,
        filterType: 'lowpass',
        filterFreq: 1000,
        pan: -0.2,
        priority: true
      });
      this.playTone({
        type: 'sine',
        freq: 392.0,
        duration: 0.92,
        volume: 0.09,
        delay: 0.04,
        attack: 0.04,
        pan: 0.2,
        priority: true
      });
      notes.forEach((n, i) => {
        const isLast = i === notes.length - 1;
        this.playHarpPluck(n, i * 0.072, isLast ? 0.78 : 0.36, 0.128, (i - 2.5) * 0.14);
        if (isLast) {
          this.playBell({
            freq: n,
            duration: 0.85,
            volume: 0.075,
            delay: i * 0.072,
            harmonicRatio: 2,
            harmonicGain: 0.16,
            priority: true
          });
        }
      });
      return;
    }

    // Tier >= 5 (Mythic / Ancient / UR / Star Fish): grand cinematic maritime fanfare
    this.duckAmbience(0.45, 1.15, 0.5);

    const warmPad = [130.81, 196.0, 293.66, 329.63]; // C3, G3, D4, E4
    warmPad.forEach((freq, i) => {
      this.playTone({
        type: 'triangle',
        freq,
        duration: 1.25,
        volume: 0.08,
        delay: i * 0.025,
        attack: 0.09,
        filterType: 'lowpass',
        filterFreq: 1150,
        pan: (i - 1.5) * 0.22,
        priority: true
      });
    });

    const cascade = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
    cascade.forEach((n, i) => {
      const isLast = i === cascade.length - 1;
      const delay = i * 0.068;
      this.playHarpPluck(n, delay, isLast ? 0.95 : 0.42, 0.125, (i - 3) * 0.13);
      if (i >= 4) {
        this.playBell({
          freq: n,
          duration: isLast ? 1.1 : 0.55,
          volume: isLast ? 0.095 : 0.055,
          delay,
          harmonicRatio: 2,
          harmonicGain: 0.18,
          pan: (i - 5) * 0.18,
          priority: true
        });
      }
    });

    // Crowning warm octave shimmer
    this.playBell({
      freq: 1046.5, // C6
      duration: 1.15,
      volume: 0.085,
      delay: 0.44,
      harmonicRatio: 1.5,
      harmonicGain: 0.22,
      priority: true
    });
  }

  playBottlePickup(): void {
    const pitch = jitter(1, 0.03);

    // Delicate hollow glass clink + water lift
    this.playWaterPlop(420 * pitch, 0, 0.06);
    this.playBell({
      freq: 1360 * pitch,
      duration: 0.16,
      volume: 0.095,
      attack: 0.002,
      harmonicRatio: 1.92,
      harmonicGain: 0.28,
      partialRatio: 2.86,
      partialGain: 0.16,
      priority: true
    });

    // Sparkling 4-note delicate harp
    const notes = [880.0, 1108.73, 1318.51, 1760.0]; // A5, C#6, E6, A6
    notes.forEach((n, i) => {
      this.playHarpPluck(n, 0.055 + i * 0.055, i === notes.length - 1 ? 0.48 : 0.24, 0.085, (i - 1.5) * 0.16);
    });
  }

  playCoinChime(): void {
    const count = Math.random() < 0.55 ? 3 : 2;
    const baseNotes = [987.77, 1318.51, 1661.22]; // B5, E6, G#6
    const pitch = jitter(1, 0.025);
    let delay = 0;

    for (let i = 0; i < count; i++) {
      this.playBell({
        freq: baseNotes[i] * pitch,
        duration: i === count - 1 ? 0.3 : 0.19,
        volume: jitter(0.095, 0.08),
        delay,
        attack: 0.002,
        harmonicRatio: 2.0,
        harmonicGain: 0.24,
        partialRatio: 2.41,
        partialGain: 0.18,
        pan: (i - 1) * 0.14,
        priority: true
      });
      delay += randRange(0.056, 0.074);
    }
  }

  playRankUp(): void {
    this.duckAmbience(0.46, 1.0, 0.45);

    // Warm maritime vessel horn (F3 + C4 open fifth, lowpassed rich brass)
    const hornNotes = [
      { freq: 174.61, pan: -0.18 }, // F3
      { freq: 261.63, pan: 0.18 } // C4
    ];
    for (const h of hornNotes) {
      this.playTone({
        type: 'sawtooth',
        freq: h.freq * 0.996,
        endFreq: h.freq,
        duration: 0.85,
        volume: 0.075,
        attack: 0.13,
        filterType: 'lowpass',
        filterFreq: 380,
        filterEndFreq: 1120,
        filterQ: 0.85,
        pan: h.pan,
        priority: true
      });
      this.playTone({
        type: 'triangle',
        freq: h.freq * 1.002,
        duration: 0.88,
        volume: 0.125,
        attack: 0.12,
        filterType: 'lowpass',
        filterFreq: 1250,
        pan: -h.pan,
        priority: true
      });
    }

    // Ascending harmonic maritime chime (F5, A5, C6, F6)
    const chimes = [698.46, 880.0, 1046.5, 1396.91];
    chimes.forEach((n, i) => {
      const isLast = i === chimes.length - 1;
      this.playBell({
        freq: n,
        duration: isLast ? 0.88 : 0.42,
        volume: isLast ? 0.135 : 0.11,
        delay: 0.12 + i * 0.095,
        harmonicRatio: 2.0,
        harmonicGain: 0.22,
        partialRatio: 2.756,
        partialGain: 0.09,
        pan: (i - 1.5) * 0.16,
        priority: true
      });
    });
  }

  playFail(): void {
    const pitch = jitter(1, 0.03);

    // Gentle low wooden thud
    this.playTone({
      type: 'sine',
      freq: 148 * pitch,
      endFreq: 60 * pitch,
      duration: 0.17,
      volume: 0.145,
      attack: 0.006,
      priority: true
    });
    this.playNoise({
      kind: 'warm',
      duration: 0.08,
      volume: 0.065,
      attack: 0.006,
      filterType: 'bandpass',
      filterFreq: 340,
      filterEndFreq: 190,
      filterQ: 1.4,
      priority: true
    });

    // Descending slack-line sigh
    this.playTone({
      type: 'triangle',
      freq: 365 * pitch,
      endFreq: 255 * pitch,
      duration: 0.19,
      volume: 0.09,
      delay: 0.04,
      attack: 0.015,
      filterType: 'lowpass',
      filterFreq: 880,
      priority: true
    });
    this.playTone({
      type: 'sine',
      freq: 255 * pitch,
      endFreq: 168 * pitch,
      duration: 0.3,
      volume: 0.095,
      delay: 0.16,
      attack: 0.02,
      filterType: 'lowpass',
      filterFreq: 680,
      priority: true
    });
  }

  playChestOpen(): void {
    this.duckAmbience(0.62, 0.65, 0.35);

    // Heavy wooden latch click + lid creak release
    this.playTone({
      type: 'sine',
      freq: 170,
      endFreq: 82,
      duration: 0.065,
      volume: 0.15,
      attack: 0.003,
      priority: true
    });
    this.playNoise({
      kind: 'white',
      duration: 0.028,
      volume: 0.09,
      attack: 0.002,
      filterType: 'bandpass',
      filterFreq: 1950,
      filterQ: 2.2,
      priority: true
    });
    this.playBell({
      freq: 2550,
      duration: 0.055,
      volume: 0.055,
      delay: 0.052,
      attack: 0.002,
      priority: true
    });

    // Warm gleaming brass & harp treasure chord (D major 9th)
    const chord = [293.66, 440.0, 587.33, 739.99, 880.0, 1108.73, 1318.51];
    chord.forEach((n, i) => {
      const delay = 0.105 + i * 0.045;
      const isHigh = i >= 3;
      if (isHigh) {
        this.playBell({
          freq: n,
          duration: 0.56 + (i === chord.length - 1 ? 0.25 : 0),
          volume: 0.095,
          delay,
          harmonicRatio: 2,
          harmonicGain: 0.18,
          pan: (i - 4.5) * 0.14,
          priority: true
        });
      } else {
        this.playTone({
          type: 'triangle',
          freq: n,
          duration: 0.62,
          volume: 0.095,
          delay,
          attack: 0.015,
          filterType: 'lowpass',
          filterFreq: 1400,
          pan: (i - 1) * 0.14,
          priority: true
        });
      }
    });
  }

  playClick(): void {
    const pitch = jitter(1, 0.04);
    const vol = jitter(1, 0.08);

    // Ultra-clean 18ms muted teakwood & brass detent tap on uiBus
    this.playTone({
      bus: 'ui',
      type: 'sine',
      freq: 730 * pitch,
      endFreq: 355 * pitch,
      duration: 0.018,
      volume: 0.085 * vol,
      attack: 0.002,
      priority: true
    });
    this.playNoise({
      bus: 'ui',
      kind: 'white',
      duration: 0.011,
      volume: 0.028 * vol,
      attack: 0.0015,
      filterType: 'bandpass',
      filterFreq: 2800 * pitch,
      filterQ: 2.5,
      priority: true
    });
  }

  playBossHorn(): void {
    this.duckAmbience(0.42, 1.5, 0.55);

    // Horn breath onset over open sea
    this.playNoise({
      kind: 'warm',
      duration: 0.55,
      volume: 0.055,
      attack: 0.16,
      filterType: 'bandpass',
      filterFreq: 190,
      filterEndFreq: 360,
      filterQ: 1.2,
      priority: true
    });

    // Sub-octave maritime hull weight (55 Hz)
    this.playBrassVoice({
      type: 'sine',
      freq: 55,
      duration: 1.65,
      volume: 0.12,
      attack: 0.24,
      hold: 0.52,
      filterStartFreq: 110,
      filterPeakFreq: 165,
      filterEndFreq: 95,
      filterQ: 0.7,
      priority: true
    });

    // Deep resonant maritime bronze foghorn fifth chord (110 Hz + 165 Hz)
    const hornNotes = [
      { freq: 110, delay: 0, sawVol: 0.088, triVol: 0.125, pan: -0.18, lpStart: 240, lpPeak: 860, lpEnd: 380 },
      { freq: 165, delay: 0.03, sawVol: 0.078, triVol: 0.11, pan: 0.2, lpStart: 300, lpPeak: 960, lpEnd: 430 }
    ];

    for (const h of hornNotes) {
      this.playBrassVoice({
        type: 'sawtooth',
        freq: h.freq * 0.992,
        endFreq: h.freq,
        pitchBendTime: 0.14,
        delay: h.delay,
        duration: 1.64,
        volume: h.sawVol,
        attack: 0.21,
        hold: 0.52,
        filterStartFreq: h.lpStart,
        filterPeakFreq: h.lpPeak,
        filterEndFreq: h.lpEnd,
        filterQ: 1.15,
        pan: h.pan,
        priority: true
      });
      this.playBrassVoice({
        type: 'triangle',
        freq: h.freq * 1.003,
        delay: h.delay,
        duration: 1.68,
        volume: h.triVol,
        attack: 0.19,
        hold: 0.54,
        filterStartFreq: h.lpStart + 120,
        filterPeakFreq: h.lpPeak + 220,
        filterEndFreq: h.lpEnd + 80,
        filterQ: 0.85,
        pan: -h.pan,
        priority: true
      });
    }

    // Subtle upper bronze resonance (220 Hz)
    this.playBrassVoice({
      type: 'triangle',
      freq: 220,
      delay: 0.09,
      duration: 1.38,
      volume: 0.044,
      attack: 0.22,
      hold: 0.36,
      filterStartFreq: 460,
      filterPeakFreq: 980,
      filterEndFreq: 420,
      filterQ: 0.85,
      priority: true
    });

    // Distant sea-mist horizon echo tail
    this.playTone({
      type: 'sine',
      freq: 110,
      duration: 1.45,
      volume: 0.03,
      delay: 0.38,
      attack: 0.26,
      filterType: 'lowpass',
      filterFreq: 340,
      pan: 0.24,
      priority: true
    });
    this.playTone({
      type: 'triangle',
      freq: 165,
      duration: 1.4,
      volume: 0.024,
      delay: 0.41,
      attack: 0.26,
      filterType: 'lowpass',
      filterFreq: 380,
      pan: -0.24,
      priority: true
    });
  }

  playBossPhaseShift(): void {
    this.duckAmbience(0.45, 1.1, 0.42);

    // Resonant low war-drum thud
    this.playTone({
      type: 'sine',
      freq: 134,
      endFreq: 42,
      duration: 0.44,
      volume: 0.22,
      attack: 0.005,
      priority: true
    });
    this.playTone({
      type: 'triangle',
      freq: 198,
      endFreq: 74,
      duration: 0.17,
      volume: 0.125,
      attack: 0.003,
      filterType: 'lowpass',
      filterFreq: 440,
      priority: true
    });
    this.playNoise({
      kind: 'warm',
      duration: 0.09,
      volume: 0.135,
      attack: 0.003,
      filterType: 'bandpass',
      filterFreq: 320,
      filterEndFreq: 120,
      filterQ: 1.3,
      priority: true
    });

    // Heavy deep water eruption
    this.playNoise({
      kind: 'warm',
      duration: 0.8,
      volume: 0.205,
      delay: 0.02,
      attack: 0.045,
      filterType: 'bandpass',
      filterFreq: 190,
      filterEndFreq: 780,
      filterQ: 0.95,
      priority: true
    });
    this.playNoise({
      kind: 'white',
      duration: 0.48,
      volume: 0.1,
      delay: 0.05,
      attack: 0.035,
      filterType: 'bandpass',
      filterFreq: 1900,
      filterEndFreq: 520,
      filterQ: 1.1,
      priority: true
    });
    this.playWaterPlop(175, 0.11, 0.075, -0.22);
    this.playWaterPlop(230, 0.19, 0.068, 0.24);

    // Rising tense brass swell
    const swellVoices = [
      { from: 98.0, to: 116.54, delay: 0.1, dur: 0.98, sawVol: 0.078, triVol: 0.11, pan: -0.22, lpPeak: 1260 },
      { from: 146.83, to: 174.61, delay: 0.14, dur: 0.94, sawVol: 0.068, triVol: 0.098, pan: 0.22, lpPeak: 1520 }
    ];
    for (const v of swellVoices) {
      this.playBrassVoice({
        type: 'sawtooth',
        freq: v.from,
        endFreq: v.to,
        delay: v.delay,
        duration: v.dur,
        volume: v.sawVol,
        attack: 0.34,
        hold: 0.18,
        filterStartFreq: 280,
        filterPeakFreq: v.lpPeak,
        filterEndFreq: 680,
        filterQ: 1.15,
        pan: v.pan,
        priority: true
      });
      this.playBrassVoice({
        type: 'triangle',
        freq: v.from * 1.003,
        endFreq: v.to * 1.003,
        delay: v.delay,
        duration: v.dur,
        volume: v.triVol,
        attack: 0.32,
        hold: 0.18,
        filterStartFreq: 380,
        filterPeakFreq: v.lpPeak + 200,
        filterEndFreq: 760,
        filterQ: 0.85,
        pan: -v.pan,
        priority: true
      });
    }

    // Upper brass tension partial
    this.playBrassVoice({
      type: 'triangle',
      freq: 233.08,
      endFreq: 261.63,
      delay: 0.22,
      duration: 0.82,
      volume: 0.052,
      attack: 0.3,
      hold: 0.14,
      filterStartFreq: 540,
      filterPeakFreq: 1750,
      filterEndFreq: 900,
      filterQ: 0.9,
      priority: true
    });
  }

  playSonarPing(): void {
    // Primary phosphor sonar ping: 1320 Hz pure sine + resonant 1324 Hz shimmer tail over 0.9s
    this.playTone({
      type: 'sine',
      freq: 1320,
      duration: 0.9,
      volume: 0.115,
      attack: 0.004,
      priority: true
    });
    this.playTone({
      type: 'sine',
      freq: 1324,
      duration: 0.9,
      volume: 0.066,
      attack: 0.008,
      priority: true
    });
    // Subtle crisp transducer onset transient
    this.playTone({
      type: 'sine',
      freq: 2640,
      duration: 0.055,
      volume: 0.026,
      attack: 0.002,
      priority: true
    });

    // Faint submerged return echo at +0.28s
    this.playTone({
      type: 'sine',
      freq: 1318,
      duration: 0.68,
      volume: 0.032,
      delay: 0.28,
      attack: 0.01,
      filterType: 'bandpass',
      filterFreq: 1320,
      filterQ: 2.0,
      pan: 0.24,
      priority: true
    });
    this.playTone({
      type: 'sine',
      freq: 1323,
      duration: 0.64,
      volume: 0.019,
      delay: 0.28,
      attack: 0.012,
      pan: 0.24,
      priority: true
    });
  }

  playCookSizzle(): void {
    const pitch = jitter(1, 0.04);

    // High-bandpass culinary skillet sizzle burst (0.45s)
    this.playNoise({
      kind: 'white',
      duration: 0.45,
      volume: 0.105,
      attack: 0.02,
      filterType: 'bandpass',
      filterFreq: 5200 * pitch,
      filterEndFreq: 3100 * pitch,
      filterQ: 1.55,
      priority: true
    });
    // Warm searing steam body
    this.playNoise({
      kind: 'warm',
      duration: 0.42,
      volume: 0.058,
      delay: 0.015,
      attack: 0.035,
      filterType: 'bandpass',
      filterFreq: 2350 * pitch,
      filterEndFreq: 1400 * pitch,
      filterQ: 1.2,
      priority: true
    });

    // Delicate butter-oil micro-crackles across the 0.45s sear
    const crackleOffsets = [0.045, 0.125, 0.22, 0.31];
    for (let i = 0; i < crackleOffsets.length; i++) {
      this.playNoise({
        kind: 'white',
        duration: randRange(0.018, 0.028),
        volume: randRange(0.044, 0.062),
        delay: crackleOffsets[i] + randRange(0, 0.022),
        attack: 0.002,
        filterType: 'bandpass',
        filterFreq: randRange(5500, 7600),
        filterQ: 3.2,
        pan: (i % 2 === 0 ? -1 : 1) * randRange(0.08, 0.22),
        priority: true
      });
    }

    // Warm woody plate set-down + ceramic clink chime
    this.playTone({
      type: 'sine',
      freq: 245 * pitch,
      endFreq: 138 * pitch,
      duration: 0.055,
      volume: 0.082,
      delay: 0.36,
      attack: 0.003,
      priority: true
    });
    this.playBell({
      freq: 880 * pitch,
      duration: 0.22,
      volume: 0.072,
      delay: 0.38,
      attack: 0.003,
      harmonicRatio: 2.0,
      harmonicGain: 0.18,
      partialRatio: 2.756,
      partialGain: 0.08,
      pan: -0.1,
      priority: true
    });
    this.playBell({
      freq: 1174.66 * pitch,
      duration: 0.34,
      volume: 0.08,
      delay: 0.445,
      attack: 0.003,
      harmonicRatio: 2.0,
      harmonicGain: 0.16,
      pan: 0.1,
      priority: true
    });
  }

  playFeedSplash(): void {
    const count = Math.random() < 0.35 ? 2 : 3;

    // Soft dry pellet scatter tap
    this.playNoise({
      kind: 'white',
      duration: 0.032,
      volume: 0.02,
      attack: 0.004,
      filterType: 'bandpass',
      filterFreq: 2900,
      filterQ: 1.8,
      priority: true
    });

    // 2-3 playful rising sine-drop water bubbles
    let offset = 0.01;
    for (let i = 0; i < count; i++) {
      const baseFreq = (420 + i * 82) * jitter(1, 0.06);
      const pan = (i - (count - 1) * 0.5) * 0.26 + randRange(-0.07, 0.07);
      this.playTone({
        type: 'sine',
        freq: baseFreq,
        endFreq: baseFreq * randRange(1.88, 2.24),
        duration: randRange(0.052, 0.074),
        volume: randRange(0.07, 0.09),
        delay: offset,
        attack: 0.004,
        filterType: 'lowpass',
        filterFreq: 2500,
        pan,
        priority: true
      });
      this.playNoise({
        kind: 'warm',
        duration: 0.042,
        volume: 0.022,
        delay: offset,
        attack: 0.005,
        filterType: 'bandpass',
        filterFreq: 1650,
        filterEndFreq: 860,
        filterQ: 1.8,
        pan,
        priority: true
      });
      offset += randRange(0.058, 0.084);
    }
  }

  playStreakChime(streak: number): void {
    const safeStreak = Number.isFinite(streak) ? Math.max(1, Math.floor(streak)) : 1;
    const maxBaseIdx = STREAK_MARIMBA_HZ.length - 3;
    const baseIdx = clamp(safeStreak - 1, 0, maxBaseIdx);
    const f1 = STREAK_MARIMBA_HZ[baseIdx];
    const f2 = STREAK_MARIMBA_HZ[baseIdx + 2];

    this.playMarimbaNote(f1, 0, 0.22, 0.084, -0.1);
    this.playMarimbaNote(f2, 0.068, 0.32, 0.094, 0.1);

    if (safeStreak >= 5) {
      const crownFreq = Math.min(1567.98, f1 * 2);
      this.playMarimbaNote(crownFreq, 0.136, 0.36, 0.05, 0);
    }
  }
}

export const soundEngine = new SoundEngine();
