import sys,numpy as np;sys.path.insert(0,'tools')
from cam import *
FX=[((69,108,None),(508,0)),((69.4,96,None),(605,0)),((70.2,81,None),(710,0)),((70.7,66.5,None),(797,0)),((71,57.3,None),(856,0))]
OB2=[((0,0,67.5),(1570,210)),((0,0,0),(1571,757))]
def fitat(x,y,pts):
    def res(c):
        k=[x,y,*c];r=[]
        for q,p in pts:
            u,w=proj(k,(q[0],q[1],30 if q[2] is None else q[2]));r.append(u-p[0]);q[2] is not None and r.append(w-p[1])
        return r+[c[3]*300]
    d=np.hypot(x,y);f=8.07*d/1000;return least_squares(res,[30,np.arctan2(-x,-y)-np.arctan(.61/f),0,0,f],loss='soft_l1',f_scale=4)
if __name__=='__main__':
    T=[]
    for x in(-100,-90,-80,-75,-70,-50,-30):
        for y in range(100,290,10):
            o=fitat(x,y,OB2+FX);T.append((round(o.cost,1),x,y,round(o.x[0],1),round(o.x[4]*1000)))
    for t in sorted(T)[:12]:print(t)
    for x in(-80,-75):print(x,min(t for t in T if t[1]==x))
    b=min(t for t in T if t[1] in(-80,-75));k=[b[1],b[2],*fitat(b[1],b[2],OB2+FX).x];print('cam',np.round(k,3))
    for q,p in OB2+FX+[((3.6,3.45,0),(1534,754)),((-3.6,3.45,0),(1597,762)),((-3.6,-3.45,0),(1606,762)),((67.9,129,40),(330,0)),((100,130.5,40),(205,0)),((75,-20,42),(1010,0)),((-20,58,3),(1230,745))]:
        u,w=proj(k,(q[0],q[1],30 if q[2] is None else q[2]));print(q,p,'->',round(u),round(w))
    np.save('out/cam64.npy',k)
