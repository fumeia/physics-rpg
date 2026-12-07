# Graded hints per step for the QM exercise sheets: HINTS[(sheet, q)] = [[nudge, method, key step], ...], one list per step, in step order.
# Hints point to the starting point and the tool; they never repeat the "Explain this step" text and never give the final answer.
# Keys use the game numbering (q in qm-sheet-s<sheet>q<q>); sources: script QM25 and the official solutions of the sheet.
HINTS = {}

# Sheet 7 (HS25 numbering + HS26 Q1 as q=4). Official solution: materials/quantum-mechanics/exercises/.../sheet_7_solutions.pdf
HINTS[(7, 1)] = [
    [r"The two directions do not talk to each other: $H=H_x+H_y$. What do you already know about one 1D oscillator in dimensionless units?",
     r"Copy the 1D ladder operators (script 6.1) with $m\omega/\hbar=1$: $a=\frac1{\sqrt2}(x+\partial_x)$; do the same with $y$ for $b$. Operators of different coordinates commute.",
     r"Compute $a^\dagger a$ explicitly, using $[\partial_x,x]=1$ for the cross terms; solve it for $-\partial_x^2+x^2$ and insert into $H$."],
    [r"Two independent oscillators: the eigenstates are products of 1D eigenstates. Which state is annihilated by both $a$ and $b$?",
     r"Build states by applying $a^\dagger$ and $b^\dagger$ to $|0,0\rangle$ (normalised like in 1D). For the vacuum write $a\psi_0=0$, $b\psi_0=0$ as differential equations.",
     r"$(x+\partial_x)\psi_0=0$ is first order and separable in $x$: $\psi_0'=-x\psi_0$. Same for $y$; then normalise over the plane."],
    [r"Write $H$ as a row vector times a column vector of operators. What does a transformation $R$ do to that product?",
     r"$H-\hbar\omega=\hbar\omega\,(a^\dagger\ b^\dagger)\binom ab$. Under the map the column gets $R$, the row gets $R^T$ (R is real).",
     r"Check $R^TR=I$. For $x,y$ use $x=(a+a^\dagger)/\sqrt2$, $y=(b+b^\dagger)/\sqrt2$: both pieces transform with the same $R$."],
    [r"Expand $a(\varphi)$, $b(\varphi)$ to first order in $\varphi$: which operator multiplies $\varphi$?",
     r"From $R(\varphi)$: $\frac{d}{d\varphi}a(\varphi)|_0=-b$, $\frac{d}{d\varphi}b(\varphi)|_0=a$. Make an ansatz for $J$ that is bilinear: a combination of $a^\dagger b$ and $b^\dagger a$.",
     r"Use $[a^\dagger,a]=-1$: $[a^\dagger b,a]=-b$. Fix the coefficient of $b^\dagger a$ the same way from $[J,b]=a$."],
    [r"$H$ counts quanta. Does $a^\dagger b$ change the total number of quanta?",
     r"$[H,a^\dagger]=\hbar\omega a^\dagger$, $[H,b]=-\hbar\omega b$ (script 6.1); use the product rule $[H,AB]=[H,A]B+A[H,B]$.",
     r"Act with $J$ on $|0,0\rangle,|1,0\rangle,|0,1\rangle$ (only these have $E\le2\hbar\omega$), write the 3×3 matrix and diagonalise the 2×2 block."],
]

HINTS[(7, 2)] = [
    [r"You only know $a$ through its action on $|n\rangle$. Write the unknown $|\alpha\rangle$ in that basis.",
     r"Ansatz $|\alpha\rangle=\sum_nc_n|n\rangle$, apply $a|n\rangle=\sqrt n|n-1\rangle$ (script 6.1), shift the summation index and compare coefficients of each $|n\rangle$.",
     r"You get a recursion $c_{n+1}=\dots c_n$. Iterate it down to $c_0$, then recognise $(a^\dagger)^n|0\rangle/n!$ and the exponential series; $c_0$ from $\langle\alpha|\alpha\rangle=1$."],
    [r"No new rule is needed: it is the Schrödinger equation $i\hbar\partial_t|\psi\rangle=H|\psi\rangle$ with a time-independent $H$. How does an energy eigenstate evolve? (script 2.5)",
     r"An eigenstate $|n\rangle$ only picks up the phase $e^{-iE_nt/\hbar}$; the equation is linear, so each term of the expansion from (i) evolves with its own phase. Use $E_n=\hbar\omega(n+\frac12)$.",
     r"Split $e^{-i\omega(n+\frac12)t}=e^{-i\omega t/2}\,(e^{-i\omega t})^n$: pull the first factor out of the sum, merge the second with $\alpha^n$, then compare with the result of (i)."],
    [r"Write $x$ and $p$ in terms of $a$ and $a^\dagger$. What do $a$ and $a^\dagger$ give inside $\langle\alpha|\cdot|\alpha\rangle$?",
     r"$a$ acts to the right and gives $\alpha(t)$; $a^\dagger$ acts to the left (take the adjoint of the eigenvalue equation) and gives $\bar\alpha(t)$.",
     r"So $\langle x\rangle\propto\mathrm{Re}\,\alpha(t)$, $\langle p\rangle\propto\mathrm{Im}\,\alpha(t)$; insert $\alpha(t)$ from (ii) with $\alpha=|\alpha|e^{i\phi_0}$."],
    [r"You need $\langle x^2\rangle$; $\langle x\rangle$ you have from (iii). Which ordering of $a,a^\dagger$ can you evaluate directly in a coherent state?",
     r"Expand $(a+a^\dagger)^2$. Terms with $a^\dagger$ to the left of $a$ are easy; rewrite $aa^\dagger$ with $[a,a^\dagger]=1$.",
     r"Subtract $\langle x\rangle^2$: almost everything cancels. Do the same for $p$ and multiply."],
    [r"Insert the expansion from (i) for both the ket and the bra: what double sum do you get?",
     r"Polar coordinates $\alpha=re^{i\theta}$; the measure $\frac{d\alpha^*d\alpha}{2\pi i}$ becomes $\frac{r\,dr\,d\theta}{\pi}$. Where does $\theta$ appear?",
     r"The $\theta$ integral of $e^{i(n-m)\theta}$ kills $n\ne m$; for the radial integral substitute $u=r^2$ and recognise $\Gamma(n+1)=n!$."],
    [r"Go to position space: the eigenvalue equation $a\psi=\alpha\psi$ becomes a differential equation. Of which order?",
     r"With $p=-i\hbar\,d/dx$, $a$ is $\sqrt{\frac{m\omega}{2\hbar}}x+\sqrt{\frac\hbar{2m\omega}}\frac d{dx}$: a first-order linear ODE, $\psi'=f(x)\psi$.",
     r"Integrate: $\psi=A\exp\int f\,dx$; the exponent is quadratic in $x$, so complete the square to read off the centre."],
]

HINTS[(7, 3)] = [
    [r"Multiply out $k$ geometric series $\sum_{n_j}s^{n_j}$. Which terms give $s^n$?",
     r"Each term of the product is $s^{n_1+\dots+n_k}$; group the terms by the value of the exponent.",
     r"The coefficient of $s^n$ is the number of tuples $(n_1,\dots,n_k)$ with sum $n$: compare with the definition of $D_n^k$."],
    [r"Each factor of the product in (i) is a geometric series. What is it summed?",
     r"$\sum_ns^n=\frac1{1-s}$ for $|s|<1$, so $F^k=(1-s)^{-k}$. Now expand $(1-s)^{-k}$ again in powers of $s$.",
     r"Either the binomial series $(1-s)^{-k}=\sum_n\binom{-k}{n}(-s)^n$, or differentiate $\frac1{1-s}$ $(k-1)$ times and divide by $(k-1)!$."],
    [r"For the isotropic oscillator in $k$ dimensions, which number fixes the energy?",
     r"$E=\hbar\omega(N+\frac k2)$ with $N=n_1+\dots+n_k$: the degeneracy of level $N$ is the number of ways to write $N$ as such a sum.",
     r"Insert $k=2$ and $k=3$ into $D_N^k=\binom{N+k-1}{N}$ and simplify."],
]

HINTS[(7, 4)] = [
    [r"Look at $H$ in the Landau gauge: which coordinate does not appear? What does that mean for the corresponding momentum?",
     r"$y$ is absent, so $[p_y,H]=0$: make the ansatz $\psi=\chi(x)e^{ik_yy}$ and replace $p_y\to\hbar k_y$.",
     r"Factor $\left(\hbar k_y+\frac{eB}cx\right)^2=\left(\frac{eB}c\right)^2(x+\dots)^2$ and write $\frac{eB}c=m\omega_c$, $\hbar=m\omega_c\ell^2$."],
    [r"The $x$ equation you got is a familiar problem, only shifted. Which one?",
     r"$-\frac{\hbar^2}{2m}\chi''+\frac m2\omega_c^2(x-x_0)^2\chi=E\chi$: a 1D oscillator with frequency $\omega_c$ centred at $x_0$; read off $x_0$.",
     r"Take the oscillator spectrum and eigenfunctions $\chi_n$, shifted by $x_0$. Does $E$ depend on $k_y$? What does that mean for the degeneracy?"],
    [r"What potential energy does a charge $-e$ have in $\phi=-\mathcal Ex$? Does $y$ appear in $H$ now?",
     r"The extra term is linear in $x$: add it to the oscillator potential and complete the square, as you would for $\frac12kx^2+Fx$.",
     r"The square gives a new centre; the leftover constant depends on $k_y$. Read off $E_{n,k_y}$: what happens to the spacing and to the degeneracy?"],
]

