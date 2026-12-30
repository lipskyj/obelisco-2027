// El Obelisco, Buenos Aires, counting down to 2027.
// World: metres. x = east, y = up, z = south (minus north). The obelisk stands on 0,0,0.
// Shapes come from data.js: map outlines and heights (OpenStreetMap); camera and screens measured from a photograph.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const D = window.DATA, V3 = THREE.Vector3;
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 600;
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const pairs = (a, k) => { const r = []; for (let i = k; i < a.length; i += 2) r.push([a[i], a[i + 1]]); return r; };

const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 1, 9000);
const FOG = new THREE.Color(0x2c1b20);
scene.fog = new THREE.FogExp2(FOG, 0.0007);
const U = { time: { value: 0 }, flash: { value: new THREE.Color(0, 0, 0) }, wash: { value: new V3(.66, .55, 1) }, lampPx: { value: 1 } };

/* ---------- sky: low cloud lit by the city ---------- */
const sky = new THREE.Mesh(new THREE.SphereGeometry(7000, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { time: U.time, flash: U.flash },
  vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `varying vec3 d; uniform float time; uniform vec3 flash;
  float h(vec3 p){ p = fract(p*.1031); p += dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(vec3(i,1.)),h(vec3(i+vec2(1,0),1.)),f.x),mix(h(vec3(i+vec2(0,1),1.)),h(vec3(i+vec2(1,1),1.)),f.x),f.y); }
  float fb(vec2 p){ float s = 0., a = .42; mat2 r = mat2(.80,.60,-.60,.80); for(int i=0;i<5;i++){ s += n(p)*a; p = r*p*2.03+7.3; a *= .56; } return s; }
  void main(){ vec3 v = normalize(d); float y = max(v.y,0.);
    vec3 zen = vec3(.0085,.0072,.0170), mid = vec3(.0290,.0185,.0270), hor = vec3(.098,.050,.044);
    vec3 c = mix(hor, mid, smoothstep(0.,.22,y)); c = mix(c, zen, smoothstep(.18,.8,y));
    float cl = smoothstep(.38,.85, fb(v.xz/(y+.25)*1.1+vec2(time*.006+40.,20.)))*(1.-smoothstep(.25,.95,y)); c += cl*mix(hor,vec3(.030,.018,.028),.5)*.55; c += flash*(.10+.40*cl)*(1.-smoothstep(0.,.8,y));
    vec3 q = floor(v*200.); float s = h(q); vec3 f = fract(v*200.)-.5; c += step(.9984,s)*smoothstep(.35,.0,length(f))*(1.-cl)*smoothstep(.25,.6,y)*vec3(.5,.56,.7);
    gl_FragColor = vec4(c,1.); }` }));
scene.add(sky);
scene.add(new THREE.HemisphereLight(0x8a7ab8, 0x8a5a30, .55));
{ const l = new THREE.DirectionalLight(0xffc890, .45); l.position.set(120, 90, -160); scene.add(l); }
{ const l = new THREE.PointLight(0xa890ff, 900, 90, 1.8); l.position.set(0, 14, -14); scene.add(l); }
const burstLights = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 0, 0); scene.add(l); return l; });

/* ---------- where the streets are ---------- */
const ROADS = D.road.map(r => ({ w: r[0], n: r[1], one: r[2], walk: r[3], p: pairs(r, 4) }));
const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
const onRoad = (x, y, pad = 0) => ROADS.some(r => !r.walk && r.p.some((b, i) => i && Math.abs(b[0] - x) < 200 && Math.abs(b[1] - y) < 200 && segD(x, y, r.p[i - 1], b) < r.w / 2 + pad));
const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
const BLD = D.bld.map(b => ({ h: b[0], p: pairs(b, 1) })); BLD.forEach(b => { b.x = b.p.reduce((s, q) => s + q[0], 0) / b.p.length; b.y = b.p.reduce((s, q) => s + q[1], 0) / b.p.length; b.r = Math.max(...b.p.map(q => Math.hypot(q[0] - b.x, q[1] - b.y))); });
const inB = (x, y, pad = 0) => BLD.some(b => Math.hypot(b.x - x, b.y - y) < b.r + pad && (inside(b.p, x, y) || pad && b.p.some((q, i) => segD(x, y, q, b.p[(i + 1) % b.p.length]) < pad)));

