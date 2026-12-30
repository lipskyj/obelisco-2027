import sys,json,numpy as np;sys.path.insert(0,'tools')
from scipy.optimize import least_squares
from plan import E,P
def proj(c,q):
    x,y,z,yaw,pit,rol,f=c;F=np.array([np.sin(yaw)*np.cos(pit),np.cos(yaw)*np.cos(pit),np.sin(pit)]);R=np.array([np.cos(yaw),-np.sin(yaw),0]);U=np.cross(R,F)
    d=np.array(q,float)-[x,y,z];a,b,w=d@R,d@U,max(d@F,1);cr,sr=np.cos(rol),np.sin(rol);return 960+(a*cr+b*sr)/w*f*1000,540-(-a*sr+b*cr)/w*f*1000
# (point e,n,up or None = only sideways), pixel
OB=[((0,0,67.5),(1570,210)),((1.9,1.78,63),(1551,243)),((-1.9,-1.78,63),(1589,243)),((3.6,3.45,0),(1534,754)),((-3.6,-3.45,0),(1606,762))]
FA=[((67.9,129,None),(205,0)),((69,108,None),(508,0)),((69.4,96,None),(605,0)),((70.2,81,None),(710,0)),((70.7,66.5,None),(797,0)),((71,57.3,None),(856,0))]
def solve(pts,starts=6):
    best=None
    for s in range(starts):
        g=np.random.default_rng(s);v=np.array([-70,105,35,2.05,-.03,0,1.15])+g.normal(0,1,7)*[15,20,6,.1,.02,0,.15]*(s>0)
        def res(c):
            r=[]
            for q,p in pts:
                u,w=proj(c,(q[0],q[1],30 if q[2] is None else q[2]));r.append((u-p[0])*(1 if q[2] is not None else .5));q[2] is not None and r.append(w-p[1])
            return r+[c[5]*200]
        o=least_squares(res,v,loss='soft_l1',f_scale=4,x_scale='jac',max_nfev=200)
        if best is None or o.cost<best.cost:best=o
    return best
if __name__=='__main__':
    for name,pts in(('obelisk+facades',OB+FA),('obelisk+2',OB+FA[:2])):
        o=solve(pts);c=o.x;print(name,'cost',round(o.cost,1),'cam',np.round(c[:3],1),'yaw',round(np.degrees(c[3]),1),'pitch',round(np.degrees(c[4]),1),'roll',round(np.degrees(c[5]),2),'f',round(c[6]*1000))
        for q,p in pts:
            u,w=proj(c,(q[0],q[1],30 if q[2] is None else q[2]));print('  ',q,p,'->',round(u),round(w))
    np.save('out/cam64.npy',solve(OB+FA).x)
    for e in E('bld'):
        t=e['tags']
        if e['type']!='way' or 'height' not in t: continue
        p=[P(g) for g in e['geometry'][:-1]];cx=np.mean([a for a,b in p]);cy=np.mean([b for a,b in p])
        if 60<cx<115 and -130<cy<160:
            h=float(t['height'].split()[0]);uv=[proj(c,(a,b,h)) for a,b in p];us=[a for a,b in uv];print('h',h,'at',round(cx),round(cy),'x',round(min(us)),round(max(us)),'top y',round(min(b for a,b in uv)),round(max(b for a,b in uv)))
