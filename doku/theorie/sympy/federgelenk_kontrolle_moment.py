# Kontrolle Momentenfeder (Federgelenk) am Stabanfang mit starrem Ende l_a, Stabwinkel 30°: Kragarm, Querlast am Ende.
# Vergleich w_e mit PL³/3EI + PL²/c, M_a = c(Phi_K - Delta_G) und Rückrechnung über TfG2L = S^-T T.
import numpy as np
EI,EA,L,la,P,c,al=2000.,1e6,4.,0.5,10.,3000.,np.radians(30)
k=np.zeros((6,6))
k[np.ix_([0,3],[0,3])]=EA/L*np.array([[1,-1],[-1,1]])
b=EI/L**3*np.array([[12,-6*L,-12,-6*L],[-6*L,4*L*L,6*L,2*L*L],[-12,6*L,12,6*L],[-6*L,2*L*L,6*L,4*L*L]])
# Vorzeichen: w nach unten, phi gegen Uhrzeiger -> w' = -phi (Bernoulli): Ansatz mit phi=-w'
# EB-Matrix fuer (w, theta=w') umrechnen auf phi=-theta
D=np.diag([1,-1,1,-1]); b=D@b@D
k[np.ix_([1,2,4,5],[1,2,4,5])]=b
ca,sa=np.cos(al),np.sin(al)
T=np.array([[ca,sa,0],[-sa,ca,0],[0,0,1]])
Sa=np.array([[1,0,0],[0,1,-la],[0,0,1]])
ST=np.zeros((6,6)); ST[:3,:3]=Sa@T; ST[3:,3:]=T
TU=np.zeros((6,7)); TU[:,:6]=ST; TU[2,:]=0; TU[2,6]=1   # Gelenk phi_a
bv=np.zeros(7); bv[6]=1; bv[:6]-=ST[2,:]                # s = DG - phi_K
Ke=TU.T@k@TU + c*np.outer(bv,bv)
# Knoten a eingespannt (dofs 0,1,2 gehalten), Knoten e frei; Last P quer zum Stab am Ende (lokal w)
free=[3,4,5,6]
F=np.zeros(7); F[3:6]=T.T@np.array([0,P,0])
D_=np.zeros(7); D_[free]=np.linalg.solve(Ke[np.ix_(free,free)],F[free])
wloc=(T@D_[3:6])[1]
print("w_e numerisch", wloc, " analytisch", P*L**3/3/EI + P*L*L/c)
f=k@(TU@D_)
print("M_a aus f:",f[2]," c*(Phi_K-DG):",c*(0-D_[6]))
Fall=Ke@D_
Ka=Fall[:3]; TfSa=np.linalg.inv(Sa).T@T
print("f_a aus TfG2L:",TfSa@Ka," f_a direkt:",f[:3])