/* ---------- lamps: points of light, plus the pools they throw on the ground ---------- */
const lamps = [], lampC = [], pools = [];
const lampAt = (x, y, z, r, g, b, s = 1) => { lamps.push(x, y, z, s); lampC.push(r, g, b); };
const posts = [];
ROADS.forEach(r => { if (r.walk || r.w < 6) return; const wide = r.w > 14; let d = rnd() * 20; for (let i = 1; i < r.p.length; i++) { const [a, b] = [r.p[i - 1], r.p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
  for (; d < L; d += wide ? 34 : 27) for (const s of wide ? [-1, 1] : [rnd() < .5 ? -1 : 1]) { const x = lerp(a[0], b[0], d / L) + nx * s * (r.w / 2 + 1.1), y = lerp(a[1], b[1], d / L) + ny * s * (r.w / 2 + 1.1); if (Math.hypot(x, y) < 30 || segD(x, y, [-27, 146], [0, 0]) < 9 || segD(x, y, [-128, 5], [0, 0]) < 7 || onRoad(x, y, .3) || inB(x, y) || posts.some(p => Math.hypot(p[0] - x, p[1] - y) < 15)) continue; posts.push([x, y, wide ? 11 : 8, Math.atan2(ny, nx)]); } d -= L; } });
posts.forEach(([x, y, h]) => { lampAt(x, h + .1, -y, 1, .86, .66, h > 9 ? 1.5 : 1.05); pools.push([x, y, h > 9 ? 19 : 13, 1, .74, .46, .62]); });

/* ---------- ground: a painted street plan, wet, with a mirror under it ---------- */
const NEAR = 230, FAR = 900;
function paint(S, px) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), k = px / S / 2; g.setTransform(k, 0, 0, -k, px / 2, px / 2); g.lineCap = 'butt'; g.lineJoin = 'round';
  const line = p => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); };
  g.fillStyle = '#8b8074'; g.fillRect(-S, -S, 2 * S, 2 * S);
  if (S === NEAR) { g.strokeStyle = '#00000018'; g.lineWidth = .07; for (let i = -S; i < S; i += 1.6) { line([[i, -S], [i, S]]); g.stroke(); line([[-S, i], [S, i]]); g.stroke(); } }
  D.green.forEach(p => { line(pairs(p, 0)); g.fillStyle = '#2d4a1e'; g.fill(); g.strokeStyle = '#a79c88'; g.lineWidth = .5; g.stroke(); });
  if (S === NEAR) for (let i = 0; i < 2600; i++) { const x = lerp(-60, 60, rnd()), y = lerp(-150, 140, rnd()); if (!D.green.some(p => inside(pairs(p, 0), x, y))) continue; g.fillStyle = rnd() < .16 ? pickS(['#8a3a56', '#b9932f', '#7b4a9c']) : pickS(['#3a5b26', '#243c18', '#31521f']); g.beginPath(); g.arc(x, y, .3 + rnd() * .8, 0, 7); g.fill(); }
  const R = ROADS.filter(r => !r.walk); g.lineCap = 'round';
  R.forEach(r => { line(r.p); g.strokeStyle = '#b3a892'; g.lineWidth = r.w + .9; g.stroke(); });
  R.forEach(r => { line(r.p); g.strokeStyle = '#2c2c31'; g.lineWidth = r.w; g.stroke(); });
  g.lineCap = 'butt';
  if (S === NEAR) { R.forEach(r => { for (let j = 1; j < r.n; j++) { const o = (j / r.n - .5) * r.w; line(r.p.map((q, i) => { const a = r.p[Math.max(0, i - 1)], b = r.p[Math.min(r.p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / L * o, q[1] + (b[0] - a[0]) / L * o]; })); g.setLineDash([3, 5]); g.strokeStyle = '#c9c6bd'; g.lineWidth = .16; g.stroke(); } }); }
  g.setLineDash([.55, .55]); g.strokeStyle = '#d8d5cc'; g.lineWidth = 3.4; D.cross.forEach(p => { line(pairs(p, 0)); g.stroke(); }); g.setLineDash([]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const pickS = a => a[Math.floor(rnd() * a.length)];
function glow(S, px) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), k = px / S / 2; g.fillStyle = '#000'; g.fillRect(0, 0, px, px); g.setTransform(k, 0, 0, -k, px / 2, px / 2); g.globalCompositeOperation = 'lighter';
  for (const [x, y, r, R, G, B, a] of pools) { if (Math.abs(x) > S + r || Math.abs(y) > S + r) continue; const q = g.createRadialGradient(x, y, 0, x, y, r), f = e => `rgba(${R * 255 | 0},${G * 255 | 0},${B * 255 | 0},${a * e})`; q.addColorStop(0, f(1)); q.addColorStop(.25, f(.62)); q.addColorStop(.6, f(.16)); q.addColorStop(1, f(0)); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  return new THREE.CanvasTexture(c);
}

/* ---------- screens ---------- */
const SCREENS = D.screen.map(s => ({ x: s[0] - .9, n0: Math.max(s[1], s[2]), n1: Math.min(s[1], s[2]), y0: s[3], y1: s[4], k: s[5], f: -1 }));
SCREENS.push({ x: -64.2, n0: -21, n1: -38, y0: 11, y1: 26, k: 4, f: 1 }, { x: -66, n0: -44, n1: -58, y0: 41.5, y1: 50, k: 1, f: 1 }, { x: -70.5, n0: 84, n1: 68, y0: 37.5, y1: 46, k: 5, f: 1 }, { x: -60.5, n0: -112, n1: -124, y0: 12, y1: 26, k: 3, f: 1 });
const SCOL = [[1, .10, .06], [.62, .78, 1], [1, .42, .40], [1, .72, .20], [.45, .50, 1], [1, .80, .62]];
SCREENS.forEach(s => { const c = SCOL[s.k], w = s.n0 - s.n1, h = s.y1 - s.y0; s.pos = new V3(s.x, (s.y0 + s.y1) / 2, -(s.n0 + s.n1) / 2); s.pow = Math.min(3, w * h / 130); s.col = c;
  if (s.y0 < 25) pools.push([s.x + s.f * 9, (s.n0 + s.n1) / 2, 34, ...c, .55 * Math.min(1, s.pow)]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: { time: U.time, col: { value: new V3(...c) }, k: { value: s.k }, r: { value: w / h } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform float time, k, r; uniform vec3 col;
    void main(){ vec2 p = vec2((u.x-.5)*r,u.y-.5); float t = time*.25+k*3.; vec3 c = col*.85;
      if(k<.5){ float d = length(p-vec2(.12*sin(t),0.)); c = mix(c, vec3(1.,.93,.88), 1.-smoothstep(.26,.27,d)); }
      else if(k<1.5){ float a = p.x*.8+p.y; c = mix(vec3(.72,.84,1.),vec3(.12,.30,.95), smoothstep(-.02,.02,sin(a*5.+t*2.))*.85); }
      else if(k<2.5){ c = mix(vec3(.95,.55,.50),vec3(.55,.08,.18), smoothstep(0.,.02,p.y-.18*sin(p.x*4.+t))); c = mix(c,vec3(1.,.9,.8),1.-smoothstep(.14,.15,length(p-vec2(0.,.22)))); }
      else if(k<3.5){ c = mix(vec3(1.,.74,.12),vec3(.95,.25,.08), step(.5,fract((p.x+p.y)*1.6+t*.4))); }
      else if(k<4.5){ vec2 q = p*rot; c = mix(vec3(.10,.10,.55),vec3(.55,.75,1.), smoothstep(.1,.0,abs(length(q)-.22-.08*sin(t*2.)))); c += vec3(.8,.2,.7)*smoothstep(.35,.0,length(p-vec2(.2*cos(t),.25*sin(t*1.3))))*.7; }
      else { c = mix(vec3(1.,.94,.86),vec3(1.,.30,.06), smoothstep(.24,.25,abs(p.y+.0))); c = mix(c,vec3(1.,.62,.2),(1.-smoothstep(.12,.13,length(p-vec2(.0,.05*sin(t*2.)))))); }
      float e = min(min(u.x,1.-u.x)*r,min(u.y,1.-u.y)); c *= smoothstep(0.,.02,e); c = mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.25); gl_FragColor = vec4(max(c,0.)*1.30,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`.replace('p*rot', 'mat2(cos(t),-sin(t),sin(t),cos(t))*p') }));
  m.position.copy(s.pos); m.position.x += s.f * .25; m.rotation.y = s.f * Math.PI / 2; scene.add(m);
  const back = new THREE.Mesh(new THREE.BoxGeometry(.9, h + .7, w + .7), DARK()); back.position.copy(s.pos).x -= s.f * .3; scene.add(back);
  if (s.y0 > 30) { const g = []; for (let i = 0; i < 5; i++) { const b = new THREE.BoxGeometry(.25, 8, .25); b.translate(s.x - s.f * 1.2, s.y0 - 2, -lerp(s.n0 - 1, s.n1 + 1, i / 4)); g.push(b); const q = new THREE.BoxGeometry(.2, h + 7, .2); q.rotateZ(s.f * -.35); q.translate(s.x - s.f * 3, s.y0 + h / 2 - 3, -lerp(s.n0 - 1, s.n1 + 1, i / 4)); g.push(q); } scene.add(new THREE.Mesh(mergeGeometries(g), DARK())); } });
function DARK() { return DARK.m ??= new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: .8 }); }
pools.push([0, 0, 52, .62, .48, 1, .95], [18, 0, 30, .6, .5, 1, .35], [-14, 10, 30, .6, .5, 1, .35]);

const water = new Reflector(new THREE.CircleGeometry(4200, 96), { textureWidth: 1024, textureHeight: 512, clipBias: 0.002, multisample: 0,
  shader: { name: 'WetStreet', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, fogC: { value: FOG }, flash: U.flash, wash: U.wash, a0: { value: paint(NEAR, small ? 2048 : 4096) }, a1: { value: paint(FAR, 2048) }, l0: { value: glow(NEAR, 1024) }, l1: { value: glow(FAR, 1024) } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 u; varying vec3 w; void main(){ u = textureMatrix*vec4(position,1.); w = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse, a0, a1, l0, l1; uniform float time; uniform vec3 fogC, flash, wash; varying vec4 u; varying vec3 w;
    float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ float d = distance(w,cameraPosition); vec3 v = normalize(cameraPosition-w); vec2 m = vec2(w.x,-w.z), q0 = m/${NEAR * 2}.+.5, q1 = m/${FAR * 2}.+.5;
      float in0 = step(max(abs(m.x),abs(m.y)),${NEAR - 1}.), in1 = step(max(abs(m.x),abs(m.y)),${FAR - 2}.);
      vec3 al = mix(mix(vec3(.05,.045,.04),texture2D(a1,q1).rgb,in1),texture2D(a0,q0).rgb,in0), li = mix(texture2D(l1,q1).rgb*in1+(1.-in1)*vec3(.10,.07,.04),texture2D(l0,q0).rgb,in0);
      float gr = step(al.r*1.12,al.g), road = 1.-smoothstep(.03,.10,al.r); al *= .74+.30*n(m*1.7)+.22*n(m*14.)*(1.-smoothstep(20.,90.,d));
      float pud = smoothstep(.50,.74,n(m*.13+3.)*.65+n(m*.45)*.35); float wet = mix(mix(.26,.50,road),.95,pud*.8)*(1.-gr*.95);
      float rough = mix(1.,.30,pud); vec2 g = vec2(n(m*2.3)-.5,n(m*2.3+7.)-.5)*rough + vec2(n(m*8.)-.5,n(m*8.+5.)-.5)*.6*rough; g /= 1.+d*.030;
      vec2 uv = u.xy/u.w; vec3 r = vec3(0.); float ws = 0.; float len = mix(.17,.045,pud);
      for(int i=0;i<9;i++){ float k = (float(i)+h(gl_FragCoord.xy*.017+float(i)*7.1))/9.; vec2 q = uv+vec2(g.x*.0085,g.y*.016)+vec2((h(gl_FragCoord.yx*.013+float(i))-.5)*.0035*rough,-k*k*len); q = clamp(q,.002,.998); float ww = 1.-.7*k; r += min(texture2D(tDiffuse,q).rgb,vec3(5.))*ww; ws += ww; } r /= ws;
      float f = .045+.955*pow(1.-max(v.y,0.),4.); f = clamp(f*1.55,0.,.86)*wet;
      li += wash*(.42*exp(-dot(m,m)*.0009)); vec3 c = al*(li*3.3+vec3(.10,.078,.095)+flash*.9)*(1.-.35*wet); c = c*(1.-f*.7)+r*f;
      c = mix(c, fogC, 1.-exp(-d*d*.0000005)); gl_FragColor = vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` } });
water.rotation.x = -Math.PI / 2; scene.add(water);

/* ---------- buildings: real outlines and heights; windows, ledges and shop fronts drawn on them ---------- */
const near12 = SCREENS.filter(s => s.pow > .5).slice(0, 10);
const CITY = new THREE.ShaderMaterial({ fog: false, defines: { N: near12.length }, uniforms: { flash: U.flash, fogC: { value: FOG }, sp: { value: near12.map(s => new V3(s.pos.x + s.f * 7, s.pos.y, s.pos.z)) }, sc: { value: near12.map(s => new V3(...s.col).multiplyScalar(s.pow)) } },
  vertexShader: 'attribute vec4 a; varying vec4 q; varying vec3 w, n; void main(){ q = a; w = position; n = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec4 q; varying vec3 w, n; uniform vec3 flash, fogC, sp[N], sc[N];
  float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float box(vec2 f, vec2 a, vec2 b, vec2 e){ vec2 s = smoothstep(a-e,a+e,f)*(1.-smoothstep(b-e,b+e,f)); return s.x*s.y; }
  void main(){ float s = q.y, H = q.z, st = h(vec2(s,3.)), d = length(w-cameraPosition);
    vec3 alb = mix(vec3(.66,.61,.53), vec3(.70,.70,.69), h(vec2(s,8.))); alb = mix(alb, vec3(.40,.33,.27), step(.93,h(vec2(s,6.)))); alb *= .8+.3*h(vec2(s,1.));
    vec3 L = vec3(.092,.072,.080)+vec3(1.,.77,.56)*(.42*exp(-w.y/9.)+.105*exp(-w.y/42.)); L *= .8+.35*abs(n.x);
    for(int i=0;i<N;i++){ vec3 v = sp[i]-w; float r = dot(v,v); L += sc[i]*(.25+.75*max(dot(n,v)/sqrt(r),0.))*14./(r+90.); }
    { vec3 v = vec3(0.,24.,0.)-w; float r = dot(v,v); L += vec3(.62,.5,1.)*max(dot(n,v)/sqrt(r),0.)*75./(r+500.); }
    L += flash*(.35+.5*max(n.x*sign(-w.x),0.)); vec3 c;
    if(n.y>.5) c = mix(vec3(.24,.20,.18),vec3(.34,.33,.33),h(vec2(s,4.)))*(L*.85+vec3(.018,.014,.018))*(.75+.4*h(floor(w.xz*.35)+s));
    else { float fl = 3.3, g = 4.8, rows = floor((H-g-1.)/fl); fl = rows>0.?(H-g-1.)/rows:3.3; float bays = q.w; vec2 p = vec2(q.x*bays,(w.y-g)/fl), id = floor(p), f = fract(p), e = fwidth(p)*.7+.004;
      float far = smoothstep(.35,.95,max(e.x,e.y)*1.4); c = alb*L*(.86+.2*h(id*3.1+s));
      if(w.y<g){ vec2 pp = vec2(q.x*max(1.,floor(bays/2.)),w.y/g), ii = floor(pp); float o = step(.52,h(ii+s*5.)); float m = box(fract(pp),vec2(.07,.08),vec2(.93,.70),fwidth(pp)); vec3 t = mix(vec3(1.,.80,.55),vec3(.86,.93,1.),step(.55,h(ii+s))); t = mix(t,vec3(1.,.35,.25),step(.90,h(ii+s*3.)));
        vec2 pn = vec2(fract(pp.x)*3.,fract(pp.y)*1.5); float mu = box(fract(pn),vec2(.05,.04),vec2(.95,.96),fwidth(pn)); float goods = .45+.55*h(floor(vec2(pp.x*9.,pp.y*5.))+s); vec3 shut = alb*L*(.30+.12*step(.5,fract(w.y*7.))); c = mix(c, mix(shut, t*(.16+.42*h(ii+s*9.))*goods*mix(.18,1.,mu), o), m); float sg = box(fract(pp),vec2(.10,.76),vec2(.90,.90),fwidth(pp))*step(.66,h(ii+s*13.)); vec3 sc2 = .5+.5*cos(6.283*(h(ii+s*21.)+vec3(0.,.33,.67))); c = mix(c, sc2*(.22+.5*h(ii+2.)), sg); }
      else if(w.y<H-1.){ vec2 a0 = st<.55?vec2(.27,.20):st<.8?vec2(.04,.30):vec2(.14,.24), b0 = st<.55?vec2(.73,.86):st<.8?vec2(.96,.84):vec2(.86,.88); float win = box(f,a0,b0,e); float occ = .10+.22*h(vec2(s,9.)); float on = step(1.-occ,h(id+s*17.)); on = max(on, step(.93,h(vec2(id.y,s)))*step(.35,h(id+3.)));
        vec3 t = mix(vec3(1.,.72,.40),vec3(.80,.90,1.),step(.68,h(id*1.7+s))); vec3 gl = alb*L*.10+vec3(.006,.006,.010)+L*.05; vec2 wf = (f-a0)/(b0-a0); float mul = box(vec2(fract(wf.x*2.),wf.y),vec2(.05,.03),vec2(.95,.97),vec2(e.x*4.,e.y*2.)); float cur = step(.55,h(id+s*2.))*step(1.-.55*h(id+4.),wf.y); vec3 wc = mix(mix(gl,alb*L*.42,cur), t*(.20+.55*h(id+7.))*(.72+.28*wf.y)*(1.-.45*cur), on); wc = mix(alb*L*.55, wc, mix(mul,1.,far));
        c = mix(mix(c,wc,win), mix(c,vec3(1.,.75,.48)*occ*.42+c*.45,.5), far);
        float pier = 1.-smoothstep(0.,.03+e.x,abs(f.x-.5)-.44); if(st>=.8) c *= 1.-.22*pier*(1.-far); if(st<.55&&mod(id.x+floor(s),3.)<1.){ float bal = box(f,vec2(.10,.02),vec2(.90,.30),e); c = mix(c, alb*L*(.55+.35*step(.5,fract(f.x*9.))), bal*(1.-far)*.8); } float led = 1.-smoothstep(0.,.05+e.y,abs(f.y-.04)); if(st<.55) c *= 1.+led*.35*(1.-far); c *= 1.-.45*(1.-far)*smoothstep(.10,.0,f.y-.06)*step(.06,f.y)*step(st,.55); }
      else c *= 1.25; }
    c = mix(c, fogC*1.35, 1.-exp(-d*d*.00000065)); gl_FragColor = vec4(c,1.); }` });
{ const pos = [], nor = [], at = [], idx = []; let v = 0;
  const wall = (a, b, y0, y1, s) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) return; const nx = (b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, bays = Math.max(1, Math.round(L / 3.2)); pos.push(a[0], y0, -a[1], b[0], y0, -b[1], b[0], y1, -b[1], a[0], y1, -a[1]); for (let i = 0; i < 4; i++) nor.push(nx, 0, nz); at.push(0, s, y1, bays, 1, s, y1, bays, 1, s, y1, bays, 0, s, y1, bays); idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; };
  const put = (p, H, s) => { { const k = 1 - (s % 9) * .0016, cx = p[0][0], cy = p[0][1], mx = p.reduce((a, q) => a + q[0], 0) / p.length, my = p.reduce((a, q) => a + q[1], 0) / p.length; p = p.map(q => [mx + (q[0] - mx) * k, my + (q[1] - my) * k]); H -= (s % 7) * .05; void cx, cy; } if (THREE.ShapeUtils.area(p.map(q => new THREE.Vector2(...q))) < 0) p = p.slice().reverse(); p.forEach((a, i) => wall(a, p[(i + 1) % p.length], 0, H, s)); const V = p.map(q => new THREE.Vector2(...q)); for (const f of THREE.ShapeUtils.triangulateShape(V, [])) { for (const i of f) { pos.push(p[i][0], H, -p[i][1]); nor.push(0, 1, 0); at.push(0, s, H, 1); } idx.push(v, v + 1, v + 2); v += 3; } };
  BLD.forEach((b, i) => { put(b.p, b.h, i + 1); if (b.h > 25 && b.r > 9 && rnd() < .55) { const w = 3 + rnd() * 3, x = b.x, y = b.y; if (inside(b.p, x + w, y + w) && inside(b.p, x - w, y - w)) put([[x - w, y - w], [x + w, y - w], [x + w, y + w], [x - w, y + w]], b.h + 3 + rnd() * 3, i + 4000); } if (b.h > 85) lampAt(b.x, b.h + 8, -b.y, 1, .10, .06, 1.6); });
  /* past the mapped streets: a city of the same grain */
  for (let i = 0; i < (small ? 900 : 1900); i++) { const a = rnd() * 6.283, r = 780 + rnd() * rnd() * 2300, x = Math.cos(a) * r, y = Math.sin(a) * r; if (Math.abs(x + y * .05) < 72) continue; const w = 9 + rnd() * 16, l = 9 + rnd() * 16; put([[x - w, y - l], [x + w, y - l], [x + w, y + l], [x - w, y + l]], 16 + rnd() * 26 + (rnd() < .07 ? 45 : 0), i + 7000); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(at, 4)); g.setIndex(idx); CITY.side = THREE.DoubleSide; scene.add(new THREE.Mesh(g, CITY)); }

/* ---------- the obelisk: 6.8 m square at the foot, 3.5 m at 63 m, blunt tip at 67.5 m ---------- */
const half = y => y <= 63 ? lerp(3.4, 1.75, y / 63) : lerp(1.75, .2, (y - 63) / 4.5);
const TOWERS = [[30.5, 11.3], [-10.5, 24.1], [-12.3, -20.5], [16, -22]];
const OB = new THREE.ShaderMaterial({ fog: false, uniforms: { wash: U.wash, flash: U.flash, tw: { value: TOWERS.map(t => new V3(t[0], 8, -t[1])) } },
  vertexShader: 'varying vec3 w, n; void main(){ w = position; n = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 w, n; uniform vec3 wash, flash, tw[4]; float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float ln(float y, float s, float t){ float f = abs(fract(y/s+.5)-.5)*s, e = fwidth(y); return (1.-smoothstep(t,t+e,f))*min(1.,2.*t/max(e,t)); }
  void main(){ vec3 nn = normalize(n); float up = .42+.40*exp(-pow((w.y-13.)/14.,2.))+.22*exp(-pow((w.y-42.)/22.,2.)); float side = .62+.38*abs(nn.z); if(nn.z>.5) side *= .92;
    float L = up*side; for(int i=0;i<4;i++){ vec3 v = tw[i]-w; float r = length(v); L += max(dot(nn,v)/r,0.)*(120./(r*r+320.)); }
    float al = .93+.05*h(floor(vec2(w.x+w.z,w.y)*.8)); al *= 1.-.20*ln(w.y-.6,4.5,.05)-.07*ln(w.y-.6,1.5,.03); vec3 tint = mix(wash*wash*vec3(1.12,1.05,1.), vec3(1.,.97,1.), .22+.45*smoothstep(.60,1.25,L));
    vec3 c = al*tint*L*1.45 + flash*.8*al; gl_FragColor = vec4(c,1.); }` });
{ const lv = [0, .001, 63, 67.5].map((y, i) => [y, half(y)]), pos = [], nor = [], idx = []; let v = 0; const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  for (const [dx, dz] of dirs) for (const [y0, y1] of [[0, 63], [63, 67.5]]) { const a = half(y0), b = half(y1), t = [dz, -dx]; const N = new V3(dx * (y1 - y0), a - b, dz * (y1 - y0)).normalize(); for (const [r, y, s] of [[a, y0, -1], [a, y0, 1], [b, y1, 1], [b, y1, -1]]) { pos.push(dx * r + t[0] * r * s, y, dz * r + t[1] * r * s); nor.push(N.x, N.y, N.z); } idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); OB.side = THREE.DoubleSide; scene.add(new THREE.Mesh(g, OB)); void lv;
  const top = new THREE.Mesh(new THREE.BoxGeometry(.4, .1, .4), new THREE.MeshBasicMaterial({ color: 0xa99ad0 })); top.position.y = 67.5; scene.add(top);
  const flat = (w, h, y, dx, dz, m, off = .03, sh = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), tilt = y > 63 ? Math.atan(1.55 / 4.5) : Math.atan(1.65 / 63); o.rotation.order = 'YXZ'; o.rotation.y = Math.atan2(dx, dz); o.rotation.x = -tilt; const r = half(y) + off; o.position.set(dx * r + dz * sh, y, dz * r - dx * sh); scene.add(o); return o; };
  const hole = new THREE.MeshBasicMaterial({ color: 0x140c08 }), lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .62, .16) });
  /* the inscriptions on the four sides, shortened, seen as faint lines of letters */
  const TX = { '0,-1': ['EN ESTE SITIO', 'EN LA TORRE DE SAN NICOLAS', 'FUE IZADA POR PRIMERA VEZ EN LA CIUDAD', 'LA BANDERA NACIONAL', 'EL XXIII DE AGOSTO DE MDCCCXII'], '1,0': ['BUENOS AIRES', 'A LA REPUBLICA', 'EN EL IV CENTENARIO DE LA FUNDACION', 'DE LA CIUDAD POR DON PEDRO DE MENDOZA', 'II DE FEBRERO DE MDXXXVI'], '0,1': ['SEGUNDA FUNDACION POR', 'JUAN DE GARAY', 'XI DE JUNIO DE MDLXXX'], '-1,0': ['CAPITAL FEDERAL', 'NICOLAS AVELLANEDA', 'JULIO A. ROCA', 'MDCCCLXXX'] };
  for (const [dx, dz] of dirs) { flat(.95, 1.25, 64.15, dx, dz, hole, .02); flat(.6, .85, 64.05, dx, dz, lit, .03);
    const c = document.createElement('canvas'); c.width = 512; c.height = 384; const x = c.getContext('2d'); x.fillStyle = '#2a2338'; x.textAlign = 'center'; x.font = '500 21px Arial'; const T = TX[dx + ',' + dz]; T.forEach((s, i) => x.fillText(s, 256, 192 + (i - (T.length - 1) / 2) * 50)); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; flat(4.6, 3.45, 8.6, dx, dz, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .42, depthWrite: false }), .03); }
  flat(1, 2.3, 1.2, -1, 0, new THREE.MeshBasicMaterial({ color: 0x17131f }), .03, 2.1);                      /* the only door, on the west side */
  const S = 6.6, bars = []; for (const [dx, dz] of dirs) { for (let i = 0; i <= 26; i++) { const u = lerp(-S, S, i / 26), b = new THREE.BoxGeometry(.07, 1.7, .07); b.translate(dx * S + dz * u, .95, dz * S - dx * u); bars.push(b); } for (const y of [.25, 1.75]) { const b = new THREE.BoxGeometry(dx ? .09 : 2 * S, .09, dz ? .09 : 2 * S); b.translate(dx * S, y, dz * S); bars.push(b); } }
  scene.add(new THREE.Mesh(mergeGeometries(bars), new THREE.MeshStandardMaterial({ color: 0xa9adb8, roughness: .5, metalness: .4 })));
  const tw = []; for (const [x, y] of TOWERS) { const a = Math.atan2(-x, y); for (const s of [-.45, .45]) { const b = new THREE.BoxGeometry(.12, 10, .12); b.translate(s, 5, 0); b.rotateY(a); b.translate(x, 0, -y); tw.push(b); } for (let i = 0; i < 9; i++) { const b = new THREE.BoxGeometry(.95, .36, .5); b.rotateX(.3); b.translate(0, 2.4 + i * .92, .1); b.rotateY(a); b.translate(x, 0, -y); tw.push(b); const k = .55; lampAt(x - x / 28 * k, 2.4 + i * .92, -y + y / 28 * k, .60, .48, 1, 1.9); } }
  scene.add(new THREE.Mesh(mergeGeometries(tw), DARK())); }

