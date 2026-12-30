exec(open('tools/f1.py',encoding='utf-8').read().split("sub('src/a.js'")[0])
sub('src/b.js',[
('.34+.62*exp(-pow((w.y-13.)/15.,2.))+.26*','.40+.30*exp(-pow((w.y-13.)/15.,2.))+.22*'),
('max(dot(nn,v)/r,0.)*(190./(r*r+240.))','max(dot(nn,v)/r,0.)*(120./(r*r+320.))'),
('.10+.62*smoothstep(.62,1.35,L)','.22+.45*smoothstep(.60,1.25,L)'),
('mix(vec3(.60,.53,.43), vec3(.66,.64,.60), h(vec2(s,8.)))','mix(vec3(.66,.61,.53), vec3(.70,.70,.69), h(vec2(s,8.)))'),
('step(.86,h(vec2(s,6.)))','step(.93,h(vec2(s,6.)))'),
('vec3(1.,.68,.42)*(.46*exp(-w.y/9.)+.105*exp(-w.y/42.))','vec3(1.,.77,.56)*(.42*exp(-w.y/9.)+.105*exp(-w.y/42.))'),
('vec3 gl = alb*L*.10+vec3(.006,.006,.010)+L*.05;','vec3 gl = alb*L*.10+vec3(.006,.006,.010)+L*.05; vec2 wf = (f-a0)/(b0-a0); float mul = box(vec2(fract(wf.x*2.),wf.y),vec2(.05,.03),vec2(.95,.97),vec2(e.x*4.,e.y*2.)); float cur = step(.55,h(id+s*2.))*step(1.-.55*h(id+4.),wf.y);'),
('vec3 wc = mix(gl, t*(.30+.65*h(id+7.)), on*(1.-.35*step(.55,h(id+11.))*step(.5,f.y)));','vec3 wc = mix(mix(gl,alb*L*.42,cur), t*(.20+.55*h(id+7.))*(.72+.28*wf.y)*(1.-.45*cur), on); wc = mix(alb*L*.55, wc, mix(mul,1.,far));'),
("o.position.set(x, 0, -y); o.rotation.y = a; }); }","o.position.set(x, 0, -y); o.rotation.y = a; });\n  const head = h => mergeGeometries([0, 1, 2, 3].map(i => new THREE.BoxGeometry(.8, .05, .26).translate(1.35, 0, 0).rotateZ(.12).rotateY(i * Math.PI / 2).translate(0, h - .08, 0))); for (const H of [11, 8]) inst(head(H), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.9, 1.5) }), posts.filter(p => p[2] === H), (o, [x, y, , a]) => { o.position.set(x, 0, -y); o.rotation.y = a; }); }"),
])
sub('src/a.js',[('Math.abs(x) < 16 && y > 20 && y < 150 ||','segD(x, y, [-27, 146], [0, 0]) < 9 || segD(x, y, [-128, 5], [0, 0]) < 7 ||')])
sub('src/c.js',[("{ p: [-27, 9, -146], t: [5, 37, 0], fov: 41 }","{ p: [-25, 10, -138], t: [4, 30, 0], fov: 43 }"),("{ p: [-172, 7, 13], t: [0, 33, 0], fov: 38 }","{ p: [-128, 5, -3], t: [0, 29, -2], fov: 44 }")])
c=open('tools/shot.cjs').read().replace('process.argv[9]','process.argv[8]');open('tools/shot.cjs','w').write(c)