# Sheet 1 (official solution: Solutions_1; script ch. 1.2, 1.4, 1.5, 2.1)
HINTS[(1, 1)] = [
    [r"How far does the electron move compared with the wavelength of the light? What does that let you do with $\cos(kx-\omega t)$?",
     r"Set $x\approx0$ in the cosine: Newton's equation becomes $\ddot{\vec x}=-\frac{eE_0}m\vec\varepsilon\cos\omega t$, a driven equation with a known right side.",
     r"Integrate twice with $\vec x(0)=\dot{\vec x}(0)=0$; then ask at which frequency an oscillating charge radiates."],
    [r"Which two quantities are conserved in an elastic collision, and which particle do you not care about afterwards?",
     r"Write the four-momenta (photon $E=cp$, electron $E=\sqrt{m^2c^4+p^2c^2}$). Momentum: $\vec p=\vec p_1-\vec p_2$, square it with the law of cosines.",
     r"Isolate the square root in the energy equation and square it; subtract the momentum equation so $p^2$ drops out, divide by $p_1p_2$, use $\lambda=h/p$."],
    [r"How big can the shift $\lambda_2-\lambda_1$ get at most? Compare that number with typical wavelengths.",
     r"The maximum is at $\theta=\pi$: $2h/mc$. Compute $\lambda_C=h/mc$ numerically and compare with visible light and X-rays.",
     r"Thomson is the limit where the relative change $\Delta\lambda/\lambda\to0$, i.e. $\lambda\gg\lambda_C$."],
]
HINTS[(1, 2)] = [
    [r"Insert de Broglie's $\lambda=h/p$ with $p=mv_n$. What combination appears in the denominator?",
     r"$\lambda/r_n=h/(mv_nr_n)$; Bohr's rule gives $mv_nr_n$ directly.",
     r"Use $h=2\pi\hbar$ and interpret $2\pi r_n=n\lambda$."],
    [r"Solve Bohr's rule for $v_n$ and insert $r_n$. Which $n$ is fastest?",
     r"$v_n=n\hbar/(mr_n)=e^2/(n\hbar)$. Write $e^2/\hbar$ in terms of $c$ (Gaussian units).",
     r"$e^2/(\hbar c)=\alpha\approx1/137$, so $v_1=\alpha c$."],
    [r"Which transition gives the shortest wavelength? Find its photon energy first.",
     r"$E_n=-13.6\ \mathrm{eV}/n^2$; the largest jump is $\infty\to1$, $13.6$ eV. Then $\lambda=hc/\Delta E$ (with $hc\approx1240$ eV nm).",
     r"Compare the result with $a_0=0.053$ nm: what does the ratio mean for the field across the atom?"],
]
HINTS[(1, 3)] = [
    [r"$\Psi_u$ is a product of $\Psi(x-ut,t)$ and a phase. Where does $t$ appear?",
     r"Chain rule: $t$ appears in the first argument $x-ut$ (gives $-u\partial_x\Psi$), in the second argument, and in the phase. Multiply by $i\hbar$.",
     r"Replace $i\hbar\partial_t\Psi$ with $-\frac{\hbar^2}{2m}\partial_x^2\Psi$, because $\Psi$ itself solves the free equation (at the shifted argument)."],
    [r"Now compute $\partial_x^2\Psi_u$ with the product rule. How many terms do you expect?",
     r"Each $\partial_x$ on the phase brings down $\frac{imu}\hbar$: you get $\partial_x^2\Psi$, a cross term $2\frac{imu}\hbar\partial_x\Psi$ and $\left(\frac{imu}\hbar\right)^2\Psi$.",
     r"Multiply by $-\frac{\hbar^2}{2m}$ and compare term by term with the time side of the previous step."],
]

# Sheet 2 (official solution: Solutions_2; script 2.1–2.4)
HINTS[(2, 1)] = [
    [r"Write $\frac{d}{dt}\langle x\rangle=\int x\,\partial_t|\Psi|^2dx$. What does the Schrödinger equation say about $\partial_t|\Psi|^2$? (script 2.2)",
     r"The continuity equation: $\partial_t|\Psi|^2=-\partial_xj$ with $j=\frac\hbar{2mi}(\Psi^*\partial_x\Psi-\Psi\partial_x\Psi^*)$.",
     r"Integrate $-\int x\,\partial_xj\,dx$ by parts (boundary terms vanish) and recognise $\int j\,dx=\langle p\rangle/m$."],
    [r"Differentiate $\langle p\rangle$ in time. Replace every $\partial_t\Psi$ using the Schrödinger equation.",
     r"$\partial_t\Psi=\frac1{i\hbar}H\Psi$, $\partial_t\Psi^*=-\frac1{i\hbar}(H\Psi)^*$. Treat the kinetic part and the potential part of $H$ separately.",
     r"The kinetic terms combine into a total derivative (integrate to 0). The potential terms give $\int V\,\partial_x|\Psi|^2$; integrate by parts once more."],
    [r"Combine the two results. What is $m\frac{d^2}{dt^2}\langle x\rangle$?",
     r"It is $-\langle V'(x)\rangle$, the average force. Compare with $-V'(\langle x\rangle)$: when are they equal?",
     r"Expand $V'$ around $\langle x\rangle$: they agree when $V''' =0$, i.e. at most quadratic potentials."],
]
HINTS[(2, 2)] = [
    [r"Write $\langle H\rangle=\int\Psi^*H\Psi\,dx$ and take the complex conjugate. Which part can differ?",
     r"$V$ is real, so the potential part is the same. Only the kinetic part changes: $\int\Psi^*\Psi''$ becomes $\int\Psi^{*\prime\prime}\Psi$.",
     r"So you must show $\int\Psi^*\Psi''dx=\int\Psi^{*\prime\prime}\Psi\,dx$."],
    [r"How do you move a derivative from one function to the other inside an integral?",
     r"Integrate by parts once in each integral; for normalisable $\Psi$ the boundary terms vanish.",
     r"Both become $-\int\Psi^{*\prime}\Psi'dx$: the difference is zero."],
]
HINTS[(2, 3)] = [
    [r"Check one plane wave first. What do $\partial_x^2$ and $i\hbar\partial_t$ bring down? (Careful: $k$ is a momentum here, $e^{ikx/\hbar}$.)",
     r"$-\frac{\hbar^2}{2m}\partial_x^2e^{ikx/\hbar}=\frac{k^2}{2m}e^{ikx/\hbar}$ and $i\hbar\partial_te^{-iE_kt/\hbar}=E_ke^{-iE_kt/\hbar}$.",
     r"$E_k$ depends on $k^2$, so both waves share one time factor; the equation is linear, so the sum solves it."],
    [r"Write the current $j=\frac{\hbar}{2mi}(\Psi^*\partial_x\Psi-\Psi\partial_x\Psi^*)$ and compute $\partial_x\Psi$. (The time factor drops out of $j$.)",
     r"$\partial_x$ multiplies the $A$ wave by $\frac{ik}\hbar$ and the $B$ wave by $-\frac{ik}\hbar$. Multiply out and sort into $|A|^2$, $|B|^2$ and mixed terms.",
     r"The mixed terms $AB^*e^{2ikx/\hbar}$ and its conjugate appear with opposite signs in the two products and cancel."],
]
HINTS[(2, 4)] = [
    [r"Same current formula as Q3, but now both waves move right: $k_1,k_2>0$. Compute $\Psi'$ first.",
     r"$\Psi'=\frac i\hbar(k_1Ae^{ik_1x/\hbar}+k_2Be^{ik_2x/\hbar})$. In $\Psi^*\Psi'-\Psi\Psi^{*\prime}=2i\,\mathrm{Im}(\Psi^*\Psi')$, so $j=\frac\hbar m\mathrm{Im}(\Psi^*\Psi')$.",
     r"Multiply out $\Psi^*\Psi'$: diagonal terms $\frac i\hbar k_1|A|^2$, $\frac i\hbar k_2|B|^2$; the two cross terms together give $(k_1+k_2)\,\mathrm{Re}(AB^*e^{i(k_1-k_2)x/\hbar})$."],
    [r"Set $x=0$. The result is quadratic in $(A,B)$: can you write it as a $2\times2$ matrix sandwiched between $(A^*,B^*)$ and $(A,B)^T$?",
     r"Diagonal entries come from $|A|^2,|B|^2$; the off-diagonal entries from $\mathrm{Re}(AB^*)=\frac12(AB^*+A^*B)$.",
     r"Matrix $\frac1{2m}\begin{pmatrix}2k_1&k_1+k_2\\k_1+k_2&2k_2\end{pmatrix}$: real symmetric, so a hermitian form."],
    [r"A quadratic form can be negative only if the matrix has a negative eigenvalue. How do you check that quickly for $2\times2$?",
     r"The determinant is the product of the eigenvalues. Compute it: $4k_1k_2-(k_1+k_2)^2$.",
     r"It is $-(k_1-k_2)^2<0$: eigenvalues of opposite sign. Try a simple pair like $A=2$, $B=-1$ with $k_2>2k_1$."],
]

