// Every sound is synthesised with Web Audio on the spot (no files): a wooden crack, a steel
// clang, a rope twang, dull thuds for landings, a click for placing, a rocket roar and a short
// fanfare. Audio starts on the player's first key or click, as browsers require.

export function createAudio() {
  let ctx = null, master = null, noise = null;
  let muted = false;

  function start() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function burst({ freq = 800, q = 1, dur = 0.2, gain = 0.4, type = 'bandpass', at = 0 }) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource(); src.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const v = ctx.createGain(); v.gain.setValueAtTime(gain, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(v).connect(master);
    src.start(t, Math.random() * 0.5, dur + 0.05);
  }

  function tone({ freq = 220, to = freq, dur = 0.2, gain = 0.3, type = 'sine', at = 0 }) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    const v = ctx.createGain(); v.gain.setValueAtTime(gain, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(v).connect(master); o.start(t); o.stop(t + dur + 0.02);
  }

  const sounds = {
    place: () => { tone({ freq: 900, to: 600, dur: 0.05, gain: 0.15, type: 'square' }); },
    erase: () => { tone({ freq: 300, to: 120, dur: 0.08, gain: 0.15, type: 'triangle' }); },
    deny: () => { tone({ freq: 160, dur: 0.12, gain: 0.15, type: 'sawtooth' }); },
    snapWood: () => { burst({ freq: 1800, q: 0.8, dur: 0.12, gain: 0.6 }); burst({ freq: 400, q: 2, dur: 0.25, gain: 0.3, at: 0.02 }); },
    snapSteel: () => { tone({ freq: 1250, to: 900, dur: 0.6, gain: 0.25, type: 'triangle' }); tone({ freq: 1873, to: 1500, dur: 0.4, gain: 0.12, type: 'sine' }); burst({ freq: 5000, q: 1, dur: 0.08, gain: 0.3, type: 'highpass' }); },
    snapRope: () => { tone({ freq: 180, to: 90, dur: 0.25, gain: 0.25, type: 'sawtooth' }); },
    thud: (power) => { tone({ freq: 120, to: 45, dur: 0.18, gain: Math.min(0.5, power * 0.05) }); burst({ freq: 300, q: 0.7, dur: 0.1, gain: Math.min(0.3, power * 0.03), type: 'lowpass' }); },
    rocket: () => { burst({ freq: 600, q: 0.4, dur: 0.12, gain: 0.12, type: 'lowpass' }); },
    go: () => { tone({ freq: 330, to: 660, dur: 0.18, gain: 0.2, type: 'square' }); },
    win: () => { [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, dur: 0.22, gain: 0.2, type: 'triangle', at: i * 0.11 })); },
    lose: () => { [392, 330, 262].forEach((f, i) => tone({ freq: f, dur: 0.26, gain: 0.18, type: 'sawtooth', at: i * 0.14 })); },
  };

  let lastThud = 0;
  /** Turn the simulation's events into sounds, at most one thud per 60 ms. */
  function play(events) {
    if (!ctx) return;
    for (const e of events) {
      if (e.type === 'snap') (e.mat === 'steel' ? sounds.snapSteel : e.mat === 'rope' ? sounds.snapRope : sounds.snapWood)();
      else if (e.type === 'impact' && ctx.currentTime - lastThud > 0.06 && e.speed > 3) { lastThud = ctx.currentTime; sounds.thud(e.speed); }
      else if (e.type === 'flame' && Math.random() < 0.3) sounds.rocket();
    }
  }

  return { start, play, sfx: (name, arg) => sounds[name]?.(arg), toggle: () => (muted = !muted), muted: () => muted };
}
