// Lightweight Web Audio API pentatonic synthesizer for Eastern Wuxia/Xianxia tactile feedback

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.05,
    pitchSlideTo?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (pitchSlideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, pitchSlideTo), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playHit(): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(240 * jitter, 0.075, 'triangle', 0.04, 110 * jitter);
  }

  public playKill(): void {
    // Pentatonic resolving chime (G4 -> D5)
    this.playTone(392, 0.12, 'sine', 0.045);
    setTimeout(() => this.playTone(587.33, 0.18, 'sine', 0.04), 60);
  }

  public playGather(): void {
    const jitter = 0.95 + Math.random() * 0.1;
    this.playTone(329.63 * jitter, 0.09, 'triangle', 0.035, 293.66 * jitter);
  }

  public playCraft(): void {
    this.playTone(440, 0.12, 'triangle', 0.045);
    setTimeout(() => this.playTone(523.25, 0.16, 'sine', 0.045), 75);
  }

  public playBreakthrough(): void {
    // Ascending Chinese pentatonic arpeggio: C5 -> D5 -> E5 -> G5 -> A5
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.34, 'sine', 0.055), idx * 85);
    });
  }

  public playClick(): void {
    this.playTone(480, 0.04, 'sine', 0.025, 420);
  }
}

export const soundEngine = new SoundEngine();
