"""QM sheets XII-XIV, full wording as on the sheet (see sheettext_qm.py). register(put) adds them."""


def register(put):
    # ---------------------------------------------------------------- sheet XII
    put(12, 1, r"""<b>Stern-Gerlach experiment.</b> In the Stern-Gerlach experiment, (electrically neutral) particles are shot through an
inhomogeneous magnetic field. A particle is deflected up- or downwards depending on its intrinsic angular momentum, its spin. Finally, the path
the particle has taken is measured by recording where it hits a screen. Sketch the expected measurement results of Stern-Gerlach experiments
carried out with molecules made of""",
        i=r"two spin-$\frac12$ atoms.",
        ii=r"three spin-$\frac12$ atoms.")

    put(12, 2, r"""<b>Vectors and tensors.</b> In this exercise, we define what it means for an observable to &ldquo;transform as a vector&rdquo; and as a
&ldquo;tensor&rdquo;, and work out some examples. &ldquo;Transforming as a vector&rdquo; usually refers to rotations. The vector representation of SO(3) is
its defining action, i.e. $\mathbb R^3$ with the rotations $R_j(\varphi)$ about the axis $e_j$ acting as
$$R_1=\begin{pmatrix}1&0&0\\0&\cos\varphi&-\sin\varphi\\0&\sin\varphi&\cos\varphi\end{pmatrix},\ R_2=\begin{pmatrix}\cos\varphi&0&\sin\varphi\\0&1&0\\-\sin\varphi&0&\cos\varphi\end{pmatrix},\ R_3=\begin{pmatrix}\cos\varphi&-\sin\varphi&0\\\sin\varphi&\cos\varphi&0\\0&0&1\end{pmatrix}.\qquad(1)$$""",
        i=r"""Show that the $\mathfrak{so}(3)\cong\mathfrak{su}(2)$ representation corresponding to the vector representation of SO(3) is the spin-1 representation.
Hint: the generators of $\mathfrak{so}(3)$ are $M_j=i\frac{d}{d\varphi}\big|_{\varphi=0}R_j(\varphi)$; the ladder operators are $M_\pm=M_1\pm iM_2$.
<p>A quantity is called a vector if it transforms in the spin-1 representation $D_1$ under rotations. In particular, rotations act on operators $O$
via the adjoint action of the angular momentum operator $\mathbf L$, $$O\mapsto\hbar^{-1}[L_j,O].\qquad(2)$$ Three operators $J_1,J_2,J_3$ transform
as a vector if they sit in an irreducible $D_1$ subrepresentation of this $\mathfrak{su}(2)$ representation. They can be combined into
$\mathbf J=(J_1,J_2,J_3)^T$ (3).</p>""",
        ii=r"Show again that both the position operators $x_1,x_2,x_3$ and the momentum operators $p_1,p_2,p_3$ transform as vectors. (Other examples are the angular momentum and the Pauli-Lenz vector.) How does $\hbar^{-1}[L_j,\cdot\,]$ act on $\mathbf x$, $\mathbf p$?",
        iii=r"""For an arbitrary vector $J_1,J_2,J_3$, what are the highest and lowest weight states of the corresponding spin-1 representation? This is
called the spherical basis of the vector. Express $\mathbf J$ in these components.
<p>There are generalisations: an operator is a scalar if it transforms in the $D_0$ representation, and a tensor if it transforms in $D_j$ for an
integer $j\ge2$. Scalar and tensor operators can for example be obtained from tensor products of vectors, as we now see.</p>""",
        iv=r"For $D_1=\mathrm{span}\{e_{+1},e_0,e_{-1}\}$ the spin-1 representation ($e_m$ the vector with $M_3$ eigenvalue $m$), define its symmetric tensor product $$S^2D_1=\Big\{\sum_{i,j}c_{i,j}\,e_i\otimes e_j\ \Big|\ c_{i,j}=c_{j,i}\Big\}.\qquad(4)$$ Decompose $S^2D_1$ into irreducible $\mathfrak{su}(2)$ representations and show that it contains a scalar and a tensor.",
        v=r"Use the previous result to show that two vectors $\mathbf J$ and $\mathbf K$ can be combined symmetrically into a tensor $T$ and a scalar $S$, and find expressions for these operators in terms of the components $J_j$, $K_j$. Hint: the components of the rank-2 tensor in the spherical basis are $$T=T_{+2}\tilde e_{-2}-T_{+1}\tilde e_{-1}+T_0\tilde e_0-T_{-1}\tilde e_{+1}+T_{-2}\tilde e_{+2},\qquad(5)$$ where $\tilde e_m$ is the state in $D_2$ with charge $m$. The components can also be arranged in a matrix $$T=\begin{pmatrix}T_{11}&T_{12}&T_{13}\\T_{21}&T_{22}&T_{23}\\T_{31}&T_{32}&T_{33}\end{pmatrix},\qquad(6)$$ as for the vector in (iii). What are the $T_{ij}$?")

    put(12, 3, r"""<b>Clebsch-Gordan coefficients.</b>""",
        i=r"Prove that the Clebsch-Gordan coefficients (in the notation $\langle j_1j_2m_1m_2|j_1j_2jm\rangle$) for the decomposition of the tensor product of spin $l$ and spin $1/2$ into spin $l+1/2$ are $$\left\langle l,\tfrac12,m\mp\tfrac12,\pm\tfrac12\,\middle|\,l,\tfrac12,l+\tfrac12,m\right\rangle=\sqrt{\frac{l\pm m+\frac12}{2l+1}}.\qquad(7)$$ Hint: first focus on the $m_2=1/2$ coefficients. Using one of the recursion relations from the lecture, show that $$\left\langle l,\tfrac12,m-\tfrac32,\tfrac12\,\middle|\,l,\tfrac12,l+\tfrac12,m-1\right\rangle=\sqrt{\frac{l+m-\frac12}{l+m+\frac12}}\left\langle l,\tfrac12,m-\tfrac12,\tfrac12\,\middle|\,l,\tfrac12,l+\tfrac12,m\right\rangle.\qquad(8)$$ Identify the state of highest spin, then use this relation to find all the $m_2=1/2$ coefficients. For the $m_2=-1/2$ coefficients, use the other recursion relation from the lecture.",
        ii=r"An electron in the hydrogen atom is in an orbital angular momentum state with $l=1$. Find the eigenstates $|j,j_z\rangle$ of the total (orbital plus spin) angular momentum in $D_{3/2}$ in terms of the states $|m,s\rangle$, where $m$ and $s$ are the $z$-components of the orbital and spin angular momentum.")

    # ---------------------------------------------------------------- sheet XIII
    put(13, 1, r"""<b>Time-energy uncertainty.</b>""",
        i=r"Let $|\psi(t)\rangle$ be a solution of the Schrödinger equation (with a time-independent Hamiltonian $H$), and write the normalized initial state as $|\psi(0)\rangle:=|\psi\rangle$. Show that $$\langle\psi|\psi(t)\rangle=\exp\left(-\frac{it}\hbar\langle H\rangle-\frac{t^2}{2\hbar^2}(\Delta H)^2\right)\left(1+O(|t|^3)\right),\qquad(1)$$ where $(\Delta H)^2=\langle H^2\rangle-\langle H\rangle^2$ and $\langle\cdot\rangle$ denotes expectation values in the state $|\psi\rangle$.",
        ii=r"Show that the probability that the state $|\psi\rangle$ does not change within a time $t$ is $$P[\text{no change}]=\exp\left(-(\Delta H)^2t^2/\hbar^2\right)\left(1+O(|t|^3)\right).\qquad(2)$$ This is a &lsquo;time-energy uncertainty relation&rsquo; in the sense that the typical time needed to jump from $|\psi\rangle$ to some other state is inversely proportional to $\Delta H$.",
        iii=r"What is $P[\text{no change}]$ when $|\psi\rangle$ is an eigenstate of $H$? Is that consistent with eq. (2)?")

    put(13, 2, r"""<b>Quantum Zeno effect.</b> Let $U_t=e^{-iHt/\hbar}$ be the evolution operator of the Hamiltonian $H$, and let $P=|\phi\rangle\langle\phi|$ be
the projector onto some normalised state $|\phi\rangle$.""",
        i=r"Show that $$\underbrace{PU_{t/n}PU_{t/n}\cdots PU_{t/n}}_{n\text{ times}}P=\langle\phi|U_{t/n}|\phi\rangle^n\,P.\qquad(3)$$",
        ii=r"Using Question 1, show that $$\langle\phi|U_{t/n}|\phi\rangle^n=e^{-i\langle H\rangle t/\hbar}\left(1+O(t^2/n)\right),\qquad(4)$$ where $\langle H\rangle$ is the expectation value of $H$ in the state $|\phi\rangle$.",
        iii=r"Deduce that, for fixed $t$, $$\lim_{n\to+\infty}\underbrace{PU_{t/n}PU_{t/n}\cdots PU_{t/n}}_{n\text{ times}}P=e^{-i\langle H\rangle t/\hbar}P.\qquad(5)$$ Note: this shows that the abrupt changes of states caused by measurements are radically different from the steady evolution described by the Schrödinger equation. Here (eq. (3)) we repeated the measurement $P=|\phi\rangle\langle\phi|$ over and over on an evolving system. This led to eq. (5): repeated measurements &lsquo;freeze&rsquo; quantum states, the system never moves away from $|\phi\rangle$.")

    put(13, 3, r"""<b>Hardy's paradox.</b> In this exercise, we study an entangled system whose measurement results cannot be described by classical
random variables. Let $\mathcal H_A$ and $\mathcal H_B$ be 2-dimensional Hilbert spaces, each with an orthonormal basis $\{|\pm\rangle\}$. Alice and Bob
perform measurements on a system in the state
$$|\psi\rangle=\frac1{\sqrt3}\Big(|+\rangle\otimes|+\rangle+|-\rangle\otimes|+\rangle+|-\rangle\otimes|-\rangle\Big)\in\mathcal H_A\otimes\mathcal H_B.\qquad(6)$$
Alice can measure two observables $A_0$, $A_1$, defined by
$$A_0|\pm\rangle\otimes|\phi\rangle=\pm|\pm\rangle\otimes|\phi\rangle,\qquad A_1|\pm\hat n\rangle\otimes|\phi\rangle=\pm|\pm\hat n\rangle\otimes|\phi\rangle,\qquad\forall|\phi\rangle\in\mathcal H_B,\qquad(7)$$
where $|\pm\hat n\rangle:=\frac1{\sqrt2}\left(|+\rangle\pm|-\rangle\right)$ (8). Denote the result of measuring $A_i$ by $a_i\in\{+1,-1\}$. Then Bob measures
either $B_0$ or $B_1$, where
$$B_0|\omega\rangle\otimes|\pm\rangle=\pm|\omega\rangle\otimes|\pm\rangle,\qquad B_1|\omega\rangle\otimes|\pm\hat m\rangle=\pm|\omega\rangle\otimes|\pm\hat m\rangle,\qquad\forall|\omega\rangle\in\mathcal H_A,\qquad(9)$$
with $|+\hat m\rangle:=\frac1{\sqrt5}\left(2|+\rangle+|-\rangle\right)$, $|-\hat m\rangle:=\frac1{\sqrt5}\left(|+\rangle-2|-\rangle\right)$ (10). Denote the result of
measuring $B_j$ by $b_j\in\{+1,-1\}$.""",
        i=r"Show that $$|\psi\rangle\propto|+\hat n\rangle\otimes\left(2|+\rangle+|-\rangle\right)-|-\hat n\rangle\otimes|-\rangle.\qquad(11)$$",
        ii=r"Show that the measurement probabilities satisfy: when Alice measures $A_0$ and Bob $B_0$, $P[a_0>b_0]=0$ (12); when Alice measures $A_1$ and Bob $B_0$, $P[b_0>a_1]=0$ (13); when Alice measures $A_1$ and Bob $B_1$, $P[a_1>b_1]=0$ (14).",
        iii=r"Argue that if $a_0,a_1,b_0,b_1$ were classical random variables, then (12)-(14) would imply $P[a_0>b_1]=0$ when Alice measures $A_0$ and Bob measures $B_1$.",
        iv=r"Show that when Alice measures $A_0$ and Bob measures $B_1$ on the state $|\psi\rangle$, then $P[a_0>b_1]>0$, contrary to the classical reasoning! So we cannot think of the quantum measurement results $a_0,a_1,b_0,b_1$ as jointly distributed classical random variables; a key point is that e.g. $a_0$ and $a_1$ cannot be observed simultaneously, since their measurement operators do not commute.")

    # ---------------------------------------------------------------- sheet XIV
    put(14, 1, r"""<b>Anharmonic oscillator.</b> Consider the Hamiltonian of an anharmonic oscillator in one dimension,
$$H=H_0+H_a,\qquad H_0=-\frac{\hbar^2}{2m}\Delta+\frac12m\omega^2x^2,\qquad H_a=\lambda\left(\frac x{x_0}\right)^4,\qquad(1)$$
where $x_0=\sqrt{\frac\hbar{m\omega}}$. The aim is to determine the energy spectrum in second-order perturbation theory.""",
        i=r"Express $H$ in terms of the creation and annihilation operators of the harmonic oscillator.",
        ii=r"Determine the matrix elements of $H_a$ in the eigenbasis $\{|n\rangle\}$, $n=0,1,\dots$, of the harmonic oscillator; deduce the first-order correction to the energy eigenvalues.",
        iii=r"Calculate the eigenvalues of $H$ to second order in $\lambda$.",
        iv=r"The relative corrections diverge for large energies (large $n$), so for these eigenstates perturbation theory is not very useful. Why was this to be expected?")

    put(14, 2, r"""<b>Stark effect.</b> A hydrogen atom is placed in an external electric field $\vec E$. This adds to the electronic Hamiltonian the term
$$\Delta H=-e\vec E\cdot\vec x,\qquad(2)$$
where $e<0$ is the charge of the electron. Use degenerate perturbation theory to determine the change in the energy spectrum and the eigenstates,
to first order in the perturbation (2), for the states with $n=2$. Hint: the hydrogen eigenfunctions $\Psi_{n,\ell,m}(r,\theta,\phi)$ with $n=2$ are
$$\Psi_{2,0,0}=\frac1{\sqrt{8\pi a_0^3}}\left(1-\frac r{2a_0}\right)e^{-\frac r{2a_0}},\qquad\Psi_{2,1,m}=\frac1{(2a_0)^{3/2}}\frac r{\sqrt3a_0}e^{-r/2a_0}\,Y_{1,m},$$
$$Y_{1,0}=\sqrt{\frac3{4\pi}}\cos\theta,\qquad Y_{1,\pm1}=\mp\sqrt{\frac3{8\pi}}e^{\pm i\phi}\sin\theta.$$""")

    put(14, 3, r"""<b>Spin-orbit coupling and Zeeman effect.</b> Consider an electron in a hydrogen atom in a constant magnetic field $\vec B$ along the $z$-axis.
Without the magnetic field and ignoring spin-orbit coupling, the eigenfunctions are labelled by $(n,\ell,m,m_s)$, where $m_s=\pm\frac12$ is the spin
quantum number. The additional effects give $H=H_0+\Delta H$ with
$$\Delta H=H_{SO}+H_Z=\frac1{2m_e^2c^2}\frac1r\frac{dV}{dr}\,\vec L\cdot\vec S+\frac{\mu_BB_z}\hbar(L_z+2S_z),\qquad(3)$$
where $V(r)=-e^2/r$ and $\mu_B=\frac{\hbar e}{2m_ec}$ is the Bohr magneton.""",
        i=r"If the second term dominates (Paschen-Back effect), determine the first-order perturbation of the energy spectrum, treating only the spin-orbit coupling as a perturbation. How big must $B_z$ be to justify this approximation? Hint: the following expectation value may be useful (eq. (9.7.29) in the script): $$\left\langle\frac1{r^3}\right\rangle_{n\ell}=\frac1{a_0^3n^3\,\ell(\ell+1/2)(\ell+1)},\qquad(4)$$ where $a_0:=\hbar^2/(m_ee^2)$ is the Bohr radius.",
        ii=r"Next, determine the energy spectrum in first-order perturbation theory, treating both terms (i.e. $\Delta H$) as the perturbation. Hint: you need to diagonalise the $2n^2\times2n^2$ matrix with $\ell=0,1,\dots,n-1$, $m=-\ell,\dots,\ell$ and $m_s=\pm\frac12$. Since $[\vec L^2,\Delta H]=[L_z+S_z,\Delta H]=0$, this matrix is block-diagonal with $2\times2$ blocks.",
        iii=r"For $B_z=0$, reproduce the spin-orbit result derived in the lectures. Show that the first-order correction in $B_z$ to this result is $$\Delta E_{n\ell jm_j}=g_{\ell j}\,\mu_BB_z\,m_j,\qquad m_j=-j,\dots,j,\qquad(5)$$ where $j$ and $m_j$ refer to the diagonal representation of the rotation group for $\vec J=\vec L+\vec S$, and $$g_{\ell,\ell+1/2}=\frac{2+2\ell}{1+2\ell},\qquad g_{\ell,\ell-1/2}=\frac{2\ell}{1+2\ell}.\qquad(6)$$")
