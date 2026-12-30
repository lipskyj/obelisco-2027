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