# Sheet 3 (official solution: Solutions_3; script 2.5–2.7, 3.1, 5.3)
HINTS[(3, 1)] = [
    [r"Normalised means $\int|\Psi|^2dx=1$. Which standard integral do you need?",
     r"$\int_{-\infty}^\infty e^{-\lambda x^2}dx=\sqrt{\pi/\lambda}$ (note $|\Psi|^2$ has $e^{-\lambda x^2}$, not $e^{-\lambda x^2/2}$).",
     r"$|A|^2\sqrt{\pi/\lambda}=1$; the phase of $A$ is free."],
    [r"Use the time-independent Schrödinger equation backwards: you know $\Psi$, you want $V$ and $E$ (script 2.5).",
     r"Compute $\Psi''$, insert into $-\frac{\hbar^2}{2m}\Psi''+V\Psi=E\Psi$ and divide by $\Psi$.",
     r"Match the $x^2$ part to $V$ and the constant to $E$ (using $V(0)=0$). Compare with $\frac12m\omega^2x^2$."],
    [r"Which expectation values vanish by symmetry? Then you only need $\langle x^2\rangle$ and $\langle p^2\rangle$.",
     r"$\langle x\rangle=0$ (odd integrand), $\langle p\rangle=0$ (real $\Psi$). For $\langle x^2\rangle$: $\int x^2e^{-\lambda x^2}dx=-\frac d{d\lambda}\int e^{-\lambda x^2}dx$.",
     r"$\langle p^2\rangle=\hbar^2\int|\Psi'|^2dx$ (by parts); $\Psi'=-\lambda x\Psi$ reduces it to $\langle x^2\rangle$."],
    [r"How do $\Delta x$, $\Delta p$ and $E$ depend on $\lambda$?",
     r"$\Delta x\propto\lambda^{-1/2}$, $\Delta p\propto\lambda^{1/2}$, $E\propto\lambda$. What happens for $\lambda\to\infty$?",
     r"Localising means a steeper trap: $\Delta x\to0$ needs $\lambda\to\infty$, so $\Delta p$ and $E$ diverge."],
]
HINTS[(3, 2)] = [
    [r"Measurement rule (script 2.7): the probability of $E_n$ is $|c_n|^2$. How do you get $c_n$?",
     r"$c_n=\int_0^a\psi_n^*(x)\Psi(x,0)dx$ with $\psi_n=\sqrt{2/a}\sin\frac{n\pi x}a$ and $\Psi=1/\sqrt a$.",
     r"$\int_0^a\sin\frac{n\pi x}adx=\frac a{n\pi}(1-\cos n\pi)$ and $\cos n\pi=(-1)^n$."],
    [r"What do all probabilities add up to?",
     r"$\sum_np_n=1$ with only odd $n$ contributing gives the odd sum directly.",
     r"Split $\zeta(2)=\sum_n\frac1{n^2}$ into even $n=2m$ (gives $\frac14\zeta(2)$) and odd $n$; solve for $\zeta(2)$."],
]
HINTS[(3, 3)] = [
    [r"Write $|\psi_n|^2$ in a form that is easy to integrate against $x$.",
     r"$\sin^2u=\frac12(1-\cos2u)$: $|\psi_n|^2=\frac1a\left(1-\cos\frac{2n\pi x}a\right)$.",
     r"The constant gives $a/2$; the cosine term against $x$ vanishes (by parts or symmetry about $a/2$)."],
    [r"$(\Delta x)^2=\langle x^2\rangle-\langle x\rangle^2$. Again split $|\psi_n|^2$ into constant and cosine.",
     r"Constant part: $\frac1a\int_0^ax^2dx=\frac{a^2}3$. Cosine part: integrate $x^2\cos\frac{2n\pi x}a$ by parts twice.",
     r"Only the boundary term of the second integration survives: $-\frac{a^2}{2\pi^2n^2}$."],
    [r"Classically, where is a ball bouncing between two walls most likely found?",
     r"Constant speed means equal time everywhere: a uniform distribution on $[0,a]$. Compute its mean and variance.",
     r"Uniform: mean $a/2$, variance $a^2/12$. Which term of the quantum result disappears for $n\to\infty$?"],
]
HINTS[(3, 4)] = [
    [r"In a sudden change, what has no time to change: the wave function or the Hamiltonian?",
     r"Expand the old ground state in the eigenfunctions $\frac1{\sqrt a}\sin\frac{n\pi x}{2a}$ of the new box; integrate only over $[0,a]$.",
     r"$\sin A\sin B=\frac12[\cos(A-B)-\cos(A+B)]$. Treat $n=2$ separately (the two sines coincide there)."],
    [r"Each new eigenstate evolves with its own phase. Which new level has the old energy?",
     r"New energies $E_n=\frac{n^2\pi^2\hbar^2}{8ma^2}$; compare with the old ground energy $\frac{\pi^2\hbar^2}{2ma^2}$.",
     r"$n=2$ matches; its probability is $|c_2|^2$."],
    [r"Classically: does the particle notice when the far wall jumps away?",
     r"Nothing touches the particle, so its kinetic energy is unchanged. Quantum: is $\langle H\rangle$ changed?",
     r"$\langle H\rangle$ of the unchanged state is the same (inside $[0,a]$ the new $H$ acts the same way), but single measurements spread over levels."],
]

# Sheet 4 (official solution: Solutions_4; script 3.1–3.5, 2.2)
HINTS[(4, 1)] = [
    [r"At $x=0$ the potential is infinite. Which of $\psi$, $\psi'$ can still be continuous there?",
     r"Integrate the Schrödinger equation over $[-\epsilon,\epsilon]$ and let $\epsilon\to0$: which integrals survive?",
     r"$\int\psi''=\psi'(0^+)-\psi'(0^-)$, $\int E\psi\to0$, $\int V\delta(x)\psi=V\psi(0)$. $\psi$ itself stays continuous."],
    [r"You have two unknowns, $R$ and $T$. Which two conditions do you have?",
     r"Continuity: $1+R=T$. Jump: compute $\psi'(0^\pm)$ from the plane waves on each side and insert.",
     r"Substitute $T=1+R$ into the jump condition, solve the linear equation for $R$."],
    [r"Compute $|R|^2$ and $|T|^2$ from your formulas. What should their sum be, and why?",
     r"Both have the denominator $|\hbar k+imV|^2=\hbar^2k^2+m^2V^2$.",
     r"Add the numerators. Then look at $k\to\infty$ and at $V\to-V$."],
]
HINTS[(4, 2)] = [
    [r"The ground state has no node. Is it even or odd? Which functions inside and outside?",
     r"Inside $\cos kx$ with $k=\sqrt{2m(E+V_0)}/\hbar$, outside $e^{-\kappa|x|}$ with $\kappa=\sqrt{-2mE}/\hbar$.",
     r"Match $\psi$ and $\psi'$ at $x=a$; by symmetry $x=-a$ gives the same."],
    [r"Divide the two matching equations. How do $k$ and $a$ scale when $V_0\to\infty$ with $V_0a$ fixed?",
     r"$\kappa=k\tan ka$. $k\sim\sqrt{V_0}$ and $a\sim1/V_0$, so $ka\to0$: expand $\tan ka\approx ka$.",
     r"$\kappa\approx k^2a\approx\frac{2mV_0a}{\hbar^2}$ (with $E\ll V_0$); then $E=-\hbar^2\kappa^2/2m$."],
    [r"What is the area $\int V\,dx$ of the well, and what object has a fixed area but zero width?",
     r"The well tends to $-2V_0a\,\delta(x)$. Use the jump condition of Q1 with that strength.",
     r"With $\psi=e^{-\kappa|x|}$, $\psi'$ jumps by $-2\kappa$: solve for $\kappa$."],
]
HINTS[(4, 3)] = [
    [r"For a stationary state, does $|\psi|^2$ depend on time? What does the continuity equation then say? (script 2.2)",
     r"$\partial_t|\psi|^2=0$ gives $\partial_xj=0$: $j$ is the same everywhere. Evaluate it far left and far right.",
     r"Use the result of sheet 2 Q3: left $j\propto1-|A|^2$, right $j\propto|B|^2$; set equal."],
    [r"Write $\langle T\rangle=-\frac{\hbar^2}{2m}\int\psi^*\psi''dx$. How can you make it manifestly non-negative?",
     r"Integrate by parts once: $\langle T\rangle=\frac{\hbar^2}{2m}\int|\psi'|^2dx$. When could it be zero?",
     r"Zero only for constant $\psi$, not normalisable. Combine with $\langle V\rangle\ge V_{\min}$ for the ground state."],
]
HINTS[(4, 4)] = [
    [r"For a spherically symmetric $\psi(r)$, how does the Laplacian look? Try $\chi=r\psi$.",
     r"$\nabla^2\psi=\frac1r\frac{d^2}{dr^2}(r\psi)$: the equation for $\chi$ is the 1D Schrödinger equation on $r>0$.",
     r"$\psi$ finite at $r=0$ forces $\chi(0)=0$: like a 1D well with a wall at the centre, only odd solutions."],
    [r"Which solutions inside ($\chi(0)=0$) and outside (decaying)?",
     r"$\sin kr$ inside, $e^{-\kappa r}$ outside. Match the logarithmic derivative $\chi'/\chi$ at $r=a$.",
     r"Go dimensionless: $\xi=ka$, $\eta=\kappa a$. Then $k^2+\kappa^2$ is fixed by $V$: a circle."],
    [r"Draw $\eta=-\xi\cot\xi$ and the circle in the first quadrant. Where does the curve start being positive?",
     r"$-\xi\cot\xi<0$ for $\xi<\pi/2$: no intersection with $\eta>0$ there. What radius does the circle need?",
     r"Radius $>\pi/2$: $\frac{2ma^2V}{\hbar^2}>\frac{\pi^2}4$. Compare with 1D, where the even state always exists."],
]

