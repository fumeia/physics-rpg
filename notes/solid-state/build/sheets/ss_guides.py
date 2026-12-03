"""Guide me (Socratic) paths for the solid-state sheet questions -> game/content/solid-state/guides.json.
Each path: small questions one at a time (choices are checked; questions without choices are answered on paper, then revealed).
Notation follows the 2026 script (Degen). Run: python3 ss_guides.py"""
import json, os
G = {}
def C(q, choices, correct, a, why=None, tip=None): return {k: v for k, v in dict(q=q, choices=choices, correct=correct, a=a, why=why, tip=tip).items() if v is not None}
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

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../game/content/solid-state/guides.json')
json.dump(G, open(out, 'w'), ensure_ascii=False, indent=1)
print(len(G), 'guides,', sum(len(g['steps']) for g in G.values()), 'questions ->', os.path.normpath(out))