/* ---------- trees, and the B and A cut from hedge ---------- */
const crown = det => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i), k = .80 + .26 * Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6) * Math.sin(v.z * 5 + 2) + .15 * Math.sin(v.x * 13 + v.z * 11) * Math.sin(v.y * 12); g.attributes.normal.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } return g; };
const LEAF = new THREE.ShaderMaterial({ fog: false, uniforms: { flash: U.flash, fogC: { value: FOG } },
  vertexShader: 'varying vec3 w, n, k; void main(){ vec4 p = instanceMatrix*vec4(position,1.); w = p.xyz; n = normalize(mat3(instanceMatrix)*normal); k = instanceColor; gl_Position = projectionMatrix*viewMatrix*p; }'.replace('void main', 'attribute vec3 kol; void main').replace('instanceColor', 'kol'),
  fragmentShader: `varying vec3 w, n, k; uniform vec3 flash, fogC; float h(vec3 p){ p = fract(p*.3183+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
  void main(){ float d = length(w-cameraPosition), g = ns(w*2.1)*.55+ns(w*6.3)*.45*(1.-smoothstep(50.,160.,d))+.22*smoothstep(50.,160.,d); { vec3 vd = (cameraPosition-w)/d; float rim = abs(dot(normalize(n),vd)); if(rim<.62*ns(w*2.6)+.30*ns(w*7.)-.10) discard; } g = smoothstep(.22,.80,g); float dn = .5-.5*n.y; float gl = .30+1.25*g;
    vec3 L = vec3(.05,.045,.065)+vec3(1.,.86,.40)*(.95*dn*dn*dn*exp(-w.y/9.)+.055)+flash*.6+vec3(.5,.4,1.)*.35*exp(-dot(w.xz,w.xz)*.0007); vec3 c = k*L*gl; c = mix(c,fogC*1.2,1.-exp(-d*d*.0000006)); gl_FragColor = vec4(c,1.); }` });