# Sheet 5 (official solution: Solutions_5; script 3.3, 3.5, 4.1–4.5)
HINTS[(5, 1)] = [
    [r"In each region the solution is $Ae^{ikx}+Be^{-ikx}$: two numbers. What links the left pair to the right pair at the step?",
     r"Continuity of $\psi$ and $\psi'$ at $x=0$: $A_L+B_L=A_R+B_R$ and $k(A_L-B_L)=q(A_R-B_R)$.",
     r"Add and subtract the two equations to isolate $A_L$ and $B_L$; read off $M$ with $\eta=q/k$."],
    [r"What happens to $e^{\pm ikx}$ if you move the reference point by $\ell$?",
     r"Each wave picks up $e^{\pm ik\ell}$: a diagonal matrix $N$. A general potential = steps and flat regions alternating.",
     r"Multiply the matrices in order from right to left (from the right region to the left one)."],
    [r"The well is step in, propagate, step out. How are the two step matrices related?",
     r"Stepping out is the inverse of stepping in: $M_{\rm full}=M^{-1}NM$. When is $N$ the identity?",
     r"$N=I$ when $q\ell=2\pi n$: then $M_{\rm full}=I$, i.e. $A_R=1$, $B_L=0$."],
    [r"Below a barrier the inside wave number becomes imaginary. What do $e^{\pm iqx}$ turn into?",
     r"Set $q=i\kappa$: cos and sin become cosh and sinh. Use $\alpha=k/\kappa$.",
     r"Compute $|A_R|^2$, use $\cosh^2-\sinh^2=1$, and express $\alpha$ through $E$ and $V$."],
]
HINTS[(5, 2)] = [
    [r"Write the probability of finding $|\Phi\rangle$ in $|\Psi\rangle$ for non-normalised vectors. What happens if you replace $|\Psi\rangle\to\mu|\Psi\rangle$?",
     r"$P=\frac{|\langle\Phi|\Psi\rangle|^2}{\langle\Phi|\Phi\rangle\langle\Psi|\Psi\rangle}$: both numerator and denominator get $|\mu|^2$.",
     r"So $\mu|\Psi\rangle$ and $|\Psi\rangle$ give identical predictions: a state is a ray."],
    [r"Take $a|1\rangle+b|2\rangle$. Which multiple of it has coefficient 1 in front of $|1\rangle$?",
     r"Divide by $a$ (if $a\neq0$): $|1\rangle+\frac ba|2\rangle$. Is $z=b/a$ unique for a given ray?",
     r"The case $a=0$ is the one missed; it is $|2\rangle$. Compare $\frac1z(|1\rangle+z|2\rangle)$ as $|z|\to\infty$."],
    [r"The states are labelled by $z\in\mathbb C$ plus one extra point. What shape is a plane plus a point at infinity?",
     r"Stereographic projection maps a sphere minus its north pole onto the plane; the north pole is $\infty$.",
     r"So the state space is $S^2$: the Bloch sphere of a two-level system."],
]
HINTS[(5, 3)] = [
    [r"Use the definition $\langle f|Ag\rangle=\langle A^\dagger f|g\rangle$ and move the operators across one at a time.",
     r"$\langle f|iABg\rangle=i\langle A^\dagger f|Bg\rangle=i\langle B^\dagger A^\dagger f|g\rangle$; pulling $i$ into the bra makes it $-i$.",
     r"For $i[A,B]$ use $A^\dagger=A$, $B^\dagger=B$ and compare."],
    [r"How does $x$ commute past $p^n$?",
     r"Induction: $p^nx=xp^n-ni\hbar p^{n-1}$. Insert into the series $e^{iap/\hbar}=\sum\frac1{n!}\left(\frac{iap}\hbar\right)^n$.",
     r"The extra terms rebuild $a\,e^{iap/\hbar}$: $e^{iap/\hbar}x=(x+a)e^{iap/\hbar}$; multiply by $e^{-iap/\hbar}$ on the right."],
    [r"If $UxU^{-1}=x+a$, what is $Ux^2U^{-1}$? (Insert $U^{-1}U$ in the middle.)",
     r"Conjugation is multiplicative, so every power and every power series in $x$ gets shifted: $f(x)\to f(x+a)$.",
     r"Take $f=e^{ibx/\hbar}$ and multiply the identity by $e^{iap/\hbar}$ from the right."],
]

# Sheet 6 (official solution: Solutions_6; script 3.1, 4.7, 5.2–5.3, 6.1)
HINTS[(6, 1)] = [
    [r"Away from $x=0$ the potential is zero. Which bound-state solution decays on both sides?",
     r"$\psi=Ae^{-\kappa|x|}$; the delta fixes the jump of $\psi'$ at 0 (sheet 4 Q1 with strength $-\alpha$).",
     r"$\psi'(0^+)-\psi'(0^-)=-2\kappa A$; set it equal to $-\frac{2m\alpha}{\hbar^2}A$."],
    [r"Fourier transform the Schrödinger equation. What does a product $V(x)\psi(x)$ become?",
     r"A convolution of $\tilde V$ and $\tilde\psi$. For $V=-\alpha\delta(x)$, $\tilde V$ is a constant, so the integral is that constant times $\int\tilde\psi\,dp=C$.",
     r"The equation becomes algebraic: $(p^2/2m-E)\tilde\psi=\text{const}\cdot C$. Divide."],
    [r"$C$ is defined as $\int\tilde\psi\,dp$, and your $\tilde\psi$ contains $C$. What do you get by integrating it?",
     r"Integrate both sides over $p$: $\int\frac{dp}{p^2/2m+|E|}$ is elementary (arctan). $C$ cancels.",
     r"Solve for $E$ and compare with (i); then Fourier transform $e^{-\kappa|x|}$ and compare the shapes."],
    [r"For $E>0$, where does $p^2/2m-E$ vanish? For a barrier, what sign would the condition need?",
     r"$E>0$: poles on the real axis make $\int\tilde\psi$ diverge (not normalisable). Barrier: replace $\alpha\to-\alpha'$ in the condition.",
     r"The condition becomes $\hbar\sqrt{-2mE}=-m\alpha'<0$, impossible for a square root."],
]
HINTS[(6, 2)] = [
    [r"Is the box eigenstate real? What does that imply for $\langle p\rangle$?",
     r"$\langle p\rangle=-i\hbar\int\psi\psi'dx$ is purely imaginary for real $\psi$ but must be real, so 0. For $\langle p^2\rangle$ think energy.",
     r"Inside the box $V=0$: $\langle p^2\rangle=2m\langle H\rangle=2mE_n$."],
    [r"Multiply $\Delta x$ from sheet 3 Q3 with $\Delta p$. Simplify the product.",
     r"$\Delta x\Delta p=\frac{n\pi\hbar}a\cdot\frac a{\sqrt{12}}\sqrt{1-\frac6{n^2\pi^2}}$; pull out $\frac\hbar2$.",
     r"Evaluate the root for $n=1$: is it larger than 1?"],
]
HINTS[(6, 3)] = [
    [r"Write $\langle E\rangle=\frac{\langle p^2\rangle}{2m}+\frac k2\langle x^2\rangle$. How do $\langle p^2\rangle$ and $(\Delta p)^2$ differ?",
     r"$\langle p^2\rangle=(\Delta p)^2+\langle p\rangle^2$, same for $x$ (definition of the variance).",
     r"Dropping $\langle p\rangle^2$ and $\langle x\rangle^2$ can only lower the value: that gives the inequality."],
    [r"You have a sum $u+v$ of two positive terms whose product is fixed by uncertainty. Which inequality helps?",
     r"AM–GM: $u+v\ge2\sqrt{uv}$ with $u=\frac{(\Delta p)^2}{2m}$, $v=\frac k2(\Delta x)^2$.",
     r"$2\sqrt{uv}=\sqrt{k/m}\,\Delta x\Delta p$; now insert $\Delta x\Delta p\ge\hbar/2$."],
]

