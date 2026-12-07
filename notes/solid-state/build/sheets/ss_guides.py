"""Guide me (Socratic) paths for the solid-state sheet questions -> game/content/solid-state/guides.json.
Each path: small questions one at a time (choices are checked; questions without choices are answered on paper, then revealed).
Notation follows the 2026 script (Degen). Run: python3 ss_guides.py"""
import json, os
G = {}
def C(q, choices, correct, a, why=None, tip=None):
    # the source lists are written with the right answer mostly first; shuffle them reproducibly (seeded by the question) so position gives nothing away
    import hashlib, random
    order = list(range(len(choices))); random.Random(hashlib.md5(q.encode()).hexdigest()).shuffle(order)
    choices, correct = [choices[i] for i in order], order.index(correct)
    return {k: v for k, v in dict(q=q, choices=choices, correct=correct, a=a, why=why, tip=tip).items() if v is not None}
def T(q, a, tip=None): return {k: v for k, v in dict(q=q, a=a, tip=tip).items() if v is not None}

G['ss-sheet-s5q1'] = {'intro': 'Counting phonon modes: the density of states of the Debye model, built from scratch.', 'steps': [
 C('Which dispersion does the Debye model assume for the acoustic phonons?', [r'$\omega=v_s|\mathbf k|$', r'$\omega=\frac{\hbar k^2}{2m}$', r'$\omega=\omega_E$ for all $k$', r'$\omega=2\sqrt{C/M}\,|\sin(ka/2)|$'], 0,
   r'Linear: the straight start of the acoustic branch, $\omega=v_s|\mathbf k|$, used for all $k$ up to a cutoff. (The sine is the true chain, $\omega_E$ is Einstein.)', why='Debye keeps only the long-wavelength part of the acoustic branch.'),
 C('A crystal of length $L$ with periodic boundary conditions, $u(x+L)=u(x)$. Which wave vectors are allowed?', [r'$k=\frac{2\pi}{L}m$, $m$ integer', r'any real $k$', r'$k=\frac{\pi}{a}m$', r'$k=\frac{L}{2\pi}m$'], 0,
   r'$e^{ikL}=1$ forces $k=\frac{2\pi}{L}m$: a grid with spacing $\frac{2\pi}{L}$.', why=r'Plug the plane wave $e^{ikx}$ into $u(x+L)=u(x)$.'),
 T('How many allowed $k$-points are there per unit length of the $k$-axis? And per unit area of $k$-space in 2D, per unit volume in 3D?',
   r'Density = 1/spacing (each point owns one stretch $\frac{2\pi}{L}$): $\frac{L}{2\pi}$. In 2D each point owns a square $(\frac{2\pi}{L})^2$, so $(\frac{L}{2\pi})^2$; in 3D $(\frac{L}{2\pi})^3=\frac{V}{(2\pi)^3}$.', tip='Fence posts 2 m apart: how many per metre?'),
 C(r'For one allowed $\mathbf k$, how many independent vibration modes are there in $d$ dimensions?', ['1', '$d$', 'always 3', '$2d$'], 1,
   r'$p_d=d$: one longitudinal (atoms move along $\mathbf k$) and $d-1$ transverse ones (perpendicular). In 3D these are the three acoustic branches.', why='Count the directions the atoms can move for a fixed wave.'),
 T(r'Which region of $k$-space holds the modes with $\omega<\omega_0$? What is its size in 1D, 2D and 3D, written as an integral over $k=|\mathbf k|$?',
   r'$|\mathbf k|<k_0=\omega_0/v_s$: an interval, a disc, a ball. Sliced into layers of equal $|\mathbf k|$: $\int_0^{k_0}2\,dk$ (the points $\pm k$), $\int_0^{k_0}2\pi k\,dk$ (rings), $\int_0^{k_0}4\pi k^2dk$ (shells). Number of modes = $p_d\,(\frac{L}{2\pi})^d\times$ that.', tip=r'$\omega$ depends only on the length of $\mathbf k$.'),
 T(r'Substitute $k=\omega/v_s$, $dk=d\omega/v_s$ in $N_{3D}=p_3(\frac{L}{2\pi})^3\int_0^{k_0}4\pi k^2dk$. What multiplies $d\omega$?',
   r'$g_{3D}(\omega)=\frac{p_3L^3}{2\pi^2v_s^3}\omega^2$ = modes per unit frequency. Likewise $g_{2D}=\frac{p_2L^2}{2\pi v_s^2}\omega$, $g_{1D}=\frac{p_1L}{\pi v_s}$: always $\propto\omega^{d-1}$. In the script: $V\nu(\varepsilon)$, eq. 2.70 ($\propto\varepsilon^2$).'),
]}

