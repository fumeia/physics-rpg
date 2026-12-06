"""QM sheets VIII-XIV, full wording as on the sheet (see sheettext_qm.py). register(put) adds them."""


def register(put):
    # ---------------------------------------------------------------- sheet VIII
    put(8, 1, r"""<b>Angular momentum.</b> The angular momentum operator is defined by
$$\vec L=\vec r\wedge\vec p,\qquad(1)$$
a vector operator with components
$$L_i=\varepsilon_{ijk}r_jp_k\qquad(2)$$
(repeated indices are summed over).""",
        i=r"Using $[r_i,p_j]=i\hbar\delta_{ij}$, derive the commutation relations $$[L_i,L_j]=i\hbar\varepsilon_{ijk}L_k.\qquad(3)$$ In addition, show that $$[L_3,\vec L^2]=0.\qquad(4)$$",
        ii=r"Evaluate $[L_3,L_1L_2+L_2L_1]$ and deduce that in an eigenstate $|l,m\rangle$ of both $\vec L^2$ and $L_3$, with eigenvalues $\hbar^2l(l+1)$ and $\hbar m$, the expectation values of $L_1^2$ and $L_2^2$ are $$\langle l,m|L_1^2|l,m\rangle=\langle l,m|L_2^2|l,m\rangle=\frac12\hbar^2[l(l+1)-m^2].\qquad(5)$$ Hint: if $|\psi\rangle$ is an eigenstate of the self-adjoint operator $A$, show that for any operator $B$ $$\langle\psi|[A,B]\psi\rangle=0.\qquad(6)$$")

    put(8, 2, r"""<b>SO(4).</b> Consider the Lie algebra of SO(4),
$$\mathfrak{so}(4)=\{\dot\gamma(t)|_{t=0}:\ \gamma(t)\text{ a differentiable path in }SO(4),\ \gamma(0)=\mathrm{id}\}.\qquad(7)$$""",
        i=r"Describe $\mathfrak{so}(4)$ as a space of matrices.",
        ii=r"Find a basis $\{A_1,A_2,A_3,B_1,B_2,B_3\}$ of $\mathfrak{so}(4)$ such that $$[A_i,A_j]=\varepsilon_{ijk}A_k,\qquad[B_i,B_j]=\varepsilon_{ijk}A_k,\qquad[A_i,B_j]=\varepsilon_{ijk}B_k.\qquad(8)$$",
        iii=r"Show that $\mathfrak{so}(4)$ is isomorphic, as a Lie algebra, to $\mathfrak{su}(2)\oplus\mathfrak{su}(2)$. (Hint: find generators of $\mathfrak{so}(4)$ that split into two commuting sets of $\mathfrak{su}(2)$ generators.)")

    put(8, 3, r"""<b>Representations of su(2) and the 2D oscillator.</b> Let $\{a^\dagger,a\}$ and $\{b^\dagger,b\}$ be two commuting pairs of creation and
annihilation operators. Define
$$J_3=\frac12(a^\dagger a-b^\dagger b),\qquad J_+=a^\dagger b,\qquad J_-=b^\dagger a.\qquad(9)$$""",
        i=r"Show that these operators satisfy the commutation relations of $\mathfrak{su}(2)$, $$[J_3,J_\pm]=\pm J_\pm,\qquad[J_+,J_-]=2J_3.\qquad(10)$$",
        ii=r"Let $\vec J^2:=J_3^2+\frac12(J_+J_-+J_-J_+)$. Show that $\vec J^2=\frac N2\left(\frac N2+1\right)$, where $N=N_a+N_b$.",
        iii=r"On the number-state basis $|n_a,n_b\rangle$, show that $$J_+|n_a,n_b\rangle=\sqrt{n_b(n_a+1)}\,|n_a+1,n_b-1\rangle,$$ $$J_-|n_a,n_b\rangle=\sqrt{n_a(n_b+1)}\,|n_a-1,n_b+1\rangle,\qquad(11)$$ $$J_3|n_a,n_b\rangle=\tfrac12(n_a-n_b)|n_a,n_b\rangle.$$",
        iv=r"Show that if we instead label the basis states as $|j,m\rangle_J$ with $j=(n_a+n_b)/2$ and $m=(n_a-n_b)/2$, the relations (11) take the standard form of $\mathfrak{su}(2)$ representations. Also show that $$|j,m\rangle_J=\frac{(a^\dagger)^{j+m}(b^\dagger)^{j-m}}{\sqrt{(j+m)!(j-m)!}}|0,0\rangle.$$",
        v=r"Show that the three operators (9) commute with $a^\dagger a+b^\dagger b$. Conclusion: the isotropic 2D harmonic oscillator has a hidden $\mathfrak{su}(2)$ symmetry (which explains its energy degeneracies).")

    # ---------------------------------------------------------------- sheet IX (HS25 numbering)
    put(9, 1, r"""<b>The sech² potential.</b> Consider the Hamiltonian
$$H=-\frac{\hbar^2}{2m}\frac{\partial^2}{\partial x^2}+V(x),\qquad(1)$$
with the potential
$$V(x)=-\frac{\hbar^2}{m}\,\mathrm{sech}^2(x)=-\frac{\hbar^2}{m}\frac1{\cosh^2(x)}.\qquad(2)$$""",
        i=r"Sketch the potential and what you expect the ground-state wave function to look like.",
        ii=r"Show that the Schrödinger equation can be recast as $$A^\dagger A\,\psi=(\epsilon+1)\,\psi,\qquad(3)$$ where $\epsilon=\frac{2mE}{\hbar^2}$ and $$A=\frac{\partial}{\partial x}+\tanh(x).\qquad(4)$$",
        iii=r"Show that the spectrum is bounded from below by $\epsilon_0=-1$ and find the ground-state wave function $\psi_0$. Hint: what can you say about $A\psi_0$?")

    put(9, 2, r"""<b>Discreteness of the spectrum.</b> In this exercise, you derive a bound on the partition function of a particle and use it to show
that the spectrum is discrete. Let
$$H=-\frac{\hbar^2}{2m}\nabla^2+V(q)\qquad(5)$$
be the Hamiltonian of a particle in $d$ dimensions. The partition function is
$$Z(\beta)=\mathrm{tr}\left(e^{-\beta H}\right),\qquad\beta>0.\qquad(6)$$""",
        i=r"Argue that $Z(\beta)<\infty$ implies that the spectrum of $H$ is discrete.",
        ii=r"Use the Golden-Thompson inequality $$\mathrm{tr}\left(e^{A+B}\right)\le\mathrm{tr}\left(e^Ae^B\right),\qquad A,B\text{ hermitian},\qquad(7)$$ to show that $$Z(\beta)\le\left(\frac1{2\pi\hbar}\right)^d\int d^dq\,d^dp\;e^{-\beta\left(\frac{p^2}{2m}+V(q)\right)}=Z_{classical}(\beta).\qquad(8)$$ Hint: $\nabla$ is diagonal in the momentum basis, $V$ is diagonal in the position basis.",
        iii=r"Find a sufficient condition on $V$ for the spectrum of $H$ to be discrete. Show that the spectrum of $$H=-\frac{\hbar^2}{2m}\nabla^2+\nu\|q\|^\alpha,\qquad\nu,\alpha>0,\qquad(9)$$ is discrete.")

    put(9, 3, r"""<b>Pauli matrices.</b> In this problem, we want to show that
$$U(\omega\vec n)=\exp\left(-i\frac\omega2\,\vec n\cdot\vec\sigma\right),\qquad(10)$$
as an element of SU(2), corresponds to a finite rotation by the angle $\omega$ about the axis given by the unit vector $\vec n$. The Pauli matrices
$\vec\sigma=(\sigma_1,\sigma_2,\sigma_3)$ are
$$\sigma_1=\begin{pmatrix}0&1\\1&0\end{pmatrix},\quad\sigma_2=\begin{pmatrix}0&-i\\i&0\end{pmatrix},\quad\sigma_3=\begin{pmatrix}1&0\\0&-1\end{pmatrix}.\qquad(11)$$""",
        i=r"Show that $$\sigma_j\sigma_k=\delta_{jk}I+i\varepsilon_{jkl}\sigma_l.\qquad(12)$$",
        ii=r"Show that $$U(\omega\vec n)=\cos(\omega/2)\,I-i\sin(\omega/2)\,(\vec n\cdot\vec\sigma).\qquad(13)$$",
        iii=r"Show that (10) really describes the rotation by $\omega$ about $\vec n$. Hint: use the isomorphism $SU(2)/\{\pm I\}\simeq SO(3)$ and calculate $\tilde x'=U\tilde xU^\dagger$.")

    put(9, 4, r"""<b>3D harmonic oscillator and su(3) representation theory.</b> In this exercise, you develop some $\mathfrak{su}(3)$ representation theory and
apply it to the 3D harmonic oscillator with Hamiltonian
$$H=\hbar\omega\left(a_1^\dagger a_1+a_2^\dagger a_2+a_3^\dagger a_3+\frac32\right).\qquad(14)$$""",
        i=r"Show that $$J_{ij}=a_i^\dagger a_j\qquad(15)$$ is conserved, i.e. $[H,J_{ij}]=0$. Show furthermore that there is an algebra isomorphism (technically, of the complexification $\mathfrak u(3)_\mathbb C$, the complex $3\times3$ matrices with the matrix commutator as bracket) $$\varphi:\ \mathfrak u(3)=\mathrm{span}\{E_{ij}\}_{ij}\longrightarrow\mathrm{span}\{J_{ij}\}_{ij};\quad E_{ij}\mapsto J_{ij},\qquad(16)$$ where $E_{ij}$ is the $3\times3$ matrix with zeros everywhere except a one in entry $(i,j)$, $(E_{ij})_{kl}=\delta_{ik}\delta_{jl}$ (17). Hint: a Lie algebra isomorphism means that $\varphi$ is an isomorphism of vector spaces and $[\varphi(x),\varphi(y)]=\varphi([x,y])$.",
        ii=r"""The $\mathfrak u(3)$ algebra decomposes as $\mathfrak u(3)\cong\mathfrak u(1)\oplus\mathfrak{su}(3)$, where $\mathfrak u(1)$ is spanned by $I$ and the
(complexified) $\mathfrak{su}(3)=\{A\in\mathrm{Mat}_{3\times3}(\mathbb C)\,|\,\mathrm{tr}A=0\}$ (18). To understand the representation theory, we focus on
$\mathfrak{su}(3)$, with the basis
$$h_1=E_{11}-E_{22},\ h_2=E_{22}-E_{33},\quad e_1=E_{12},\ e_2=E_{23},\ e_3=E_{13},\quad f_1=E_{21},\ f_2=E_{32},\ f_3=E_{31}.\qquad(19)$$
<ul><li>(a) Calculate the commutator of $h_i$ with the other elements, i.e. calculate $\mathrm{ad}_{h_i}(\cdot)$, where $\mathrm{ad}_x(y)=[x,y]$ (20).</li>
<li>(b) Define the Cartan subalgebra $\mathfrak h=\mathrm{span}\{h_1,h_2\}$. Show that, as a vector space, $\mathfrak{su}(3)=\mathfrak h\oplus\bigoplus_\alpha\mathfrak g_\alpha$ (21), where $\alpha\in\mathfrak h^*$ is called a root and each $\mathfrak g_\alpha$ is a simultaneous eigenspace of the adjoint action of $\mathfrak h$: $x\in\mathfrak g_\alpha\Rightarrow\mathrm{ad}_{h_i}(x)=\alpha(h_i)\,x$ (22). Show that the roots split into positive and negative roots, $\Delta_+=\{(2,-1),(1,1),(-1,2)\}$, $\Delta_-=\{(-2,1),(-1,-1),(1,-2)\}$ (23), where $\alpha=(m,n)$ denotes $\alpha(h_1)=m$, $\alpha(h_2)=n$ (24).</li>
<li>(c) Show that for each $\alpha\in\Delta_+$ there is an $\mathfrak{su}(2)$ subalgebra of $\mathfrak{su}(3)$ spanned by $e_\alpha\in\mathfrak g_\alpha$, $h_\alpha\in\mathfrak h$, $f_\alpha\in\mathfrak g_{-\alpha}$ (25).</li></ul>""",
        iii=r"""We can now describe the irreducible representations of $\mathfrak{su}(3)$. Consider a finite-dimensional irrep $\rho:\mathfrak{su}(3)\to\mathfrak{gl}(V)$ (26).
<ul><li>(a) Show that there is a highest weight vector $v\in V$: a common eigenvector of $h_1$ and $h_2$, $\rho(h_i)v=\lambda(h_i)v$, $\lambda\in\mathfrak h^*$ (27), annihilated by all $e_\alpha$ of positive roots, $\rho(e_\alpha)v=0$ for all $\alpha\in\Delta_+$ (28). Show that $V$ is generated by the action of the $\rho(f_\alpha)$ on $v$.</li>
<li>(b) Show that $\lambda(h_\alpha)\in\mathbb Z$ for all $\alpha\in\Delta_+$ (29).</li>
<li>(c) What is the highest weight vector of the adjoint representation from (ii)?</li></ul>""",
        iv=r"Back to the 3D harmonic oscillator: what are the degenerate eigenspaces of $H$? Show that each such eigenspace is an irrep of $\mathfrak{su}(3)$ and find its highest weight.")

    # ---------------------------------------------------------------- sheet X
    put(10, 1, r"""<b>Harmonic oscillator in spherical coordinates.</b> Consider an isotropic harmonic oscillator in three dimensions with Hamiltonian
$$H=\frac1{2m}(p_x^2+p_y^2+p_z^2)+\frac{m\omega^2}2(x^2+y^2+z^2).\qquad(1)$$
The goal is to derive the spectrum of this system with the same approach as for the hydrogen atom.""",
        i=r"Using what you know about the harmonic oscillator, what is the energy spectrum and what are the degeneracies? (The rest of the exercise recovers this result&hellip; the hard way.)",
        ii=r"In polar coordinates, let $\Psi(r,\theta,\phi)=\frac{u(r)}rY_{\ell m}(\theta,\phi)$ ($\ell\in\{0,1,2,\dots\}$, $m\in\{-\ell,\dots,\ell\}$) be an eigenfunction of (1) with energy $E$, so that (as shown in class) the time-independent Schrödinger equation reads $$\left[-\frac{d^2}{dr^2}+\frac{\ell(\ell+1)}{r^2}+\mathcal V(r)\right]u(r)=\varepsilon\,u(r),\qquad(2)$$ where $\mathcal V(r)=(m^2\omega^2/\hbar^2)\,r^2$ and $\varepsilon=2mE/\hbar^2$. Show that for $\Psi$ to be square-integrable one must have (up to normalization) $$u(r)\sim r^{\ell+1}\ \text{as}\ r\to0\qquad\text{and}\qquad u(r)\sim\exp\left[-\frac{m\omega}{2\hbar}r^2\right]\ \text{as}\ r\to+\infty.\qquad(3)$$ In what way is this radically different from the hydrogen atom, and why?",
        iii=r"Write the ansatz $$u(r)=\exp\left[-\frac{m\omega}{2\hbar}r^2\right]\times\sum_{k=\ell+1}^{+\infty}c_kr^k\qquad(4)$$ and use the Schrödinger equation to obtain the recursion relation $$c_{k+2}=\frac{\frac{m\omega}\hbar(2k+1)-\varepsilon}{(k+2)(k+1)-\ell(\ell+1)}\,c_k.\qquad(5)$$ What is the value of the $c_k$ when $k-\ell$ is even? How many of the $c_k$ are free?",
        iv=r"Require the wave function to be square-integrable and find the allowed energies at fixed $\ell$. Draw the resulting spectrum in the $(\ell,E)$ plane.",
        v=r"Show that the energy spectrum, including degeneracies, reproduces the result anticipated in (i).")

    put(10, 2, r"""<b>Projective representations.</b> As seen in class, the group SO(3) has projective representations (with half-integer spin). Here
we study a simple analogue of that effect. Consider the finite group $G=\mathbb Z_2\times\mathbb Z_2$ and call its two generators $g$ and $h$, so that
$$g^2=\mathrm{id}=h^2,\qquad gh=hg.\qquad(6)$$""",
        i=r"Consider the map $\gamma$ from $\mathbb Z_2\times\mathbb Z_2$ to the $2\times2$ matrices $$\gamma(\mathrm{id})=\begin{pmatrix}1&0\\0&1\end{pmatrix},\ \gamma(g)=\begin{pmatrix}1&0\\0&-1\end{pmatrix},\ \gamma(h)=\begin{pmatrix}0&1\\1&0\end{pmatrix},\ \gamma(gh)=\begin{pmatrix}0&-1\\1&0\end{pmatrix}.\qquad(7)$$ Show that this map is a projective representation of $G$ with cocycle phases $$c_2(a,b)=\begin{cases}+1 & \text{if }a=\mathrm{id}\text{ or }b=\mathrm{id}\text{ or }a=h\text{ or }b=g,\\-1 & \text{otherwise}.\end{cases}\qquad(8)$$",
        ii=r"Show that no 1-cycle phases $c_1(a)$ remove the 2-cycle phase: for any 1-cycle $c_1(a)$ there is always at least one pair $(a,b)$ with $$\hat c_2(a,b)\equiv c_2(a,b)\frac{c_1(a)c_1(b)}{c_1(ab)}\neq+1.\qquad(9)$$",
        iii=r"Define the covering group $E=\mathbb Z_2\times G$ with multiplication $$(x,a)\cdot(y,b)=(xy\,c_2(a,b),\,ab),\qquad(10)$$ where $x,y\in\{\pm1\}=\mathbb Z_2$ and $a,b\in G$. Show that $E$ is really a group (in fact isomorphic to the dihedral group $D_4$) and that $\gamma$ lifts to an honest, non-projective representation of $E$, defined for any $a\in G$ by $$\hat\gamma(1,a)=\gamma(a),\qquad\hat\gamma(-1,a)=-\gamma(a).\qquad(11)$$",
        iv=r"The construction of the covering group generalises to arbitrary projective representations. Let $G$ be any group and $\rho$ any projective representation of $G$ with cocycle phases $c_2(g,h)$. Let $U$ be the subgroup of $U(1)$ generated by all cocycle phases $c_2(g,h)$, $g,h\in G$. The covering group is the set $E=U\times G$ with multiplication $$(u_1,g)(u_2,h)=(u_1u_2\,c_2(g,h),\,gh).\qquad(12)$$ Show that this defines a group, and that $\rho$ lifts to an honest, non-projective representation $\hat\rho$ of $E$ by $$\hat\rho(u,g)=u\,\rho(g).\qquad(13)$$ This applies to SO(3), whose cocycle phases are only $\pm1$: its covering group is a two-fold ($\mathbb Z_2$) cover, as is indeed the case for SU(2).")

    # ---------------------------------------------------------------- sheet XI
    put(11, 1, r"""<b>More on the dynamical symmetry.</b> In this exercise, we study the $\mathfrak{so}(4)$ symmetry of the Coulomb potential in more detail.
The additional conserved charge of the hydrogen atom $H=\frac{p^2}{2m}-\frac\kappa r$ is the Pauli-Lenz vector
$$\mathbf J=\frac1{2m}\left(\mathbf p\wedge\mathbf L-\mathbf L\wedge\mathbf p\right)-\kappa\frac{\mathbf x}r,\qquad(1)$$
where $\mathbf p$ is the momentum operator and $\mathbf L$ the angular momentum operator. On a subspace of fixed negative energy, one can form an
$\mathfrak{su}(2)\oplus\mathfrak{su}(2)$ algebra by combining
$$\mathbf S=\frac12\left(\mathbf L+a\mathbf J\right),\qquad\mathbf D=\frac12\left(\mathbf L-a\mathbf J\right),\qquad(2)$$
with $a$ some energy-dependent factor. We want to describe the representations of this algebra that appear for the hydrogen atom more concretely.""",
        i=r"We know that the eigenspace of energy $E_n$ is spanned by $|n,l,m\rangle$, $l=0,\dots,n-1$, $m=-l,\dots,l$. In this space there must be a highest weight vector $|\psi\rangle$ annihilated by $S_+$ and $D_+$. Show that this vector must satisfy $$J_+|\psi\rangle=L_+|\psi\rangle=0,\qquad(3)$$ and that therefore $|\psi\rangle$ must be a superposition of the $|n,l,l\rangle$, $l=0,\dots,n-1$.",
        ii=r"Calculate the commutators $$[L_\pm,J_+],\qquad[L_3,J_+],\qquad(4)$$ and use the result to show that $J_+|n,l,l\rangle\propto|n,l+1,l+1\rangle$. Conclude that the highest weight vector is $|\psi\rangle=|n,n-1,n-1\rangle$. Hint: use $[L_j,J_k]=i\hbar\,\varepsilon_{jkl}J_l$ and the definition $V_\pm=V_1\pm iV_2$.",
        iii=r"""For the argument above we needed the bound $l\le n-1$. We now show these properties by explicit calculation.
<ul><li>(a) Use the method of Section 8.2.2 of the lecture notes to show that the wave function of $|n,n-1,n-1\rangle$ is $$\psi(r,\theta,\varphi)\propto r^{n-1}\sin^{n-1}\theta\;e^{i(n-1)\varphi}\exp\left(-\frac{m\kappa}{\hbar^2n}r\right).\qquad(5)$$</li>
<li>(b) Show that $J_+$ can be written as $$J_+=\frac im\left(p_3L_+-\hbar p_+-p_+L_3\right)-\kappa\sin\theta\,e^{i\varphi}.\qquad(6)$$</li>
<li>(c) Show that $J_+\psi(r,\theta,\varphi)=0$ (7). Hint: the differential operator $p_+$ is $$p_+=-i\hbar\,e^{i\varphi}\left(\sin\theta\frac{\partial}{\partial r}+\frac{\cos\theta}r\frac{\partial}{\partial\theta}+\frac i{r\sin\theta}\frac{\partial}{\partial\varphi}\right),\qquad(8)$$ which follows from the gradient in spherical coordinates.</li></ul>""",
        iv=r"(optional) Similarly, show that $J_3\psi(r,\theta,\varphi)=0$ (9).",
        v=r"Use the results of the previous parts to describe the energy eigenspace in terms of ladder operators acting on $|n,n-1,n-1\rangle$. Count the degeneracy of this eigenspace once more.")

    put(11, 2, r"""<b>Spinors.</b>""",
        i=r"Let $\vec e$ be a given unit vector in $\mathbb R^3$. A spin-1/2 particle is in a state $|\chi\rangle$ with $$\langle\vec\sigma\rangle=\vec e,\qquad(10)$$ where $\vec\sigma$ are the Pauli matrices. Find the state $|\chi\rangle$.",
        ii=r"What is the probability that a measurement of the observable $S_z$ (the $z$-component of spin) in this state gives $\hbar/2$?")

    put(11, 3, r"""<b>Addition of spins.</b> Consider two irreducible representations $D_j$ of $\mathfrak{su}(2)$ with spins $j=1/2$ and $j=1$. Write their
tensor product $D_{1/2}\otimes D_1$ as a sum of irreducible representations.""")

    from sheettext_qm_c import register as reg_c
    reg_c(put)
