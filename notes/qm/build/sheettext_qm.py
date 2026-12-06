"""Full wording of the QM exercise sheets (Quantenmechanik I, Prof. M. Gaberdiel), as on the sheet.

The cards of the game show a condensed goal and short step prompts; this keeps the sheet's own text (intro + each subquestion),
transcribed from materials/quantum-mechanics/exercises/Exercises <n>.pdf with the equations retyped as LaTeX in the sheet's notation.
Keys follow the game ids, which use the numbering of the HS25 sheets (the questions new in HS26 were transcribed from the HS26 sheets
when they were added and already carry their full text, so they are not repeated here).
Output: game/content/qm/sheettext.json  { encId: { intro: html, parts: { "i": html, ... } } }
Run: python3 notes/qm/build/sheettext_qm.py
"""
import json, os

T = {}

def put(sheet, q, intro, **parts):
    T[f'qm-sheet-s{sheet}q{q}'] = {'intro': intro, 'parts': parts, 'source': f'Exercise sheet {sheet}, Question {q}'}

# ---------------------------------------------------------------- sheet I
put(1, 1, r"""<b>Compton effect.</b> In this exercise we compare Thomson and Compton scattering, which describe the scattering of light off an
electron. In Thomson scattering, light is treated classically, i.e. as a field (part (i)). In experiments with high-frequency light, deviations
from Thomson scattering are observed: this is the Compton effect. It can be explained if light is interpreted as a collection of quanta called
photons (part (ii)). Classical Thomson scattering is a certain limit of the quantum Compton effect (part (iii)).""",
    i=r"""For Thomson scattering, we consider an electron interacting with a classical electromagnetic plane wave
$$\mathbf E(\mathbf x,t)=\boldsymbol\varepsilon\,E_0\cos(\mathbf k\cdot\mathbf x-\omega t),\qquad(1)$$
where $\boldsymbol\varepsilon$ is the polarisation vector, perpendicular to $\mathbf k$. In the non-relativistic setting, when the velocity of the
electron is small compared to $c$, the electron only feels the Lorentz force of the electric field; the magnetic field can be neglected. The
equation of motion of the electron is then
$$m\ddot{\mathbf x}=-e\,\mathbf E(\mathbf x,t).\qquad(2)$$
The electron is accelerated and thus emits an electromagnetic wave. Assume that the electron is initially at rest and solve the equations of
motion. What is the frequency of the emitted light?""",
    ii=r"""In experiments, it was observed that the relation between the frequencies of the incoming and scattered light can deviate strongly
from the one found for Thomson scattering. Compton explained this with the particle interpretation of light: the scattering is an elastic
collision between a photon and an electron (figure on the sheet: photon $(cp_1,\mathbf p_1)$ hits the electron at rest $(mc^2,\mathbf 0)$; out
come the photon $(cp_2,\mathbf p_2)$ and the electron $(c\sqrt{m^2c^2+p^2},\mathbf p)$). The electron is initially at rest and interacts with a
photon of 4-momentum $(cp_1,\mathbf p_1)$ and wavelength $\lambda_1=h/p_1$. The particles scatter elastically and the photon is deflected by an
angle $\theta$. Using the conservation of 4-momentum, show that the outgoing photon has wavelength
$$\lambda_2=\lambda_1+\frac{h}{mc}\,(1-\cos\theta).\qquad(3)$$""",
    iii=r"In which limit does one recover Thomson scattering from Compton scattering? For which frequencies of light is the Compton effect observable?")

