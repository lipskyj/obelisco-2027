exec(open('tools/f1.py',encoding='utf-8').read().split("sub('src/a.js'")[0])
sub('src/c.js',[
('const dt = Math.min(.1, (nowMs - last) / 1000)','const dt = clamp((nowMs - last) / 1000, 0, .1)'),
('const p = (t * .12) % 3, a = [SKYB, WHITE, SKYB, GOLD][Math.floor(p) % 4], b = [WHITE, SKYB, GOLD, SKYB][Math.floor(p) % 4];','const p = Math.max(0, t * .12) % 4, i = Math.floor(p) % 4, a = [SKYB, WHITE, SKYB, GOLD][i], b = [WHITE, SKYB, GOLD, SKYB][i];'),
])
sub('src/a.js',[('gl_FragColor = vec4(max(c,0.)*1.02,1.);','gl_FragColor = vec4(max(c,0.)*1.30,1.);'),
# pools of light and puddles a little stronger near the square
('vec3 c = al*(li*2.7+','vec3 c = al*(li*3.3+')])
sub('src/b.js',[
('emissive: 0xffc878, emissiveIntensity: .10','emissive: 0xffc878, emissiveIntensity: .035'),
('tint(prof([[-5.6, 1.35], [5.68, 1.35], [5.55, 2.6], [-5.6, 2.6]], 2.44), [.9, .72, .42])','tint(prof([[-5.6, 1.35], [5.68, 1.35], [5.55, 2.6], [-5.6, 2.6]], 2.44), [1.9, 1.6, 1.1])'),
('.40+.30*exp(-pow((w.y-13.)/15.,2.))+.22*','.42+.40*exp(-pow((w.y-13.)/14.,2.))+.22*'),
('emissive: 0','emissive: 0'),
])
