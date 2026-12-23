(function (global) {
  'use strict';

  const PG = (global.ParchmentGame = global.ParchmentGame || {});

  const STORAGE_MUTE_KEY = 'parchment_pyrometer_muted';

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.muted = false;
      this.musicPlaying = false;
      this.musicTimer = null;
      this.stepIndex = 0;
      this.lastOverheatTime = 0;

      try {
        this.muted = localStorage.getItem(STORAGE_MUTE_KEY) === 'true';
      } catch (_) {
        this.muted = false;
      }
    }

    initContext() {
      if (this.ctx) return true;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.gain.value = 0.22;
        this.sfxGain.gain.value = 0.55;
        this.masterGain.gain.value = this.muted ? 0 : 0.85;

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        return true;
      } catch (_) {
        return false;
      }
    }

    unlock() {
      if (!this.initContext()) return;
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.musicPlaying) {
        this.startAmbientMusic();
      }
    }

    isMuted() {
      return this.muted;
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      try {
        localStorage.setItem(STORAGE_MUTE_KEY, String(this.muted));
      } catch (_) {}

      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.04);
      }
      if (!this.muted) {
        this.unlock();
      }
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    playTone(freq, duration, type, volume, targetGain, delay) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      const vol = volume || 0.2;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(targetGain || this.sfxGain);

      osc.onended = () => {
  osc.disconnect();
  gain.disconnect();
};