put(1, 2, r"""<b>Bohr atom.</b> Inspired by Rutherford's experiments (1911), which showed that the atom consists of a small, positively charged
core surrounded by negatively charged electrons, Niels Bohr in 1913 introduced his model of the atom, in which the electrons orbit the proton on
circular paths of radius $r$. The orbital angular momentum and the allowed radii are quantized according to
$$mv_nr_n=n\hbar,\qquad(4)\qquad\qquad r_n=\frac{n^2\hbar^2}{me^2}.\qquad(5)$$""",
    i=r"Use the de Broglie relation $\lambda=h/p$, where $p=mv$ is the momentum of the electron, to show that $$\frac{\lambda}{r_n}=\frac{2\pi}{n},\qquad(6)$$ i.e. that the waves of the electron &ldquo;fit around the orbit&rdquo;.",
    ii=r"Show that the speed of an electron in a Bohr orbit is much less than the speed of light (so it is reasonable to neglect relativistic effects).",
    iii=r"Show that the wavelength of light emitted by a Bohr atom (take for example the transition from the orbit $n=\infty$ to the orbit $n=1$) is much greater than the size of the Bohr atom (take the radius of the first Bohr orbit, the &ldquo;Bohr radius&rdquo;).")

put(1, 3, r"""<b>Galileo invariance of the Schrödinger equation.</b> Suppose that $\Psi(x,t)$ is a solution of the time-dependent Schrödinger
equation for a free particle,
$$i\hbar\,\partial_t\Psi(x,t)=-\frac{\hbar^2}{2m}\partial_x^2\Psi(x,t).\qquad(7)$$
Show that, for any constant $u$,
$$\Psi_u(x,t)=\Psi(x-ut,t)\,\exp\!\left(\frac{im}{\hbar}ux-\frac{im}{2\hbar}u^2t\right)\qquad(8)$$
is also a solution of the time-dependent Schrödinger equation.""")

# ---------------------------------------------------------------- sheet II
put(2, 1, r"""<b>Ehrenfest's theorem.</b> Prove Ehrenfest's theorem
$$m\frac{d^2}{dt^2}\langle x\rangle=-\langle V'(x)\rangle$$
for motion in a potential $V$. Hint: bring $\frac{d}{dt}\langle x\rangle$ into a form where it is proportional to $\Psi\overleftrightarrow{\partial_x}\Psi^*$.""")

put(2, 2, r"""<b>Reality of energy.</b> Show that the expectation value of the Hamilton operator of a non-relativistic particle is real,
$$\langle H\rangle=\langle H\rangle^*.$$""")

put(2, 3, r"""<b>Probability current.</b> Using the superposition principle or otherwise, show that the wave function
$$\Psi_k(x,t)=\left(Ae^{\frac{ikx}{\hbar}}+Be^{-\frac{ikx}{\hbar}}\right)e^{-\frac{iE_k}{\hbar}t},$$
where $A$, $B$ and $k$ are constants and $E_k=\frac{k^2}{2m}$, is a solution of the time-dependent Schrödinger equation with $V(x)=0$. Show that
the probability current of $\Psi_k(x,t)$ is
$$j(x,t)=\left(|A|^2-|B|^2\right)\frac km.$$""")

# ---------------------------------------------------------------- sheet III
put(3, 1, r"""<b>Gaussian wave functions.</b> Consider the Gaussian wave function
$$\Psi(x)=A\exp\left(-\lambda x^2/2\right),\qquad(1)$$
where $\lambda>0$.""",
    i=r"Find $A$ such that this wave function is normalised.",
    ii=r"Sketch $\Psi(x)$. How does the picture depend on $\lambda$? Find the potential $V(x)$ such that the wave function (1) solves the stationary Schrödinger equation for a certain value of the energy, and derive the energy $E$ assuming $V(0)=0$. Where have you met that potential before?",
    iii=r"Compute the variances of position and momentum measurements, $(\Delta x)^2=\langle x^2\rangle-\langle x\rangle^2$ and $(\Delta p)^2=\langle p^2\rangle-\langle p\rangle^2$. Calculate $\Delta x\cdot\Delta p$. Hint: the momentum operator is $p=-i\hbar\frac{\partial}{\partial x}$.",
    iv=r"Suppose you want to trap a particle in the potential $V(x)$ from (ii). How would you tune $\lambda$ to have good control over the position of the particle? Explain why it is impossible to localise the particle perfectly ($\Delta x=0$) by considering two of the key quantities from earlier parts of this problem.")

