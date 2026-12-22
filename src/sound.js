// Everything she hears is made by code, there are no audio files: "Silent Night" on a music box, plus a sound for each transition.
export function createSound(ac, dest = ac.destination) {
  const vol = v => { const g = ac.createGain(); g.gain.value = v; return g; }, limit = ac.createDynamicsCompressor(); limit.threshold.value = -7; limit.knee.value = 6; limit.ratio.value = 12; limit.attack.value = .003; limit.release.value = .2; limit.connect(dest);
  const tuneBus = vol(.8), fx = vol(1), send = vol(.32), hall = ac.createConvolver(); tuneBus.connect(limit); fx.connect(limit); fx.connect(send); send.connect(hall); hall.connect(limit);
  const fill = (sec, f, ch = 1) => { const b = ac.createBuffer(ch, Math.round(ac.sampleRate * sec), ac.sampleRate); for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = f(i / d.length); } return b; };
  hall.buffer = fill(1.9, u => (Math.random() * 2 - 1) * (1 - u) ** 3.2, 2); const hiss = fill(2, () => Math.random() * 2 - 1);

  // building blocks (t is a time on the audio clock)
  function ping(m, t, v, bus = fx, len = 2.4) { const f = 440 * 2 ** ((m - 69) / 12); [[1, 1], [2, .25], [4.02, .1]].forEach(([k, a]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len / k); o.connect(g).connect(bus); o.start(t); o.stop(t + len + .1); }); }
  function noise(t, dur, type, q, shape) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; f.type = type; f.Q.value = q; g.gain.setValueAtTime(0, t); shape(f.frequency, g.gain); s.connect(f).connect(g); let end = g; if (ac.createStereoPanner) { end = ac.createStereoPanner(); g.connect(end); } end.connect(fx); s.start(t, Math.random() * 1.5); s.stop(t + dur + .05); return end.pan; }
  function whoosh(t, dur, from, to, v, a = 0, b = 0) { const pan = noise(t, dur, 'bandpass', 1.1, (f, g) => { f.setValueAtTime(from, t); f.exponentialRampToValueAtTime(to, t + dur); g.linearRampToValueAtTime(v, t + dur * .42); g.linearRampToValueAtTime(0, t + dur); }); if (pan) { pan.setValueAtTime(a, t); pan.linearRampToValueAtTime(b, t + dur); } }
  function tone(t, dur, from, to, v, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(fx); o.start(t); o.stop(t + dur + .05); }
  const click = (t, v) => { noise(t, .03, 'highpass', .7, (f, g) => { f.setValueAtTime(2200, t); g.linearRampToValueAtTime(v, t + .002); g.exponentialRampToValueAtTime(.0001, t + .03); }); tone(t, .05, 1500, 900, v * .5, 'triangle'); };
  const paper = (t, dur, v) => noise(t, dur, 'bandpass', .6, (f, g) => { f.setValueAtTime(2600, t); f.linearRampToValueAtTime(4800, t + dur); const n = Math.round(dur * 42); for (let i = 1; i <= n; i++) g.linearRampToValueAtTime(i === n ? 0 : v * (.12 + .88 * Math.random() ** 2) * Math.sin(i / n * Math.PI) ** .6, t + i / n * dur); });
  const jingle = (t, v) => { noise(t, .12, 'bandpass', 3, (f, g) => { f.setValueAtTime(7600, t); g.linearRampToValueAtTime(v, t + .004); g.exponentialRampToValueAtTime(.0001, t + .12); }); [5230, 6480, 7110].forEach(q => tone(t, .16, q, q * .995, v * .16)); };
  const run = (t, notes, gap, v, len) => notes.forEach((m, i) => ping(m, t + i * gap, v, fx, len));

  const cues = {
    wrong(t) { tone(t, .22, 392, 370, .2, 'triangle'); tone(t + .17, .4, 311, 262, .2, 'triangle'); },
    unlock(t) { tone(t + .1, .28, 190, 55, .5); whoosh(t + .05, .9, 300, 3600, .34); run(t + .22, [72, 76, 79, 84, 88, 91, 96], .06, .1, 1.6); },
    greet(t) { [60, 67, 72, 76].forEach((m, i) => ping(m, t + i * .05, .12, fx, 3)); run(t + .25, [84, 88, 91, 96], .13, .055, 1.6); },
    grow(t) { whoosh(t, 2.9, 180, 1700, .42); run(t + .15, [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96], .17, .085, 1.1); },
    ornaments(t) { run(t, [88, 96, 91, 100, 93, 98, 103, 96], .13, .085, .8); for (let i = 0; i < 5; i++) jingle(t + .1 + i * .2, .09); },
    star(t) { [72, 79, 84, 91].forEach(m => ping(m, t, .13, fx, 3.4)); run(t + .14, [96, 100, 103, 108], .07, .05, 1.4); whoosh(t, .8, 2500, 8000, .1); },
    ready(t) { ping(79, t, .13, fx, 1.5); ping(84, t + .16, .15, fx, 2); },
    lights(t) { whoosh(t, .75, 2600, 320, .62); [.58, .74, .9].forEach((d, i) => click(t + d, .42 - i * .07)); run(t + .6, [91, 96, 88, 100, 93, 103], .11, .045, .9); },
    next(t) { whoosh(t, .36, 520, 2300, .72, .6, -.6); click(t + .3, .32); },
    back(t) { whoosh(t, .36, 1900, 460, .68, -.6, .6); click(t + .3, .3); },
    away(t) { whoosh(t, .55, 380, 3200, .66); },
    release(t) { run(t, [72, 76, 79, 84, 88, 91, 96, 100], .055, .08, 2); whoosh(t, .95, 260, 2100, .34, -.4, 0); [.92, 1.06, 1.2, 1.34, 1.48].forEach(d => jingle(t + d, .17)); whoosh(t + 1.45, .5, 700, 5200, .24); },
    letter(t) { paper(t, .75, .42); [48, 55, 64, 72].forEach((m, i) => ping(m, t + .3 + i * .09, .13, fx, 3.6)); },
    fold(t) { paper(t, .36, .6); whoosh(t + .08, .42, 1500, 340, .4); }
  };
  const lead = .02, played = [];

  // "Silent Night" on a little synthesised music box, repeating for as long as the page is open
  const n = {C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71, c: 72, d: 74, e: 76, f: 77}, U = .43, LEN = 74 * U;
  const tune = 'G1.5 A.5 G1 E3 G1.5 A.5 G1 E3 d2 d1 B3 c2 c1 G3 A2 A1 c1.5 B.5 A1 G1.5 A.5 G1 E3 A2 A1 c1.5 B.5 A1 G1.5 A.5 G1 E3 d2 d1 f1.5 d.5 B1 c3 e3 c1.5 G.5 E1 G1.5 F.5 D1 C6'.split(' '), ch = {C: [48, 55, 64], F: [53, 60, 69], G: [43, 55, 62]}, bars = 'CCGCFCFCGCCC';
  function verse(t0) { let t = t0; for (const x of tune) { ping(n[x[0]] + 12, t, .16, tuneBus); t += parseFloat(x.slice(1)) * U; } [...bars].forEach((b, i) => [0, 1, 2, 3, 4, 5].forEach(k => ping(ch[b][[0, 1, 2, 1, 2, 1][k]], t0 + (i * 6 + k) * U, .05, tuneBus))); }
  let due = 0; const more = () => { if (ac.currentTime > due - 3) { due = Math.max(due, ac.currentTime + .3); verse(due); due += LEN; } }; // follows the audio clock, so a pause never makes verses overlap
  return {cues, verse, played, get due() { return due; }, ac,
    start(wait = 0) { if (due) return; due = ac.currentTime + .3 + wait; more(); verse(due); due += LEN; setInterval(more, 1000); },
    play(name) { played.push(name); if (ac.state !== 'closed') cues[name](ac.currentTime + lead); },
    note(i) { ping([72, 76, 79, 84, 88][(i - 1) % 5], ac.currentTime + lead + .1, .12); }};
}
