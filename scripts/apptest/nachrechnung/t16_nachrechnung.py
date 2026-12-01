"""Unabhängige Nachrechnung von Modell t16 (feste_modelle/t16_th2_vorverformung_rahmen.d2beam):
geneigter Rahmen, Knoten (0,0) - (7,-2) - (11,0), beide Fußpunkte gelenkig, Rechteck 40/30 schubstarr.
K1: Streckenlasten und Einzellast 45 kN (lokal z) bei x = 2 m auf Stab 1, Streckenlast -5 kN/m auf Stab 2
K2: Horizontallast -500 kN am First, Stabvorverformung Stab 1: w0 = 0 / Stich 3 / 5 mm (Parabel, lokal z)

Eigenes FE-Programm (numpy) nach dem Theorie-Handbuch: linearisierte Th. II. O. k + N k_sigma, N je Element
(Mittelwert, Zug -> 0), Vorverformung als Ersatzlast N k_sigma v0 mit v0 aus der Parabel (w0 und -w0' an den
Elementknoten). Lagerkräfte mit umgekehrtem Vorzeichen wie in der App. Aufruf: python3 t16_nachrechnung.py [n]   (n = Elemente je Lastabschnitt, 1 wie in der App)
"""
import sys, numpy as np
nf=int(sys.argv[1]) if len(sys.argv)>1 else 40
E=3e7; I=1.6e-3; A=0.12; EI=E*I; EA=E*A
P1=np.array([0.,0.]); P2=np.array([7.,-2.]); P3=np.array([11.,0.])
L1=np.hypot(7,2); L2=np.hypot(4,2)
# Stationen auf Stab 1: Lastgrenzen 0, 1.9, 2.0, 4.0, L1
def stationen(L, grenzen):
    s=set()
    for a,b in zip(grenzen[:-1],grenzen[1:]):
        for k in range(nf+1): s.add(round(a+(b-a)*k/nf,12))
    return sorted(s)
s1=stationen(L1,[0,1.9,2.0,4.0,L1]); s2=stationen(L2,[0,L2])
nodes=[]; 
def addnode(p):
    for i,q in enumerate(nodes):
        if np.hypot(*(np.array(q)-p))<1e-9: return i
    nodes.append(tuple(p)); return len(nodes)-1
els=[]
def stab(Pa,Pe,ss,L,stabnr):
    e=(Pe-Pa)/L; ids=[addnode(Pa+e*s) for s in ss]
    for k in range(len(ss)-1): els.append(dict(a=ids[k],e=ids[k+1],s0=ss[k],s1=ss[k+1],L=ss[k+1]-ss[k],c=e[0],sn=e[1],stab=stabnr,Lst=L))
stab(P1,P2,s1,L1,1); stab(P2,P3,s2,L2,2)
nd=3*len(nodes); n1=addnode(P1); n2=addnode(P2); n3=addnode(P3)
fix=[3*n1,3*n1+1,3*n3,3*n3+1]
def T(el):
    c,s=el['c'],el['sn']; t=np.array([[c,s,0],[-s,c,0],[0,0,1.]]); M=np.zeros((6,6)); M[:3,:3]=t; M[3:,3:]=t; return M
def kl(L):
    k=np.zeros((6,6)); k[0,0]=k[3,3]=EA/L; k[0,3]=k[3,0]=-EA/L
    b=EI/L**3*np.array([[12,-6*L,-12,-6*L],[-6*L,4*L*L,6*L,2*L*L],[-12,6*L,12,6*L],[-6*L,2*L*L,6*L,4*L*L]])
    ks=1/(60*L)*np.array([[72,-6*L,-72,-6*L],[-6*L,8*L*L,6*L,-2*L*L],[-72,6*L,72,6*L],[-6*L,-2*L*L,6*L,8*L*L]])
    idx=[1,2,4,5]; ksig=np.zeros((6,6))
    for i in range(4):
        for j in range(4): k[idx[i],idx[j]]=b[i,j]; ksig[idx[i],idx[j]]=ks[i,j]
    return k,ksig
