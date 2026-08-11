import { AlarmSoundType } from '../types/alarm';

/**
 * Web Audio API synthesized sounds for AETHER Timers and Alarms.
 * Uses native Web Audio API - zero external audio assets required.
 */

/**
 * Plays a single soft chime for timer completion.
 */
export function playAetherChime() {
  playAlarmSoundOnce('aether');
}

/**
 * Plays a single shot of the requested alarm sound preset.
 */
export function playAlarmSoundOnce(sound: AlarmSoundType = 'aether') {
  if (typeof window === 'undefined') return;

  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext;

    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();

    if (sound === 'aether') {
      // Harmonic chime (E5 -> G#5 -> B5 -> E6)
      const notes = [659.25, 830.61, 987.77, 1318.51];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.15);

        gain.gain.setValueAtTime(0, ctx.currentTime + idx * 0.15);
        gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + idx * 0.15 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.15 + 0.6);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime + idx * 0.15);
        osc.stop(ctx.currentTime + idx * 0.15 + 0.7);
      });
    } else if (sound === 'radar') {
      // Rhythmic alert pulse (C6, C6, E6)
      const freqs = [1046.5, 1046.5, 1318.51];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        const start = ctx.currentTime + idx * 0.12;
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.22, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.1);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        osc.stop(start + 0.11);
      });
    } else if (sound === 'zen') {
      // Deep resonant gong/bell sound (G3 with harmonics)
      const baseFreq = 196.0; // G3
      [1, 2, 3, 4.2].forEach((multiplier, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * multiplier, ctx.currentTime);

        const volume = 0.25 / (idx + 1);
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.8);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 1.8);
      });
    } else if (sound === 'digital') {
      // Retro electronic alarm beep (beep-beep-beep)
      [0, 0.12, 0.24].forEach((timeOffset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(1760, ctx.currentTime + timeOffset); // A6

        gain.gain.setValueAtTime(0, ctx.currentTime + timeOffset);
        gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + timeOffset + 0.01);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + timeOffset + 0.07);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime + timeOffset);
        osc.stop(ctx.currentTime + timeOffset + 0.08);
      });
    } else if (sound === 'breeze') {
      // Gentle ascending pentatonic cascade (C5, E5, G5, B5, C6)
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        const start = ctx.currentTime + idx * 0.1;
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.18, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.8);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        osc.stop(start + 0.85);
      });
    }
  } catch (err) {
    console.warn('Audio playback error:', err);
  }
}

/**
 * Starts continuous looping audio playback for active ringing alarms.
 * Returns a cleanup function that stops the loop when called.
 */
export function startAlarmLoop(sound: AlarmSoundType = 'aether'): () => void {
  playAlarmSoundOnce(sound);

  const interval = setInterval(() => {
    playAlarmSoundOnce(sound);
  }, 1800);

  return () => {
    clearInterval(interval);
  };
}
