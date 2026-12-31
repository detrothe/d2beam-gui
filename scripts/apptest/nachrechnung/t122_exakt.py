"""T122d, g: wie genau ist der Versatz nach Th. II. O.? Dieselben Fälle auf drei Arten, Integration nach Runge-Kutta:
    rubin  Th. II. O., der Hebelarm dreht sich mit dem Knoten, mit dem Moment T·e·φ (Rubin-Stab)
    ohneT  Th. II. O. ohne dieses Moment (Schichtenstab mit Offset)
    exakt  geometrisch exakt, mit sin, cos und Stabdehnung
Aufruf: python3 scripts/apptest/nachrechnung/t122_exakt.py (braucht numpy)
"""
import math
import numpy as np
E=3e7
# Fall d: e=-0.2, q (Lastfaktor a), Varianten: 'rubin' (Th.II.O., Arm mit T·e·φ), 'ohneT' (Arm nur N·e), 'exakt' (geometrisch exakt)
def loese(art,q,e=-0.2,P=0.0,fest=True,L=6.0,n=240,b=.3,h=.4,start=None,bew=False):
    EA=E*b*h; EI=E*b*h**3/12
    def abl(y):
        u,w,p,X,Z,M=y
        if art=='exakt':
            c,s=math.cos(p),math.sin(p); N=X*c-Z*s; V=X*s+Z*c; ep=N/EA
            return np.array([(1+ep)*c-1,-(1+ep)*s,M/EI,0,-q,(1+ep)*V])
        return np.array([X/EA,-p,M/EI,0,-q,Z+X*p])
    def integ(y):
        dx=L/n; out=[y]
        for _ in range(n):
            k1=abl(y);k2=abl(y+dx/2*k1);k3=abl(y+dx/2*k2);k4=abl(y+dx*k3); y=y+dx/6*(k1+2*k2+2*k3+k4); out.append(y)
        return out
    def arm(p): return (e*math.sin(p),e*math.cos(p)) if art=='exakt' else (e*p,e)
    def rest(v):
        p,X,Z=v; rx,rz=arm(p)
        # M am Knoten a = 0: M + rz X − rx Z = 0
        rxm = 0.0 if art=='ohneT' else rx
        M0=-(rz*X-rxm*Z)
        o=integ(np.array([rx,rz-e,p,X,Z,M0])); y=o[-1]; sx,sz=arm(y[2]); sxm=0.0 if art=='ohneT' else sx
        g1=(y[0]-sx)*EA if fest else y[3]+P
        return np.array([g1,(y[1]-(sz-e))*1e5,y[5]+sz*y[3]-sxm*y[4]]),o
    v=np.array([0.0,-P-1.0,q*L/2]) if start is None else start.copy()
    for _ in range(40):
        r,o=rest(v); J=np.zeros((3,3))
        for i in range(3):
            d=1e-7 if i==0 else 1e-3; z=v.copy(); z[i]+=d; J[:,i]=(rest(z)[0]-r)/d
        dv=np.linalg.solve(J,-r); v=v+dv
        if max(abs(dv)*[1e4,1,1])<1e-7: break
    m=o[n//2]; return v,m,J
for art in ('rubin','ohneT','exakt'):
    v,m,J=loese(art,100.0); print(art,'H=%.2f M=%.3f w=%.3f phi=%.4f'%(-v[1],m[5],m[1]*1e3,v[0]*1e3))
for art in ('rubin','exakt'):
    v,m,J=loese(art,0.0,e=.2,P=4000.,fest=False); print('Druck',art,m[5],m[1]*1e3,v[0]*1e3)