for el in els: el['k'],el['ks']=kl(el['L']); el['T']=T(el); el['d']=[3*el['a'],3*el['a']+1,3*el['a']+2,3*el['e'],3*el['e']+1,3*el['e']+2]
def qload(el,q):  # konstante Querlast lokal z, phi=-w'
    L=el['L']; return np.array([0,q*L/2,-q*L*L/12,0,q*L/2,q*L*L/12])
def lasten(komb):
    F=np.zeros(nd); pe=[np.zeros(6) for _ in els]
    if komb==1:
        for i,el in enumerate(els):
            m=(el['s0']+el['s1'])/2; q=0
            if el['stab']==1:
                if m<2: q+=5
                else: q+=7
                if 1.9<m<4: q+=5
            else: q=-5
            pe[i]=qload(el,q)
        # Einzellast Pz=45 lokal z am Stab 1, x=2
        e=(P2-P1)/L1; ez=np.array([-e[1],e[0]]); p=addnode(P1+e*2.0)
        F[3*p]+=45*ez[0]; F[3*p+1]+=45*ez[1]
    else:
        F[3*n2]+=-500
    return F,pe
def w0(s):  # mm -> m, Stab 1, LF2
    xi=s/L1; return (0+5*xi+4*3*xi*(1-xi))/1000
def dw0(s):
    xi=s/L1; return (5+12*(1-2*xi))/1000/L1
def v0(el):
    if el['stab']!=1: return np.zeros(6)
    return np.array([0,w0(el['s0']),-dw0(el['s0']),0,w0(el['s1']),-dw0(el['s1'])])
def loesen(N,komb):
    F,pe=lasten(komb); K=np.zeros((nd,nd)); R=F.copy()
    for el,n,p in zip(els,N,pe):
        kk=el['k']+n*el['ks']; Tm=el['T']; K[np.ix_(el['d'],el['d'])]+=Tm.T@kk@Tm; R[el['d']]+=Tm.T@p
        if komb==2: R[el['d']]-=Tm.T@(n*el['ks']@v0(el))
    frei=[i for i in range(nd) if i not in fix]; u=np.zeros(nd)
    u[frei]=np.linalg.solve(K[np.ix_(frei,frei)],R[frei])
    f=[]
    for el,n,p in zip(els,N,pe):
        d=el['T']@u[el['d']]; fe=(el['k']+n*el['ks'])@d-p
        if komb==2: fe+=n*el['ks']@v0(el)
        f.append(fe)
    return u,f,K@u-R
for komb in (1,2):
    N=[0.]*len(els)
    for it in range(50):
        u,f,r=loesen(N,komb); Nn=[min(0.,(-fe[0]+fe[3])/2) for fe in f]   # Zug -> 0 wie App?
        if max(abs(a-b) for a,b in zip(N,Nn))<1e-9: break
        N=Nn
    print(f'=== Kombination {komb}  (nf={nf}, iter {it})')
    print('Lager 1 Ax,Az = %.2f %.2f | Lager 3 Ax,Az = %.2f %.2f'%(r[3*n1],r[3*n1+1],r[3*n3],r[3*n3+1]))
    print('u Knoten2 [mm] ux=%.3f uz=%.3f phi[mrad]=%.3f'%(u[3*n2]*1e3,u[3*n2+1]*1e3,u[3*n2+2]*1e3))
    # Momente entlang Stab 1 (Konvention I: M = Fe[5] am Elementende)
    Ms=[(el['stab'],el['s1'],fe[5],-fe[0]) for el,fe in zip(els,f)]
    for st in (1,2):
        mm=[m for m in Ms if m[0]==st]
        mx=max(mm,key=lambda m:m[2]); mn=min(mm,key=lambda m:m[2])
        print(f' Stab {st}: N={mm[0][3]:.2f}  M_ende={mm[-1][2]:.3f}  max M={mx[2]:.3f} bei s={mx[1]:.3f}  min M={mn[2]:.3f} bei s={mn[1]:.3f}')
    for s in (1.9,2.0,4.0):
        m=[x for x in Ms if x[0]==1 and abs(x[1]-s)<1e-9]; print(f'   M(s={s}) = {m[0][2]:.3f}')