const inst = (geo, mat, list, setup) => { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach((q, i) => { o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); setup(o, q, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; scene.add(m); return m; };
{ const T = []; const tree = (x, y, r) => T.push([x, y, r]);
  tree(27, 112, 10); tree(40, 104, 8.5); tree(47, 118, 6); D.tree.forEach(([x, y, big]) => { if (Math.hypot(x - 32, y - 110) < 14) return; tree(x, y, big ? 11 : 3.6 + rnd() * 2.6); });
  tree(62, 38, 4.5); tree(-44, 104, 7); tree(-41, 92, 6);
  for (let y = -880; y < 880; y += 13) for (const x of [-66, -50, -33, 33, 52, 64]) { const px = x + rnd() * 5 - 2.5 - y * .045, py = y + rnd() * 5; if (Math.abs(py) < 150 || rnd() < .22) continue; if (onRoad(px, py, 1.2) || inB(px, py, 2.5)) continue; tree(px, py, 3.8 + rnd() * 2.8); }
  const L = T.filter(t => !onRoad(t[0], t[1], .2) && !inB(t[0], t[1], .5)), B = []; for (const [x, y, r] of L) { const n = small ? 3 : r > 7 ? 11 : 6; for (let i = 0; i < n; i++) { const a = i * 2.4, q = i ? r * (.45 + .2 * rnd()) : 0; B.push([x + Math.cos(a) * q, y + Math.sin(a) * q, r * .95 + 1.4 + (i ? (rnd() - .4) * r * .5 : r * .28), r * (i ? .52 + rnd() * .16 : .66)]); } }
  LEAF.side = THREE.DoubleSide; const g = crown(small ? 2 : 3), col = []; B.forEach(() => { const c = new THREE.Color().setHSL(.24 + rnd() * .06, .42, .20 + rnd() * .12); col.push(c.r, c.g, c.b); }); g.setAttribute('kol', new THREE.InstancedBufferAttribute(new Float32Array(col), 3)); inst(g, LEAF, B, (o, [x, y, z, s]) => { o.position.set(x, z, -y); o.scale.set(s, s * .82, s); o.rotation.y = x * 7; });
  inst(new THREE.CylinderGeometry(.6, 1, 1, 7), new THREE.MeshStandardMaterial({ color: 0x5b4a38, roughness: 1 }), L, (o, [x, y, r]) => { const h = r * .95 + 1; o.position.set(x, h / 2, -y); o.scale.set(r * .09, h, r * .09); }); L.filter(t => t[2] > 5.5).forEach(t => pools.push([t[0], t[1], 12, .5, .7, .2, .3])); }
{ const sh = pts => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; }, P = [];
  const Bs = new THREE.Shape(); Bs.moveTo(0, 0); Bs.lineTo(3.2, 0); Bs.quadraticCurveTo(5.3, 0, 5.3, 2); Bs.quadraticCurveTo(5.3, 3.4, 4.2, 3.7); Bs.quadraticCurveTo(5, 4.1, 5, 5.3); Bs.quadraticCurveTo(5, 7, 3, 7); Bs.lineTo(0, 7); Bs.closePath(); Bs.holes.push(sh([[1.7, 1.4], [3.4, 1.4], [3.5, 2.8], [1.7, 2.8]]), sh([[1.7, 4.4], [3.2, 4.4], [3.2, 5.6], [1.7, 5.6]]));
  const As = sh([[0, 0], [1.8, 0], [2.15, 1.7], [3.55, 1.7], [3.9, 0], [5.7, 0], [3.85, 7], [1.85, 7]]); As.holes.push(sh([[2.4, 3], [3.3, 3], [2.95, 4.8], [2.75, 4.8]]));
  for (const [s, ox] of [[Bs, 6.8], [As, -1.4]]) { const q = s.extractPoints(8), out = q.shape.map(p => [p.x, p.y]), ho = q.holes.map(h => h.map(p => [p.x, p.y])); let k = 0; while (k < (small ? 600 : 1700)) { const x = rnd() * 5.8, y = rnd() * 7; if (!inside(out, x, y) || ho.some(h => inside(h, x, y))) continue; P.push([ox - x, 60 + (rnd() < .5 ? -1 : 1) * (.58 + rnd() * .14), .45 + y, .20 + rnd() * .15]); k++; }
    const core = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x24401a, roughness: 1 })); core.rotation.y = Math.PI; core.position.set(ox, .45, -59.35); scene.add(core); }
  const g = crown(1), col = []; P.forEach(() => { const c = new THREE.Color().setHSL(.25 + rnd() * .05, .55, .24 + rnd() * .14); col.push(c.r, c.g, c.b); }); g.setAttribute('kol', new THREE.InstancedBufferAttribute(new Float32Array(col), 3)); inst(g, LEAF, P, (o, [x, y, z, s], i) => { o.position.set(x, z, -y); o.scale.setScalar(s); o.rotation.set(i, i * 2, 0); }); }