put(3, 2, r"""<b>Particle in a one-dimensional box I.</b>""",
    i=r"Consider a particle of mass $m$ on the interval $[0,a]$ (one-dimensional box). Suppose that at time $t=0$ the system is described by the wave function $\Psi(x,0)=\frac1{\sqrt a}$. What is the probability that the energy $E_n=\frac{n^2\pi^2\hbar^2}{2ma^2}$ is measured? Hint: the eigenstates with energies $E_n$ are $$\psi_n(x)=\sqrt{\frac2a}\sin\left(\frac{n\pi x}{a}\right).\qquad(2)$$",
    ii=r"Deduce that $$\sum_{m=1}^\infty\frac1{(2m-1)^2}=\frac{\pi^2}8,\qquad(3)$$ and hence that the $\zeta$-function $$\zeta(s)=\sum_{n=1}^\infty n^{-s}\qquad(4)$$ takes the value $\zeta(2)=\frac{\pi^2}6$.")

put(3, 3, r"""<b>Particle in a one-dimensional box II.</b> Show that for a particle confined to the one-dimensional box $[0,a]$ in its $n$-th
eigenstate
$$\langle x\rangle=\frac a2,\qquad\langle(x-\langle x\rangle)^2\rangle=\frac{a^2}{12}\left(1-\frac6{n^2\pi^2}\right),\qquad(5)$$
and show that as $n\to\infty$ the classical limit is approached. (In the classical limit, the particle bounces back and forth between the ends of
the box and is equally likely to be anywhere in it.)""")

put(3, 4, r"""<b>Particle in a one-dimensional box III.</b> A particle, moving freely between impenetrable barriers at $x=0$ and $x=a$, is in its
lowest-energy stationary state when the barrier at $x=a$ is suddenly moved to $x=2a$. By expanding the original wave function in the
eigenfunctions for the motion within $[0,2a]$, find the wave function at a later time $t$, and show that it is a superposition of states of
energies
$$E_n=\frac{n^2\pi^2\hbar^2}{8ma^2}\qquad(6)$$
with only the $n=2$ state and the $n=1,3,5,\dots$ states contributing to the superposition. Show that the probability of finding the energy
unchanged (compared to the original setup) is $1/2$. What would classical intuition say about how the energy changes (or not)?""")

# ---------------------------------------------------------------- sheet IV
put(4, 1, r"""<b>One-dimensional $\delta$-function potential.</b> Consider a particle of mass $m$ in one dimension, shot from the left ($x<0$) at
the idealised potential $V(x)=V\delta(x)$. For the solution of the Schrödinger equation
$$-\frac{\hbar^2}{2m}\psi''(x)+V\delta(x)\psi(x)=E\psi(x)\qquad(1)$$
we make the ansatz
$$\psi(x)=\begin{cases}e^{ikx/\hbar}+Re^{-ikx/\hbar}, & x<0,\\ Te^{ikx/\hbar}, & x>0,\end{cases}\qquad(2)$$
where $E=k^2/2m$. Determine the continuity conditions for $\psi$ and its first derivative at $x=0$ in order to calculate the reflection and
transmission coefficients $R$ and $T$. Verify the probability conservation
$$|R|^2+|T|^2=1.\qquad(3)$$
Hint: integrating eq. (1) once shows that the first derivative of $\psi$ jumps at $x=0$.""")

put(4, 2, r"""<b>Infinite square well.</b> For the one-dimensional square well $V=-V_0$ for $|x|<a$ and $V=0$ otherwise, show that in the limit where
the depth $V_0\to\infty$ while the width $a\to0$ with $V_0a$ constant, the ground-state energy $E_0$ stays finite (non-zero and negative).""")

