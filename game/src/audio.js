// Synthesized sound for Turkey Run: no audio files, every effect is a few
// WebAudio oscillators and noise, built on the first user gesture (browsers
// refuse audio before one) and silenced with M.

/** Make the sound board. Call `unlock()` from a user gesture first. */
export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, freqEnd, duration, type, volume, when = 0) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (freqEnd !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function noise(duration, volume, lowpass) {
    if (!context || muted) return;
    const start = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    /** Call from a key or pointer gesture: browsers need one before audio starts. */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** A springy hop. */
    jump() {
      tone(280, 620, 0.16, 'sine', 0.5);
    },
    /** The turkey's two-note gobble. */
    gobble() {
      tone(220, 180, 0.09, 'square', 0.28);
      tone(260, 200, 0.09, 'square', 0.28, 0.11);
    },
    /** Corn picked up: a bright ding. */
    pickup() {
      tone(880, 880, 0.07, 'sine', 0.4);
      tone(1320, 1320, 0.1, 'sine', 0.3, 0.06);
    },
    /** A golden feather: a little arpeggio. */
    feather() {
      tone(660, 660, 0.08, 'triangle', 0.4);
      tone(880, 880, 0.08, 'triangle', 0.4, 0.07);
      tone(1100, 1100, 0.12, 'triangle', 0.4, 0.14);
    },
    /** A stumble: a dull thud and a squawk. */
    hit() {
      noise(0.22, 0.6, 500);
      tone(320, 90, 0.25, 'sawtooth', 0.35);
    },
    /** Escaped: a rising fanfare. */
    win() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, freq, 0.22, 'triangle', 0.45, i * 0.13));
    },
    /** Caught: a short descending line. */
    lose() {
      [392, 330, 262, 196].forEach((freq, i) => tone(freq, freq, 0.2, 'sawtooth', 0.3, i * 0.14));
    },
  };
}