/* ---------- lamp posts with four arms ---------- */
{ const arm = h => { const g = [new THREE.CylinderGeometry(.07, .13, h, 8).translate(0, h / 2, 0)]; for (let i = 0; i < 4; i++) { const b = new THREE.BoxGeometry(1.5, .1, .3); b.translate(1, 0, 0); b.rotateZ(.12); b.rotateY(i * Math.PI / 2); b.translate(0, h, 0); g.push(b.toNonIndexed()); } return mergeGeometries(g.map(x => x.index ? x.toNonIndexed() : x)); }; const m = new THREE.MeshStandardMaterial({ color: 0x4a4f58, roughness: .6 }); for (const H of [11, 8]) inst(arm(H), m, posts.filter(p => p[2] === H), (o, [x, y, , a]) => { o.position.set(x, 0, -y); o.rotation.y = a; });
  const head = h => mergeGeometries([0, 1, 2, 3].map(i => new THREE.BoxGeometry(.8, .05, .26).translate(1.35, 0, 0).rotateZ(.12).rotateY(i * Math.PI / 2).translate(0, h - .08, 0))); for (const H of [11, 8]) inst(head(H), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.9, 1.5) }), posts.filter(p => p[2] === H), (o, [x, y, , a]) => { o.position.set(x, 0, -y); o.rotation.y = a; }); }

