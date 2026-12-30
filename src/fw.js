const MAX = small ? 60000 : 130000;
const fw = (() => {
  const g = new THREE.BufferGeometry(), A = {}; for (const [k, n] of [['position', 3], ['vel', 3], ['col', 3], ['inf', 4]]) { A[k] = new THREE.BufferAttribute(new Float32Array(MAX * n), n); A[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A[k]); }
  A.inf.array.fill(-1e6);
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: U.time, px: { value: 1 } },
    vertexShader: `attribute vec3 vel, col; attribute vec4 inf; uniform float time, px; varying vec3 k;
    void main(){ float age = time-inf.x, life = inf.y, drag = inf.w; float e = age/life;
      if(age<0.||e>1.){ gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; k = vec3(0.); return; }
      vec3 p = position + vel*(1.-exp(-drag*age))/drag; p.y -= 4.9*min(age*age, age*2.2)*.55;
      vec4 m = modelViewMatrix*vec4(p,1.); float fade = pow(1.-e,1.5); float sp = .75+.25*sin(time*31.+inf.x*900.+position.x);
      float tw = inf.z<0. ? step(.35,fract(sin(dot(vel,vec3(12.9,78.2,37.7)))*437.+time*3.1)) : 1.;
      float open = mix(.3,1.,smoothstep(0.,.45,age)); k = open*mix(col, vec3(1.6,1.5,1.3), exp(-age*8.)*.7)*fade*sp*tw*2.7; float ps = abs(inf.z)*px*2100./-m.z; k *= clamp(ps/1.8,0.,1.); gl_PointSize = clamp(ps,1.8,22.*px); gl_Position = projectionMatrix*m; }`,
    fragmentShader: 'varying vec3 k; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(k*exp(-r*r*4.5)*(1.-step(1.,r)),1.); }' }));
  m.frustumCulled = false; scene.add(m); let head = 0, dirty = [];
  const put = (o, v, c, t0, life, size, drag) => { const i = head; head = (head + 1) % MAX; A.position.array.set([o.x, o.y, o.z], i * 3); A.vel.array.set([v.x, v.y, v.z], i * 3); A.col.array.set(c, i * 3); A.inf.array.set([t0, life, size, drag], i * 4); dirty.push(i); };
  const flush = () => { if (!dirty.length) return; const a = dirty[0], b = dirty[dirty.length - 1], wrap = b < a; for (const k in A) { const n = A[k].itemSize; A[k].clearUpdateRanges(); if (!wrap) A[k].addUpdateRange(a * n, (b - a + 1) * n); A[k].needsUpdate = true; } dirty = []; };
  return { put, flush, px: m.material.uniforms.px };
})();
const PAL = { gold: [1, .62, .18], white: [1, .92, .78], red: [1, .12, .10], blue: [.16, .38, 1], cyan: [.10, .85, 1], green: [.22, 1, .32], pink: [1, .20, .62], violet: [.55, .22, 1], orange: [1, .36, .06] }, pals = Object.keys(PAL);
const pick = a => a[Math.floor(Math.random() * a.length)], rr = (a, b) => a + (b - a) * Math.random();
const events = [];                                                                  /* bursts still to come: {t, fn} */
function burst(p, t, kind, col, size) {
  const c = PAL[col], c2 = PAL[pick(pals)], big = small ? .55 : 1;
  const n = Math.round({ peony: 190, willow: 120, ring: 76, crackle: 210, palm: 30 }[kind] * big), trail = { peony: 15, willow: 22, ring: 11, crackle: 4, palm: 34 }[kind];
  const sp = size * { peony: 1, willow: .8, ring: 1, crackle: .95, palm: .9 }[kind], life = { peony: 2.1, willow: 3.9, ring: 1.8, crackle: 2.6, palm: 2.7 }[kind], drag = kind === 'willow' ? .95 : 1.35;
  const ax = new V3(rr(-1, 1), rr(.2, 1), rr(-1, 1)).normalize(), e1 = new V3(1, 0, 0).cross(ax).normalize(), e2 = ax.clone().cross(e1);
  for (let i = 0; i < n; i++) { let v; if (kind === 'ring') { const a = i / n * 6.283; v = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)); } else { const y = 1 - 2 * (i + .5) / n, f = i * 2.39996, r = Math.sqrt(1 - y * y); v = new V3(Math.cos(f) * r, y, Math.sin(f) * r); }
    const inner = kind === 'peony' && i % 3 === 0; v.multiplyScalar(sp * drag * (inner ? .55 : rr(.92, 1.04))); const k = kind === 'willow' ? PAL.gold : inner ? c2 : c;
    for (let j = 0; j < trail; j++) fw.put(p, v, k, t + j * .024, (life - j * .024) * rr(.88, 1), (kind === 'crackle' ? -1 : 1) * (1.9 - 1.45 * j / trail) * (size / 80), drag); }
  events.push({ t, fn: () => { const l = burstLights[lightN++ % 2]; l.position.copy(p); l.color.setRGB(...c); l.power0 = clamp(size / 90, .4, 1.5); l.t0 = t; const d = p.distanceTo(camera.position); boom(d / 343, size); } });
}
let lightN = 0;
function shell(from, height, t, opt = {}) {
  const up = height - from.y, T = opt.fly ?? 1.25 + up / 260, to = from.clone().add(new V3(rr(-1, 1) * up * .10, up, rr(-1, 1) * up * .10)), v = to.clone().sub(from).divideScalar(T);
  for (let j = 0; j < 34; j++) { const q = j / 34, e = 1 - (1 - q) ** 2; fw.put(from.clone().lerp(to, e), new V3(rr(-1, 1), -4, rr(-1, 1)), PAL.gold, t + q * T, .55, .62, 1.2); }
  void v; burst(to, t + T, opt.kind ?? pick(['peony', 'peony', 'willow', 'ring', 'crackle', 'palm']), opt.col ?? pick(pals), opt.size ?? rr(72, 118));
}
/* launch places: roofs and the avenue around the square; only those in front of the viewer are used */