put(4, 3, r"""<b>General potentials.</b>""",
    i=r"Let $V(x)$ be an arbitrary potential in one dimension with $V(x)\to0$ as $x\to\pm\infty$. Let $\chi(x)$ be a stationary state for a particle scattering off this potential, with asymptotic behaviour $\chi(x)=e^{ikx}+Ae^{-ikx}$ for $x\ll0$ and $\chi(x)=Be^{ikx}$ for $x\gg0$. Show that the probability current is independent of $x$, and deduce that $|A|^2+|B|^2=1$. How should you interpret this?",
    ii=r"Show that for any state $\langle T\rangle\ge0$, where $T=p^2/2m$. By considering $\langle T+V\rangle$, deduce that for a potential well $V$ of any shape the lowest-energy state has an energy greater than the bottom of the well.")

put(4, 4, r"""<b>The deuteron.</b> As a model for the deuteron (the deuterium nucleus), consider a particle in the three-dimensional square-well
potential
$$V(r)=\begin{cases}-V, & r<a,\\ 0, & r>a.\end{cases}\qquad(4)$$
Here $V>0$ is a constant. Find the spherically symmetric bound-state wave functions, i.e. those that do not depend on the angles $\theta$ and
$\phi$, so that $\Delta\equiv\frac1r\frac{\partial^2}{\partial r^2}r$. Is there always a bound state? Hint: define $\chi(r)\equiv r\psi(r)$, where
$\psi(r)$ is a spherically symmetric solution of the Schrödinger equation, and write down the differential equation $\chi(r)$ satisfies.""")

# ---------------------------------------------------------------- sheet V
put(5, 1, r"""<b>Transfer matrix method.</b> In this exercise, we study a method to solve systems with a piecewise constant potential.""",
    i=r"""We first consider a step
$$V(x)=\begin{cases}V_L, & x<0,\\ V_R, & \text{else}.\end{cases}\qquad(1)$$
Solving the Schrödinger equation on both sides of $x=0$ separately gives
$$\psi_L(x)=A_Le^{ikx}+B_Le^{-ikx},\quad k=\frac{\sqrt{2m(E-V_L)}}{\hbar},\qquad(2)$$
$$\psi_R(x)=A_Re^{iqx}+B_Re^{-iqx},\quad q=\frac{\sqrt{2m(E-V_R)}}{\hbar},\qquad(3)$$
where $k$ and $q$ can be real or imaginary, depending on the sign of $E-V_{L/R}$ (we assume $E\neq V_L$ and $E\neq V_R$). Assume the coefficients
$A_R$, $B_R$ to the right of the step are known. As $\psi$ and $\psi'$ must be continuous at $x=0$, the coefficients to the left are related by
$$\begin{pmatrix}A_L\\B_L\end{pmatrix}=M\begin{pmatrix}A_R\\B_R\end{pmatrix},\qquad(4)$$
where $M$ is called the transfer matrix. Determine $M$ in terms of $k$, $q$.""",
    ii=r"""To describe several potential steps, we also need a &ldquo;propagation&rdquo; matrix, describing how the wave function changes over a
region of constant potential. We write the wave function with coordinates relative to the left ($x=x_1$) and right ($x=x_2$) edges of this region:
$$\psi(x)=A_1e^{ik(x-x_1)}+B_1e^{-ik(x-x_1)}\qquad(5)$$
$$\psi(x)=A_2e^{ik(x-x_2)}+B_2e^{-ik(x-x_2)}.\qquad(6)$$
Find the propagation matrix $N$, defined by
$$\begin{pmatrix}A_1\\B_1\end{pmatrix}=N\begin{pmatrix}A_2\\B_2\end{pmatrix}.\qquad(7)$$""",
    iii=r"Now consider a general piecewise constant potential (figure on the sheet). Suppose you are given $(A_R,B_R)$, describing the wave function on the right. Find an expression for $(A_L,B_L)$, describing the wave function on the left, in terms of transfer and propagation matrices.",
    iv=r"""We now consider the square well familiar from the lecture,
$$V(x)=\begin{cases}-V, & |x|<\ell/2,\\ 0, & \text{else}.\end{cases}$$
Using the result of the previous part, find $M_{full}$ relating the coefficients on the left and right of the potential,
$$\begin{pmatrix}A_L\\B_L\end{pmatrix}=M_{full}\begin{pmatrix}A_R\\B_R\end{pmatrix}.\qquad(8)$$
Under which conditions is the propagation matrix $N$ for this potential the identity? What situation does this correspond to physically?""",
    v=r"""As a further application we consider the square potential barrier
$$V(x)=\begin{cases}V, & |x|<\ell/2,\\ 0, & \text{else},\end{cases}\qquad(9)$$
and a particle with energy $0<E<V$. We are interested in the scattering situation with $B_R=0$ and $A_L=1$. Show that $|B_L|^2+|A_R|^2=1$ and
calculate $|A_R|^2$. How do you interpret these coefficients? What do you expect them to be in the classical case?""")

