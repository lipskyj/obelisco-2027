exec(open('tools/f1.py',encoding='utf-8').read().split("sub('src/a.js'")[0])
sub('src/a.js',[
('float fb(vec2 p){ return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08; }\n  void main(){ vec3 v = normalize(d); float y','float fb(vec2 p){ float s = 0., a = .42; mat2 r = mat2(.80,.60,-.60,.80); for(int i=0;i<5;i++){ s += n(p)*a; p = r*p*2.03+7.3; a *= .56; } return s; }\n  void main(){ vec3 v = normalize(d); float y'),
('gl_FragColor = vec4(c*1.55,1.);','c = mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.25); gl_FragColor = vec4(max(c,0.)*1.02,1.);'),
])
sub('src/b.js',[
('if(n.y>.5) c = vec3(.10,.09,.09)*L*1.3;','if(n.y>.5) c = mix(vec3(.24,.20,.18),vec3(.34,.33,.33),h(vec2(s,4.)))*(L*.85+vec3(.018,.014,.018))*(.75+.4*h(floor(w.xz*.35)+s));'),
# foliage: round shading, ragged edge
("p.setXYZ(i, v.x * k, v.y * k, v.z * k); } g.computeVertexNormals(); return g; };","g.attributes.normal.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } return g; };"),
('g = smoothstep(.22,.80,g); float dn','{ vec3 vd = (cameraPosition-w)/d; float rim = abs(dot(normalize(n),vd)); if(rim<.62*ns(w*2.6)+.30*ns(w*7.)-.10) discard; } g = smoothstep(.22,.80,g); float dn'),
('vec3(1.,.80,.42)*(.55*dn*dn*exp(-w.y/11.)+.10)','vec3(1.,.86,.40)*(.95*dn*dn*dn*exp(-w.y/9.)+.055)'),
("const g = crown(2), col","LEAF.side = THREE.DoubleSide; const g = crown(small ? 2 : 3), col"),
('(small ? 420 : 950)','(small ? 600 : 1700)'),('.45 + y, .34 + rnd() * .2]','.45 + y, .20 + rnd() * .15]'),('(.55 + rnd() * .3), .45','(.58 + rnd() * .14), .45'),
('.66, .56, 1, .95); } }','.60, .48, 1, 1.9); } }'),
# traffic: keep it where it is seen
('const N = small ? 90 : 210; const wt = CH.map(c => c.L * (c.bus ? .35 : c.n))',"const N = small ? 130 : 330; CH.forEach(c => { let a = 1e9, b = -1; c.p.forEach((q, i) => { if (Math.hypot(q[0], q[1]) < 430) { a = Math.min(a, c.acc[i]); b = Math.max(b, c.acc[i]); } }); c.d0 = Math.max(0, a - 30); c.d1 = Math.min(c.L, b + 30); c.u = Math.max(0, c.d1 - c.d0); }); const wt = CH.map(c => c.u > 40 ? c.u * (c.bus ? .4 : c.n) : 0)"),
('d: rnd() * c.L, o','d: c.d0 + rnd() * c.u, o'),('if (c.d > c.c.L) c.d -= c.c.L;','if (c.d > c.c.d1) c.d -= c.c.u;'),
])
sub('src/c.js',[('{ p: [-128, 5, -3], t: [0, 29, -2], fov: 44 }','{ p: [-126, 4.5, 6], t: [0, 29, 1], fov: 44 }')])
c=open('tools/shot.cjs').read().replace("er.push(e.message)","er.length<2&&er.push(e.stack.slice(0,260))");open('tools/shot.cjs','w').write(c)
