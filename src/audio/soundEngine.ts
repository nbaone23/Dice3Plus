class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      const saved = window.localStorage?.getItem('dice-trio-muted');
      if (saved === '1') this.muted = true;
    } catch {
      // Ignore storage restriction
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    try {
      window.localStorage?.setItem('dice-trio-muted', mute ? '1' : '0');
    } catch {
      // Ignore
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.12,
    delay: number = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Crisp wooden knock when placing a die onto a slot */
  public playPlace(): void {
    this.playTone(320, 0.075, 'triangle', 0.16, 0, 190);
    this.playTone(680, 0.045, 'sine', 0.08, 0.01, 520);
  }

  /** Soft pop when returning or swapping a die */
  public playReturn(): void {
    this.playTone(440, 0.065, 'sine', 0.1, 0, 300);
  }

  /** Subtle error thud when tapping a locked die */
  public playLockedBump(): void {
    this.playTone(150, 0.09, 'triangle', 0.12, 0, 110);
  }

  /** Multi-tap clatter simulating dice rolling */
  public playDiceRoll(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const offsets = [0, 0.055, 0.115, 0.18, 0.25, 0.33];
    const pitches = [520, 640, 480, 710, 590, 760];
    offsets.forEach((t, idx) => {
      // Short filtered noise click + pitched wood tap
      this.playTone(pitches[idx], 0.05, 'triangle', 0.11, t, pitches[idx] * 0.7);

      const bufferSize = Math.floor(ctx.sampleRate * 0.03);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400 + idx * 160;
      filter.Q.value = 2.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09, ctx.currentTime + t);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.03);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(ctx.currentTime + t);
    });
  }

  /** Reveal flip swoosh & bell */
  public playRevealFlip(): void {
    this.playTone(380, 0.11, 'sine', 0.11, 0, 620);
    this.playTone(760, 0.16, 'triangle', 0.08, 0.05, 880);
  }

  /** Mystical shimmer arpeggio when `?` terrain reveals */
  public playTerrainReveal(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((n, i) => {
      this.playTone(n, 0.24, 'sine', 0.1, i * 0.065);
    });
  }

  /** Gentle wood-tick during final 5 seconds */
  public playTick(urgent: boolean = false): void {
    this.playTone(urgent ? 980 : 780, 0.04, 'sine', 0.075, 0);
  }

  /** Celebration sparkle when hitting Full House (6★) or higher */
  public playHighHandSparkle(): void {
    const notes = [659.25, 880, 1174.66, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.22, 'triangle', 0.085, i * 0.045);
    });
  }

  /** Sudden Death alarm chord */
  public playSuddenDeath(): void {
    this.playTone(440, 0.18, 'triangle', 0.13, 0);
    this.playTone(554.37, 0.18, 'triangle', 0.13, 0.1);
    this.playTone(659.25, 0.32, 'sine', 0.15, 0.2);
  }

  /** Warm victory triad fanfare */
  public playVictory(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      this.playTone(freq, 0.42, 'triangle', 0.11, i * 0.08);
    });
  }
}

export const soundEngine = new SoundEngine();