/* ---------- flags ---------- */
for (const [x, y] of [[18.5, 24.3], [10.4, -55.8]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .14, 14, 8), new THREE.MeshStandardMaterial({ color: 0xd8d8dc, roughness: .5 })); p.position.set(x, 7, -y); scene.add(p);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.9, 24, 10).translate(2.3, 0, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time: U.time, flash: U.flash }, vertexShader: 'varying vec2 u; varying float s; uniform float time; void main(){ u = uv; vec3 p = position; float a = p.x*1.5-time*3.4+p.y*.5; p.z += sin(a)*.34*uv.x; p.y -= uv.x*uv.x*.5; s = .8+.25*cos(a); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: 'varying vec2 u; varying float s; uniform vec3 flash; void main(){ float b = step(.333,u.y)*(1.-step(.667,u.y)); vec3 c = mix(vec3(.18,.46,.82),vec3(.90,.90,.95),b); vec2 p = (u-.5)*vec2(4.6,2.9); float r = length(p), a = atan(p.y,p.x); c = mix(c,vec3(.95,.58,.08),1.-smoothstep(.0,.03,r-.22-.10*step(.5,fract(a*16./6.283)))); gl_FragColor = vec4(c*s*(.62+flash),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); f.position.set(x, 12.4, -y); f.rotation.y = -.5; scene.add(f); lampAt(x, .7, -y, 1, .9, .7, .8); }

