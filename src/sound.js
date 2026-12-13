// A tiny instrument for the dial, the lens movement and the original 24-second score.
export function audioDeck() {
  const A = window.AudioContext || window.webkitAudioContext;
  // The visitor's preference is separate from the browser's permission to play.
  let ac,
    bus,
    noise,
    filmBus,
    enabled = Boolean(A),
    intro = true,
    resumeOnShow = false,
    holdNode = null,
    prevTick = -Infinity;
  const scale = [220, 277.1826, 329.628, 415.305, 493.883, 554.365, 659.255, 830.61];
  function playIntro() {
    if (!intro || !enabled || document.hidden || ac.state !== 'running') return;
    intro = false;
    note(2);
  }
  function init() {
    if (!A) return false;
    try {
      if (!ac) {
        ac = new A({ latencyHint: 'interactive' });
        bus = ac.createGain();
        bus.gain.value = 0.66;
        bus.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const w = noise.getChannelData(0);
        for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
      }
      return true;
    } catch {
      return false;
    }
  }
  // Let an allowed context start naturally. A suspended one waits for real input.
  function start() {
    if (!enabled || document.hidden || ac || !init()) return;
    ac.onstatechange = playIntro;
    playIntro();
  }
  function unlock(hasOwnSound = false) {
    if (!enabled || document.hidden) return;
    if (hasOwnSound) intro = false;
    if (!ac) start();
    if (ac && (ac.state === 'suspended' || ac.state === 'interrupted')) {
      ac.resume().catch(() => {}); // retry on the next gesture if playback is still restricted
    }
  }
  function gain(out, when, attack, len, peak) {
    const amp = ac.createGain();
    amp.gain.value = 0.00001;
    amp.gain.setValueAtTime(0.00001, when);
    amp.gain.linearRampToValueAtTime(peak, when + attack);
    amp.gain.exponentialRampToValueAtTime(0.00001, when + len);
    amp.connect(out);
    return amp;
  }
  function tone(out, hz, when, len, strength = 0.12, attack = 0.007, end = 0, type = 'sine') {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, when);
    if (end) osc.frequency.exponentialRampToValueAtTime(end, when + len * 0.85);
    const amp = gain(out, when, attack, len, strength);
    osc.connect(amp);
    osc.start(when);
    osc.stop(when + len + 0.04);
    osc.onended = () => {
      osc.disconnect();
      amp.disconnect();
    };
    return osc;
  }
  function air(out, hz, when, len, vol = 0.04, attack = 0.004, q = 2, end = 0) {
    const src = ac.createBufferSource(),
      filter = ac.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(hz, when);
    if (end) filter.frequency.exponentialRampToValueAtTime(end, when + len * 0.83);
    const amp = gain(out, when, attack, len, vol);
    src.connect(filter);
    filter.connect(amp);
    src.start(when);
    src.stop(when + len + 0.01);
    src.onended = () => {
      src.disconnect();
      amp.disconnect();
      filter.disconnect();
    };
  }
  function note(n) {
    if (!enabled || !ac) return;
    const t = ac.currentTime + 0.002,
      s = scale[(n + 2) % 8];
    tone(bus, s, t, 0.46, 0.091, 0.009, s * 0.992);
    tone(bus, 1.502 * s, t + 0.012, 0.58, 0.041, 0.015);
    tone(bus, s * 3.02, t, 0.107, 0.015);
    if (n === 6) {
      tone(bus, scale[7], t + 0.087, 1.15, 0.067, 0.025);
      air(bus, 3100, t, 1.2, 0.058, 0.036, 1.3, 410);
    }
  }
  function tick(power) {
    if (!enabled || !ac) return;
    const t = ac.currentTime + 0.001;
    if (t - prevTick < 0.042) return;
    prevTick = t;
    tone(bus, 1030 + 47 * Math.random(), t, 0.067, 0.033 + 0.021 * power, 0.0012, 500);
    air(bus, 5400, t, 0.064, 0.055 + 0.046 * power, 0.001, 2.7);
  }
  function shutter() {
    if (!enabled || !ac) return;
    const t = ac.currentTime + 0.002;
    air(bus, 3845, t, 0.075, 0.21, 0.0012, 0.7, 985);
    tone(bus, 1200, t, 0.073, 0.062, 0.001, 313);
    air(bus, 4670, t + 0.069, 0.134, 0.112, 0.002, 1.83, 1200);
    tone(bus, 810, t + 0.068, 0.065, 0.065, 0.004, 388);
  }
  function hold(flag) {
    if (!ac) return;
    const t = ac.currentTime + 0.002;
    if (holdNode) {
      holdNode.gain.cancelScheduledValues(t);
      holdNode.gain.setTargetAtTime(0.0001, t, 0.032);
      let old = holdNode;
      setTimeout(() => old.disconnect(), 260);
      holdNode = null;
    }
    if (enabled && flag) {
      holdNode = gain(bus, t, 0.49, 3.6, 0.47);
      tone(holdNode, 147, t, 3.5, 0.175, 0.299, 293);
      tone(holdNode, 220, t, 3.1, 0.12, 0.28, 440);
      air(holdNode, 820, t, 1.94, 0.098, 0.34, 2.8, 5700);
    }
  }
  function stop() {
    if (!filmBus) return;
    const old = filmBus;
    old.gain.cancelScheduledValues(ac.currentTime);
    old.gain.setTargetAtTime(0.0001, ac.currentTime, 0.025);
    setTimeout(() => old.disconnect(), 240);
    filmBus = null;
  }
  function score(offset) {
    stop();
    if (!enabled || !ac) return;
    const t = ac.currentTime + 0.023;
    const end = t + 24 - offset;
    const out = (filmBus = ac.createGain());
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(0.93, Math.min(end, t + 0.13));
    out.gain.setTargetAtTime(0.0001, Math.max(t + 0.14, end - 0.66), 0.139);
    out.connect(bus);
    const key = (at, hz, length, peak, rise = 0.031, bend = 0) => {
      const played = Math.max(0, offset - at);
      if (played > length * 0.53 || at > 23.79) return;
      const entry = played ? Math.min(rise, 0.11) : rise;
      const mag = peak * (played ? Math.exp((-5 * played) / length) : 1);
      tone(out, hz, Math.max(t, t + at - offset), length - played, mag, entry, bend);
    };
    // Each chord starts on a camera move. Fifth and ninth ring out after the bass fades.
    const chords = [
      [0, 110, 164.81, 277.18, 415.3],
      [3.5, 82.41, 123.47, 207.65, 329.63],
      [7, 92.5, 138.59, 220, 329.63],
      [10.5, 73.42, 110, 184.99, 277.18],
      [14, 65.41, 98, 164.81, 246.94],
      [17.5, 82.41, 123.47, 220, 329.63],
      [21, 110, 164.81, 277.18, 493.88],
    ];
    for (const [at, bass, fifth, third, high] of chords) {
      key(at, bass * 0.5, 4.99, 0.174, 0.12, bass * 0.498);
      key(at, bass, 4.78, 0.136, 0.063);
      key(at + 0.01, fifth, 5.4, 0.093, 0.46);
      for (const [i, f] of [third, high, fifth * 2].entries()) {
        key(at + i * 0.091, f, 6.3, 0.064, 0.51);
        key(at + i * 0.07, f * 1.004, 6.6, 0.039, 0.61);
      }
      for (const [i, f] of [high, third * 2, high * 2, fifth * 4].entries()) {
        const a = at + i * 0.4375 + (i > 1 ? 0.868 : 0);
        key(a, f, 2.36, 0.062 - i * 0.008, 0.009);
        key(a + 0.004, f * 2.002, 0.72, 0.014, 0.008);
        key(a + 0.328125, f, 2.1, 0.016, 0.012);
      }
    }
    for (const beat of [0, 3.5, 7, 10.5, 14, 17.5, 21]) {
      key(beat + 0.016, 158, 0.68, 0.118, 0.014, 53);
      if (beat >= offset) air(out, 2900, t + beat - offset, 1.91, 0.041, 0.11, 1.9, 180);
      if (beat - 0.68 >= offset)
        air(out, 430, t + beat - 0.68 - offset, 1.05, 0.079, 0.629, 2.6, 5580);
    }
    if (offset <= 10.45) {
      for (let i = 0; i < 4; i++) key(9.12 + i * 0.241, 622 + i * 195, 0.39, 0.052, 0.009);
    }
    for (let i = 0; i < 3; i++) key(21 + i * 0.21, [440, 554.365, 659.255][i], 3, 0.066, 0.028);
  }
  return {
    start,
    unlock,
    note,
    tick,
    shutter,
    hold,
    score,
    stop,
    get enabled() {
      return enabled;
    },
    toggle(chime = true) {
      intro = false;
      if (enabled) {
        stop();
        hold(false);
        enabled = false;
        if (bus) bus.gain.setTargetAtTime(0.00001, ac.currentTime, 0.019);
        return false;
      }
      if (!init()) return null;
      bus.gain.cancelScheduledValues(ac.currentTime);
      bus.gain.setTargetAtTime(0.66, ac.currentTime, 0.005);
      enabled = true;
      unlock();
      if (chime) note(2);
      return true;
    },
    suspend(flag) {
      if (flag) {
        resumeOnShow = ac?.state === 'running';
        if (resumeOnShow) ac.suspend().catch(() => {});
      } else {
        if (!ac) start();
        else if (enabled && resumeOnShow) ac.resume().catch(() => {});
        resumeOnShow = false;
      }
    },
  };
}