osc.start(now);
osc.stop(now + duration + 0.02);
    }

    playNoise(duration, filterFreq, filterType, volume, delay) {
      if (this.muted || !this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const now = this.ctx.currentTime + (delay || 0);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType || 'bandpass';
      filter.frequency.setValueAtTime(filterFreq || 600, now);
      filter.Q.setValueAtTime(1.5, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.15, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      src.onended = () => {
  src.disconnect();
  filter.disconnect();
  gain.disconnect();
};

src.start(now);
src.stop(now + duration + 0.02);
    }

    startAmbientMusic() {
      if (this.musicPlaying || !this.ctx) return;
      this.musicPlaying = true;

      // D Dorian medieval lute pattern (frequencies in Hz)
      const melody = [
        293.66, 0, 349.23, 440.0, 392.0, 0, 349.23, 329.63,
        293.66, 0, 261.63, 293.66, 349.23, 329.63, 293.66, 0,
        440.0, 0, 523.25, 493.88, 440.0, 392.0, 349.23, 0,
        329.63, 349.23, 392.0, 349.23, 329.63, 261.63, 293.66, 0
      ];
      const bassDrone = [
        146.83, 0, 0, 0, 146.83, 0, 0, 0,
        130.81, 0, 0, 0, 146.83, 0, 0, 0,
        146.83, 0, 0, 0, 196.0, 0, 0, 0,
        164.81, 0, 0, 0, 146.83, 0, 0, 0
      ];

      const tick = () => {
        if (!this.musicPlaying) return;
        if (!this.muted && this.ctx && this.ctx.state === 'running') {
          const idx = this.stepIndex % melody.length;
          const note = melody[idx];
          const bass = bassDrone[idx];
          if (note > 0) {
            this.playTone(note, 0.52, 'triangle', 0.16, this.musicGain, 0);
            this.playTone(note * 2, 0.25, 'sine', 0.04, this.musicGain, 0.01);
          }
          if (bass > 0) {
            this.playTone(bass, 1.4, 'sine', 0.18, this.musicGain, 0);
          }
          this.stepIndex++;
        }
      };

      this.musicTimer = global.setInterval(tick, 440);
    }

    stopAmbientMusic() {
      this.musicPlaying = false;
      if (this.musicTimer) {
        global.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    playSelect() {
      this.unlock();
      this.playTone(520, 0.09, 'triangle', 0.14, this.sfxGain, 0);
      this.playTone(780, 0.07, 'sine', 0.08, this.sfxGain, 0.02);
    }

    playMatchCorrect() {
      this.unlock();
      this.playTone(587.33, 0.22, 'triangle', 0.22, this.sfxGain, 0);
      this.playTone(739.99, 0.26, 'triangle', 0.2, this.sfxGain, 0.06);
      this.playTone(880.0, 0.36, 'sine', 0.22, this.sfxGain, 0.12);
    }

    playMatchWrong() {
      this.unlock();
      this.playTone(196.0, 0.22, 'sawtooth', 0.18, this.sfxGain, 0);
      this.playTone(155.56, 0.28, 'sawtooth', 0.16, this.sfxGain, 0.08);
      this.playNoise(0.24, 900, 'highpass', 0.12, 0);
    }

    playOverheat() {
      const nowMs = Date.now();
      if (nowMs - this.lastOverheatTime < 1300) return;
      this.lastOverheatTime = nowMs;
      this.unlock();
      this.playTone(220, 0.25, 'sawtooth', 0.14, this.sfxGain, 0);
      this.playTone(233.08, 0.25, 'triangle', 0.14, this.sfxGain, 0.05);
      this.playNoise(0.3, 1400, 'bandpass', 0.12, 0.02);
    }

    playWaterRise() {
      this.unlock();
      this.playNoise(0.55, 360, 'lowpass', 0.22, 0);
      this.playTone(240, 0.14, 'sine', 0.12, this.sfxGain, 0.05);
      this.playTone(320, 0.16, 'sine', 0.1, this.sfxGain, 0.18);
    }

    playSubmergedSplash() {
      this.unlock();
      this.playNoise(0.25, 420, 'bandpass', 0.16, 0);
      this.playTone(165, 0.15, 'sine', 0.14, this.sfxGain, 0);
    }

    playLeverPull() {
      this.unlock();
      this.playTone(140, 0.12, 'square', 0.15, this.sfxGain, 0);
      this.playTone(280, 0.16, 'triangle', 0.18, this.sfxGain, 0.05);
    }

    playKilnSealed() {
      this.unlock();
      this.playTone(293.66, 0.35, 'triangle', 0.22, this.sfxGain, 0);
      this.playTone(440.0, 0.4, 'triangle', 0.22, this.sfxGain, 0.07);
      this.playTone(587.33, 0.5, 'sine', 0.24, this.sfxGain, 0.14);
    }

    playSluiceDrain() {
      this.unlock();
      this.playNoise(0.65, 500, 'bandpass', 0.2, 0);
      this.playTone(392, 0.18, 'sine', 0.14, this.sfxGain, 0);
      this.playTone(293.66, 0.28, 'sine', 0.14, this.sfxGain, 0.16);
    }

    playLevelComplete() {
      this.unlock();
      const notes = [293.66, 369.99, 440.0, 587.33, 739.99];
      notes.forEach((f, idx) => {
        this.playTone(f, 0.45, 'triangle', 0.22, this.sfxGain, idx * 0.09);
      });
    }

    playGameOver() {
      this.unlock();
      const notes = [349.23, 329.63, 293.66, 220.0];
      notes.forEach((f, idx) => {
        this.playTone(f, 0.48, 'sawtooth', 0.12, this.sfxGain, idx * 0.14);
      });
    }

    playFinalSealStep(step) {
      this.unlock();
      const scale = [440, 523.25, 659.25, 880];
      const freq = scale[Math.min(scale.length - 1, Math.max(0, step))];
      this.playTone(freq, 0.4, 'sine', 0.25, this.sfxGain, 0);
      this.playTone(freq * 1.5, 0.35, 'triangle', 0.12, this.sfxGain, 0.05);
    }

    playFinalSealVictory() {
      this.unlock();
      const chord = [293.66, 440.0, 587.33, 739.99, 880.0, 1174.66];
      chord.forEach((f, idx) => {
        this.playTone(f, 0.9, 'triangle', 0.18, this.sfxGain, idx * 0.07);
      });
    }
  }

  PG.AudioEngine = AudioEngine;
})(window);
