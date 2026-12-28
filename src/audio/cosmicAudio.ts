/**
 * Procedural Web Audio API sound engine for ASTRAEON.
 * Respects browser autoplay policies: AudioContext is created and resumed
 * strictly inside user-triggered interactions.
 */
class CosmicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private ambientNoiseSource: AudioBufferSourceNode | null = null;
  private enabled = true;
  private initialized = false;
  private ambientStarted = false;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Must be called inside a user gesture (click/keydown/submit).
   */
  public async unlock(): Promise<void> {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.85 : 0.0;
      this.masterGain.connect(this.ctx.destination);

      // Gentle stereo cosmic echo bus
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.34;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.28;

      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1800;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.masterGain);

      this.initialized = true;
    }

    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // Ignore resume failure if blocked
      }
    }

    if (this.enabled && !this.ambientStarted) {
      this.startAmbientPad();
    }
  }

  public async setEnabled(next: boolean): Promise<void> {
    this.enabled = next;
    if (next) {
      await this.unlock();
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(next ? 0.85 : 0.0, now, 0.18);
    }
  }

  private startAmbientPad(): void {
    if (!this.ctx || !this.masterGain || this.ambientStarted) return;
    this.ambientStarted = true;

    const now = this.ctx.currentTime;
    const padGain = this.ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padGain.gain.linearRampToValueAtTime(0.16, now + 2.8);

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(210, now);
    lowpass.Q.value = 0.8;

    // Slow celestial filter LFO
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.055;
    lfoGain.gain.value = 75;
    lfo.connect(lfoGain);
    lfoGain.connect(lowpass.frequency);
    lfo.start(now);

    lowpass.connect(padGain);
    padGain.connect(this.masterGain);
    this.ambientGain = padGain;
    this.ambientOscs.push(lfo);

    // Warm C2 - G2 - D3 cosmic drone
    const droneFreqs = [65.41, 98.0, 146.83, 65.72];
    droneFreqs.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = i === 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      oscGain.gain.value = i === 0 ? 0.35 : i === 3 ? 0.22 : 0.14;
      osc.connect(oscGain);
      oscGain.connect(lowpass);
      osc.start(now);
      this.ambientOscs.push(osc);
    });

    // Ultra-soft filtered stellar breeze
    try {
      const bufferSize = this.ctx.sampleRate * 3;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
      }
      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 340;
      noiseFilter.Q.value = 1.4;

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.value = 0.045;

      noiseSource.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(padGain);
      noiseSource.start(now);
      this.ambientNoiseSource = noiseSource;
    } catch {
      // Optional noise breeze fallback
    }
  }

  /**
   * Gentle cinematic warp swell when leaving Earth.
   */
  public playHyperspaceTransition(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // 1. Resonant warm rising sweep
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 2.1);
    osc.frequency.exponentialRampToValueAtTime(98, now + 3.8);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(110, now);
    filter.frequency.exponentialRampToValueAtTime(920, now + 1.8);
    filter.frequency.exponentialRampToValueAtTime(160, now + 3.9);
    filter.Q.value = 2.6;

    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(0.11, now + 0.9);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.95);

    osc.connect(filter);
    filter.connect(oscGain);
    oscGain.connect(this.masterGain);
    if (this.delayNode) oscGain.connect(this.delayNode);

    osc.start(now);
    osc.stop(now + 4.0);

    // 2. Ethereal crystalline arrival shimmer
    const chimeNotes = [392.0, 523.25, 659.25];
    chimeNotes.forEach((freq, idx) => {
      this.triggerSoftTone(freq, now + 0.4 + idx * 0.38, 1.8, 0.04, 'sine');
    });
  }

  /**
   * Soft shimmering sound as constellation stars ignite.
   */
  public playStarShimmer(index: number): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99];
    const freq = scale[index % scale.length];
    const now = this.ctx.currentTime;
    this.triggerSoftTone(freq, now, 1.25, 0.055, 'sine', (index % 5 - 2) * 0.25);
  }

  /**
   * Delicate pulse sound when an edge reaches its destination star.
   */
  public playEdgePulse(index: number, isPersonal: boolean): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25];
    const baseFreq = scale[index % scale.length] * (isPersonal ? 1.5 : 1.0);
    const now = this.ctx.currentTime;
    const pan = Math.sin(index * 1.1) * 0.45;

    this.triggerSoftTone(baseFreq, now, 0.9, isPersonal ? 0.06 : 0.05, 'triangle', pan);
    this.triggerSoftTone(baseFreq * 2, now + 0.02, 0.65, 0.022, 'sine', pan);
  }

  /**
   * Satisfying harmonic chord when the entire constellation finishes forming.
   */
  public playCompletionChord(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const chord = [196.0, 261.63, 329.63, 392.0, 493.88, 587.33];
    chord.forEach((freq, idx) => {
      this.triggerSoftTone(freq, now + idx * 0.055, 3.2, 0.048, 'sine', (idx - 2.5) * 0.16);
    });
  }

  /**
   * Subtle crisp tone when hovering/clicking a star in exploration mode.
   */
  public playInspectChime(isPersonal = false): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const freq = isPersonal ? 783.99 : 659.25;
    this.triggerSoftTone(freq, now, 0.6, 0.045, 'sine', 0);
  }

  private triggerSoftTone(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    type: OscillatorType,
    panValue = 0,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    if (this.ctx.createStereoPanner) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, panValue));
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain);
      if (this.delayNode) panner.connect(this.delayNode);
    } else {
      osc.connect(gain);
      gain.connect(this.masterGain);
      if (this.delayNode) gain.connect(this.delayNode);
    }

    osc.start(startTime);
    osc.stop(startTime + duration + 0.06);
  }

  public dispose(): void {
    this.ambientOscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // Ignore already stopped
      }
    });
    if (this.ambientNoiseSource) {
      try {
        this.ambientNoiseSource.stop();
      } catch {
        // Ignore
      }
    }
    this.ambientOscs = [];
    if (this.ambientGain && this.ctx) {
      this.ambientGain.disconnect();
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
    }
  }
}

export const cosmicAudio = new CosmicAudioEngine();