# Sheet 8 (official solution: Solutions_8; script 7.2–7.4, 8.3)
HINTS[(8, 1)] = [
    [r"Write $L_i=\varepsilon_{ikl}r_kp_l$ and $L_j=\varepsilon_{jmn}r_mp_n$. Which basic commutator is non-zero?",
     r"Only $[r_k,p_n]=i\hbar\delta_{kn}$. Expand $[r_kp_l,r_mp_n]=r_k[p_l,r_m]p_n+r_m[r_k,p_n]p_l$.",
     r"Contract the two $\varepsilon$'s with $\varepsilon_{ikl}\varepsilon_{imn}=\delta_{km}\delta_{ln}-\delta_{kn}\delta_{lm}$ and recognise $r_ip_j-r_jp_i=\varepsilon_{ijk}L_k$."],
    [r"Split $\vec L^2=L_1^2+L_2^2+L_3^2$. Which part obviously commutes with $L_3$?",
     r"Product rule $[A,BC]=[A,B]C+B[A,C]$ on $L_1^2$ and $L_2^2$, with $[L_3,L_1]=i\hbar L_2$, $[L_3,L_2]=-i\hbar L_1$.",
     r"Write out the four terms: they cancel in pairs."],
    [r"Let $A$ act on the ket in one term and on the bra in the other.",
     r"$\langle\psi|AB|\psi\rangle$: $A$ acts to the left (self-adjoint, eigenvalue real). $\langle\psi|BA|\psi\rangle$: $A$ acts to the right.",
     r"Both give $a\langle\psi|B|\psi\rangle$."],
    [r"Compute $[L_3,L_1L_2+L_2L_1]$ with the product rule. What do you get?",
     r"The result is $2i\hbar(L_2^2-L_1^2)$. Take its expectation in $|l,m\rangle$, an eigenstate of $L_3$, and use the hint.",
     r"So $\langle L_1^2\rangle=\langle L_2^2\rangle$; their sum is $\langle\vec L^2-L_3^2\rangle=\hbar^2[l(l+1)-m^2]$."],
]
HINTS[(8, 2)] = [
    [r"A tangent vector at the identity is $\dot\gamma(0)$ for a path $\gamma(t)$ in SO(4) with $\gamma(0)=I$. Which condition defines SO(4)?",
     r"Differentiate $\gamma(t)^T\gamma(t)=I$ at $t=0$.",
     r"You get $\dot\gamma^T+\dot\gamma=0$: antisymmetric. Count the free entries of a $4\times4$ antisymmetric matrix; check the converse with $e^{tM}$."],
    [r"There are 6 coordinate planes in 4D. How would you split them into 3 + 3?",
     r"$A_i$: rotations inside the first three coordinates, $(A_i)_{jk}=-\varepsilon_{ijk}$. $B_i$: rotations mixing coordinate $i$ with the 4th.",
     r"Multiply out a few $4\times4$ commutators explicitly ($[A_1,A_2]$, $[B_1,B_2]$, $[A_1,B_2]$); get the rest by cycling 1→2→3."],
    [r"$A$ and $B$ do not decouple. Try sums and differences.",
     r"Define $X_i=\frac12(A_i+B_i)$, $Y_i=\frac12(A_i-B_i)$ and compute their commutators using (ii).",
     r"$[X_i,Y_j]$ contains $[A_i,A_j]-[B_i,B_j]$ and $[B_i,A_j]-[A_i,B_j]$: both cancel."],
]
HINTS[(8, 3)] = [
    [r"Each $J$ is quadratic in ladder operators. What do you need besides $[a,a^\dagger]=[b,b^\dagger]=1$?",
     r"$a$'s commute with $b$'s. Use $[N_a,a^\dagger]=a^\dagger$, $[N_b,b]=-b$ for $[J_3,J_\pm]$.",
     r"For $[J_+,J_-]=a^\dagger bb^\dagger a-b^\dagger aa^\dagger b$ replace $bb^\dagger=1+N_b$, $aa^\dagger=1+N_a$; the quartic terms cancel."],
    [r"Write $\vec J^2$ with $J_\pm$: $\vec J^2=J_3^2+\frac12(J_+J_-+J_-J_+)$.",
     r"Express $J_+J_-=a^\dagger bb^\dagger a$ and $J_-J_+$ through $N_a$, $N_b$.",
     r"Collect: $\frac14(N_a-N_b)^2+\frac12(N_a+N_b+2N_aN_b)=\frac14(N_a+N_b)^2+\frac12(N_a+N_b)$."],
    [r"What do $a^\dagger$ and $b$ do to $|n_a,n_b\rangle$ (square-root factors)?",
     r"$J_+=a^\dagger b$: $b$ lowers $n_b$ ($\sqrt{n_b}$), $a^\dagger$ raises $n_a$ ($\sqrt{n_a+1}$).",
     r"Substitute $n_a=j+m$, $n_b=j-m$ and rewrite $(j-m)(j+m+1)=j(j+1)-m(m+1)$."],
    [r"Does $J_+=a^\dagger b$ change the total number of quanta?",
     r"Compute $[J_+,N_a+N_b]$ with $[a^\dagger,N_a]=-a^\dagger$, $[b,N_b]=b$.",
     r"So the $J$'s commute with $H=\hbar\omega(N+1)$: level $N$ is the spin $j=N/2$ multiplet. Its dimension?"],
]

