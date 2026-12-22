// Her photos as polaroids, clipped to a string of fairy lights. Swipe along the string, tap, or use the buttons.
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = x => (x = clamp(x), x * x * (3 - 2 * x)), hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const HEART = 'M0 -1C-.35 -.62 -1.08 -.2 -1.08 .36C-1.08 .78 -.78 .98 -.52 .98C-.26 .98 -.07 .8 0 .58C.07 .8 .26 .98 .52 .98C.78 .98 1.08 .78 1.08 .36C1.08 -.2 .35 -.62 0 -1Z';
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); f(c.getContext('2d'), c.width, c.height); return c; };
const glow = c => paint(96, 96, x => { const g = x.createRadialGradient(48, 48, 0, 48, 48, 48); g.addColorStop(0, c + 'ff'); g.addColorStop(.18, c + '99'); g.addColorStop(.5, c + '2b'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 96, 96); });

export async function createLights(canvas, {photos, calm}) {
  const x = canvas.getContext('2d'), L = photos.length, warm = [glow('#ffb84d'), glow('#ffd58a')], M = 26;
  const P = await Promise.all(photos.map(async (s, i) => { const im = new Image(); im.src = s; await im.decode().catch(() => im.complete || new Promise(r => { im.onload = im.onerror = r; })); return paint(704, 880, g => { g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, 704, 880); }); }));
  let W, H, d, pw, ph, gap, top, cards = [], running = false, last = 0, age = 0, born = 0, leaving = 0, to = 0, p = 0, v = 0, held = null, old = 0, moved = 0; const an = Array(L).fill(0), av = Array(L).fill(0);
  function size() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; d = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    pw = Math.min(W * .7, H * .375); ph = pw * 1.4; gap = pw * 1.2; top = H * .225;
    cards = P.map(im => paint((pw + M * 2) * d, (ph + M * 2) * d, g => { g.scale(d, d); g.imageSmoothingQuality = 'high'; g.shadowColor = '#12000a99'; g.shadowBlur = 16 * d; g.shadowOffsetY = 6 * d; g.fillStyle = '#fffaf4'; g.fillRect(M, M, pw, ph); g.shadowColor = 'transparent'; const m = pw * .055, w = pw - m * 2; g.drawImage(im, M + m, M + m, w, w * 1.25); g.translate(M + pw / 2, M + ph - pw * .105); g.scale(pw * .042, -pw * .042); g.fillStyle = '#8b2fc9'; g.fill(new Path2D(HEART)); }));
  }
  const string = (t, y0, sag, speed, n, off, big, lit) => { // the wire, then its bulbs
    const X = u => W / 2 + (u - p * speed) * gap, side = W / 2 / gap + 1, a = Math.floor(p * speed - side), b = Math.ceil(p * speed + side), Y = u => { const f = u + off - Math.floor(u + off); return y0 + Math.sin(f * Math.PI) * sag; };
    x.strokeStyle = '#1a0a0c'; x.lineWidth = big ? 3 : 1.6; x.beginPath(); for (let k = a * 20; k <= b * 20; k++) x.lineTo(X(k / 20), Y(k / 20)); x.stroke();
    for (let k = a * n; k < b * n; k++) { const u = (k + .5) / n, px = X(u); if (px < -40 || px > W + 40) continue; const py = Y(u) + 5, on = clamp(lit * 1.6 - hash(k + 40) * .6), r = big ? 34 : 18; x.globalCompositeOperation = 'lighter'; x.globalAlpha = on * (.6 + .36 * Math.sin(t * 1.7 + k * 2.1)); x.drawImage(warm[k & 1], px - r, py + 4 - r, r * 2, r * 2); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = on > .5 ? '#fff3d0' : '#8a5a48'; x.beginPath(); x.ellipse(px, py + (big ? 5 : 3), big ? 4 : 2.4, big ? 6 : 3.6, 0, 0, TAU); x.fill(); }
  };
  function draw(now) {
    if (!running) return; requestAnimationFrame(draw); const dt = clamp((now - (last || now)) / 1000, 0, .05), t = now / 1000; last = now; born ||= now; if (leaving === true) leaving = now; age = calm ? 9 : (now - born) / 1000;
    const o = p; if (calm && held === null) { p = to; v = 0; } else if (held === null) { v += ((to - p) * 34 - v * 9.5) * dt; p += v * dt; if (Math.abs(to - p) < .0015 && Math.abs(v) < .01) { p = to; v = 0; } }
    const speed = dt ? (p - o) / dt : 0; for (let k = 0; k < L; k++) { av[k] += (-an[k] * 42 - av[k] * 1.9 - (speed - old) * 1.1) * dt; an[k] = calm ? 0 : clamp(an[k] + av[k] * dt, -.6, .6); } old = speed;
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
    const lift = leaving ? ease((now - leaving) / 480) : 0, fall = (1 - ease(age / .7)) * -H * .35 - lift * H * 1.1, lit = clamp((age - .5) / 1.1);
    for (let k = 0; k < 16; k++) { const span = W * 1.4, px = ((hash(k) * 1.6 * W - p * 40 * (.4 + hash(k + 4))) % span + span) % span - W * .2; x.globalAlpha = lit * (1 - lift) * (.08 + .05 * Math.sin(t * .8 + k)); x.fillStyle = ['#ffb347', '#ff4f7e', '#ffd9a0'][k % 3]; x.beginPath(); x.arc(px, hash(k + 11) * H, 14 + hash(k + 7) * 34, 0, TAU); x.fill(); } x.globalAlpha = 1;
    x.save(); x.translate(0, fall); string(t, H * .165, 22, .45, 5, .3, false, lit);
    for (let k = 0; k < L; k++) { const cx = W / 2 + (k - p) * gap; if (cx < -pw || cx > W + pw) continue; const near = clamp(1 - Math.abs(k - p)), s = .84 + .16 * ease(near), wait = age - .55 - Math.abs(k - to) * .16, drop = clamp(wait / .6); if (drop <= 0) continue;
      x.save(); x.translate(cx, top); x.rotate(an[k] + (calm ? 0 : Math.sin(t * 1.1 + k * 1.7) * .022 + Math.sin(wait * 7) * Math.exp(-Math.max(0, wait) * 2.2) * .13) + (hash(k + 5) - .5) * .05); x.scale(s, s); x.globalAlpha = drop; const y = 10 - (1 - ease(drop)) * 60; x.drawImage(cards[k], -pw / 2 - M, y - M, pw + M * 2, ph + M * 2); if (near < 1) { x.globalAlpha = drop * .5 * (1 - near); x.fillStyle = '#2b0618'; x.fillRect(-pw / 2, y, pw, ph); x.globalAlpha = drop; }
      const g = x.createLinearGradient(-7, 0, 7, 0); g.addColorStop(0, '#e9b27a'); g.addColorStop(1, '#c98a4f'); x.fillStyle = g; x.fillRect(-7, -14, 14, 42); x.fillStyle = '#7a4a28'; x.fillRect(-7, 2, 14, 3); x.restore(); }
    string(t, top - 2, 16, 1, 6, 0, true, lit); x.restore(); x.globalAlpha = 1;
  }
  addEventListener('resize', () => { if (running) size(); });
  return {
    start(n = 0) { to = p = n; v = old = 0; held = null; leaving = 0; an.fill(0); av.fill(0); running || (running = true, requestAnimationFrame(draw)); size(); born = last = age = 0; },
    leave() { leaving = true; }, stop() { running = false; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height); },
    go(n) { to = n; }, grab() { held = p; moved = 0; }, pull(dx) { moved = dx; p = clamp(held - dx / gap, -.4, L - .6); },
    drop() { const n = Math.abs(moved) > 34 ? Math.round(held) - Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved) / gap)) : Math.round(held); held = null; return to = clamp(n, 0, L - 1); },
    get settled() { return held === null && p === to && age > 1.8; }, get at() { return p; }, get to() { return to; }
  };
}