G['ss-sheet-s5q2'] = {'intro': 'The vibrational energy of a 2D Debye solid and its two limits. You need the 2D density of states from Q1.', 'steps': [
 C(r'What is the average energy of one oscillator (one normal mode) of frequency $\omega$ at temperature $T$?', [r'$\hbar\omega\left(n_B+\frac12\right)$, $n_B=\frac1{e^{\hbar\omega/k_BT}-1}$', r'$k_BT$ always', r'$\hbar\omega\,n_B$ only, zero at $T=0$', r'$\frac12k_BT$'], 0,
   r'$\hbar\omega(n_B+\frac12)$: $n_B$ phonons of $\hbar\omega$ each (script eq. 2.60), plus the zero-point energy $\frac12\hbar\omega$ that stays at $T=0$.', why='Think of the Bose occupation and what remains at zero temperature.'),
 T(r'How many modes have a frequency between $\omega$ and $\omega+d\omega$ in 2D?', r'From Q1: $g(\omega)\,d\omega$ with $g(\omega)=p_2\frac{L^2}{2\pi v_s^2}\,\omega$ (rings $2\pi k\,dk$ in $k$-space, $k=\omega/v_s$).'),
 C(r'How do you combine $g(\omega)$ and the energy per mode into the total energy?', [r'$E=\int_0^{\omega_D}g(\omega)\,\hbar\omega\left(n_B+\frac12\right)d\omega$', r'$E=N\,\hbar\omega_D\left(n_B+\frac12\right)$', r'$E=k_BT\int_0^{\infty}g(\omega)\,d\omega$', r'$E=\int_0^{\omega_D}g(\omega)\,d\omega$'], 0,
   r'Count × weight: like the sum of all grades = Σ(number of students with a grade × the grade). The modes stop at the Debye frequency $\omega_D$. (Script eq. 2.75.)', why=r'$\int g\,d\omega$ alone only counts modes; each mode needs its energy as a weight.'),
 C(r'Split the integral into the $n_B$ part and the $\frac12$ part. Which one does not depend on $T$, and why is that convenient?', [r'the $\frac12$ part: zero-point energy $E_0$, it drops out of $C_V=dE/dT$', r'the $n_B$ part', 'neither', 'both'], 0,
   r'$E_0=\frac12\int g\,\hbar\omega\,d\omega$ contains no $T$, so $\frac{dE_0}{dT}=0$. Only $\frac{p_2L^2}{2\pi v_s^2}\int_0^{\omega_D}\frac{\hbar\omega^2}{e^{\hbar\omega/k_BT}-1}d\omega$ matters.'),
 C(r'Substitute $x=\frac{\hbar\omega}{k_BT}$. Remember $d\omega$ changes too. Which power of $T$ comes out in front of $\int\frac{x^2}{e^x-1}dx$?', [r'$T$', r'$T^2$', r'$T^3$', r'$T^4$'], 2,
   r'$\omega^2=(\frac{k_BT}{\hbar})^2x^2$ and $d\omega=\frac{k_BT}{\hbar}dx$: three powers. $E=\frac{p_2L^2(k_BT)^3}{2\pi v_s^2\hbar^2}\int_0^{x_D}\frac{x^2}{e^x-1}dx+E_0$. That is part (a).', why=r'Two powers from $\omega^2$, and one more from $d\omega$.'),
 C(r'What is the upper limit $x_D$ after the substitution?', [r'$\frac{\hbar\omega_D}{k_BT}=\frac{T_D}{T}$', r'$\frac{\hbar\omega_D}{k_BT_D}$', r'$\infty$', r'$\omega_D$'], 0,
   r'The same $x$ at $\omega=\omega_D$, divided by the current temperature. $T_D=\hbar\omega_D/k_B$ is just the Debye energy written as a temperature, so $x_D=T_D/T$: it changes with $T$.', why=r'$x$ was defined with the actual temperature $T$, not with $T_D$. ($\frac{\hbar\omega_D}{k_BT_D}$ would always be the same number.)'),
 T(r'(b) High $T$, $T\gg T_D$: every $x\le x_D\ll1$. What does $\frac{x^2}{e^x-1}$ become, and what is $C_V$?',
   r'$e^x-1\approx x$, so the integrand $\approx x$ and $\int_0^{x_D}x\,dx=\frac{x_D^2}{2}$. Then $E\approx\frac{p_2L^2\omega_D^2}{4\pi v_s^2}k_BT=N_{\rm modes}k_BT$ (the bracket is Q1’s mode count), so $C_V=N_{\rm modes}k_B=2Nk_B$ for $p_2=2$: each mode carries $k_BT$ (equipartition), the 2D Dulong–Petit.', tip=r'Taylor: $e^x\approx1+x$ for small $x$.'),
 T(r'(c) Low $T$, $T\ll T_D$: then $x_D\to\infty$. Why may you replace the upper limit by $\infty$, and what is $C_V$?',
   r'The integrand dies off exponentially: about 0.63 near $x=2$, 0.0045 at $x=10$, $10^{-6}$ at $x=20$; modes with $\hbar\omega\gg k_BT$ are frozen. So $\int_0^\infty\frac{x^2}{e^x-1}dx=2\zeta(3)\approx2.404$ is a number, $E-E_0\propto T^3$ and $C_V=KT^2$: $n=2$, $K=\frac{3p_2L^2k_B^3}{2\pi v_s^2\hbar^2}\cdot2.404$. In 3D: $T^3$ (eq. 2.79).'),
]}

G['ss-sheet-s5q3'] = {'intro': 'The Debye $T^3$ law when the sound velocity depends on the direction.', 'steps': [
 C('Start from the energy of all phonons in 3D. Which expression is it (script eq. 2.62)?', [r'$E=\sum_{\rm branches}\frac{V}{(2\pi)^3}\int d^3k\;\hbar\omega(\mathbf k)\,n_B(\omega(\mathbf k))\;+E_0$', r'$E=3Nk_BT$', r'$E=\frac{V}{(2\pi)^3}\int d^3k\,\hbar\omega(\mathbf k)$', r'$E=\int_0^{\omega_D}\omega^2d\omega$'], 0,
   r'Every allowed $\mathbf k$ (density $\frac{V}{(2\pi)^3}$) and every branch is one mode with energy $\hbar\omega\,n_B$. The sheet writes $p_3(\frac{L}{2\pi})^3$ and $\beta=1/k_BT$.', why='Count the modes in $k$-space and weight each with its thermal energy.'),
 C(r'Here $\omega=\sqrt{v_x^2k_x^2+v_y^2k_y^2+v_z^2k_z^2}$. What do the surfaces of constant $\omega$ look like in $k$-space?', ['spheres', 'ellipsoids', 'planes', 'cubes'], 1,
   r'Ellipsoids with half-axes $\omega/v_x$, $\omega/v_y$, $\omega/v_z$. So the sphere-shell formula $4\pi k^2dk$ (eq. 2.67) does not apply directly.', why=r'Set $\omega$ constant: it is the equation of an ellipsoid.'),
 T(r'Rescale the axes: $\kappa_i=v_ik_i$. What does $\omega$ become, and how does the volume element $d^3k$ change?',
   r'$\omega=|\boldsymbol\kappa|$: spheres again. $dk_x=d\kappa_x/v_x$ etc., so $d^3k=\frac{d^3\kappa}{v_xv_yv_z}$.', tip='Stretching each axis by a factor changes volumes by the product of the factors.'),
 T(r'Now write the integral in spherical coordinates in $\kappa$-space and compare with the isotropic case.',
   r'$d^3\kappa=4\pi\kappa^2d\kappa$: $E=p_3\frac{V}{(2\pi)^3}\frac{4\pi}{v_xv_yv_z}\int\frac{\hbar\kappa^3}{e^{\hbar\kappa/k_BT}-1}d\kappa+E_0$. Exactly the isotropic formula with $v^3\to v_xv_yv_z$.'),
 C(r'At low $T$ (upper limit $\to\infty$, substitute $x=\hbar\kappa/k_BT$), how does $C_V$ depend on $T$?', [r'$T^3$, only the prefactor has $\frac1{v_xv_yv_z}$', r'$T^2$', r'$T^4$', 'it depends on the direction'], 0,
   r'$E-E_0\propto T^4\int_0^\infty\frac{x^3}{e^x-1}dx=T^4\frac{\pi^4}{15}$, so $C_V\propto T^3$. Anisotropy only changes the prefactor: $v^3$ becomes the product $v_xv_yv_z$.', why=r'$\kappa^3d\kappa$ gives four powers of $k_BT$ in $E$.'),
]}