# Sheet 9 (HS25 Q1–Q4 as q=1–4, HS26-new as q=5–8; official solutions: Solutions_9, HS26 sheet_9_solutions)
HINTS[(9, 1)] = [
    [r"What does $\mathrm{sech}^2x=1/\cosh^2x$ look like? Value at 0, behaviour for large $|x|$?",
     r"A bell of height 1 at $x=0$, decaying like $4e^{-2|x|}$: $V$ is a smooth symmetric well of depth $\hbar^2/m$.",
     r"Ground state: even, no node, peaked at 0, decaying exponentially outside."],
    [r"Find $A^\dagger$ first (what is the adjoint of $\partial_x$?), then apply $A^\dagger A$ to a test function $\psi$.",
     r"$A^\dagger=-\partial_x+\tanh x$. Multiply out: the terms $\pm\tanh x\,\psi'$ cancel; you are left with $-\psi''-\tanh'\psi+\tanh^2\psi$.",
     r"Use $\tanh'=\mathrm{sech}^2$ and $\tanh^2=1-\mathrm{sech}^2$, then compare with $\frac{2m}{\hbar^2}H$."],
    [r"Why is $\langle\chi|A^\dagger A|\chi\rangle\ge0$ for every $\chi$?",
     r"It equals $\|A\chi\|^2$. So $\epsilon+1\ge0$, with equality iff $A\psi_0=0$ (as $a|0\rangle=0$ for the oscillator).",
     r"$A\psi_0=0$ is $\psi_0'=-\tanh x\,\psi_0$: integrate ($\int\tanh=\ln\cosh$) and normalise."],
]
HINTS[(9, 5)] = [
    [r"Compare with Q1 and with the oscillator: can you write $H_\pm$ as a product of two first-order operators?",
     r"Try $a=q+\frac d{dx}$, $a^\dagger=q-\frac d{dx}$ and compute $a^\dagger a\psi$ and $aa^\dagger\psi$ on a test function.",
     r"The cross terms give $\mp q'$: $a^\dagger a=H_-$, $aa^\dagger=H_+$."],
    [r"Write $\langle\psi|a^\dagger a|\psi\rangle$ as a norm.",
     r"$\langle\psi|a^\dagger a\psi\rangle=\langle a\psi|a\psi\rangle$; same with $a\leftrightarrow a^\dagger$ for $H_+$.",
     r"A norm squared is $\ge0$."],
    [r"If $H_-\psi=\lambda\psi$, apply $a$ to both sides. What is $H_+(a\psi)$?",
     r"$H_+a\psi=aa^\dagger a\psi=aH_-\psi=\lambda a\psi$. But is $a\psi\ne0$? Compute $\|a\psi\|^2$.",
     r"$\|a\psi\|^2=\langle\psi|H_-|\psi\rangle=\lambda\|\psi\|^2\neq0$ for $\lambda\neq0$. The reverse map is $a^\dagger$."],
    [r"$H_-\psi=0$ means $\|a\psi\|=0$. Which first-order equation is that?",
     r"$a\psi=0$: $\psi'=-q\psi$, so $\psi_-=e^{-Q}$ with $Q'=q$. Likewise $a^\dagger\psi=0$ gives $\psi_+=e^{+Q}$.",
     r"Can $e^{-Q}$ and $e^{Q}$ both be square integrable? Look at $\int e^{-Q}e^Qdx$. Which asymptotics of $Q$ make $e^{-Q}$ normalisable?"],
    [r"Write $q^2\pm q'$ for $q=x+gx^2$. Where are the minima of $x^2(1+gx)^2$?",
     r"Minima at $x=0$ and $x=-1/g$, symmetric about $x_0=-1/2g$. What does the reflection $x\to-x-1/g$ do to $q^2$ and to $q'=1+2gx$?",
     r"$q^2$ is invariant, $q'\to-q'$: the reflection maps $H_+$ to $H_-$. Then use (c): $Q=\frac{x^2}2+\frac{gx^3}3$ goes to $\pm\infty$ at the two ends."],
]
HINTS[(9, 6)] = [
    [r"Follow the hint: one piece far out, one piece very close to the nucleus. Why do disjoint supports help?",
     r"With disjoint supports, cross terms vanish: $\langle f(\vec x)\rangle_\psi=\frac12(\langle f\rangle_++\langle f\rangle_-)$.",
     r"Bound $\langle\vec x^2\rangle$ from below by the far piece only, and $\langle1/|\vec x|\rangle$ from below by the near piece only."],
    [r"Insert those two estimates into the lower bound. What happens as $\varepsilon\to0$?",
     r"Use $\frac{\hbar^2}{ma_0^2}=\frac{e^2}{a_0}$ to put both terms in units of $e^2/a_0$.",
     r"The first term stays $\sim\frac34$, the second $\sim-\frac1{2\varepsilon}$: the bound goes to $-\infty$. Which quantity did the heuristic not control?"],
    [r"Write $H$ in units of $e^2/a_0$ with the dimensionless $s=a_0/|\vec x|$. Then apply Hardy to the kinetic term.",
     r"Hardy: $\langle\vec p^2/\hbar^2\rangle\ge\langle1/4\vec x^2\rangle$, so the kinetic term is $\ge\frac{e^2}{8a_0}\langle s^2\rangle$.",
     r"You get $\frac{e^2}{8a_0}\langle s^2-8s\rangle$. Complete the square."],
]
HINTS[(9, 2)] = [
    [r"For a discrete spectrum $Z=\sum_ne^{-\beta E_n}$. What would a continuous part of the spectrum contribute?",
     r"Try $V=0$: compute the trace in momentum states. What is $\langle p|p\rangle$?",
     r"$\langle p|p\rangle=\delta(0)=\infty$: continuous spectrum gives infinite weight, so $Z<\infty$ excludes it."],
    [r"Golden–Thompson lets you split the exponential. In which basis is each factor simple?",
     r"Take the trace in position states: $e^{-\beta V}$ is a number $e^{-\beta V(q)}$ there. For $\langle q|e^{-\beta T}|q\rangle$ insert momentum states.",
     r"$|\langle q|p\rangle|^2=(2\pi\hbar)^{-d}$; the $p$ integral is a Gaussian."],
    [r"The $p$ integral is always finite. What must hold for the $q$ integral?",
     r"Sufficient: $\int d^dq\,e^{-\beta V(q)}<\infty$ for some $\beta>0$. For $\nu\|q\|^\alpha$ use spherical coordinates.",
     r"$\int_0^\infty r^{d-1}e^{-\beta\nu r^\alpha}dr$: substitute $u=\beta\nu r^\alpha$ and recognise a Gamma function."],
]
HINTS[(9, 7)] = [
    [r"When is $e^{-iK}$ unitary?",
     r"When $K$ is hermitian. Is $v(\hat Pt-m\hat X)$ hermitian for real $v,t,m$?",
     r"Yes: a real combination of hermitian operators. Then $(e^{-iK})^\dagger=e^{iK}=(e^{-iK})^{-1}$."],
    [r"Two exponentials of non-commuting operators. Which formula combines $e^Ae^B$ when $[A,B]$ is a number?",
     r"Baker–Campbell–Hausdorff: $e^Ae^B=e^{A+B+\frac12[A,B]}$. Compute $[-iv\hat Pt,ivm\hat X]$ with $[\hat X,\hat P]=i$.",
     r"$[A,B]=v^2tm[\hat P,\hat X]=-iv^2tm$: a phase relates the two."],
    [r"Use (ii) to write $U_m$ as a product. What does $e^{-ivt\hat P}$ do to $|x\rangle$?",
     r"$e^{-ia\hat P}$ translates: $e^{-ia\hat P}|x\rangle=|x+a\rangle$ (sheet 5 Q3). And $e^{ivm\hat X}$ acting on $|x\rangle$ is just the number $e^{ivmx}$.",
     r"For $|p\rangle$ order the product the other way round: then $e^{ivm\hat X}$ acts first-to-last as a momentum shift by $mv$."],
    [r"Write $\hat X=\int x|x\rangle\langle x|dx$ and apply $U_m\cdot U_m^\dagger$ using (iii).",
     r"The phases cancel between ket and bra: $U_m|x\rangle\langle x|U_m^\dagger=|x+vt\rangle\langle x+vt|$.",
     r"Substitute $y=x+vt$ in the integral. Same steps for $\hat P$ with the momentum basis."],
]
HINTS[(9, 8)] = [
    [r"In $G$ the field is zero. What does $\nabla\times\vec A=0$ in a simply connected region allow you to write?",
     r"$\vec A=\nabla\Lambda$ with $\Lambda(\vec x)=\int_{\vec x_0}^{\vec x}d\vec s\cdot\vec A$. A gauge transformation with $\chi=-\Lambda$ removes $\vec A$ and multiplies $\psi$ by a phase.",
     r"The gauged $\psi_B$ solves the field-free equation with the same data as $\psi_0$, so it equals $\psi_0$ (uniqueness)."],
    [r"Each path alone lies in a region without field. Apply (i) to each path separately.",
     r"Each $\psi_{j,B}$ gets its own phase $\exp(-\frac{ie}{\hbar c}\int_jd\vec s\cdot\vec A)$. What is the difference of the two line integrals?",
     r"Path 1 minus path 2 is a closed loop around the coil: Stokes gives the enclosed flux $\Phi_B$."],
    [r"Compute $|\psi_B|^2$. Which term contains the relative phase?",
     r"The overall phase drops out; only the interference term carries $e^{-ie\Phi_B/\hbar c}$.",
     r"When is the pattern unchanged? Find the period of $\Phi_B$."],
]
HINTS[(9, 3)] = [
    [r"Multiply the explicit Pauli matrices: $\sigma_1\sigma_2$, $\sigma_1^2$, …",
     r"$\sigma_j^2=I$, $\sigma_1\sigma_2=i\sigma_3$ (cyclic), different $\sigma$'s anticommute: that is $\delta_{jk}I+i\varepsilon_{jkl}\sigma_l$.",
     r"Sum with $x_jy_k$: $(\vec x\cdot\vec\sigma)(\vec y\cdot\vec\sigma)=\vec x\cdot\vec y+i(\vec x\times\vec y)\cdot\vec\sigma$; take $\vec x=\vec y=\vec n$."],
    [r"What are the powers of $\vec n\cdot\vec\sigma$, given $(\vec n\cdot\vec\sigma)^2=I$?",
     r"Even powers are $I$, odd powers are $\vec n\cdot\vec\sigma$. Split the exponential series accordingly.",
     r"The even part is the cosine series, the odd part the sine series (with the $-i$)."],
    [r"Insert (ii) into $U\tilde xU^\dagger$ and multiply out: four terms.",
     r"Use (i) to reduce products like $(\vec n\cdot\vec\sigma)(\vec x\cdot\vec\sigma)(\vec n\cdot\vec\sigma)$ to a single $\vec y\cdot\vec\sigma$.",
     r"Use $\cos^2\frac\omega2-\sin^2\frac\omega2=\cos\omega$, $2\sin\frac\omega2\cos\frac\omega2=\sin\omega$; compare with Rodrigues' formula."],
]
HINTS[(9, 4)] = [
    [r"Does $a_i^\dagger a_j$ change the total number of quanta?",
     r"$[N,a_i^\dagger]=a_i^\dagger$, $[N,a_j]=-a_j$ with $N=\sum a_k^\dagger a_k$: compute $[H,a_i^\dagger a_j]$.",
     r"For the bracket: $[a_i^\dagger a_j,a_k^\dagger a_l]=a_i^\dagger[a_j,a_k^\dagger]a_l+a_k^\dagger[a_i^\dagger,a_l]a_j$; compare with $[E_{ij},E_{kl}]$."],
    [r"The $h$'s are diagonal. Compute $[h_1,E_{12}]$ by matrix multiplication.",
     r"$[\mathrm{diag}(d),E_{ij}]=(d_i-d_j)E_{ij}$: read off the pair $(h_1,h_2)$ eigenvalues for each $e$.",
     r"For each positive root take $e_\alpha$, $f_\alpha=e_\alpha^T$ and $h_\alpha=[e_\alpha,f_\alpha]$: check they satisfy the su(2) relations."],
    [r"Raising operators increase the weight. What must happen in a finite-dimensional representation?",
     r"There is a weight vector $v$ killed by all $e_\alpha$ (highest weight). Lowering operators acting on $v$ span the irrep.",
     r"Restricted to each su(2) copy, $v$ is a top state of a spin multiplet: its $h_\alpha$-eigenvalue is a non-negative integer ($2j$)."],
    [r"Level $N$: all ways to distribute $N$ quanta among 3 directions. How many?",
     r"Count with sheet 7 Q3: $\frac{(N+1)(N+2)}2$. Which state cannot be raised further?",
     r"$(a_1^\dagger)^N|0\rangle$ has weight $(N,0)$; the irrep with that highest weight has exactly that dimension."],
]