/* ---------- traffic: every lane drives the way the map says ---------- */
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const prof = (pts, w, z0 = 0) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: w - .16, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -w / 2 + .08 + z0); };
const wheels = (xs, w, r) => xs.flatMap(x => [-1, 1].map(s => tint(new THREE.CylinderGeometry(r, r, .24, 12).rotateX(Math.PI / 2).translate(x, r, s * (w / 2 - .1)).toNonIndexed(), [.02, .02, .02])));
const CARG = mergeGeometries([tint(prof([[-2.1, .32], [2.1, .32], [2.15, .72], [1.1, .92], [-1.6, .98], [-2.15, .85]], 1.76), [1, 1, 1]), tint(prof([[-1.55, .92], [1.05, .88], [.35, 1.40], [-1.05, 1.42]], 1.5), [.05, .06, .08]), tint(prof([[-1.0, 1.36], [.3, 1.34], [.24, 1.47], [-.95, 1.48]], 1.42), [1, 1, 1]), ...wheels([-1.3, 1.32], 1.76, .32)]);
const BUSG = mergeGeometries([tint(prof([[-5.6, .4], [5.6, .4], [5.7, 1.35], [-5.7, 1.35]], 2.5), [1, 1, 1]), tint(prof([[-5.6, 1.35], [5.68, 1.35], [5.55, 2.6], [-5.6, 2.6]], 2.44), [1.9, 1.6, 1.1]), tint(prof([[-5.65, 2.6], [5.55, 2.6], [5.4, 3.1], [-5.55, 3.1]], 2.5), [1, 1, 1]), ...wheels([-3.4, 3.5], 2.5, .48), ...[-4.2, -2.6, -1, .6, 2.2, 3.8].map(x => tint(new THREE.BoxGeometry(.16, 1.25, 2.52).translate(x, 1.97, 0).toNonIndexed(), [.06, .06, .07]))].map(g => { for (const k of ['uv']) g.deleteAttribute(k); return g; }));
CARG.deleteAttribute('uv');
const CH = D.chain.map(c => { const p = pairs(c, 3), acc = [0]; for (let i = 1; i < p.length; i++) acc.push(acc[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { n: c[0], bus: c[1], L: acc[acc.length - 1], p, acc }; });
const onCh = (c, d, o, out) => { let i = 1; while (i < c.acc.length - 1 && c.acc[i] < d) i++; const a = c.p[i - 1], b = c.p[i], l = c.acc[i] - c.acc[i - 1] || 1, k = (d - c.acc[i - 1]) / l, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; const dn = c.p[Math.min(c.p.length - 1, i + 1)], dl = Math.hypot(dn[0] - b[0], dn[1] - b[1]) || 1, m = i < c.p.length - 1 ? clamp(k - .5, 0, .5) : 0; let vx = lerp(ux, (dn[0] - b[0]) / dl, m), vy = lerp(uy, (dn[1] - b[1]) / dl, m); const v = Math.hypot(vx, vy) || 1; vx /= v; vy /= v; out.x = lerp(a[0], b[0], k) - vy * o; out.y = lerp(a[1], b[1], k) + vx * o; out.a = Math.atan2(vy, vx); return out; };
const CARS = []; { const cols = [[.75, .75, .78], [.08, .08, .10], [.30, .31, .34], [.5, .06, .05], [.10, .16, .34], [.62, .60, .55]]; const N = small ? 130 : 330; CH.forEach(c => { let a = 1e9, b = -1; c.p.forEach((q, i) => { if (Math.hypot(q[0], q[1]) < 430) { a = Math.min(a, c.acc[i]); b = Math.max(b, c.acc[i]); } }); c.d0 = Math.max(0, a - 30); c.d1 = Math.min(c.L, b + 30); c.u = Math.max(0, c.d1 - c.d0); }); const wt = CH.map(c => c.u > 40 ? c.u * (c.bus ? .4 : c.n) : 0), sum = wt.reduce((a, b) => a + b, 0);
  for (let i = 0; i < N; i++) { let r = rnd() * sum, j = 0; while ((r -= wt[j]) > 0 && j < CH.length - 1) j++; const c = CH[j], bus = !!c.bus || rnd() < .06, lane = Math.floor(rnd() * c.n); CARS.push({ c, d: c.d0 + rnd() * c.u, o: (lane + .5 - c.n / 2) * 3.25, v: (bus ? 7.5 : 9 + lane * 1.3 + rnd() * 2), bus, k: bus ? pickS([[.55, .08, .06], [.06, .28, .16], [.72, .60, .42], [.10, .18, .42]]) : rnd() < .36 ? [.03, .03, .03] : pickS(cols), taxi: false }); } CARS.forEach(c => { if (!c.bus && c.k[0] === .03) { c.taxi = true; } }); }
const carM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .15 }), busM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, emissive: 0xffc878, emissiveIntensity: .035 });
const mCar = new THREE.InstancedMesh(CARG, carM, CARS.filter(c => !c.bus).length), mBus = new THREE.InstancedMesh(BUSG, busM, CARS.filter(c => c.bus).length), roofG = tint(prof([[-1.0, 1.36], [.3, 1.34], [.24, 1.5], [-.95, 1.51]], 1.46), [1, 1, 1]), mTaxi = new THREE.InstancedMesh(roofG, new THREE.MeshStandardMaterial({ color: 0xffc400, roughness: .4 }), CARS.filter(c => c.taxi).length); [mCar, mBus, mTaxi].forEach(m => { m.frustumCulled = false; scene.add(m); });
const beam = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 5).rotateX(-Math.PI / 2).translate(8, .05, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; void main(){ float a = exp(-u.x*3.2)*smoothstep(0.,.06,u.x)*exp(-pow((u.y-.5)*(5.5-3.*u.x),2.)); gl_FragColor = vec4(vec3(1.,.90,.70)*a*.20,1.); }' }), CARS.length); beam.frustumCulled = false; scene.add(beam);
const TAIL = CARS.length * 4, carL = { p: new Float32Array(TAIL * 4), c: new Float32Array(TAIL * 3) };
const o3 = new THREE.Object3D(), q0 = {}; { let a = 0, b = 0; for (const c of CARS) c.bus ? (mBus.setColorAt(b++, new THREE.Color(...c.k))) : mCar.setColorAt(a++, new THREE.Color(...c.k)); }
function traffic(dt) { let a = 0, b = 0, t = 0, i = 0; for (const c of CARS) { c.d += c.v * dt; if (c.d > c.c.d1) c.d -= c.c.u; onCh(c.c, c.d, c.o, q0); o3.position.set(q0.x, .02, -q0.y); o3.rotation.y = q0.a; o3.updateMatrix(); if (c.bus) mBus.setMatrixAt(b++, o3.matrix); else mCar.setMatrixAt(a++, o3.matrix); if (c.taxi) mTaxi.setMatrixAt(t++, o3.matrix); beam.setMatrixAt(i, o3.matrix);
    const ux = Math.cos(q0.a), uy = Math.sin(q0.a), vx = camera.position.x - q0.x, vy = -camera.position.z - q0.y, f = (vx * ux + vy * uy) / (Math.hypot(vx, vy) || 1), l = c.bus ? 5.75 : 2.2, w = c.bus ? .95 : .62, y = c.bus ? .95 : .72;
    for (let k = 0; k < 4; k++) { const e = k < 2 ? 1 : -1, s = k % 2 ? 1 : -1, j = i * 4 + k; carL.p.set([q0.x + ux * l * e - uy * w * s, y, -(q0.y + uy * l * e + ux * w * s), (k < 2 ? 1.15 : .85) * clamp((f * e + .12) * 2.2, 0, 1)], j * 4); carL.c.set(k < 2 ? [1, .93, .80] : [1, .07, .03], j * 3); } i++; }
  mCar.instanceMatrix.needsUpdate = mBus.instanceMatrix.needsUpdate = mTaxi.instanceMatrix.needsUpdate = beam.instanceMatrix.needsUpdate = true; if (carPts) { carPts.geometry.attributes.a.needsUpdate = true; } }

/* ---------- people on the square ---------- */
{ const P = []; let g = 0; while (P.length < (small ? 220 : 620) && g++ < 30000) { const a = rnd() * 6.283, r = 8.5 + 46 * Math.pow(rnd(), .8), x = Math.cos(a) * r * .9, y = Math.sin(a) * r * 1.35; if (Math.max(Math.abs(x), Math.abs(y)) < 7.6 || Math.abs(y - 60) < 2 || onRoad(x, y, .8)) continue; P.push([x, y, .92 + rnd() * .14]); }
  const G = mergeGeometries([tint(new THREE.CapsuleGeometry(.20, .52, 3, 8).scale(1.08, 1, .72).translate(0, 1.13, 0).toNonIndexed(), [1, 1, 1]), tint(new THREE.CapsuleGeometry(.085, .62, 2, 6).translate(.1, .42, 0).toNonIndexed(), [.10, .11, .16]), tint(new THREE.CapsuleGeometry(.085, .62, 2, 6).translate(-.1, .42, .06).toNonIndexed(), [.10, .11, .16]), tint(new THREE.SphereGeometry(.125, 10, 8).translate(0, 1.66, 0).toNonIndexed(), [.55, .38, .28])]);
  const m = inst(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), P, (o, [x, y, s], i) => { o.position.set(x, 0, -y); o.scale.setScalar(s); o.rotation.y = Math.atan2(-x, y) + (i * 1.7 % 1.4 - .7); }); P.forEach(([x, y, s], i) => { m.setColorAt(i, new THREE.Color(...pickS([[.45, .65, .90], [.85, .85, .88], [.12, .12, .16], [.5, .1, .12], [.62, .50, .30], [.16, .24, .40], [.45, .65, .90]]))); if (rnd() < .16) lampAt(x, 1.5 * s, -y - .25, .8, .88, 1, -.22); }); }

