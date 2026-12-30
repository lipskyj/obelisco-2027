import re
def sub(f,R):
    s=open(f,encoding='utf-8').read()
    for a,b in R:
        assert s.count(a)>=1,(f,a[:70]);s=s.replace(a,b)
    open(f,'w',encoding='utf-8').write(s)
sub('src/a.js',[
('zen = vec3(.0050,.0052,.0125), mid = vec3(.0135,.0095,.0165), hor = vec3(.052,.026,.024)','zen = vec3(.0085,.0072,.0170), mid = vec3(.0290,.0185,.0270), hor = vec3(.098,.050,.044)'),
('new THREE.Color(0x1a1016)','new THREE.Color(0x2c1b20)'),
# street: asphalt first, reflection second, long upright streaks
('float pud = smoothstep(.42,.72,n(m*.11+3.)*.65+n(m*.37)*.35); float wet = mix(mix(.30,.62,road),1.,pud*.75)*(1.-gr*.93);','float pud = smoothstep(.50,.74,n(m*.13+3.)*.65+n(m*.45)*.35); float wet = mix(mix(.26,.50,road),.95,pud*.8)*(1.-gr*.95);'),
('g /= 1.+d*.012;','g /= 1.+d*.030;'),
('float len = mix(.115,.030,pud);','float len = mix(.17,.045,pud);'),
('uv+vec2(g.x*.026,g.y*.018)','uv+vec2(g.x*.0085,g.y*.016)'),
("*.006*rough,-k*k*len)","*.0035*rough,-k*k*len)"),
('f = clamp(f*1.9,0.,.92)*wet;','f = clamp(f*1.55,0.,.86)*wet;'),
('vec3 c = al*(li*1.25+vec3(.050,.040,.052)+flash*.5)*(1.-.45*wet);','vec3 c = al*(li*2.7+vec3(.10,.078,.095)+flash*.9)*(1.-.35*wet);'),
('(.82+.36*n(m*1.7)*(.6+.4*n(m*9.)))','(.82+.36*n(m*1.7))') if False else ('al *= .82+.36*n(m*1.7)*(.6+.4*n(m*9.));','al *= .74+.30*n(m*1.7)+.22*n(m*14.)*(1.-smoothstep(20.,90.,d));'),
("li += wash*(.16*exp(-dot(m,m)*.0009));","li += wash*(.42*exp(-dot(m,m)*.0009));"),
])
sub('src/b.js',[
# obelisk: light rising from the foot, real colour
('float up = .30+.42*exp(-pow((w.y-15.)/17.,2.))+.20*exp(-pow((w.y-44.)/22.,2.));','float up = .34+.62*exp(-pow((w.y-13.)/15.,2.))+.26*exp(-pow((w.y-42.)/22.,2.));'),
('vec3 tint = mix(wash, vec3(1.), .34+.30*smoothstep(.75,1.4,L));','vec3 tint = mix(wash*wash*vec3(1.12,1.05,1.), vec3(1.,.97,1.), .10+.62*smoothstep(.62,1.35,L));'),
('vec3 c = al*tint*L*1.28','vec3 c = al*tint*L*1.45'),
# leaves: soft clumps in place of cubes
('float h(vec3 p){ p = fract(p*.3183+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }\n  void main(){ float d = length(w-cameraPosition), g = h(floor(w*3.2)), dn','float h(vec3 p){ p = fract(p*.3183+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }\n  float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }\n  void main(){ float d = length(w-cameraPosition), g = ns(w*2.1)*.55+ns(w*6.3)*.45*(1.-smoothstep(50.,160.,d))+.22*smoothstep(50.,160.,d); g = smoothstep(.22,.80,g); float dn'),
('float gl = .55+.9*g*(1.-smoothstep(60.,260.,d)*.6);','float gl = .30+1.25*g;'),
# facades: more street light; shop fronts with panes, shutters and doors
('vec3 L = vec3(.060,.046,.056)+vec3(1.,.66,.38)*(.30*exp(-w.y/9.)+.050*exp(-w.y/45.));','vec3 L = vec3(.092,.072,.080)+vec3(1.,.68,.42)*(.46*exp(-w.y/9.)+.105*exp(-w.y/42.));'),
('float o = step(.36,h(ii+s*5.));','float o = step(.52,h(ii+s*5.));'),
('c = mix(c, t*o*(.45+.7*h(ii+s*9.))*(1.-.35*fract(pp.y))+vec3(.012), m);','vec2 pn = vec2(fract(pp.x)*3.,fract(pp.y)*1.5); float mu = box(fract(pn),vec2(.05,.04),vec2(.95,.96),fwidth(pn)); float goods = .45+.55*h(floor(vec2(pp.x*9.,pp.y*5.))+s); vec3 shut = alb*L*(.30+.12*step(.5,fract(w.y*7.))); c = mix(c, mix(shut, t*(.16+.42*h(ii+s*9.))*goods*mix(.18,1.,mu), o), m);'),
('float sg = box(fract(pp),vec2(.07,.76),vec2(.93,.93),fwidth(pp))*step(.60,h(ii+s*13.)); c += sg*mix(t,vec3(1.,.5,.2),h(ii))*.5;','float sg = box(fract(pp),vec2(.10,.76),vec2(.90,.90),fwidth(pp))*step(.66,h(ii+s*13.)); vec3 sc2 = .5+.5*cos(6.283*(h(ii+s*21.)+vec3(0.,.33,.67))); c = mix(c, sc2*(.22+.5*h(ii+2.)), sg);'),
# balconies and piers give the classical fronts relief
('float led = 1.-','float pier = 1.-smoothstep(0.,.03+e.x,abs(f.x-.5)-.44); if(st>=.8) c *= 1.-.22*pier*(1.-far); if(st<.55&&mod(id.x+floor(s),3.)<1.){ float bal = box(f,vec2(.10,.02),vec2(.90,.30),e); c = mix(c, alb*L*(.55+.35*step(.5,fract(f.x*9.))), bal*(1.-far)*.8); } float led = 1.-'),
# keep doubled outlines apart
("const put = (p, H, s) => {","const put = (p, H, s) => { { const k = 1 - (s % 9) * .0016, cx = p[0][0], cy = p[0][1], mx = p.reduce((a, q) => a + q[0], 0) / p.length, my = p.reduce((a, q) => a + q[1], 0) / p.length; p = p.map(q => [mx + (q[0] - mx) * k, my + (q[1] - my) * k]); H -= (s % 7) * .05; void cx, cy; }"),
])
s=open('src/a.js',encoding='utf-8').read()
s=s.replace("if (Math.hypot(x, y) < 30 || onRoad","if (Math.hypot(x, y) < 30 || Math.abs(x) < 16 && y > 20 && y < 150 || onRoad");open('src/a.js','w',encoding='utf-8').write(s)
c=open('tools/shot.cjs').read()
c=c.replace("await p.waitForTimeout(+run*1000);","if(process.argv[9])await p.evaluate(v=>{document.getElementById('real').style.opacity=v},process.argv[9]);await p.waitForTimeout(+run*1000);",1);open('tools/shot.cjs','w').write(c)