put(5, 2, r"""<b>Rays in $\mathbb C^2$.</b> Consider a quantum system with Hilbert space $\mathcal H=\mathbb C^2$ and let $\{|1\rangle,|2\rangle\}$ be an
orthonormal basis of $\mathcal H$.""",
    i=r"Suppose we are given two non-zero state vectors $|\Psi\rangle,|\Psi'\rangle\in\mathcal H$ with $|\Psi'\rangle=\mu|\Psi\rangle$ for some non-zero $\mu\in\mathbb C$. Is there any observable difference between these two state vectors? For instance, what is the probability of observing a certain eigenvalue of some observable, without assuming that state vectors have unit norm?",
    ii=r"Show that almost any state of the system can be represented by a vector of the form $|1\rangle+z|2\rangle$ for some $z\in\mathbb C$. Which states cannot be represented in that form? How many of them are there? Do different values of $z$ correspond to different states?",
    iii=r"Think of $z\in\mathbb C$ as a complex coordinate. What state should we assign to the limit $|z|\to+\infty$ of $|1\rangle+z|2\rangle$?",
    iv=r"Using the previous step, can you recognize the space of distinct states of this system as (topologically) equivalent to some simple geometric object? Hint: think of the space of physically inequivalent states as an extended complex plane $\mathbb C\cup\{\text{point at infinity}\}$, and imagine stretching and deforming the extended complex plane at will.")

put(5, 3, r"""<b>Commutators.</b>""",
    i=r"Using the definition of the adjoint, show that $(iAB)^\dagger=-iB^\dagger A^\dagger$. Hence or otherwise, show that $i[A,B]$ is self-adjoint if $A$ and $B$ are self-adjoint operators.",
    ii=r"Using the commutation relation $[x,p]=i\hbar$, show that $$e^{iap/\hbar}\,x\,e^{-iap/\hbar}=x+a.\qquad(10)$$ Hint: since $e^{iap/\hbar}e^{-iap/\hbar}=I$ (why?), first show that $e^{iap/\hbar}x=(x+a)e^{iap/\hbar}$.",
    iii=r"If $f(x)$ is any function that can be expanded in a power series, deduce that $$e^{iap/\hbar}f(x)e^{-iap/\hbar}=f(x+a).\qquad(11)$$ With this, obtain Weyl's form of the commutation relations, $$e^{iap/\hbar}e^{ibx/\hbar}=e^{iba/\hbar}e^{ibx/\hbar}e^{iap/\hbar}.\qquad(12)$$")

