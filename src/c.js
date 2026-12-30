const barges = [[0, -330, 3], [-10, -470, 3], [95, -190, 42], [-95, -210, 42], [120, -330, 40], [-130, -380, 40], [230, -60, 40], [260, -190, 45], [-240, -30, 45], [-250, -170, 45], [210, 160, 42], [-230, 190, 42], [14, 330, 3], [110, 300, 42], [-120, 330, 42], [330, 30, 45], [-340, 60, 45]].map(([x, n, y]) => new V3(x, y, -n));
const ahead = () => { const f = camera.getWorldDirection(new V3()).setY(0).normalize(), hw = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) * .9; const l = barges.filter(b => { const d = b.clone().sub(camera.position).setY(0); return d.length() > 230 && d.angleTo(f) < hw; }); return l.length ? l : barges; };
function comet(from, dir, t, col, s = 1) { for (let j = 0; j < 40; j++) fw.put(from, dir, PAL[col], t + j * .02, 1.6, (1.5 - j * .026) * s, 1.1); }
/* a crown of light from the square: comets lean away from the obelisk on both sides */
function fan(t, col) { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, d = new V3(Math.cos(a), 0, Math.sin(a)); comet(d.clone().multiplyScalar(21).setY(1), d.clone().multiplyScalar(30).setY(rr(74, 88)), t + (i % 2) * .35, i % 2 ? 'white' : col, .72); } }
/* silver rain from the roofs along the avenue */
function rain(t) { for (let i = 0; i < (small ? 700 : 1800); i++) { const e = Math.random() < .5, n = rr(-260, -100); fw.put(new V3((e ? 78 : -84) - n * .045, 43, -n), new V3(rr(-1, 1) + (e ? -5 : 5), rr(-3, 4), rr(-1, 1)), PAL.white, t + rr(0, 6), rr(1.5, 2.3), .8, .7); } }

/* ---------- sound: made in the browser, off until asked for ---------- */
let ac = null, soundOn = false, noise = null;
function boom(delay, size) {
  if (!soundOn || !ac) return; const t = ac.currentTime + Math.min(delay, 4), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; s.playbackRate.value = rr(.7, 1.1); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(70, t + .9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5 * size / 70, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + 1.5); s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + 1.6);
}

/* ---------- water: a mirror broken up by ripples ---------- */

/* ---------- views ---------- */
const controls = new OrbitControls(camera, $('c')); Object.assign(controls, { enableDamping: true, dampingFactor: .05, enablePan: false, minDistance: 45, maxDistance: 420, maxPolarAngle: Math.PI * .60, rotateSpeed: .45 });
const pcam = D.cam, F = pcam[6] * 1000;
const VIEWS = {
  avenue: { p: [-25, 10, -138], t: [4, 30, 0], fov: 43 },
  corrientes: { p: [-126, 4.5, 6], t: [0, 29, 1], fov: 44 },
  above: { p: [92, 96, 186], t: [-6, 47, -20], fov: 46 },
  photo: { p: [pcam[0], pcam[2], -pcam[1]], photo: true }
};
let view = 'avenue', idleAt = 0, fly = null, baseFov = 41;
const fit = f => { const a = camera.aspect; return a >= 1.6 ? f : clamp(2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.min(1.75, 1.6 / a)) * 180 / Math.PI, f, 66); };
function go(name, now) {
  view = name; const v = VIEWS[name]; document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === name)); document.body.classList.toggle('comparing', !!v.photo); controls.enabled = !v.photo;
  if (v.photo) { const [e, n, u, yaw, pit, rol] = pcam, dv = new V3(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)); camera.position.set(e, u, -n); camera.up.set(0, 1, 0); camera.lookAt(camera.position.clone().add(dv)); camera.rotateZ(-rol); fly = null; if (!$('real').src) $('real').src = $('real').dataset.src; size(); return; }
  const p = new V3(...v.p), t = new V3(...v.t); baseFov = v.fov;
  if (now || calm) { camera.position.copy(p); controls.target.copy(t); fly = null; } else fly = { a: camera.position.clone(), b: p, c: controls.target.clone(), d: t, f0: camera.fov, k: 0 };
  camera.fov = fly ? camera.fov : fit(baseFov); camera.updateProjectionMatrix(); if (!fly) controls.update();
}
controls.addEventListener('start', () => { idleAt = 1e9; fly = null; }); controls.addEventListener('end', () => { idleAt = clock + 12; });

/* ---------- picture chain ---------- */
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4 });
const composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .38, .55, 1.0); composer.addPass(bloom); composer.addPass(new OutputPass());
let ratio = Math.min(devicePixelRatio || 1, small ? 1.4 : 1.5);
function size() {
  const w = innerWidth, h = innerHeight; camera.aspect = w / h;
  if (VIEWS[view].photo) { const s = Math.min(w / 1920, h / 1080); camera.fov = 2 * Math.atan(h / s / 2 / F) * 180 / Math.PI; Object.assign($('real').style, { width: 1920 * s + 'px', height: 1080 * s + 'px' }); } else camera.fov = fit(baseFov);
  camera.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h); water.getRenderTarget().setSize(Math.round(w * ratio * .5), Math.round(h * ratio * .5)); fw.px.value = U.lampPx.value = h * ratio / 900;
}
addEventListener('resize', size);