G['ss-sheet-s5q4'] = {'intro': 'Why Bragg peaks get weaker when the crystal is hot: the Debye–Waller factor.', 'steps': [
 C('At a Bragg peak $\\vec G$ the intensity is $I\\propto|F(\\vec G)|^2$ with $F=\\sum_jf_je^{i\\vec G\\cdot\\mathbf r_j}$ (script eqs. 1.29, 1.33). Now the atoms vibrate, $\\mathbf r_j\\to\\mathbf r_j+\\vec u(t)$. What does the detector measure?', ['the time average over the vibration', 'one snapshot', 'only the maximum displacement', 'nothing changes'], 0,
   r'The vibration is much faster than the measurement: the detector sees the time average (the bar in the sheet).', why='Think of the time scales: lattice vibrations are ~$10^{12}$ Hz.'),
 T(r'Write $e^{i\vec G\cdot(\mathbf r_j+\vec u)}$ as a product. Why can the average of the $\vec u$ part be pulled out of the sum over $j$?',
   r'$e^{i\vec G\cdot\mathbf r_j}\,e^{i\vec G\cdot\vec u}$. Only the second factor depends on time, and every atom vibrates with the same statistics, so its average is the same number for all $j$: $\overline F=F_0\cdot\overline{e^{i\vec G\cdot\vec u}}$.'),
 T(r'Assume $\vec G\cdot\vec u\ll1$. Expand $e^{i\vec G\cdot\vec u}$ to second order.', r'$1+i\,\vec G\cdot\vec u-\frac12(\vec G\cdot\vec u)^2$.'),
 C(r'What is the time average $\overline{\vec G\cdot\vec u}$?', ['0', r'$|\vec G|\,u$', r'$\frac13|\vec G|^2u^2$', '1'], 0,
   r'Zero: the atom is displaced as often in $+\vec u$ as in $-\vec u$.', why='Is the displacement biased in one direction?'),
 T(r'And $\overline{(\vec G\cdot\vec u)^2}$, if $\vec u$ points in all directions equally?',
   r'$|\vec G|^2\overline{u^2}\,\overline{\cos^2\theta}$, and the average of $\cos^2\theta$ over a sphere is $\frac13$: $\frac13|\vec G|^2\overline{u^2}$.', tip=r'$\frac{1}{4\pi}\int\cos^2\theta\,d\Omega=\frac13$ (three equal directions $x,y,z$).'),
 C(r'So $\overline{e^{i\vec G\cdot\vec u}}\approx1-\frac16|\vec G|^2\overline{u^2}\approx e^{-|\vec G|^2\overline{u^2}/6}$. Why is the exponent in $D(T)=e^{-|\vec G|^2\overline{u^2}/3}$ twice as big?', ['the intensity is $|F|^2$: the factor appears squared', 'because there are two atoms', 'a factor 2 from the spin', 'it is a typo'], 0,
   r'$I\propto|F|^2$, so the amplitude factor enters squared: $\left(e^{-x/6}\right)^2=e^{-x/3}$. Hotter means larger $\overline{u^2}$, so weaker peaks, most of all at large $|\vec G|$ (high orders); the peaks stay sharp.', why=r'What is measured: $F$ or $|F|^2$?'),
]}

# ---------------- Sheet 6 ----------------
G['ss-sheet-s6q1'] = {'intro': 'Counting electron states in 2D, 1D and 0D: the same recipe as for phonons (sheet 5 Q1), now with $E=\\hbar^2k^2/2m$ and spin.', 'steps': [
 C('With periodic boundary conditions on an area $A=L^2$, how many allowed $\\mathbf k$-points are there per unit area of $k$-space?', [r'$\frac{A}{(2\pi)^2}$', r'$\frac{(2\pi)^2}{A}$', r'$\frac{A}{2\pi}$', r'$\frac{2\pi}{A}$'], 0,
   r'$k_x,k_y=\frac{2\pi}{L}m$: each point owns a square $(\frac{2\pi}{L})^2$, so the density is $\frac{L^2}{(2\pi)^2}=\frac{A}{(2\pi)^2}$.', why='Density = 1 / (area per point).'),
 C('How many electrons fit into one $\\mathbf k$-state?', ['2 (spin up and down)', '1', '3', 'as many as you like'], 0, r'Pauli with spin: a factor 2 in every count.', why='Electrons are spin-½ fermions.'),
 T(r'Count all states with energy below $E$ in 2D. Which region of $k$-space is that, and what is $N(E)$?',
   r'A disc of radius $k(E)=\sqrt{2mE}/\hbar$: $N(E)=2\frac{A}{(2\pi)^2}\pi k^2=\frac{Am}{\pi\hbar^2}E$.', tip=r'Constant-energy lines are circles, because $E$ depends only on $|\mathbf k|$.'),
 C(r'So what is the 2D density of states per unit area, $D_{2D}(E)=\frac1A\frac{dN}{dE}$?', [r'$\frac{m}{\pi\hbar^2}$, independent of $E$', r'$\propto\sqrt E$', r'$\propto1/\sqrt E$', r'$\propto E$'], 0,
   r'$N\propto E$, so the derivative is a constant: $D_{2D}=\frac{m}{\pi\hbar^2}$, a step that switches on at the band bottom.', why=r'Differentiate $N(E)=\frac{Am}{\pi\hbar^2}E$.'),
 T(r'Now 1D, length $L$. Which $k$ have energy below $E$, and what are $N(E)$ and $D_{1D}(E)$?',
   r'The interval $-k(E)<k<k(E)$, density $\frac{L}{2\pi}$: $N=2\frac{L}{2\pi}2k=\frac{2L}{\pi}\sqrt{\frac{2mE}{\hbar^2}}$, so $D_{1D}=\frac1\pi\sqrt{\frac{2m}{\hbar^2}}\frac1{\sqrt E}$: it diverges at the band bottom (van Hove singularity).', tip=r'In 1D the "sphere" is two points, $\pm k$; don\'t forget the negative ones.'),
 C('A 0D system (quantum dot) has no free direction at all. What is its density of states?', [r'a set of spikes, $2\delta(E-E_i)$ at each discrete level', 'constant', r'$\propto\sqrt E$', 'zero everywhere'], 0,
   r'Discrete levels like an atom ("artificial atom"), each holding 2 electrons: $D_{0D}=\sum_i2\delta(E-E_i)$. Overall trend: $D\propto E^{d/2-1}$ for $d=3,2,1$.', why='Without a continuous $k$ there is nothing to integrate over.'),
 T(r'(b) Fill the states up to $E_F$. Express the 2D density $n=N(E_F)/A$ through $k_F$ and solve for $k_F$.',
   r'$n_{2D}=2\frac{\pi k_F^2}{(2\pi)^2}=\frac{k_F^2}{2\pi}$, so $k_F=\sqrt{2\pi n_{2D}}$.'),
 T(r'And in 1D?', r'$n_{1D}=2\frac{2k_F}{2\pi}=\frac{2k_F}{\pi}$, so $k_F=\frac{\pi}{2}n_{1D}$. (3D: $k_F=(3\pi^2n)^{1/3}$, script eq. 3.22.)'),
]}