# ---------------------------------------------------------------- sheet VI
put(6, 1, r"""<b>Dirac-delta well in momentum space.</b> Consider the potential $V(x)=-\alpha\delta(x)$ for some constant $\alpha>0$. We study its
bound states in the position and momentum representations. Both approaches must give the same results, since they are just a change of basis.""",
    i=r"For $E<0$, solve the time-independent Schrödinger equation separately in the regions $x<0$ and $x>0$, requiring the wave function to be normalisable. By imposing suitable continuity conditions at $x=0$, find the allowed values of $E$.",
    ii=r"We now solve for the bound states with a different method. Consider the Fourier transform $$\tilde f(p):=\frac1{\sqrt{2\pi\hbar}}\int_{-\infty}^\infty f(x)e^{-ipx/\hbar}dx.\qquad(1)$$ Show that, as a consequence, the time-independent Schrödinger equation in momentum representation reads $$\frac{p^2}{2m}\tilde\psi(p)+\frac1{\sqrt{2\pi\hbar}}\int_{-\infty}^\infty\tilde V(p-p')\tilde\psi(p')\,dp'=E\tilde\psi(p).\qquad(2)$$ Note how the product $V(x)\psi(x)$ becomes a convolution of the Fourier transforms of $V$ and $\psi$. State the interpretation of $\tilde\psi(p)$ in quantum mechanics.",
    iii=r"For $V(x)=-\alpha\delta(x)$, calculate $\tilde V(p)$. For that potential, solve the momentum-space equation (2) in terms of the free parameter $C\equiv\int_{-\infty}^\infty\tilde\psi(p)\,dp$. How is $C$ related to the wave function in position space?",
    iv=r"By integrating the solution found in (iii) from $p=-\infty$ to $p=\infty$, find the allowed values of $E$. Do they coincide with what you found in (i)?",
    v=r"Show that the Fourier transform of the wave function found in (i) is a momentum-space wave function of the form found in (iii)-(iv).",
    vi=r"Suppose we had instead considered a scattering state $E>0$. Would this cause any difficulties in the analysis of part (iv)? What if we still had $E<0$ but a Dirac-delta barrier instead ($V(x)=\alpha'\delta(x)$ with $\alpha'>0$)?")

put(6, 2, r"""<b>Uncertainty relation in a box.</b> Recall from Question 3 of Exercise sheet III that for the $n$-th eigenstate of the particle in
the one-dimensional box we found
$$\langle x\rangle=\frac a2,\qquad\langle(x-\langle x\rangle)^2\rangle=\frac{a^2}{12}\left(1-\frac6{n^2\pi^2}\right).\qquad(3)$$
Similarly, determine the expectation value and the variance of $p$ and confirm the Heisenberg uncertainty relation $\Delta x\cdot\Delta p\ge\hbar/2$.""")

put(6, 3, r"""<b>Uncertainty relation and energy.</b> A particle of mass $m$ moves in one dimension in the potential $V(x)=\frac12kx^2$ ($k>0$).
Express the expectation value of the energy $E$ in terms of $\langle x\rangle$, $\langle p\rangle$, $\Delta x$ and $\Delta p$. Then, using the
uncertainty relation $\Delta x\cdot\Delta p\ge\hbar/2$, show that
$$\langle E\rangle\ge\frac\hbar2\sqrt{\frac km}.\qquad(4)$$
So for this potential there is a non-zero lower bound for the energy.""")

# ---------------------------------------------------------------- sheet VII (HS25 numbering; in HS26 these are Q2-Q4)
put(7, 1, r"""<b>2D harmonic oscillator.</b> Consider the Hamiltonian of a particle moving in a two-dimensional harmonic potential,
$$H=\frac{\hbar\omega}2\left(-\partial_x^2-\partial_y^2+x^2+y^2\right).\qquad(1)$$""",
    i=r"Introduce ladder operators $a,a^\dagger,b,b^\dagger$ and show that the Hamiltonian can be written as $$H=\hbar\omega\left(a^\dagger a+b^\dagger b+1\right).\qquad(2)$$ Write down the commutation relations the ladder operators $a,a^\dagger,b,b^\dagger$ satisfy.",
    ii=r"Find the eigenstates of $H$ using the ladder operators. What is the wave function of the vacuum, $\psi_0(x,y)=\langle x,y|0\rangle$?",
    iii=r"Show that the Hamiltonian is invariant under the transformation of the ladder operators $$\begin{pmatrix}a(\varphi)\\b(\varphi)\end{pmatrix}=\begin{pmatrix}\cos\varphi&-\sin\varphi\\\sin\varphi&\cos\varphi\end{pmatrix}\begin{pmatrix}a\\b\end{pmatrix},\qquad(3)$$ with the same matrix acting on $a^\dagger,b^\dagger$. What is the corresponding transformation of the coordinates $x,y$, and thus what is the interpretation of this symmetry?",
    iv=r"Find the generator of this transformation, i.e. an operator $J$ with $$[J,a]=\frac{d}{d\varphi}\Big|_{\varphi=0}a(\varphi),\qquad[J,b]=\frac{d}{d\varphi}\Big|_{\varphi=0}b(\varphi).\qquad(4)$$ Hint: $J$ is built from bilinears of ladder operators.",
    v=r"Show that $[H,J]=0$, so the two operators can be diagonalised simultaneously. Diagonalise $J$ on the space of states with energy $E\le2\hbar\omega$.")