/* ---------- words, in Spanish and English ---------- */
const T = {
  es: { h: 'El Obelisco, Buenos Aires', c: ', cuenta regresiva a 2027', dt: ['días', 'horas', 'minutos', 'segundos'], y: 'Feliz 2027', now: 'Ver la medianoche', back: 'Volver a la cuenta', again: 'Ver otra vez', v: ['Avenida', 'Corrientes', 'Desde arriba', 'Comparar con la foto'], z: ['Mi medianoche', 'La de Buenos Aires'], s: ['Sin sonido', 'Con sonido'], m: ['Modelo', 'Foto'], w: 'Armando la ciudad', l: 'English', n: 'Modelo no oficial. Mapa © ', o: 'colaboradores de OpenStreetMap', ph: '. Foto: ', r: ', reducida', t: 'Buenos Aires, cuenta regresiva a 2027', a: 'El Obelisco de Buenos Aires de noche. Arrastrá para mirar alrededor.' },
  en: { h: 'The Obelisco, Buenos Aires', c: ', counting down to 2027', dt: ['days', 'hours', 'minutes', 'seconds'], y: 'Happy 2027', now: 'See midnight now', back: 'Back to the countdown', again: 'See midnight again', v: ['Avenue', 'Corrientes', 'Above', 'Compare with photo'], z: ['My midnight', "Buenos Aires' midnight"], s: ['Sound off', 'Sound on'], m: ['Model', 'Photo'], w: 'Building the city', l: 'Español', n: 'Unofficial model. Map data © ', o: 'OpenStreetMap contributors', ph: '. Photo: ', r: ', resized', t: 'Buenos Aires countdown to 2027', a: 'The Obelisco of Buenos Aires at night. Drag to look around.' }
};
let lang = (navigator.language || 'en').startsWith('es') ? 'es' : 'en';
function words() { const t = T[lang]; document.documentElement.lang = lang; document.title = t.t; $('c').setAttribute('aria-label', t.a); $('h1a').textContent = t.h; $('h1b').textContent = t.c; ['ld', 'lh', 'lm', 'ls'].forEach((k, i) => { $(k).textContent = t.dt[i]; }); $('year').textContent = t.y; $('now').textContent = t.now; $('real2').textContent = over() ? t.again : t.back; document.querySelectorAll('[data-view]').forEach((b, i) => { b.textContent = t.v[i]; }); document.querySelectorAll('[data-zone]').forEach((b, i) => { b.textContent = t.z[i]; }); $('snd').textContent = t.s[+soundOn]; $('mm').textContent = t.m[0]; $('mp').textContent = t.m[1]; $('wait').textContent = t.w; $('lang').textContent = t.l; $('n1').textContent = t.n; $('n2').textContent = t.o; $('n3').textContent = t.ph; $('n4').textContent = t.r; }

