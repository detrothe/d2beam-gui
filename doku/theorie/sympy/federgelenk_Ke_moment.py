# K_e = T_erw^T k_erw T_erw symbolisch: Bernoulli, alpha = 0, starres Ende l_a, Momentenfeder c_phi am Stabanfang.
import sympy as sp
EA,EI,L,la,c=sp.symbols('EA EI L ell_a c_phi',positive=True)
k=sp.Matrix([[EA/L,0,0,-EA/L,0,0],
[0,12*EI/L**3,-6*EI/L**2,0,-12*EI/L**3,-6*EI/L**2],
[0,-6*EI/L**2,4*EI/L,0,6*EI/L**2,2*EI/L],
[-EA/L,0,0,EA/L,0,0],
[0,-12*EI/L**3,6*EI/L**2,0,12*EI/L**3,6*EI/L**2],
[0,-6*EI/L**2,2*EI/L,0,6*EI/L**2,4*EI/L]])
ke=sp.diag(k,c)
T=sp.Matrix([[1,0,0,0,0,0,0],[0,1,-la,0,0,0,0],[0,0,0,0,0,0,1],[0,0,0,1,0,0,0],[0,0,0,0,1,0,0],[0,0,0,0,0,1,0],[0,0,-1,0,0,0,1]])
K=(T.T*ke*T).applyfunc(sp.factor)
sp.pprint(K,wrap_line=False)
print(sp.latex(K))