/* ---------- all lamps in one draw ---------- */
const PT = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: U.lampPx, time: U.time },
  vertexShader: `attribute vec4 a; attribute vec3 c; uniform float px, time; varying vec3 k; void main(){ vec4 m = modelViewMatrix*vec4(a.xyz,1.); float s = abs(a.w)*px*1150./max(-m.z,1.); k = c*(a.w<0.?.5+.5*sin(time*2.+a.x*9.):1.)*clamp(s/2.4,0.,1.)*exp(m.z*.00045); gl_PointSize = s<.02?0.:clamp(s,2.4,60.*px); gl_Position = projectionMatrix*m; gl_Position.z -= .0004*gl_Position.w; }`,
  fragmentShader: 'varying vec3 k; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(k*(exp(-r*r*26.)*2.6+exp(-r*r*4.)*.30)*(1.-smoothstep(.8,1.,r)),1.); }' });
const pts = (a, c, dyn) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a.length / 4 * 3), 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4)); g.setAttribute('c', new THREE.BufferAttribute(c, 3)); if (dyn) g.attributes.a.setUsage(THREE.DynamicDrawUsage); const m = new THREE.Points(g, PT); m.frustumCulled = false; scene.add(m); return m; };
pts(new Float32Array(lamps), new Float32Array(lampC)); var carPts = null; traffic(0); carPts = pts(carL.p, carL.c, true);

/* ---------- fireworks ---------- */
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
