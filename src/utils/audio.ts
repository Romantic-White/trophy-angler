class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private lastReelTick = 0;

  setEnabled(flag: boolean): void {
    this.enabled = flag;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    endFreq?: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, volume = 0.08, highpass = 600, delay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.45));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(highpass, now);
    filter.Q.setValueAtTime(1.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  playCast(): void {
    this.tone(240, 0.22, 'sine', 0.11, 780);
    this.noise(0.18, 0.07, 1600, 0.03);
  }

  playSplash(perfect = false): void {
    this.noise(0.28, 0.12, 520);
    this.tone(360, 0.16, 'sine', 0.11, 130);
    if (perfect) {
      this.tone(660, 0.14, 'triangle', 0.12, 990, 0.06);
      this.tone(990, 0.2, 'sine', 0.1, 1320, 0.12);
    }
  }

  playChum(): void {
    this.noise(0.22, 0.09, 900);
    this.tone(320, 0.11, 'sine', 0.08, 520, 0.04);
    this.tone(420, 0.11, 'sine', 0.08, 680, 0.1);
    this.tone(540, 0.14, 'sine', 0.09, 860, 0.16);
  }

  playLureTwitch(combo: number): void {
    const base = 360 + Math.min(combo, 6) * 55;
    this.tone(base, 0.09, 'triangle', 0.1, base * 1.35);
    this.noise(0.08, 0.05, 1100);
  }

  playNibble(): void {
    this.tone(520, 0.07, 'sine', 0.07, 410);
  }

  playBiteAlert(): void {
    this.tone(740, 0.12, 'square', 0.1, 920);
    this.tone(980, 0.16, 'triangle', 0.14, 1280, 0.09);
  }

  playFishOn(perfect = false): void {
    this.tone(330, 0.16, 'sawtooth', 0.12, 660);
    this.tone(495, 0.2, 'triangle', 0.14, 990, 0.08);
    if (perfect) {
      this.tone(880, 0.24, 'sine', 0.16, 1320, 0.14);
    }
    this.noise(0.25, 0.11, 700);
  }

  playReelTick(tension: number): void {
    const now = performance.now();
    const interval = tension > 72 ? 55 : 95;
    if (now - this.lastReelTick < interval) return;
    this.lastReelTick = now;
    const freq = 520 + tension * 5.2;
    this.tone(freq, 0.032, 'square', 0.035, freq * 0.85);
  }

  playFuryBurst(): void {
    this.noise(0.42, 0.18, 420);
    this.tone(180, 0.35, 'sawtooth', 0.16, 620);
    this.tone(520, 0.3, 'triangle', 0.16, 1240, 0.06);
    this.tone(780, 0.38, 'sine', 0.14, 1560, 0.12);
  }

  playCatchFanfare(tierIndex: number): void {
    const notes =
      tierIndex >= 5
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : tierIndex >= 3
          ? [440, 554.37, 659.25, 880, 1108.73]
          : [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => {
      this.tone(n, 0.24 + (i === notes.length - 1 ? 0.3 : 0), 'triangle', 0.13, undefined, i * 0.075);
      if (tierIndex >= 4) {
        this.tone(n * 0.5, 0.28, 'sine', 0.08, undefined, i * 0.075);
      }
    });
  }

  playFail(): void {
    this.tone(310, 0.18, 'sawtooth', 0.1, 180);
    this.tone(210, 0.28, 'triangle', 0.1, 110, 0.14);
  }

  playChestOpen(): void {
    this.tone(440, 0.12, 'triangle', 0.11, 660);
    this.tone(660, 0.14, 'triangle', 0.12, 880, 0.08);
    this.tone(880, 0.28, 'sine', 0.14, 1320, 0.16);
  }

  playClick(): void {
    this.tone(640, 0.045, 'triangle', 0.06, 760);
  }
}

export const soundEngine = new SoundEngine();