# Sheet 10 (official solution: Solutions_10; script 6.1, 7.6, 8.2)
HINTS[(10, 1)] = [
    [r"In Cartesian coordinates, what does $H$ split into?",
     r"Three independent 1D oscillators: $E=\hbar\omega(n_x+n_y+n_z+\frac32)$.",
     r"Count the triples with $n_x+n_y+n_z=N$ (sheet 7 Q3)."],
    [r"Near $r=0$, which term of the radial equation dominates? And for $r\to\infty$?",
     r"$r\to0$: keep only $\frac{\ell(\ell+1)}{r^2}u$ and try $u=r^s$. $r\to\infty$: keep only $\alpha^2r^2u$ ($\alpha=m\omega/\hbar$) and try $u=e^{S}$.",
     r"$s(s-1)=\ell(\ell+1)$ gives $s=\ell+1$ or $-\ell$: which is square integrable? $S'^2\approx\alpha^2r^2$ gives $S=\pm\alpha r^2/2$: pick the decaying sign."],
    [r"Peel off the Gaussian: insert $u=e^{-\alpha r^2/2}f$. Which equation does $f$ satisfy?",
     r"$-f''+\frac{\ell(\ell+1)}{r^2}f+2\alpha rf'+(\alpha-\varepsilon)f=0$. Insert $f=\sum c_kr^k$ and collect the coefficient of $r^k$.",
     r"Shift indices so that $c_{k+2}$ (from $f''$ and the $1/r^2$ term) is balanced against $c_k$. Steps of 2 from $c_{\ell+1}$: which $c_k$ never appear?"],
    [r"What does the series behave like for large $k$ if it does not stop?",
     r"$c_{k+2}/c_k\to2\alpha/k$, like the series of $e^{\alpha r^2}$: then $u\sim e^{+\alpha r^2/2}$. So the series must terminate.",
     r"It stops when the numerator vanishes: $\varepsilon=\alpha(2k_{\max}+1)$. Write $k_{\max}=\ell+1+2n_r$ and convert $\varepsilon$ to $E$."],
    [r"At fixed $N=2n_r+\ell$, which $\ell$ are allowed, and how many states does each $\ell$ carry?",
     r"$\ell=N,N-2,\dots$ down to 1 or 0; each has $2\ell+1$ values of $m$.",
     r"Sum $(2\ell+1)$ over those $\ell$ (try $N=2$: $\ell=2,0$) and compare with (i)."],
]
HINTS[(10, 2)] = [
    [r"For each pair $(a,b)$, multiply the two matrices and compare with $\gamma(ab)$. Which products are trivial?",
     r"Products with $\mathrm{id}$ give $c_2=1$. Then do the squares, then the mixed pairs, using $g\cdot h=gh$, $g\cdot gh=h$, $h\cdot gh=g$.",
     r"Note $\gamma(g)\gamma(h)=-\gamma(h)\gamma(g)$: one of the two orders must carry $-1$."],
    [r"Rephasing $\gamma(a)\to c_1(a)\gamma(a)$ changes $c_2$. Is there a combination of $c_2$'s that it cannot change?",
     r"Look at $c_2(g,h)/c_2(h,g)$. Since $gh=hg$ the $c_1$ factors are identical in both.",
     r"The ratio is $-1$ before and after rephasing, so not both can become $+1$."],
    [r"Check the group axioms for the twisted product. Which one is non-trivial?",
     r"Associativity. Compute $((x,a)(y,b))(z,c)$ and $(x,a)((y,b)(z,c))$: you need $c_2(a,b)c_2(ab,c)=c_2(b,c)c_2(a,bc)$.",
     r"That cocycle condition follows from associativity of matrix products $\gamma(a)\gamma(b)\gamma(c)$. For $D_4$: what are the orders of $\gamma(gh)$ and $\gamma(g)$?"],
    [r"Repeat (iii) with an arbitrary group of phases $U$. What changes?",
     r"Nothing structural: closure (phases multiply in $U$), identity $(1,e)$, inverse, and associativity from the cocycle condition.",
     r"Then check $\hat\rho(u_1,g)\hat\rho(u_2,h)=\hat\rho((u_1,g)(u_2,h))$ in one line. Example: spin $\frac12$ and SO(3)."],
]

# Sheet 11 (official solution: Solutions_11; script 7.7, 8.3, 9.1–9.3)
HINTS[(11, 1)] = [
    [r"$S_+$ and $D_+$ are combinations of $L_+$ and $J_+$. What do you get by adding and subtracting the conditions?",
     r"$S_+\psi=D_+\psi=0\iff L_+\psi=0$ and $J_+\psi=0$ (for $a\ne0$).",
     r"Expand $\psi$ in $|n,l,m\rangle$: $L_+$ kills a component only if $m=l$."],
    [r"$\vec J$ is a vector operator: $[L_j,J_k]=i\hbar\varepsilon_{jkl}J_l$. Compute $[L_3,J_+]$, $[L_+,J_+]$.",
     r"$[L_3,J_+]=\hbar J_+$ (raises $m$ by 1), $[L_+,J_+]=0$. So $J_+|n,l,l\rangle$ is killed by $L_+$ and has $m=l+1$.",
     r"A state killed by $L_+$ with $L_3=\hbar(l+1)$ is the top state of spin $l+1$. Apply $J_+$ to $\sum c_l|n,l,l\rangle$: which term can survive being killed?"],
    [r"Which radial function has $l=n-1$ (no radial nodes)? Which $Y_{lm}$ has $m=l$?",
     r"$u_{n,n-1}\propto r^ne^{-r/na_0}$, $Y_{ll}\propto\sin^l\theta e^{il\varphi}$. Assemble $\psi=\frac ur Y$.",
     r"Apply the explicit $J_+$: use $L_+\psi=0$, $L_3\psi=\hbar(n-1)\psi$ to drop terms, then compute the $p_+$ term with $\frac{m\kappa}{\hbar^2}=\frac1{a_0}$."],
    [r"What are $S_3$ and $D_3$ on the highest weight vector?",
     r"$S_3,D_3=\frac12(L_3\pm aJ_3)$. $J_3$ is parity-odd, so it changes $l$ by $\pm1$ but keeps $m=n-1$: no such state exists in level $n$, hence $J_3\psi=0$ and $S_3=D_3=\frac{n-1}2$.",
     r"Lower independently with $S_-$ and $D_-$: $(2j+1)^2$ states."],
]
HINTS[(11, 2)] = [
    [r"Which operator has your state as an eigenvector with eigenvalue $+1$?",
     r"$\vec e\cdot\vec\sigma$ with $\vec e$ in spherical angles: write the $2\times2$ matrix $\begin{pmatrix}\cos\theta&\sin\theta e^{-i\varphi}\\\sin\theta e^{i\varphi}&-\cos\theta\end{pmatrix}$.",
     r"Solve for the $+1$ eigenvector; half-angle formulas $1+\cos\theta=2\cos^2\frac\theta2$, $\sin\theta=2\sin\frac\theta2\cos\frac\theta2$ simplify it."],
    [r"Probability of $+\hbar/2$ along $z$: project on $|\uparrow\rangle$.",
     r"$P=|\langle\uparrow|\chi\rangle|^2$: the first component squared.",
     r"Express $\cos^2\frac\theta2$ through $e_z=\cos\theta$ and check the poles and the equator."],
]
HINTS[(11, 3)] = [
    [r"How many states does $D_{1/2}\otimes D_1$ have? List the possible total $m=m_1+m_2$ with multiplicities.",
     r"$m_1=\pm\frac12$, $m_2\in\{1,0,-1\}$: the totals are $\pm\frac32$ once each, $\pm\frac12$ twice each.",
     r"The top $m=\frac32$ starts a $j=\frac32$ multiplet; remove its 4 states. What is the top $m$ of what is left?"],
]

# Sheet 12 (official solution: Solutions_12; script 9.1–9.6)
HINTS[(12, 1)] = [
    [r"Which quantity does the inhomogeneous magnet measure? List the total $m$ of the $2\times2=4$ product states.",
     r"$\uparrow\uparrow:+1$, $\uparrow\downarrow$ and $\downarrow\uparrow:0$, $\downarrow\downarrow:-1$. Decompose: $D_{1/2}\otimes D_{1/2}=?$",
     r"Unpolarised beam: every product state equally likely. Count how many land on each spot."],
    [r"Same idea with $2^3=8$ product states: count by total $m$.",
     r"$m=\frac32$ needs all up; $m=\frac12$ needs exactly one down (how many ways?).",
     r"Binomial coefficients give the intensities; even or odd number of spots?"],
]
HINTS[(12, 2)] = [
    [r"A rotation about axis $j$ by a small angle: which $3\times3$ matrix generates it?",
     r"$\frac d{d\varphi}R_j(\varphi)|_0$ has entries $-\varepsilon_{jkl}$; so $(M_j)_{kl}=-i\varepsilon_{jkl}$. Compute $\vec M^2$ and the eigenvalues of $M_3$.",
     r"$\vec M^2=\ell(\ell+1)I$ with which $\ell$? Eigenvalues of $M_3$: $-1,0,1$."],
    [r"Compute $[L_j,x_k]$ with $L_j=\varepsilon_{jab}x_ap_b$. Which basic commutator is used?",
     r"$[L_j,x_k]=\varepsilon_{jab}x_a[p_b,x_k]=-i\hbar\varepsilon_{jak}x_a$. Rename indices.",
     r"Same for $p_k$ with $[x_a,p_k]$. Compare with the action of $M_j$."],
    [r"Which combinations of $V_1,V_2,V_3$ behave like $|1,1\rangle,|1,0\rangle,|1,-1\rangle$?",
     r"Try $V_1\pm iV_2$ and $V_3$; check $[L_3,V_1\pm iV_2]=\pm\hbar(V_1\pm iV_2)$.",
     r"Highest weight: $[L_+,V_{+1}]=0$. The normalisation $\mp\frac1{\sqrt2}$ is the standard convention."],
    [r"How many independent symmetric products $J_iK_j+J_jK_i$ are there? Which combination is rotation invariant?",
     r"6 components. The trace part $\vec J\cdot\vec K$ is a scalar ($D_0$). Subtract it to get a traceless symmetric tensor.",
     r"Traceless symmetric $3\times3$: 5 components $=2\cdot2+1$, i.e. $D_2$. So $S^2D_1=D_2\oplus D_0$."],
]
HINTS[(12, 3)] = [
    [r"Start at the top: which product state is $|l+\frac12,l+\frac12\rangle$?",
     r"Only $|l,\uparrow\rangle$ has $m=l+\frac12$. Apply $J_-=L_-+S_-$ to both sides and use $J_-|j,m\rangle=\hbar\sqrt{j(j+1)-m(m-1)}|j,m-1\rangle$.",
     r"You get a recursion between the coefficients at $m$ and $m-1$; take the ratio and multiply the ratios down (telescope). Normalisation gives the other one."],
    [r"Use your formula with $l=1$, $m=\pm\frac12$. Which basis states can appear for each $j_z$?",
     r"For $j_z=\frac12$: $|0,\uparrow\rangle$ and $|1,\downarrow\rangle$ (with $m+s=\frac12$). Insert into the square roots.",
     r"The top and bottom states have only one term. The $j=\frac12$ states are orthogonal to these."],
]