put(7, 2, r"""<b>Coherent states.</b> Consider a harmonic oscillator with annihilation and creation operators $a,a^\dagger$, $[a,a^\dagger]=1$, and let
$\alpha\in\mathbb C$. A coherent state $|\alpha\rangle$ is a normalised eigenstate of the annihilation operator $a$ with eigenvalue $\alpha$:
$$a|\alpha\rangle=\alpha|\alpha\rangle,\qquad\langle\alpha|\alpha\rangle=1.\qquad(5)$$""",
    i=r"Show that, up to a global phase, $$|\alpha\rangle=e^{-|\alpha|^2/2}e^{\alpha a^\dagger}|0\rangle,\qquad(6)$$ where $|0\rangle$ is the ground state of the harmonic oscillator.",
    ii=r"Let the initial state of a harmonic oscillator be $|\alpha\rangle$. Show that the state at time $t$ is $$|\alpha\rangle(t)=e^{-i\omega t/2}|\alpha(t)\rangle,\qquad\alpha(t)=\alpha e^{-i\omega t},\qquad(7)$$ i.e. that $|\alpha\rangle(t)$ is again a coherent state.",
    iii=r"Calculate $\langle x\rangle(t):=\langle\alpha(t)|x|\alpha(t)\rangle$ and $\langle p\rangle(t)$. Compare with the classical case.",
    iv=r"Check that coherent states have minimal uncertainty, $$\Delta x\,\Delta p=\hbar/2.\qquad(8)$$",
    v=r"Show that the coherent states are complete, i.e. $$\int\frac{d\alpha^*d\alpha}{2\pi i}|\alpha\rangle\langle\alpha|=\sum_{n=0}^\infty|n\rangle\langle n|=I,\qquad(9)$$ where $d\alpha^*d\alpha=2i\,d(\mathrm{Re}\,\alpha)\,d(\mathrm{Im}\,\alpha)$.",
    vi=r"Show that the position-space wave function $\langle x|\alpha\rangle$ is a Gaussian (though in general not centred at $x=0$). Referring to earlier exercise sheets, could you have guessed that result for $\alpha=0$?")

put(7, 3, r"""<b>Degeneracies.</b> Let $D_n^k$ be the number of ways of writing $n$ as the sum of $k$ non-negative integers $n_1,n_2,\dots,n_k$. We define
a generating function
$$F^k(s):=\sum_{n=0}^\infty D_n^k\,s^n,\qquad(10)$$
where $s\in\mathbb C$ and $|s|<1$.""",
    i=r"Show that $$F^k(s)=\sum_{n_1=0}^\infty\sum_{n_2=0}^\infty\cdots\sum_{n_k=0}^\infty s^{n_1+\dots+n_k}.\qquad(11)$$",
    ii=r"Deduce that $F^k(s)=(1-s)^{-k}$, and hence or otherwise show that $$D_n^k=\binom{n+k-1}{n}.\qquad(12)$$",
    iii=r"Deduce the formulae for the degeneracy of the energy eigenstates of isotropic harmonic oscillators in two and three dimensions.")

if __name__ == '__main__':
    import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from sheettext_qm_b import register; register(put)  # sheets VIII-XIV
    out = os.path.normpath(os.path.join(os.path.dirname(__file__), '../../../game/content/qm/sheettext.json'))
    with open(out, 'w') as f:
        json.dump(T, f, ensure_ascii=False, indent=1)
    print(len(T), 'sheet questions with their full wording ->', out)