/* ---------- the clock: Buenos Aires is UTC-3, so its midnight is 03:00 UTC ---------- */
const LOCAL = +new Date(2027, 0, 1), BUE = Date.UTC(2027, 0, 1, 3); let target = LOCAL, shift = 0, show = null;
const left = () => (target - Date.now() - shift) / 1000;
const el = { d: $('d'), h: $('h'), m: $('m'), s: $('s') }; let shown = '';
function clockFace(sec) { const s = Math.max(0, Math.ceil(sec)), v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60], key = v.join(); if (key === shown) return; shown = key; const two = n => String(n).padStart(2, '0'); el.d.textContent = v[0]; el.h.textContent = two(v[1]); el.m.textContent = two(v[2]); el.s.textContent = two(v[3]); document.body.classList.toggle('happy', sec <= 0); $('real2').textContent = over() ? T[lang].again : T[lang].back; }
$('now').onclick = () => { shift = target - Date.now() - 10900; show = null; shown = ''; idleAt = clock + 40; };
const over = () => Date.now() >= target;
$('real2').onclick = () => { if (over()) return $('now').onclick(); shift = 0; show = null; shown = ''; };
document.querySelectorAll('[data-view]').forEach(b => { b.onclick = () => go(b.dataset.view); });
document.querySelectorAll('[data-zone]').forEach(b => { b.onclick = () => { target = b.dataset.zone === 'bue' ? BUE : LOCAL; shift = 0; show = null; shown = ''; document.querySelectorAll('[data-zone]').forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
$('lang').onclick = () => { lang = lang === 'es' ? 'en' : 'es'; words(); };
$('snd').onclick = async () => { soundOn = !soundOn; if (soundOn && !ac) { try { ac = new AudioContext(); noise = ac.createBuffer(1, ac.sampleRate * 1.8, ac.sampleRate); const a = noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } catch { soundOn = false; } } if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); $('snd').setAttribute('aria-pressed', soundOn); $('snd').textContent = T[lang].s[+soundOn]; };
$('mix').oninput = e => { $('real').style.opacity = e.target.value / 100; };

/* ---------- the show ---------- */
let nextShell = 3, nextFan = 0, nextRain = 0;
const hi = b => b.y + rr(120, 190);
function direct(t, sec) {
  if (sec > 0) { show = null; if (sec > 12 && t > nextShell) { const b = pick(ahead()); shell(b, hi(b) * .92, t, { size: rr(30, 42) }); nextShell = t + rr(4.5, 8.5); } nextFan = nextRain = 0; return; }
  if (!show) { show = { t0: t }; const front = ahead(); for (let i = 0; i < 10; i++) { const b = front[i % front.length]; shell(b, hi(b), t + i * .06, { kind: 'peony', size: rr(52, 70), fly: 1.0 }); } fan(t, 'cyan'); nextShell = t + 1.2; nextFan = t + 3; nextRain = t + 8; }
  const age = t - show.t0, heavy = age < 60 ? 1 : age % 40 < 14 ? .8 : .3;
  if (t > nextShell) { const b = pick(ahead()); shell(b, hi(b), t, { size: rr(38, 66) }); nextShell = t + rr(.14, .42) / heavy; }
  if (t > nextFan) { fan(t, pick(['cyan', 'gold', 'cyan', 'violet'])); nextFan = t + rr(4, 7) / heavy; }
  if (t > nextRain) { rain(t); nextRain = t + rr(14, 22) / heavy; }
}

/* ---------- frame ---------- */
let clock = 0, last = performance.now(), slow = 0, frames = 0; const tmp = new THREE.Color(), LILAC = new THREE.Color(.66, .55, 1), SKYB = new THREE.Color(.22, .62, 1), WHITE = new THREE.Color(1, .97, .94), GOLD = new THREE.Color(1, .66, .22);
function frame(nowMs) {
  requestAnimationFrame(frame); const dt = clamp((nowMs - last) / 1000, 0, .1); last = nowMs; clock += dt; tick(dt);
  frames++; if (frames > 90) { slow = slow * .97 + dt * .03; if (slow > .036 && ratio > .7) { ratio = Math.max(.7, ratio * .85); size(); slow = .02; frames = 0; } }
}
function tick(dt) {
  const t = U.time.value = clock, sec = left(); water.material.uniforms.time.value = t; clockFace(sec); direct(t, sec); traffic(dt);
  for (let i = events.length - 1; i >= 0; i--) if (events[i].t <= t) events.splice(i, 1)[0].fn(); fw.flush();
  const f = U.flash.value.setRGB(0, 0, 0); for (const l of burstLights) { const a = l.t0 === undefined ? 9 : t - l.t0, k = a < 0 ? 0 : Math.exp(-a * 2.6) * (l.power0 || 0); l.intensity = k * .6; f.add(tmp.copy(l.color).multiplyScalar(k * .17)); }
  /* the floodlights: lilac all evening, a pulse for each of the last ten seconds, then the sky blue, white and sun gold of the flag */
  tmp.copy(LILAC); if (sec > 0 && sec <= 10.5) { const n = Math.ceil(sec); tmp.copy(n % 2 ? SKYB : WHITE).multiplyScalar(.45 + .85 * Math.pow(sec - n + 1, 1.6)); }
  if (sec <= 0) { const p = Math.max(0, t * .12) % 4, i = Math.floor(p) % 4, a = [SKYB, WHITE, SKYB, GOLD][i], b = [WHITE, SKYB, GOLD, SKYB][i]; tmp.copy(a).lerp(b, THREE.MathUtils.smoothstep(p % 1, .6, 1)); }
  U.wash.value.set(tmp.r, tmp.g, tmp.b);
  if (fly) { fly.k = Math.min(1, fly.k + dt / 3.2); const e = fly.k * fly.k * (3 - 2 * fly.k); camera.position.lerpVectors(fly.a, fly.b, e); camera.position.y += Math.sin(e * Math.PI) * 62; controls.target.lerpVectors(fly.c, fly.d, e); camera.fov = lerp(fly.f0, fit(baseFov), e); camera.updateProjectionMatrix(); if (fly.k >= 1) { fly = null; idleAt = clock + 2; } }
  if (!VIEWS[view].photo) { controls.autoRotate = !calm && !fly && clock > idleAt; controls.autoRotateSpeed = .10 * Math.sin((clock - Math.min(idleAt, clock)) * .06); controls.update(dt); if (camera.position.y < 3) camera.position.y = 3; }
  sky.position.copy(camera.position).setY(0); composer.render(dt);
}
words(); size(); go('avenue', true);
window.__x = { go, renderer, scene, camera, shell, fan, rain, controls, set shift(v) { shift = v; }, get target() { return target; }, get sec() { return left(); }, tick, get clock() { return clock; }, set clock(v) { clock = v; }, get ratio() { return ratio; } };
const ready = () => { tick(0); document.body.classList.add('ready'); last = performance.now(); requestAnimationFrame(frame); };
(document.fonts?.load ? Promise.race([document.fonts.load('300 100px "Hanken Grotesk"'), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(ready, ready);
