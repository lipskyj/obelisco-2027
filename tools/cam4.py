import sys,numpy as np;sys.path.insert(0,'tools')
from cam import *
from cam3 import FX
h=lambda z:3.4-(3.4-1.75)*z/63
C=[((0,0,67.5),(1571,208)),((h(63),h(63),63),(1551,243)),((-h(63),h(63),63),(1582,244)),((-h(63),-h(63),63),(1591,243)),((3.4,3.4,0),(1532,751)),((-3.4,3.4,0),(1591,759)),((-3.4,-3.4,0),(1608,751))]
def res(k):
    r=[]
    for q,p in C+FX:
        u,w=proj(k,(q[0],q[1],30 if q[2] is None else q[2]));r.append(u-p[0]);q[2] is not None and r.append(w-p[1])
    return r+[k[5]*200]
o=min((least_squares(res,[x,y,27.5,2.36,0,0,1.5],loss='soft_l1',f_scale=3,x_scale='jac',max_nfev=400) for x in(-95,-80,-65) for y in(180,200)),key=lambda o:o.cost)
k=o.x;np.save('out/cam64.npy',k);print('cam',np.round(k,4).tolist(),'cost',round(o.cost,1))
e=[np.hypot(proj(k,q)[0]-p[0],proj(k,q)[1]-p[1]) for q,p in C];print('obelisk misses px',np.round(e,1));print('facade misses',[round(proj(k,(q[0],q[1],30))[0]-p[0]) for q,p in FX])
def ground(u,w,z=0):
    yaw,pit,rol,f=k[3:];F=np.array([np.sin(yaw)*np.cos(pit),np.cos(yaw)*np.cos(pit),np.sin(pit)]);R=np.array([np.cos(yaw),-np.sin(yaw),0]);U=np.cross(R,F)
    a,b=(u-960)/f/1000,(540-w)/f/1000;cr,sr=np.cos(rol),np.sin(rol);a,b=a*cr-b*sr,a*sr+b*cr
    d=F+R*a+U*b;t=(z-k[2])/d[2];return np.round(k[:3]+d*t,1)[:2].tolist()
for n,p in dict(B_left=(1229,815),B_right=(1290,818),A_left=(1303,826),A_right=(1368,830),flagN=(1336,757),flagS=(1671,700),towerNE=(1313,735),towerNW=(1565,787),towerSW=(1738,742),bigtree=(690,865),tree2=(900,712)).items():print(n,ground(*p))
