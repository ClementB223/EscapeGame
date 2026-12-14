// Ambiance sonore, entièrement synthétisée : aucun fichier audio à charger.
// ambiance.tension(0..1) resserre le bourdon et accélère le cœur.
window.ambiance = (() => {
  let ctx, master, drone, filter, noiseBuffer, beat, level = 0, on = false;

  function init() {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      last = (last + .02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }

    // Le bâtiment : trois notes graves légèrement fausses et l'air des conduits.
    filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 130;
    drone = ctx.createGain();
    drone.gain.value = .2;
    filter.connect(drone).connect(master);
    for (const f of [41.2, 41.9, 61.4]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = .3;
      osc.connect(g).connect(filter);
      osc.start();
    }
    const air = ctx.createBufferSource();
    air.buffer = noiseBuffer;
    air.loop = true;
    const airGain = ctx.createGain();
    airGain.gain.value = .12;
    air.connect(airGain).connect(master);
    air.start();
  }

  function noise(duration, type, freq, gain, when = 0, q = 1) {
    if (!on) return;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuffer;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + duration);
    src.connect(f).connect(g).connect(master);
    src.start(t, Math.random());
    src.stop(t + duration);
  }

  function tone(freq, duration, gain, when = 0, type = 'sine', to = freq) {
    if (!on) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + duration);
  }

  const sounds = {
    bois: () => { noise(.12, 'lowpass', 420, 1.6); tone(88, .16, .3, 0, 'sine', 52); },
    grince: () => { for (let i = 0; i < 9; i++) tone(190 + i * 13 + Math.random() * 30, .09, .035, i * .075, 'sawtooth', 150 + i * 16); },
    cran: () => { noise(.035, 'bandpass', 2600, 4, 0, 3); tone(1250, .03, .05, 0, 'square'); },
    sonnette: () => [1870, 3820, 5630].forEach((f, i) => tone(f, 1.9 - i * .5, .12 / (i + 1))),
    papier: () => { for (let i = 0; i < 5; i++) noise(.09, 'highpass', 2400, 2.2, i * .055); },
    verre: () => { for (let i = 0; i < 8; i++) tone(2300 + Math.random() * 3600, .35, .05, i * .035); },
    carte: () => noise(.07, 'highpass', 1500, 3),
    levier: () => { sounds.grince(); noise(.2, 'lowpass', 700, 2.2, .55); tone(70, .35, .5, .55, 'sine', 38); },
    faute: () => { tone(58, 1.5, .6, 0, 'sawtooth', 36); noise(.7, 'lowpass', 260, 2.5); },
    gagne: () => { for (let i = 0; i < 14; i++) tone(1700 + Math.random() * 1300, .16, .045, i * .06 + Math.random() * .03, 'triangle'); },
    radio: () => { for (let i = 0; i < 4; i++) noise(.05 + Math.random() * .08, 'bandpass', 1900, 2.4, i * .09, 2); }
  };

  function heart() {
    clearTimeout(beat);
    if (!on) return;
    const strength = .12 + level * .5;
    tone(56, .16, strength, 0, 'sine', 38);
    tone(50, .2, strength * .7, .2, 'sine', 34);
    beat = setTimeout(heart, 1500 - level * 820);
  }

  return {
    play: name => on && sounds[name]?.(),
    tension(value) {
      level = Math.max(0, Math.min(1, value));
      if (ctx) filter.frequency.setTargetAtTime(130 + level * 260, ctx.currentTime, 1.5);
    },
    toggle(value = !on) {
      if (!ctx) init();
      ctx.resume();
      on = value;
      master.gain.setTargetAtTime(on ? .55 : 0, ctx.currentTime, .4);
      heart();
      return on;
    }
  };
})();
