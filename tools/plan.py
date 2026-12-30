import json,math
from PIL import Image,ImageDraw,ImageFont
E=lambda k:json.load(open(f'ref/{k}.json',encoding='utf-8'))['elements']
ob=[e for e in E('obelisk') if e['id']==1332861812][0]['geometry'][:-1]
LAT=sum(g['lat'] for g in ob)/len(ob);LON=sum(g['lon'] for g in ob)/len(ob)
kx=111320*math.cos(math.radians(LAT))*1.0011;ky=110935
P=lambda g:((g['lon']-LON)*kx,(g['lat']-LAT)*ky)
if __name__=='__main__':
    print('origin',LAT,LON,'corners',[tuple(round(v,2) for v in P(g)) for g in ob]);tip=[e for e in E('obelisk') if e['id']==1332861811][0]['geometry'][:-1];print('tip',[tuple(round(v,2) for v in P(g)) for g in tip])
    S=4.4;W=1500;im=Image.new('RGB',(W,W),'white');d=ImageDraw.Draw(im);cx,cy=750,640;T=lambda p:(cx+p[0]*S,cy-p[1]*S);f=ImageFont.truetype('arial.ttf',12)
    for e in E('green'):
        if 'geometry' in e and len(e['geometry'])>2:d.polygon([T(P(g)) for g in e['geometry']],fill='#cfe8c0')
    for e in E('road'):
        if 'geometry' in e:d.line([T(P(g)) for g in e['geometry']],fill={'trunk':'#e88','tertiary':'#fb8','footway':'#ddd'}.get(e['tags']['highway'],'#bbb'),width=2)
    for e in E('bld'):
        if e['type']!='way':continue
        p=[P(g) for g in e['geometry']];c=(sum(q[0] for q in p)/len(p),sum(q[1] for q in p)/len(p))
        if max(abs(c[0]),abs(c[1]))>175:continue
        t=e['tags'];d.polygon([T(q) for q in p],outline='#336',fill='#eef' if 'building:part' not in t else None);d.text(T(c),str(t.get('height') or (t.get('building:levels') and 'L'+t['building:levels']) or '?'),fill='red',font=f,anchor='mm')
    for e in E('tree'):
        if e['tags'].get('natural')=='tree':x,y=T(P(e));d.ellipse((x-4,y-4,x+4,y+4),fill='green')
    d.polygon([T(P(g)) for g in ob],fill='black')
    for v in range(-150,176,25):
        d.text(T((v,-190)),str(v),fill='blue',font=f);d.text(T((-168,v)),str(v),fill='blue',font=f)
    im.save('out/plan.png')
