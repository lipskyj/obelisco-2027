import sys,json,numpy as np;sys.path.insert(0,'tools')
from cam import *
k64=np.load('out/cam64.npy');h=lambda z:3.4-(3.4-1.75)*z/63
C=[((0,0,67.5),(1656,159)),((h(63),h(63),63),(1636,193)),((-h(63),-h(63),63),(1678,193)),((3.4,3.4,0),(1607,747)),((-3.4,3.4,0),(1669,753)),((-3.4,-3.4,0),(1688,744)),((70.2,81,None),(706,0)),((71,57.3,None),(870,0))]
def res(v):
    k=[*k64[:3],*v];r=[]
    for q,p in C:
        u,w=proj(k,(q[0],q[1],30 if q[2] is None else q[2]));r.append(u-p[0]);q[2] is not None and r.append(w-p[1])
    return r+[v[2]*200]
o=least_squares(res,[*k64[3:6],k64[6]*1.07],loss='soft_l1',f_scale=3);k=[*k64[:3],*o.x];print('cam63',np.round(k,4).tolist(),'misses',np.round(res(o.x),1).tolist())
def onplane(u,w,x0):
    yaw,pit,rol,f=k[3:];F=np.array([np.sin(yaw)*np.cos(pit),np.cos(yaw)*np.cos(pit),np.sin(pit)]);R=np.array([np.cos(yaw),-np.sin(yaw),0]);U=np.cross(R,F)
    a,b=(u-960)/f/1000,(540-w)/f/1000;cr,sr=np.cos(rol),np.sin(rol);a,b=a*cr-b*sr,a*sr+b*cr;d=F+R*a+U*b;return np.array(k[:3])+d*(x0-k[0])/d[0]
SC=[(103,127,184,186,71,0),(267,132,342,184,72,1),(385,150,424,185,72,0),(243,252,292,335,70,2),(354,260,378,330,70,3),(379,287,402,330,70,0),(437,230,463,285,70,1),(467,232,504,282,70,4),(470,308,504,338,70,1),(683,227,730,290,73.5,5),(750,233,764,265,76,1),(888,187,902,207,90,0)]
S=[]
for a,b,c,d,x,s in SC:
    p=onplane(a*2,b*2,x);q=onplane(c*2,d*2,x);S.append([x,*[round(float(v),1) for v in(p[1],q[1],q[2],p[2])],s]);print('screen',S[-1])
R1=lambda p:[round(float(v),1) for v in p]
B=[];bl=[e for e in E('bld') if e['type']=='way' and len(e['geometry'])>3];known=[];rest=[]
area=lambda p:abs(sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p))))/2
num=lambda s:float(str(s).split()[0].replace(',','.').replace('m',''))
for e in bl:
    t=e['tags'];p=[P(g) for g in e['geometry'][:-1]];c=np.mean(p,0)
    if np.hypot(*c)<8:continue
    try:H=num(t['height']) if 'height' in t else num(t['building:levels'])*3.2+1
    except Exception:H=None
    try:mn=num(t.get('min_height',0))
    except Exception:mn=0
    (known if H else rest).append([c,H,p,mn])
K=np.array([q[0] for q in known]);Hh=np.array([q[1] for q in known])
for c,_,p,mn in rest:
    i=np.argsort(np.hypot(*(K-c).T))[:5];a=area(p);known.append([c,3.6 if a<70 else max(5,float(np.median(Hh[i]))*.85),p,0])
for c,H,p,mn in known:B.append([round(H,1),*[v for q in p for v in R1(q)]])
W=dict(trunk=3.3,primary=3.3,secondary=3.3,tertiary=3.2,residential=3.2,service=3.4,busway=3.4,pedestrian=9)
rd=[e for e in E('road') if e['tags']['highway'] in W and e['type']=='way'];X=[];CR=[];ways=[]
from collections import Counter
print(Counter((e['tags']['highway'],e['tags'].get('lanes'),e['tags'].get('oneway')) for e in rd).most_common(24))
for e in rd:
    t=e['tags'];hw=t['highway']
    if t.get('tunnel') or t.get('service') in('driveway','parking_aisle') or str(t.get('layer','0')).startswith('-'):continue
    try:ln=int(t.get('lanes',{'trunk':4,'primary':4,'secondary':4,'tertiary':3,'residential':2}.get(hw,1)))
    except:ln=2
    ways.append(dict(p=[R1(P(g)) for g in e['geometry']],w=round(9 if hw=='pedestrian' else ln*W[hw]+.6,1),n=ln,one=t.get('oneway')=='yes',hw=hw,name=t.get('name','')))
for e in E('road'):
    t=e['tags']
    if t.get('footway')=='crossing' or t.get('highway')=='crossing':CR.append([v for g in e['geometry'] for v in R1(P(g))])
key=lambda q:(round(q[0],0),round(q[1],0));used=set();CH=[]
mv=[i for i,w in enumerate(ways) if w['hw']!='pedestrian' and w['one'] and (w['name'] or w['hw']=='trunk')]
st={}
for i in mv:st.setdefault(key(ways[i]['p'][0]),[]).append(i)
ends={key(ways[i]['p'][-1]) for i in mv}
for i in sorted(mv,key=lambda i:key(ways[i]['p'][0]) in ends):
    if i in used:continue
    used.add(i);pts=list(ways[i]['p']);n=ways[i]['n'];nm=ways[i]['name'];cur=i
    while True:
        d=np.subtract(pts[-1],pts[-2]);best=None
        for j in st.get(key(pts[-1]),[]):
            if j in used:continue
            g=np.subtract(ways[j]['p'][1],ways[j]['p'][0]);c=np.dot(d,g)/(np.linalg.norm(d)*np.linalg.norm(g)+1e-9)
            if c>.7 and (best is None or c>best[0]):best=(c,j)
        if not best:break
        j=best[1];used.add(j);pts+=ways[j]['p'][1:];n=max(1,min(n,ways[j]['n']))
    L=sum(np.hypot(*np.subtract(a,b)) for a,b in zip(pts,pts[1:]))
    if L>150:CH.append([n,1 if 'Metrob' in nm else 0,round(L),*[v for q in pts for v in q]])
print('chains',len(CH),[(c[0],c[1],c[2]) for c in sorted(CH,key=lambda c:-c[2])[:14]])
G=[[v for g in e['geometry'] for v in R1(P(g))] for e in E('green') if 'geometry' in e and len(e['geometry'])>3]
T=[[*R1(P(e)),1 if 'Ficus' in e['tags'].get('species','') else 0] for e in E('tree') if e['tags'].get('natural')=='tree']
D=dict(bld=B,road=[[w['w'],w['n'],1 if w['one'] else 0,1 if w['hw']=='pedestrian' else 0,*[v for q in w['p'] for v in q]] for w in ways],cross=CR,chain=CH,green=G,tree=T,screen=S,cam=[round(float(v),5) for v in k])
s='window.DATA='+json.dumps(D,separators=(',',':'));open('site/data.js','w').write(s);print(len(s),{a:len(b) for a,b in D.items()})
