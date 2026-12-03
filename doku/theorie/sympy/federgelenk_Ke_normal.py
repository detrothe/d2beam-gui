# K_e = T_erw^T k_erw T_erw symbolisch: Bernoulli, alpha = 0, starres Ende l_a, Normalkraftfeder c_n am Stabanfang.
import sympy as sp
EA,EI,L,la,cn,a=sp.symbols('EA EI L ell_a c_n alpha',positive=True)
k=sp.Matrix([[EA/L,0,0,-EA/L,0,0],
[0,12*EI/L**3,-6*EI/L**2,0,-12*EI/L**3,-6*EI/L**2],
[0,-6*EI/L**2,4*EI/L,0,6*EI/L**2,2*EI/L],
[-EA/L,0,0,EA/L,0,0],
[0,-12*EI/L**3,6*EI/L**2,0,12*EI/L**3,6*EI/L**2],
[0,-6*EI/L**2,2*EI/L,0,6*EI/L**2,4*EI/L]])
ke=sp.diag(k,cn)
for al in [0]:
  C,S=sp.cos(al),sp.sin(al)
  T=sp.Matrix([[0,0,0,0,0,0,1],[-S,C,-la,0,0,0,0],[0,0,1,0,0,0,0],[0,0,0,C,S,0,0],[0,0,0,-S,C,0,0],[0,0,0,0,0,1,0],[-C,-S,0,0,0,0,1]])
  K=(T.T*ke*T).applyfunc(sp.expand)
  print(sp.latex(K))
