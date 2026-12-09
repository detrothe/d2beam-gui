# Nigam-Jennings: exakte Lösung von q'' + 2 xi omega q' + omega^2 q = p(t) mit p linear im Zeitschritt.
# Die geschlossene Lösung wird mit SymPy aufgestellt und geprüft; daraus werden die acht Koeffizienten
#   q(i+1)  = A q(i)  + B q'(i)  + C p(i)  + D p(i+1)
#   q'(i+1) = A' q(i) + B' q'(i) + C' p(i) + D' p(i+1)
# abgelesen und mit den Formeln im Handbuch (Abschnitt 16.3) bzw. in zeitverlauf.ts (nj_koeffizienten) verglichen.
# Aufruf: python3 nigam_jennings.py
import math
import sympy as sp

t, dt, w, xi = sp.symbols('t Delta_t omega xi', positive=True)
q0, v0, p0, p1 = sp.symbols('q_i v_i p_i p_i1')

# geschlossene Lösung: homogener Teil (unterkritisch gedämpft) plus Partikulärlösung für die lineare Last
wd = w * sp.sqrt(1 - xi**2)
beta = (p1 - p0) / (dt * w**2)
alpha = (p0 - 2 * xi * w * beta) / w**2
a = q0 - alpha                                    # aus q(0) = q_i
b = (v0 - beta + xi * w * a) / wd                 # aus q'(0) = v_i
qt = sp.exp(-xi * w * t) * (a * sp.cos(wd * t) + b * sp.sin(wd * t)) + alpha + beta * t
p = p0 + (p1 - p0) * t / dt
rest = sp.simplify(qt.diff(t, 2) + 2 * xi * w * qt.diff(t) + w**2 * qt - p)
print('Differentialgleichung erfüllt:', rest == 0)
print('Anfangswerte erfüllt:', sp.simplify(qt.subs(t, 0) - q0) == 0, sp.simplify(qt.diff(t).subs(t, 0) - v0) == 0)
qe = qt.subs(t, dt)
ve = qt.diff(t).subs(t, dt)
koeff = [sp.diff(qe, s) for s in (q0, v0, p0, p1)] + [sp.diff(ve, s) for s in (q0, v0, p0, p1)]


def formeln(omega, x, h):
    """Koeffizienten wie im Handbuch und in nj_koeffizienten()."""
    k = omega**2
    wq = math.sqrt(1 - x * x)
    wd = omega * wq
    e = math.exp(-x * omega * h)
    s, c = math.sin(wd * h), math.cos(wd * h)
    A = e * (x / wq * s + c)
    B = e * s / wd
    C = (2 * x / (omega * h) + e * (((1 - 2 * x * x) / (wd * h) - x / wq) * s - (1 + 2 * x / (omega * h)) * c)) / k
    D = (1 - 2 * x / (omega * h) + e * ((2 * x * x - 1) / (wd * h) * s + 2 * x / (omega * h) * c)) / k
    Ap = -e * omega / wq * s
    Bp = e * (c - x / wq * s)
    Cp = (-1 / h + e * ((omega / wq + x / (h * wq)) * s + c / h)) / k
    Dp = (1 - e * (x / wq * s + c)) / (k * h)
    return [A, B, C, D, Ap, Bp, Cp, Dp]


fehler = 0.0
for omega, x, h in ((2 * math.pi, 0.05, 0.01), (10.0, 0.2, 0.05), (3.0, 0.001, 0.1), (50.0, 0.02, 0.002)):
    exakt = [float(k.subs({w: omega, xi: x, dt: h})) for k in koeff]
    f = formeln(omega, x, h)
    d = max(abs(a - b) / (abs(a) + 1e-12) for a, b in zip(exakt, f))
    fehler = max(fehler, d)
    print(f'omega = {omega:7.3f}, xi = {x:4.2f}, dt = {h:6.3f}: größte relative Abweichung {d:.2e}')

print('Koeffizienten stimmen' if fehler < 1e-9 else 'ABWEICHUNG!')