G['ss-sheet-s6q2'] = {'intro': 'Graphene: a linear (Dirac) dispersion makes the electron density of states vanish at the Fermi level, and that changes the heat capacity.', 'steps': [
 C(r'Plot $\epsilon=\pm c|\mathbf k|$ over the $(k_x,k_y)$ plane. What shape do you get?', ['two cones touching at their tips at $\\mathbf k=0$', 'one parabola', 'a flat band', 'two parabolas with a gap'], 0,
   r'An upper cone (+) and a lower cone (−) meeting at $(\mathbf k,\epsilon)=(0,0)$, the Dirac point; in a cut along $k_x$ an X.', why=r'$|\mathbf k|$ grows linearly in every direction.'),
 C('Which other well-known particles have a linear dispersion?', ['photons and long-wavelength acoustic phonons', 'free electrons', 'neutrons', 'optical phonons'], 0,
   r'Photons $\omega=ck$ and acoustic phonons $\omega=v_sk$. So the counting is the same as for the 2D Debye solid of sheet 5.', why='Massless waves.'),
 T(r'Count the states with $0<\epsilon<\epsilon_0$ (upper cone). Degeneracy is 4 (spin × valley).',
   r'A disc of radius $k_0=\epsilon_0/c$: $N=4\left(\frac{L}{2\pi}\right)^2\pi k_0^2=\frac{L^2\epsilon_0^2}{\pi c^2}$.'),
 C(r'So $g(\epsilon)=dN/d\epsilon$ for $\epsilon>0$ is', [r'$\frac{2L^2}{\pi c^2}\epsilon$', r'$\frac{L^2}{\pi c^2}$', r'$\frac{L^2}{\pi c^2}\epsilon^2$', r'$\frac{4L^2}{\pi c^2}\epsilon$'], 0,
   r'$\frac{d}{d\epsilon}\frac{L^2\epsilon^2}{\pi c^2}=\frac{2L^2}{\pi c^2}\epsilon$; the lower cone gives the same, so $g(\epsilon)=\frac{2L^2}{\pi c^2}|\epsilon|$: zero at $\epsilon_F=0$.', why=r'Differentiate $N\propto\epsilon^2$.'),
 T(r'(c) Only electrons within $k_BT$ below $\epsilon_F=0$ get excited. How many are there? Look at the shape of $g$ between $-k_BT$ and $0$.',
   r'$g$ falls linearly to zero, so the area under it is a triangle: base $k_BT$, height $g(-k_BT)$: $n_{ex}=\frac12g(-k_BT)k_BT=\frac{L^2k_B^2T^2}{\pi c^2}$.', tip='Number of states = area under $g(\\epsilon)$.'),
 C(r'Each excited electron gains about $k_BT$. How does $\Delta E=E(T)-E_0$ scale?', [r'$\propto T^3$', r'$\propto T^2$', r'$\propto T$', r'$\propto T^4$'], 0,
   r'$\Delta E=n_{ex}k_BT=\frac{L^2k_B^3T^3}{\pi c^2}$.', why=r'$n_{ex}\propto T^2$, times one more $k_BT$.'),
 C(r'(d) Then $C_e=\partial\Delta E/\partial T\propto$', [r'$T^2$ — a normal metal gives $T$', r'$T$, as in every metal', r'$T^3$', 'constant'], 0,
   r'$C_e=\frac{3L^2k_B^3T^2}{\pi c^2}$. In a metal $g(\epsilon_F)$ is finite, so $n_{ex}\propto T$ and $C\propto T$; here $g$ vanishes at $\epsilon_F$, giving one more power of $T$: the 2D Debye law again.', why=r'Differentiate $T^3$.'),
]}

G['ss-sheet-s6q3'] = {'intro': 'Free-electron energies at special points of the first Brillouin zone: a pure geometry question.', 'steps': [
 C('A square lattice with lattice constant $a$. What is its reciprocal lattice?', [r'square, constant $\frac{2\pi}{a}$', r'square, constant $a$', r'square, constant $\frac{\pi}{a}$', 'hexagonal'], 0,
   r'$\mathbf a_i\cdot\mathbf b_j=2\pi\delta_{ij}$ gives $\mathbf b_{1,2}=\frac{2\pi}{a}\hat{\mathbf x},\frac{2\pi}{a}\hat{\mathbf y}$.', why='Use the defining relation (script eq. 1.8).'),
 C('The first Brillouin zone is the Wigner–Seitz cell of the reciprocal lattice. Here it is', [r'the square $|k_x|,|k_y|\le\frac{\pi}{a}$', r'the square $|k_x|,|k_y|\le\frac{2\pi}{a}$', r'a circle of radius $\frac{\pi}{a}$', 'a hexagon'], 0,
   r'Perpendicular bisectors of the nearest $\mathbf G$ sit at half their length, $\frac{\pi}{a}$.', why='Bisect the vectors to the nearest reciprocal lattice points.'),
 T(r'Free electrons: $E=\frac{\hbar^2k^2}{2m}$. Compare $|\mathbf k|$ at the side midpoint and at the corner, and hence the energies.',
   r'Midpoint $(\frac{\pi}{a},0)$: $k_0=\frac{\pi}{a}$. Corner $(\frac{\pi}{a},\frac{\pi}{a})$: $k_1=\sqrt2k_0$. $E\propto k^2$, so $E_1=2E_0$.'),
 T(r'(b) Simple cubic: same idea, face centre against corner.',
   r'Face centre $(\frac{\pi}{a},0,0)$, corner $(\frac{\pi}{a},\frac{\pi}{a},\frac{\pi}{a})$: $k_1=\sqrt3k_0$, $E_1=3E_0$. This spread is why a divalent metal can stay metallic: the zone fills unevenly, its corners stay empty while the second zone starts to fill.'),
]}

