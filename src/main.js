import {createScene} from './scene.js';
import {createLights} from './lights.js';
import {createSound} from './sound.js';
const C = window.CARD, $ = i => document.getElementById(i), wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let scene = null; try { scene = createScene($('sky'), calm, window.LEAVES); } catch (e) { console.warn('3D unavailable', e); }
$('face').setAttribute('href', window.MAIN); $('side').setAttribute('href', window.SIDE); $('lock').setAttribute('href', window.LEAVES[1]); $('mini').setAttribute('href', window.BOOK[2]);
window.__scene = scene; // handy for testing
const clean = s => s.toLowerCase().trim().replace(/\s+/g, ' ');
$('hint').textContent = C.hint; $('who').textContent = C.greetingName;
$('dear').textContent = C.letterStart; $('sign').textContent = C.signature; $('sign').hidden = !C.signature;
C.letter.trim().split(/\n\s*\n/).forEach((t, i) => { const p = document.createElement('p'); p.textContent = t.trim(); p.style.setProperty('--i', i + 1); $('body').append(p); });
$('sign').style.setProperty('--i', $('body').children.length + 1);

// ---- sound: phones only allow it after a tap, so it is switched on by the login button ----
let sound = null;
function audio() { if (sound) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; sound = window.__sound = createSound(new (window.AudioContext || window.webkitAudioContext)()); } catch (e) { console.warn('No sound', e); } wake(); }
const wake = () => { if (sound && !document.hidden && sound.ac.state !== 'running') sound.ac.resume().catch(() => {}); }, play = name => sound?.play(name);
document.addEventListener('visibilitychange', () => { if (document.hidden) sound?.ac.suspend(); else wake(); }); addEventListener('pointerup', wake); // quiet while she is in another app, back when she returns

let miss = 0; const touch = matchMedia('(pointer: coarse)').matches;
function no(msg, el) { play('wrong'); $('say').textContent = msg; $('gate').classList.add('said'); $('gate').classList.remove('no'); void $('gate').offsetWidth; $('gate').classList.add('no'); if (touch) document.activeElement.blur(); else { el.focus(); el.select(); } $('say').scrollIntoView({block: 'nearest'}); } // on a phone the keyboard closes, so it can't cover the message
for (const i of [$('name'), $('pass')]) i.addEventListener('focus', () => i.select());
$('form').addEventListener('submit', async ev => {
  ev.preventDefault(); audio();
  const words = clean($('name').value).split(' ').filter(Boolean), ok = C.names.join(' ').toLowerCase().split(/\s+/);
  if (!words.length) return no('Type my Moonpie’s name first.', $('name'));
  if (!words.every(w => ok.includes(w))) return no('Hmm, that’s not my Moonpie’s name. Try again.', $('name'));
  if (!C.passwords.map(clean).includes(clean($('pass').value))) return no(++miss > 1 ? C.secondHint : 'Not quite. ' + C.hint, $('pass'));
  document.activeElement.blur(); $('gate').classList.add('open'); $('gate').inert = true;
  scene?.light(); play('unlock'); sound?.start(.9);
  if (scene) treeSounds();
  await wait(2300); $('gate').hidden = true; $('greet').hidden = false; play('greet');
  // the photos wait until the tree has finished building itself (or 14s, if the phone is slow)
  for (let n = 0; n < 60 && scene && scene.since < 7.8; n++) await wait(200);
  await hang(); $('dock').hidden = false; play('ready');
});

// the tree's sounds follow the tree itself, so they stay in step on a slow phone
async function treeSounds() { for (const [at, name] of [[1.2, 'grow'], [4, 'ornaments'], [5.4, 'star']]) { while (scene.since < at) await wait(50); play(name); } }

// ---- photos on the fairy lights ----
const show = $('show'), last = C.photos.length - 1; let page = -1, S = null, hanging;
const hang = () => hanging ??= createLights($('string'), {photos: window.BOOK, calm}).then(s => { S = window.__lights = s; });
function turn(to, moved) {
  const was = page; page = Math.max(0, Math.min(last, to)); if (!moved) S.go(page); if (page === was) return; if (was >= 0) play(page > was ? 'next' : 'back'); if (page > was) sound?.note(page + 1);
  const o = $('cap').querySelector('.on'); if (o) { o.className = 'off'; setTimeout(() => o.remove(), 420); }
  const p = document.createElement('p'); const text = C.photos[page].caption, dots = /^[.\s]+$/.test(text), gap = dots ? .32 : .06; p.className = 'on' + (dots ? ' dots' : text.length > 42 ? ' long' : ''); text.split(dots ? '' : ' ').forEach((w, k) => { // dots appear one at a time
    const s = document.createElement('span'); s.textContent = w; s.style.animationDelay = (was < 0 ? .9 : .12) + k * gap + 's'; p.append(s, dots ? '' : ' '); }); $('cap').append(p);
  $('back').textContent = page ? 'Back' : 'Close'; $('count').textContent = page + 1 + ' of ' + C.photos.length; $('next').hidden = page === last; $('release').hidden = page !== last;
}
$('openbtn').addEventListener('click', () => { if (show.open) return; $('cap').textContent = ''; page = -1; show.showModal(); play('lights'); S.start(); turn(0); $('next').focus({focusVisible: false}); scene?.quiet(true); });
$('next').addEventListener('click', () => turn(page + 1)); $('back').addEventListener('click', () => page ? turn(page - 1) : shut());
let shutting = false;
async function shut(quiet) { if (shutting) return; shutting = true; if (!quiet) play('away'); show.classList.add('closing'); S.leave(); await wait(calm ? 50 : 500); show.close(); show.classList.remove('closing'); shutting = false; }
{ // swipe along the string, or tap: right side for the next photo, left edge to go back
  const c = $('string'); let x0 = null, drag = false;
  c.addEventListener('pointerdown', e => { if (x0 !== null) return; x0 = e.clientX; drag = false; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (x0 === null) return; const dx = e.clientX - x0; if (!drag && Math.abs(dx) > 8) { drag = true; S.grab(); } if (drag) S.pull(dx); });
  const end = (e, off) => { if (x0 === null) return; x0 = null; if (drag) { if (off) S.pull(0); turn(S.drop(), true); } else if (!off) turn(page + (e.clientX < innerWidth * .25 ? -1 : 1)); };
  c.addEventListener('pointerup', e => end(e)); c.addEventListener('pointercancel', e => end(e, true));
}
show.addEventListener('keydown', e => { if (e.key === 'ArrowRight') turn(page + 1); if (e.key === 'ArrowLeft') turn(page - 1); });
show.addEventListener('close', () => { S.stop(); if (!letting) scene?.quiet(false); });

// ---- releasing the letter ----
const dlg = $('letter'); let letting = false;
function read() { if (dlg.open) return; dlg.showModal(); dlg.querySelector('.paper').scrollTop = 0; play('letter'); scene?.quiet(true); } // always starts at the top
$('release').addEventListener('click', async () => {
  if (letting) return; letting = true; await shut(true);
  $('fly').hidden = false; play('release'); await wait(calm ? 300 : 1900); $('fly').hidden = true; letting = false; $('env').hidden = false; $('opentxt').textContent = 'See the photos again'; read();
});
$('env').addEventListener('click', read);
$('close').addEventListener('click', () => dlg.close());
dlg.addEventListener('close', () => { play('fold'); scene?.quiet(false); });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
