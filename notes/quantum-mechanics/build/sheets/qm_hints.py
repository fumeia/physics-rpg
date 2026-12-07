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