# ---------------- Sheet 7 ----------------
G['ss-sheet-s7q1'] = {'intro': 'Drawing a Fermi surface in the reduced zone: count electrons, compare $k_F$ with the zone, fold back.', 'steps': [
 T(r'Electron density first. The cell is $a_1\times a_2=2\pi^2$ Å$^2$ with one atom giving 3 electrons.', r'$n_e=\frac{3}{2\pi^2}$ Å$^{-2}$.'),
 C(r'Free electrons in 2D with spin (sheet 6 Q1): $k_F=$', [r'$\sqrt{2\pi n_e}$', r'$\sqrt{\pi n_e}$', r'$(3\pi^2n_e)^{1/3}$', r'$2\pi n_e$'], 0,
   r'$k_F=\sqrt{2\pi n_e}=\sqrt{3/\pi}\approx0.98$ Å$^{-1}$.', why=r'$n=2\frac{\pi k_F^2}{(2\pi)^2}$.'),
 T(r'Reciprocal lattice and first zone of the rectangular lattice?', r'$b_1=\frac{2\pi}{a_1}=1$ Å$^{-1}$, $b_2=\frac{2\pi}{a_2}=2$ Å$^{-1}$. First zone: $|k_1|\le0.5$, $|k_2|\le1$ Å$^{-1}$.', tip='The long real-space side gives the short reciprocal side.'),
 C('The zone has area $b_1b_2=2$ Å$^{-2}$. How many electrons per atom fit into one zone (one band)?', ['2', '1', '3', '4'], 0,
   r'Each band has $N$ $\mathbf k$-states, times 2 for spin: 2 per atom. Three electrons fill 1.5 zones of area: at least two bands are involved.', why='One $\\mathbf k$ per unit cell, and spin.'),
 T(r'Where does the Fermi circle ($k_F=0.98$) cut the zone? Check the edges at $k_1=\pm0.5$, $k_2=\pm1$ and the corners.',
   r'It crosses the long edges $k_1=\pm0.5$, stays inside $k_2=\pm1$, and the corners at $\sqrt{0.5^2+1^2}=1.12$ Å$^{-1}$ stay empty.'),
 T(r'Fold back: what remains in band 1, and where do the pieces beyond $|k_1|=0.5$ go?',
   r'Band 1: full except four corner regions. Band 2: the two segments beyond $k_1=\pm0.5$, shifted by $\mp b_1$, form two half-lenses attached to the opposite edges. Two partly filled bands: a metal.', tip=r'Shifting by a reciprocal lattice vector $\mathbf G$ does not change the state.'),
]}

G['ss-sheet-s7q2'] = {'intro': 'Sodium: compare the wave vectors and energies of phonons and electrons to see what a phonon can and cannot do.', 'steps': [
 C('Sodium is BCC. What is its reciprocal lattice?', ['FCC (cube edge $4\\pi/a$)', 'BCC', 'simple cubic', 'hexagonal'], 0,
   r'BCC and FCC are reciprocal to each other (sheet 2 Q1).', why='Recall the pair from sheet 2.'),
 T(r'(a) The largest phonon wave vector lies on the zone boundary. Take the point H on a cube axis and estimate $k_{\max}$ and $\hbar\omega_{\max}$ with $v=1000$ m/s.',
   r'H sits at half the reciprocal cube edge: $k=\frac{2\pi}{a}=1.49\times10^{10}$ m$^{-1}$. $\omega=vk=1.49\times10^{13}$ s$^{-1}$, $\hbar\omega\approx9.8$ meV.'),
 C(r'(b) Conduction electron density of Na (one per atom)?', [r'$\frac{2}{a^3}$', r'$\frac{1}{a^3}$', r'$\frac{4}{a^3}$', r'$\frac{8}{a^3}$'], 0,
   r'BCC has 2 atoms per conventional cube: $n=2.64\times10^{28}$ m$^{-3}$.', why='Corner atoms count 1/8, the body centre 1.'),
 T(r'Fermi wave vector and Fermi energy?', r'$k_F=(3\pi^2n)^{1/3}=9.2\times10^9$ m$^{-1}$, $E_F=\frac{\hbar^2k_F^2}{2m}\approx3.2$ eV.'),
 C(r'(c) The transition $\Gamma_1\to F_3$ needs a large change of $\mathbf k$ and an energy of a few eV. Can a phonon provide it?', ['no: enough $k$, but only ~10 meV of energy', 'yes, easily', 'no: too little $k$', 'yes, but only at high $T$'], 0,
   r'$k_{\rm phonon}\sim k_F$, but $\hbar\omega\sim10$ meV is more than 100 times too small.', why='Compare both numbers, $k$ and $E$.'),
 C('Then where does the energy come from?', ['a photon (with a phonon supplying the momentum)', 'a second phonon', 'the magnetic field', 'the lattice heat alone'], 0,
   r'A photon carries eV but almost no $k$; a phonon carries $k$ but little energy. Together: an indirect transition.'),
]}

G['ss-sheet-s7q3'] = {'intro': 'Tight binding with a second neighbour: same steps as the lecture chain (script 3.2.3), one extra term.', 'steps': [
 C(r'Do you expect $t^\prime<t$ or $t^\prime>t$?', [r'$t^\prime<t$', r'$t^\prime>t$', 'equal', 'cannot say'], 0,
   r'Hopping needs orbital overlap, and orbitals decay with distance: the next neighbour is twice as far.', why='Which orbitals overlap more?'),
 T(r'With $\Psi_n\propto e^{-|x-na|/d}$ and delta-well potentials, estimate $t^\prime/t$.',
   r'$t\propto e^{-a/d}$, $t^\prime\propto e^{-2a/d}$ (the potential sits on one atom, the other orbital is evaluated there), so $t^\prime/t\approx e^{-a/d}\ll1$ for $d\ll a$.', tip=r'The delta function picks the value of the neighbour\'s orbital at the atom.'),
 T(r'(b) Project $\hat H|\Psi\rangle=E|\Psi\rangle$ onto $\langle n|$. Which neighbours appear?',
   r'$E\phi_n=E_0\phi_n-t(\phi_{n+1}+\phi_{n-1})-t^\prime(\phi_{n+2}+\phi_{n-2})$.'),
 C(r'(c) Insert $\phi_n=e^{ikna}\phi_0$. What is $E(k)$?', [r'$E_0-2t\cos ka-2t^\prime\cos2ka$', r'$E_0-2t\cos ka-t^\prime\cos2ka$', r'$E_0-2(t+t^\prime)\cos ka$', r'$E_0-2t\cos ka+2t^\prime\cos ka$'], 0,
   r'$e^{ika}+e^{-ika}=2\cos ka$ and $e^{2ika}+e^{-2ika}=2\cos2ka$.', why=r'The second neighbours sit at $\pm2a$.'),
 T(r'(d) Compute $\frac{\partial^2E}{\partial k^2}$ and $m^*(k)$.',
   r'$\frac{\partial^2E}{\partial k^2}=2a^2t\cos ka+8a^2t^\prime\cos2ka$, so $m^*=\frac{\hbar^2}{2a^2(t\cos ka+4t^\prime\cos2ka)}$.'),
 C(r'At the band bottom $k=0$, compared with $t^\prime=0$, is the electron', ['lighter', 'heavier', 'equally heavy', 'massless'], 0,
   r'$m^*(0)=\frac{\hbar^2}{2a^2(t+4t^\prime)}$: a larger denominator, so lighter. At $k=\pi/a$: $m^*=-\frac{\hbar^2}{2a^2(t-4t^\prime)}$, negative for $t^\prime<t/4$.', why=r'At $k=0$ both cosines are 1.'),
]}

