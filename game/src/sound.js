// Tiny generated sounds: every note is an oscillator blip shaped by hand, so
// the game needs no audio files and stays fully offline. Catching a star
// chimes a note that climbs with the combo; a comet hit thuds; a new wave
// rings a soft bell. Sound starts only after the first press, as browsers
// require a gesture before any audio plays.

const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export function createSound() {
  let context = null;
  let master = null;

  function ensure() {
    if (context !== null) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return false;
      context = new AudioCtor();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, start, duration, type, peak) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  return {
    /** Call from any user gesture so later sounds are allowed to play. */
    unlock() {
      ensure();
    },
    /** A star caught: a bright note, higher the longer the combo chain. */
    catchStar(chain) {
      if (!ensure()) return;
      const note = SCALE[Math.min(chain - 1, SCALE.length - 1)];
      const now = context.currentTime;
      tone(note, now, 0.22, 'sine', 0.9);
      tone(note * 2, now, 0.12, 'triangle', 0.25);
    },
    /** A moon pearl caught: a little two-note sparkle. */
    catchPearl() {
      if (!ensure()) return;
      const now = context.currentTime;
      tone(1046.5, now, 0.25, 'sine', 0.8);
      tone(1567.98, now + 0.07, 0.3, 'sine', 0.7);
    },
    /** A ward bell caught: a clear bell with a long tail. */
    ward() {
      if (!ensure()) return;
      const now = context.currentTime;
      tone(1318.51, now, 0.6, 'sine', 0.7);
      tone(1975.53, now, 0.35, 'sine', 0.22);
    },
    /** The ward ring breaks on a comet: a bright clang, higher than the hit thud. */
    shieldBreak() {
      if (!ensure()) return;
      const now = context.currentTime;
      tone(1567.98, now, 0.25, 'triangle', 0.7);
      tone(1046.5, now + 0.02, 0.3, 'sine', 0.5);
    },
    /** A graze: the faintest tick, so nerve is audible but never annoying. */
    graze() {
      if (!ensure()) return;
      tone(2093, context.currentTime, 0.07, 'sine', 0.25);
    },
    /** A comet hit: a low thud and a falling buzz. */
    hit() {
      if (!ensure()) return;
      const now = context.currentTime;
      tone(110, now, 0.3, 'sine', 1);
      tone(196, now, 0.22, 'sawtooth', 0.18);
      tone(98, now + 0.03, 0.32, 'triangle', 0.6);
    },
    /** A new wave: one soft bell. */
    wave() {
      if (!ensure()) return;
      const now = context.currentTime;
      tone(783.99, now, 0.5, 'sine', 0.5);
      tone(1174.66, now, 0.4, 'sine', 0.2);
    },
    /** The last lantern goes out: three slow notes down. */
    over() {
      if (!ensure()) return;
      const now = context.currentTime;
      tone(392, now, 0.35, 'sine', 0.7);
      tone(329.63, now + 0.22, 0.35, 'sine', 0.7);
      tone(261.63, now + 0.44, 0.6, 'sine', 0.8);
    },
  };
}
