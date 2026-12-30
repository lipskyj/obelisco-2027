import sys,numpy as np;sys.path.insert(0,'tools')
from cam import *
FA2=[((67.9,129,None),(205,0)),((69,108,None),(508,0)),((69.4,96,None),(605,0)),((70.2,81,None),(710,0)),((70.7,66.5,None),(797,0)),((71,57.3,None),(856,0))]
def fit(pts,v):
    def res(c):
        r=[]
        for q,p in pts:
            u,w=proj(c,(q[0],q[1],30 if q[2] is None else q[2]));r.append(u-p[0]);q[2] is not None and r.append(w-p[1])
        return r+[c[5]*200]
    return least_squares(res,v,loss='soft_l1',f_scale=4,x_scale='jac',max_nfev=300)
out=[]
for x0 in(-110,-85,-60,-35):
    for y0 in(100,130,160,200,240):
        d=np.hypot(x0,y0);b=np.arctan2(-x0,-y0);f=8.07*d/1000;yaw=b-np.arctan(.610/f)
        o=fit(OB+FA2,[x0,y0,33,yaw,0,0,f]);out.append((round(o.cost,1),*np.round(o.x[:3],1),round(o.x[6]*1000)))
for r in sorted(set(out))[:8]:print(r)
print('fixed position scan (cost, x, y, z, f):');T=[]
for x in range(-110,-20,10):
    for y in range(90,260,15):
        def res(c):
            k=[x,y,*c];r=[]
            for q,p in OB+FA2:
                u,w=proj(k,(q[0],q[1],30 if q[2] is None else q[2]));r.append(u-p[0]);q[2] is not None and r.append(w-p[1])
            return r
        d=np.hypot(x,y);f=8.07*d/1000;o=least_squares(res,[30,np.arctan2(-x,-y)-np.arctan(.61/f),0,0,f],loss='soft_l1',f_scale=4);T.append((round(o.cost),x,y,round(o.x[0]),round(o.x[4]*1000)))
for t in sorted(T)[:14]:print(t)
for e in E('bld'):
    if e['type']!='way':continue
    p=[P(g) for g in e['geometry'][:-1]];cx=np.mean([a for a,b in p]);cy=np.mean([b for a,b in p])
    if -115<cx<-55 and 60<cy<290:print('W',round(cx),round(cy),'xmax',round(max(a for a,b in p)),'y',round(min(b for a,b in p)),round(max(b for a,b in p)),e['tags'].get('height'),e['tags'].get('building:levels'))