# ---------------- Sheet 8 ----------------
G['ss-sheet-s8q1'] = {'intro': 'Why reciprocal lattice vectors label lattice planes, and how that finds the densest planes of BCC.', 'steps': [
 T(r'(a) The plane $(hkl)$ nearest the origin cuts the axes at $\mathbf a/h$, $\mathbf b/k$, $\mathbf c/l$. Give two vectors lying in it.',
   r'$\mathbf v_1=\frac{\mathbf a}{h}-\frac{\mathbf b}{k}$, $\mathbf v_2=\frac{\mathbf a}{h}-\frac{\mathbf c}{l}$ (differences of intercept points).'),
 C(r'What is $\mathbf G\cdot\mathbf v_1$ with $\mathbf G=h\mathbf a^*+k\mathbf b^*+l\mathbf c^*$?', ['0', r'$2\pi$', r'$2\pi(h-k)$', r'$|\mathbf G|$'], 0,
   r'$\mathbf a^*\cdot\mathbf a=2\pi$, $\mathbf a^*\cdot\mathbf b=0$, …: $\mathbf G\cdot\mathbf v_1=2\pi-2\pi=0$, same for $\mathbf v_2$. So $\mathbf G\perp$ plane, for any lattice.', why='Use $\\mathbf a_i^*\\cdot\\mathbf a_j=2\\pi\\delta_{ij}$.'),
 T(r'(b) One plane passes through the origin, the next through $\mathbf a/h$. What is their distance?',
   r'Project onto the unit normal $\mathbf G/|\mathbf G|$: $d=\frac{\mathbf G\cdot\mathbf a/h}{|\mathbf G|}=\frac{2\pi}{|\mathbf G|}$ (with $h,k,l$ coprime: $\mathbf G_{\min}$).'),
 C(r'(c) With $\rho=d/V$ and fixed $V$, which planes are densest?', [r'those with the shortest $\mathbf G$', 'those with the longest $\\mathbf G$', 'all equally dense', 'the $(111)$ planes always'], 0,
   r'Largest $d=2\pi/|\mathbf G|$ ⇔ shortest $\mathbf G$.', why=r'$d$ is inversely proportional to $|\mathbf G|$.'),
 T(r'Find the shortest $\mathbf G$ from the given BCC $\mathbf a^*,\mathbf b^*,\mathbf c^*$. Then $d$ and $\rho$ with $V=a^3/2$.',
   r'Each has length $\frac{2\pi}{a}\sqrt2$ and no combination is shorter, so $d=\frac{a}{\sqrt2}$ and $\rho=\frac{a/\sqrt2}{a^3/2}=\frac{\sqrt2}{a^2}$. In conventional cube indices: the $\{110\}$ planes.', tip=r'Try e.g. $\mathbf a^*-\mathbf b^*$ and $\mathbf a^*+\mathbf b^*-\mathbf c^*$.'),
 T(r'(d) Sketch: which plane in the cube is a $(110)$ plane, and how many lattice points does it contain?',
   r'The diagonal plane through two opposite cube edges and the body centre: rectangle $a\times\sqrt2a$ with $4\cdot\frac14+1=2$ points, $\rho=\frac{2}{\sqrt2a^2}=\frac{\sqrt2}{a^2}$. ✓'),
]}

G['ss-sheet-s8q2'] = {'intro': 'From a pair potential to a measurable elastic constant: Lennard-Jones argon in an FCC lattice.', 'steps': [
 C('(a) Nearest-neighbour distance in FCC with cube edge $a$?', [r'$\frac{a}{\sqrt2}$', r'$a$', r'$\frac{\sqrt3}{2}a$', r'$\frac a2$'], 0,
   r'Corner to face centre: half a face diagonal, $r_0=\frac{a}{\sqrt2}=3.712$ Å.', why='The atoms touch along the face diagonal.'),
 T(r'(b) The crystal sits at the minimum of $\phi$. Find $\sigma$.',
   r'$\frac{d\phi}{dr}=0$: $12\sigma^{12}/r_0^{13}=6\sigma^6/r_0^7$, so $\sigma=r_0/2^{1/6}\approx3.307$ Å (nearest neighbours only, as in the official solution).'),
 C('(c) How many nearest neighbours does an FCC atom have?', ['12', '8', '6', '4'], 0, r'12: 4 in its own plane, 4 above, 4 below.', why='Count the face centres around a corner atom.'),
 C('Energy per atom from 12 bonds of energy $\\phi(r)$ each?', [r'$u=6\phi(r)=24U_0\left[(\frac\sigma r)^{12}-(\frac\sigma r)^6\right]$', r'$u=12\phi(r)$', r'$u=4\phi(r)$', r'$u=\phi(r)$'], 0,
   r'Each bond is shared by two atoms, so half of 12.', why='Summing 12 bonds over all atoms counts every bond twice.'),
 T(r'(d) Volume per atom $\Omega$ in terms of $r$? Then write $u(\Omega)$.',
   r'4 atoms per cube, $a=\sqrt2r$: $\Omega=\frac{r^3}{\sqrt2}$, so $r^6=2\Omega^2$: $u=24U_0\left[\frac{\sigma^{12}}{4\Omega^4}-\frac{\sigma^6}{2\Omega^2}\right]$.'),
 T(r'Take $\frac{\partial^2u}{\partial\Omega^2}$, evaluate at $\Omega_0$ (where $\sigma^6=\Omega_0^2$), and get $K$ numerically.',
   r'$\frac{\partial^2u}{\partial\Omega^2}=24U_0\left[\frac{5\sigma^{12}}{\Omega^6}-\frac{3\sigma^6}{\Omega^4}\right]\to\frac{48U_0}{\Omega_0^2}$, $K=\frac{48U_0}{\Omega_0}$. With $\Omega_0=a^3/4=3.62\times10^{-29}$ m$^3$, $U_0=2.25\times10^{-21}$ J: $K\approx3.0$ GPa.', tip=r'At equilibrium $r_0^6=2\sigma^6$ and $r_0^6=2\Omega_0^2$.'),
]}

