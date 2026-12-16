/**
 * Web Audio API piezo siren synthesizer (browser-side simulation only).
 * Respects autoplay restrictions and explicit mute state.
 */

class AudioSirenController {
  constructor() {
    this.ctx = null;
    this.osc = null;
    this.gain = null;
    this.sweepTimer = null;
    this.isPlaying = false;
    this.muted = false;
    this.available = typeof window !== 'undefined' &&
      Boolean(window.AudioContext || window.webkitAudioContext);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.stop();
    }
  }

  start() {
    if (this.muted || this.isPlaying || !this.available) return false;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, this.ctx.currentTime);
      gain.gain.setValueAtTime(0.06, this.ctx.currentTime);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();

      this.osc = osc;
      this.gain = gain;
      this.isPlaying = true;

      let high = true;
      this.sweepTimer = setInterval(() => {
        if (!this.osc || !this.ctx) return;
        high = !high;
        this.osc.frequency.setValueAtTime(high ? 1180 : 780, this.ctx.currentTime);
      }, 320);

      return true;
    } catch {
      this.isPlaying = false;
      return false;
    }
  }

  stop() {
    if (this.sweepTimer) {
      clearInterval(this.sweepTimer);
      this.sweepTimer = null;
    }
    if (this.osc) {
      try {
        this.osc.stop();
        this.osc.disconnect();
      } catch {
        // ignore already stopped
      }
      this.osc = null;
    }
    if (this.gain) {
      try {
        this.gain.disconnect();
      } catch {
        // ignore
      }
      this.gain = null;
    }
    this.isPlaying = false;
  }
}

export const audioSiren = new AudioSirenController();