# Sheet 13 (official solution: Solutions_13; script 2.6, 4.5, 10.1–10.2)
HINTS[(13, 1)] = [
    [r"How do you approximate $e^{-iHt/\hbar}$ for small $t$?",
     r"Taylor to second order: $1-\frac{it}\hbar H-\frac{t^2}{2\hbar^2}H^2$; sandwich in $|\psi\rangle$. Expand the claimed exponential to second order too.",
     r"Compare the $t^2$ terms using $\langle H^2\rangle=(\Delta H)^2+\langle H\rangle^2$."],
    [r"The probability is $|\langle\psi|\psi(t)\rangle|^2$. What happens to the $-\frac{it}\hbar\langle H\rangle$ term in the modulus?",
     r"It is a pure phase: $|e^{i\phi}|=1$. Square the Gaussian factor.",
     r"For an eigenstate, what is $\Delta H$?"],
]
HINTS[(13, 2)] = [
    [r"Write one block $PU_{t/n}P$ with $P=|\phi\rangle\langle\phi|$. What is in the middle?",
     r"$|\phi\rangle\langle\phi|U|\phi\rangle\langle\phi|$: the middle is a number. Then $P^2=P$.",
     r"$n$ blocks give that number to the $n$-th power, times $P$."],
    [r"Use Q1 for the short time $\tau=t/n$. To which order in $\tau$ does the amplitude differ from a pure phase?",
     r"$\langle\phi|U_\tau|\phi\rangle=e^{-i\langle H\rangle\tau/\hbar}(1+O(\tau^2))$. Raise to the power $n$.",
     r"$(1+O(t^2/n^2))^n=1+O(t^2/n)\to1$. Interpret: what does frequent measurement do to the state?"],
]
HINTS[(13, 3)] = [
    [r"Express Alice's $|+\rangle$ and $|-\rangle$ through $|\pm\hat n\rangle$.",
     r"$|\pm\rangle=\frac1{\sqrt2}(|+\hat n\rangle\pm|-\hat n\rangle)$. Insert into the three terms of $|\psi\rangle$.",
     r"Collect everything multiplying $|+\hat n\rangle$ and everything multiplying $|-\hat n\rangle$."],
    [r"After a given result on one side, which state is the other side left in? Read it off the right form of $|\psi\rangle$.",
     r"$a_0=+1$: only the $|++\rangle$ term. $a_1=\pm1$: use (i). For $a_1=+1$ compare Bob's state with $|+\hat m\rangle$.",
     r"Each conditional state is an eigenstate of Bob's measured observable: the result is certain."],
    [r"Classically, if all four values exist: chain the three certainties. What do they forbid?",
     r"$a_0=+1\Rightarrow b_0=+1\Rightarrow a_1=+1\Rightarrow b_1=+1$. Quantum: compute $P[a_0=+1]$ and Bob's state after it.",
     r"$P=\frac13\cdot|\langle-\hat m|+\rangle|^2$."],
]

# Sheet 14 (official solution: Solutions_14; script 11.1–11.2, 9.7)
HINTS[(14, 1)] = [
    [r"Express $x$ through $a,a^\dagger$ (script 6.1).",
     r"$x=x_0\frac{a+a^\dagger}{\sqrt2}$ with $x_0=\sqrt{\hbar/m\omega}$.",
     r"So $(x/x_0)^4=\frac14(a+a^\dagger)^4$."],
    [r"Each factor $a$ or $a^\dagger$ changes $n$ by $\mp1$. Which $\langle n'|(a+a^\dagger)^4|n\rangle$ can be non-zero?",
     r"$n'-n\in\{0,\pm2,\pm4\}$. First order needs $\langle n|\cdot|n\rangle$: the 6 orderings with two $a$ and two $a^\dagger$.",
     r"Evaluate each ordering on $|n\rangle$ (e.g. $aa^\dagger aa^\dagger|n\rangle=(n+1)^2|n\rangle$) and add: $6n^2+6n+3$."],
    [r"Second-order formula (script 11.1): $E^{(2)}_n=\sum_{k\ne n}\frac{|\langle k|H_a|n\rangle|^2}{E_n-E_k}$. Which $k$ contribute?",
     r"$k=n\pm2,n\pm4$ with $E_n-E_k=\mp2\hbar\omega,\mp4\hbar\omega$. Compute the four off-diagonal elements.",
     r"$\langle n+4|(a^\dagger)^4|n\rangle=\sqrt{(n+1)(n+2)(n+3)(n+4)}$; the $\pm2$ elements get contributions from 4 orderings each. For $n=0$ only $k=2,4$."],
    [r"Perturbation theory needs the correction small compared with what?",
     r"Compare $E^{(1)}_n\sim\frac32\lambda n^2$ with the level spacing $\hbar\omega$ or with $E^{(0)}_n\sim\hbar\omega n$.",
     r"The ratio grows with $n$: large amplitudes, where $x^4$ beats $x^2$."],
]
HINTS[(14, 2)] = [
    [r"The $n=2$ level is 4-fold degenerate. Before computing, which matrix elements of $z$ vanish by symmetry?",
     r"Parity: $z$ is odd, so it connects only opposite parity ($\ell$ even ↔ odd). $[L_z,z]=0$: it does not change $m$.",
     r"Only $2s\leftrightarrow2p_{m=0}$ survives."],
    [r"Split $\langle200|z|210\rangle$ into an angular and a radial integral.",
     r"$z=r\cos\theta$. Angular: $\int Y_{00}^*\cos\theta Y_{10}d\Omega=\frac1{\sqrt3}$. Radial: $\int_0^\infty R_{20}R_{21}r^3dr$.",
     r"With the hydrogen $R_{20},R_{21}$ the radial integral is an elementary $\int r^ne^{-r/a_0}dr=n!a_0^{n+1}$ type."],
    [r"Degenerate perturbation theory (script 11.2): diagonalise $\Delta H$ inside the degenerate space.",
     r"The $2\times2$ block on $\{|200\rangle,|210\rangle\}$ has zeros on the diagonal; the other two states are untouched.",
     r"Eigenvalues of $\begin{pmatrix}0&b\\b&0\end{pmatrix}$ are $\pm b$, eigenvectors $(1,\pm1)/\sqrt2$."],
]
HINTS[(14, 3)] = [
    [r"In a strong field, which term is diagonal in $|n\ell mm_s\rangle$, and which is the perturbation?",
     r"$H_Z$ is diagonal there; treat $H_{SO}$ at first order. Write $\vec L\cdot\vec S=L_zS_z+\frac12(L_+S_-+L_-S_+)$.",
     r"Only $L_zS_z$ has diagonal elements. For the validity, compare $\mu_BB$ with the fine-structure splitting."],
    [r"Which operators commute with $\Delta H$? They tell you which states can mix.",
     r"$\vec L^2$ and $J_z=L_z+S_z$. At fixed $\ell$, $m_j$: which product states have $m+m_s=m_j$?",
     r"At most two: $|m_j-\frac12,\uparrow\rangle$, $|m_j+\frac12,\downarrow\rangle$. Write the $2\times2$ matrix and diagonalise it exactly."],
    [r"At $B=0$, in which basis is $\vec L\cdot\vec S$ diagonal?",
     r"$|j,m_j\rangle$: $\vec L\cdot\vec S=\frac12(\vec J^2-\vec L^2-\vec S^2)$. For small $B$ you need $\langle L_z+2S_z\rangle=\langle J_z+S_z\rangle$ in that basis.",
     r"Projection theorem: $\langle S_z\rangle=\frac{\langle\vec S\cdot\vec J\rangle}{\hbar^2j(j+1)}\hbar m_j$, with $\vec S\cdot\vec J=\frac12(\vec J^2+\vec S^2-\vec L^2)$. Insert $j=\ell\pm\frac12$."],
]