G['ss-sheet-s8q3'] = {'intro': 'The photon gas: Debye counting without a cutoff.', 'steps': [
 C(r'Allowed $\mathbf k$ per unit volume of $k$-space, including the two polarisations?', [r'$\frac{2V}{(2\pi)^3}$', r'$\frac{V}{(2\pi)^3}$', r'$\frac{3V}{(2\pi)^3}$', r'$\frac{2(2\pi)^3}{V}$'], 0,
   r'$\frac{V}{(2\pi)^3}$ points, 2 transverse polarisations (no longitudinal light).', why='Phonons have 3 branches; light has only transverse ones.'),
 T(r'(a) Count the states with energy below $E$ and differentiate.',
   r'$N=\frac{2V}{(2\pi)^3}\frac43\pi k^3$ with $k=E/\hbar c$, so $\nu(E)=\frac{dN}{dE}=\frac{VE^2}{\pi^2\hbar^3c^3}$.'),
 C(r'(b) Total energy?', [r'$U=\int_0^\infty E\,\nu(E)\frac{1}{e^{E/k_BT}-1}dE$', r'$U=\int_0^{E_D}\nu(E)\,dE$', r'$U=\int_0^\infty\nu(E)\frac{1}{e^{E/k_BT}+1}dE$', r'$U=3Nk_BT$'], 0,
   r'Bose–Einstein occupation with chemical potential 0 (photon number not conserved), weighted with $E$. No upper cutoff: the box has no lattice.', why='Photons are bosons, and each state needs its energy as weight.'),
 T(r'Substitute $y=E/k_BT$. Which power of $T$ comes out?', r'$U=\frac{Vk_B^4T^4}{\pi^2\hbar^3c^3}\int_0^\infty\frac{y^3}{e^y-1}dy=\frac{\pi^2Vk_B^4T^4}{15\hbar^3c^3}$: Stefan–Boltzmann, $\propto T^4$.', tip=r'$\int_0^\infty\frac{y^3}{e^y-1}dy=\frac{\pi^4}{15}$.'),
 C(r'(c) $c_V=\partial U/\partial T$ behaves as', [r'$T^3$ at all temperatures', r'$T^3$ only at low $T$', 'constant at high $T$', r'$T$'], 0,
   r'$c_V=\frac{4\pi^2Vk_B^4T^3}{15\hbar^3c^3}$ at every $T$, because without a cutoff there is no high-temperature limit. Phonons follow $T^3$ only for $T\ll\Theta_D$.'),
]}

# ---------------- Sheet 9 ----------------
G['ss-sheet-s9q1'] = {'intro': 'Testing the classical Drude picture against copper\'s resistivity.', 'steps': [
 T(r'(a) Electron density of copper from mass density and molar mass (one electron per atom).', r'$n=\frac{\rho_mN_A}{M}=\frac{8960\cdot6.022\times10^{23}}{0.06355}=8.49\times10^{28}$ m$^{-3}$.', tip='Moles per m³, times Avogadro.'),
 C('Which Drude formula links resistivity and scattering time?', [r'$\sigma=\frac{ne^2\tau}{m}$', r'$\sigma=\frac{ne\tau}{m}$', r'$\sigma=\frac{m}{ne^2\tau}$', r'$\sigma=ne\mu\tau$'], 0,
   r'Script eq. 4.4. So $\tau=\frac{m}{ne^2\rho}$.', why='Check the units: $\\sigma$ in $(\\Omega\\,\\mathrm m)^{-1}$.'),
 T(r'Evaluate $\tau$.', r'$\tau=\frac{9.11\times10^{-31}}{8.49\times10^{28}(1.602\times10^{-19})^2\,1.68\times10^{-8}}=2.47\times10^{-14}$ s.'),
 T(r'(b) rms speed at 300 K and the mean free path $\lambda=v\tau$?', r'$v=\sqrt{3k_BT/m}=1.17\times10^5$ m/s, $\lambda\approx2.9$ nm.'),
 C(r'(c) Keep $\lambda$ fixed, so $\tau=\lambda/v$. Then $\rho\propto$', [r'$\sqrt T$', r'$T$', r'$1/\sqrt T$', r'$T^5$'], 0,
   r'$\rho=\frac{m}{ne^2\tau}=\frac{mv}{ne^2\lambda}\propto v\propto\sqrt T$.', why=r'$\rho\propto1/\tau\propto v$.'),
 C(r'(d) What is measured above the Debye temperature, and why?', [r'$\rho\propto T$: the number of phonons grows $\propto T$', r'$\rho\propto\sqrt T$ as Drude says', r'$\rho$ constant', r'$\rho\propto T^5$'], 0,
   r'Current is carried by electrons at $v_F$ (independent of $T$); what changes is the number of scatterers, $n_{ph}\approx k_BT/\hbar\omega\propto T$ (script eq. 4.26). At $T\ll T_D$: $\rho\propto T^5$ plus a residual part (eqs. 4.29, 4.32).', why='Which speed is really relevant, and what really scatters the electrons?'),
]}

