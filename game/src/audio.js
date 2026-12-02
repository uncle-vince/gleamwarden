// All sound is synthesised with WebAudio: no audio files, no network. A
// short oscillator blip per event, and a soft two-note tide hum while a run
// is live. Audio starts on the first user gesture, as browsers require.

export function createAudio() {
  let context = null;
  let humNodes = null;

  const ensure = () => {
    if (!context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      context = new AudioCtor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  };

  const blip = (frequency, seconds, type, volume, slideTo) => {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds);
  };

  return {
    unlock() {
      ensure();
    },
    shoot() { blip(880, 0.08, 'square', 0.05, 320); },
    explosion() { blip(210, 0.28, 'sawtooth', 0.12, 40); },
    bigExplosion() { blip(130, 0.5, 'sawtooth', 0.16, 30); },
    pickup() { blip(660, 0.16, 'sine', 0.1, 1320); },
    graze() { blip(1240, 0.06, 'sine', 0.05, 1560); },
    hurt() { blip(320, 0.35, 'triangle', 0.16, 70); },
    waveClear() {
      blip(523, 0.14, 'sine', 0.1);
      setTimeout(() => blip(784, 0.2, 'sine', 0.1), 90);
    },
    gameOver() {
      blip(392, 0.25, 'triangle', 0.12);
      setTimeout(() => blip(311, 0.25, 'triangle', 0.12), 180);
      setTimeout(() => blip(233, 0.45, 'triangle', 0.12), 360);
    },
    startHum() {
      const ctx = ensure();
      if (!ctx || humNodes) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 55;
      gain.gain.value = 0.015;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      humNodes = { osc, gain };
    },
    stopHum() {
      if (!humNodes) return;
      try { humNodes.osc.stop(); } catch { /* already stopped */ }
      humNodes = null;
    },
  };
}