G['ss-sheet-s9q2'] = {'intro': 'Hall effect with two kinds of carriers: why the sign of $R_H$ is set by $n\\mu^2$.', 'steps': [
 C(r'(a) Current density in terms of the drift velocities?', [r'$\mathbf J=-en_e\mathbf v_e+en_h\mathbf v_h$', r'$\mathbf J=en_e\mathbf v_e+en_h\mathbf v_h$', r'$\mathbf J=-e(n_e+n_h)\mathbf v$', r'$\mathbf J=e(n_h-n_e)\mathbf v_h$'], 0,
   r'Charge × density × velocity for each species.', why='Electrons carry $-e$.'),
 T(r'(b) Steady-state Drude equation with the Lorentz force for each species. Read off $\mu_e$, $\mu_h$.',
   r'$\frac{m_e\mathbf v_e}{\tau_e}=-e(\mathbf E+\mathbf v_e\times\mathbf B)$, $\frac{m_h\mathbf v_h}{\tau_h}=e(\mathbf E+\mathbf v_h\times\mathbf B)$: $\mu_e=\frac{e\tau_e}{m_e}$, $\mu_h=\frac{e\tau_h}{m_h}$ (both positive).', tip=r'Steady state: $\dot{\mathbf v}=0$ in script eq. 4.1.'),
 T(r'(c) $x$-components with $(\mathbf v\times\mathbf B)_x=v_yB_z$, neglecting $v_yB_z$ against $E_x$. Then $J_x$.',
   r'$v_{e,x}\approx-\mu_eE_x$, $v_{h,x}\approx\mu_hE_x$: $J_x=eE_x(n_e\mu_e+n_h\mu_h)$.'),
 C('Why do the two terms add rather than cancel?', ['opposite velocity and opposite charge: both currents point along $+x$', 'they do cancel', 'because $\\mu_e=\\mu_h$', 'because $n_e=n_h$'], 0,
   r'Two sign flips: the conductivities add.'),
 T(r'(d) $y$-components with $(\mathbf v\times\mathbf B)_y=-v_xB_z$, inserting the $v_x$ from (c). Then $J_y$.',
   r'$v_{e,y}=-\mu_eE_y-\mu_e^2E_xB_z$, $v_{h,y}=\mu_hE_y-\mu_h^2E_xB_z$: both drift to $-y$. $J_y=eE_y(n_e\mu_e+n_h\mu_h)+eB_zE_x(n_e\mu_e^2-n_h\mu_h^2)$.'),
 C(r'What must $J_y$ be?', ['0 (no current leaves through the side edges)', r'$J_x$', r'$-J_x$', 'anything'], 0,
   r'Open boundary in $y$: $J_y=0$, even though $v_{e,y},v_{h,y}\neq0$ (both flow to the same edge and recombine).'),
 T(r'(e) Solve $J_y=0$ for $E_y$ and replace $E_x$ by $J_x$.',
   r'$E_y=E_xB_z\frac{n_h\mu_h^2-n_e\mu_e^2}{n_e\mu_e+n_h\mu_h}$ and $E_x=\frac{J_x}{e(n_e\mu_e+n_h\mu_h)}$: $R_H=\frac{n_h\mu_h^2-n_e\mu_e^2}{e(n_h\mu_h+n_e\mu_e)^2}$.'),
 C(r'What decides the sign of $R_H$?', [r'which of $n_h\mu_h^2$ and $n_e\mu_e^2$ is larger', r'which of $n_h$, $n_e$ is larger', 'the direction of $\\mathbf B$', 'always negative in metals'], 0,
   r'$n\mu^2$: few fast carriers can beat many slow ones. Checks: $n_h=0$ gives $-\frac1{n_ee}$ (script eq. 4.9).'),
]}

# ---------------- Sheet 10 ----------------
G['ss-sheet-s10q1'] = {'intro': 'Electrons and holes near a band top: signs of mass, velocity and energy, then cyclotron motion.', 'steps': [
 C(r'Near the valence-band top $E(k)=E_V-\frac{\hbar^2k^2}{2|m^*|}$. Sign of the electron\'s effective mass $\frac1{m^*}=\frac1{\hbar^2}\frac{d^2E}{dk^2}$?', ['negative', 'positive', 'zero', 'infinite'], 0,
   r'The band curves downwards: $m^*<0$.', why='Look at the curvature at the top.'),
 C(r'Electron group velocity $v=\frac1\hbar\frac{dE}{dk}$ for $k>0$?', ['negative (opposite to $k$)', 'positive', 'zero', 'equal to $\\hbar k/|m^*|$'], 0,
   r'$v=-\frac{\hbar k}{|m^*|}$: $E$ decreases as $k$ grows.'),
 T(r'A hole with wave vector $k$ is the missing electron at $-k$ (script eq. 3.69), energy measured downwards. Write $\tilde\varepsilon(k)$ and its effective mass.',
   r'$\tilde\varepsilon(k)=E_V-E(-k)=\frac{\hbar^2k^2}{2|m^*|}$: inverted band, $m_h=|m^*|>0$, charge $+e$.'),
 C(r'Hole velocity for $k>0$?', ['positive, equal to the velocity of the missing electron at $-k$', 'negative', 'zero', 'opposite to that of the missing electron'], 0,
   r'$v_h=\frac{\hbar k}{m_h}>0$ and $v(-k)=+\frac{\hbar k}{|m^*|}$: the same.'),
 T(r'(c) Electron with $m_e^*>0$ in $B\hat{\mathbf z}$: write $m_e^*\dot{\mathbf v}=-e\,\mathbf v\times\mathbf B$ in components. What motion results?',
   r'$\dot v_x=-\omega_cv_y$, $\dot v_y=\omega_cv_x$: a circle with $\omega_c=\frac{eB}{m_e^*}$, counterclockwise seen from $+z$.'),
 C('Does the electron\'s energy change along the orbit?', ['no: the force is perpendicular to $\\mathbf v$', 'yes, it grows', 'yes, it falls', 'only for holes'], 0,
   r'No work is done, so $\mathbf k$ moves along a constant-energy line.'),
 C('(d) What decides the sense of rotation?', ['the sign of $q/m$', 'the sign of $q$ alone', 'the sign of $m$ alone', 'the size of $B$'], 0,
   r'$m\dot{\mathbf v}=q\,\mathbf v\times\mathbf B$. At a valence-band top both pictures give $q/m>0$ (electron $-e,\,m<0$; hole $+e,\,m>0$): clockwise. Electron and hole descriptions always agree; it is the band curvature that matters.'),
]}

G['ss-sheet-s10q2'] = {'intro': 'The Hall sign tells you the carrier sign, unless electrons and holes balance.', 'steps': [
 C(r'$J_x>0$, $\mathbf B=B\hat{\mathbf z}$. Holes drift along $+x$. Which way does $e\,\mathbf v\times\mathbf B$ push them?', [r'$-y$', r'$+y$', r'$+z$', 'nowhere'], 0,
   r'$\hat{\mathbf x}\times\hat{\mathbf z}=-\hat{\mathbf y}$.', why='Right-hand rule.'),
 C('Electrons drift along $-x$ with charge $-e$. Which edge do they reach?', ['the same $-y$ edge', 'the $+y$ edge', 'neither', 'both'], 0,
   r'Two sign changes cancel: same edge.'),
 C(r'So for holes only, $R_H=\frac{E_y}{J_xB_z}$ is', [r'$+\frac{1}{n_he}$', r'$-\frac{1}{n_he}$', '0', r'$-\frac{1}{n_ee}$'], 0,
   r'Positive charge piles up at $-y$, $E_y>0$: $R_H>0$. For electrons $R_H=-\frac1{n_ee}$ (script eq. 4.9).'),
 C(r'(b) $n_h=n_e$ and $\mu_h=\mu_e$: what is $R_H$?', ['0', r'$\frac{1}{ne}$', r'$-\frac{1}{ne}$', 'infinite'], 0,
   r'Numerator $n_h\mu_h^2-n_e\mu_e^2=0$: equal and opposite charge reaches the same edge, no field builds up. Instead the sample shows magnetoresistance.', why='Use the formula from sheet 9 Q2.'),
]}

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../game/content/solid-state/guides.json')
json.dump(G, open(out, 'w'), ensure_ascii=False, indent=1)
print(len(G), 'guides,', sum(len(g['steps']) for g in G.values()), 'questions ->', os.path.normpath(out))
