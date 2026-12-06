"""Full wording of the solid-state exercise sheets (Weekly Problem Sets 3-9, Prof. Degen, HS 2026), as on the sheet.

The cards of the game show a condensed goal and short step prompts; the user found that this loses context and makes a problem
harder to start. This file keeps the sheet's own text (intro + each subquestion), transcribed from the problem sets with the
equations retyped as LaTeX. Source for every entry: materials/solid-state/exercises/Weekly Problem Set <n>.pdf, Exercise <q>.
Output: game/content/solid-state/sheettext.json  { encId: { intro: html, parts: { "a": html, ... } } }
Run: python3 notes/solid-state/build/sheets/ss_sheettext.py
"""
import json, os

T = {}

def put(sheet, q, intro, **parts):
    T[f'ss-sheet-s{sheet}q{q}'] = {'intro': intro, 'parts': parts,
                                   'source': f'Weekly Problem Set {sheet}, Exercise {q}'}

# ---------------------------------------------------------------- Problem Set 3
put(3, 1, r"""<b>Analyzing a 3D powder diffraction spectrum.</b> Consider the powder diffraction pattern from an x-ray experiment on a 3D
material with a BCC crystal structure. Following from Sections 1.3.1 and 1.3.2 of the lecture script, we have $I(\mathbf q)\propto|F(\mathbf q)|^2$
where the unit cell structure factor can be written as
$$F(\mathbf q)=\sum_j f_j(\mathbf q)\,e^{i\mathbf q\cdot\mathbf r_j}.$$
Here the sum is over all atoms in the unit cell and $f_j(\mathbf q)=\int d\mathbf r\,e^{i\mathbf q\cdot\mathbf r}\rho_j(\mathbf r)$ is called the
atomic form factor for atom $j$ (it is the Fourier transform of the electron charge density of atom $j$).""",
    a=r"Using a conventional unit cell plus a basis to construct the BCC crystal structure, calculate the structure factor $F$ (assume all the atoms to be the same).",
    b=r"Which diffraction peaks are missing because of the structure factor? Discuss why they are missing in relation to the crystal structure and the conventional unit cell.",
    c=r"How does this structure factor change if the atom in the center of the conventional unit cell has a different form factor from the atoms at the corners?",
    d=r"A student carried out an x-ray powder diffraction experiment on chromium (Cr), which is known to have a BCC structure. The measured spectrum is shown below (figure on the sheet). Furthermore, the student assigned Miller indices to the peaks. Were these indices assigned correctly? Fix any mistakes and explain your reasoning.",
    e=r"Calculate the lattice constant $a$ of the conventional chromium BCC unit cell. Use that the x-ray diffraction experiment was carried out with Cu K-$\alpha$ radiation (wavelength $\lambda=1.5406$ Å).")

put(3, 2, r"""<b>Analyzing the Lennard-Jones potential.</b> A simple model approximating the interaction between a pair of noble gas atoms
such as argon is the Lennard-Jones potential, in which the potential energy as a function of interatomic distance is
$$U(r)=4\epsilon\left[\left(\frac{\sigma}{r}\right)^{12}-\left(\frac{\sigma}{r}\right)^{6}\right],$$
where $r$ is the distance between two atoms, $\epsilon$ is the depth of the potential well, and $\sigma$ is the distance at which the
inter-particle potential is zero.""",
    a=r"Sketch $U(r)$ as a function of interatomic distance and mark the regions of repulsive and attractive forces acting between the atoms.",
    b=r"Find the distance $r_0$ (bond length) at which the potential energy is minimal, and find the value of the potential energy at this distance (binding energy of the molecule).",
    c=r"Expand $U(r)$ in a Taylor series around $r_0$ up to second order. By considering a second-order (harmonic) potential approximation around the minimum $r_0$, find an expression for the spring constant $\kappa$ in terms of $\epsilon$ and $\sigma$.")

put(3, 3, r"""<b>Molecular orbitals from the wave functions of the atomic orbitals.</b> To describe covalent bonds, we construct the molecular
orbitals from linear combinations of the atomic orbitals. In this exercise, we model the atomic orbital of each individual atom as the
bound state of a delta-function potential. To construct the Hamiltonian, we explicitly calculate the onsite energy and the hopping from
these atomic orbitals. Diagonalizing this Hamiltonian yields the molecular orbitals.
<p>Consider an electron moving in 1D between two negative delta-function potential wells. The full Hamiltonian of this one-dimensional
system is
$$\hat H=\frac{\hat p^2}{2m}-V_0\,\delta(x_1-x)-V_0\,\delta(x_2-x),$$
where $V_0>0$ is the potential strength, $\hat p$ the momentum of the electron, and $x_1$ and $x_2$ are the positions of the potential wells.</p>
<p>Let us find the molecular orbitals. As trial wave function for the molecular orbital, we consider a linear combination of the two
atomic orbitals $|1\rangle$ and $|2\rangle$:
$$|\Psi\rangle=\phi_1|1\rangle+\phi_2|2\rangle.$$
The orbitals $|1\rangle$ and $|2\rangle$ are the wave functions of the electron when only a single delta peak is present:
$\hat H_1|1\rangle=\epsilon_0|1\rangle$, $\hat H_2|2\rangle=\epsilon_0|2\rangle$, where $\hat H_1=\hat K+\hat V_1=\frac{\hat p^2}{2m}-V_0\delta(x_1-x)$ and
$\hat H_2=\hat K+\hat V_2=\frac{\hat p^2}{2m}-V_0\delta(x_2-x)$.</p>
<p>We start by calculating the wave function of an electron bound to a single delta-function potential well. To do so, you first need
to set up the Schrödinger equation for a single electron bound to a delta-function potential well. You do not have to solve the
Schrödinger equation twice: you can use the symmetry of the system to get the wave function of the electron bound to the second
delta peak.</p>""",
    a=r"Find the atomic-orbital wave functions $|1\rangle$ and $|2\rangle$: $\psi_1(x)$ and $\psi_2(x)$. Also find their energy $\epsilon_0$. Remember that you need to normalize the wave functions.",
    b=r"Calculate the onsite energy $E_0=\langle1|\hat H|1\rangle=\langle2|\hat H|2\rangle$ and the hopping energy $-t=\langle2|\hat H|1\rangle=\langle1|\hat H|2\rangle$. Use these to construct the Hamiltonian. To simplify the calculations, assume that the orbitals are orthogonal.",
    c=r"Diagonalize the Hamiltonian to find the eigenenergies of the system. It was mentioned that $V_0>0$. Using this, determine which terms in the eigenenergies correspond to the bonding energy.")

# ---------------------------------------------------------------- Problem Set 4
put(4, 1, r"""<b>A model for lattice vibrations: phonons and elasticity.</b> We investigate the dynamics of crystal planes consisting of atoms
of mass $M$. The quantity $u_n(t)$ gives the displacement of the atoms in plane $n$ from their equilibrium position (i.e. perpendicular to
plane $n$). Interactions are possible between planes which are arbitrarily far away. The force per atom $F_n$ in plane $n$ is
$$F_n=\sum_s C_s\,(u_{n+s}-u_n)+C_s\,(u_{n-s}-u_n),$$
where $C_s$ is the force constant per atom for the interaction of a plane with its $s$-th neighbor. Derive the classical equations of
motion for the planes.""",
    a=r"Solve the equation of motion using the ansatz $u_n(t)=A\exp[i(nka-\omega t)]$, where $a$ is the equilibrium distance of the planes and $k$ is a wave vector. Derive the dispersion relation $\omega(k)$.",
    b=r"""For simplicity, consider only interactions between nearest neighbors in this part, i.e. $C_s=0$ for $s>1$.<ul>
<li>Sketch the dispersion relation. What is the meaning of the slope of the dispersion for $k\to0$?</li>
<li>What does the wave look like for $k\to\pm\pi/a$? What is the slope of the dispersion there?</li>
<li>What are the possible values of the wave vector $k$ if the crystal consists of $N$ crystal planes? Hint: use the periodic boundary condition $u_0(t)=u_N(t)$.</li>
<li>Are there lattice vibrations with $k>\pi/a$? Hint: show that each lattice oscillation with $k>\pi/a$ can be traced back to an oscillation in the first Brillouin zone.</li>
<li>How many phonon modes (possible $k$ values) are there for a crystal with $N$ crystal planes? Sketch the dispersion for $N=3$, $10$ and $30$.</li></ul>""",
    c=r"Suppose you have measured the dispersion $\omega(k)$ in an experiment. How can you determine the coefficients $C_s$? Hint: interpret the general dispersion relation from (a) as a Fourier series (partial result: $\omega^2(k)=\sum_s\frac{2C_s}{M}[1-\cos(ska)]$). How can you determine the Fourier coefficients?",
    d=r"Show that in the limit of large wavelengths the equations of motion of the discrete crystal planes turn into the wave equation of a continuous medium, $$\frac1{c^2}\frac{\partial^2u(x,t)}{\partial t^2}=\frac{\partial^2u(x,t)}{\partial x^2}.$$ How is the speed of sound $c$ related to the spring constants $C_s$? How is the elastic modulus of the material related to $C_s$? Hint: under the condition $ka\ll1/s$, expand the functions $u_{n+s}=u(x_n+sa)$ in a Taylor series up to 2nd order.",
    e=r"GaAs (zincblende structure, i.e. FCC lattice with a diatomic basis) has a lattice constant $d=5.65$ Å and a sound velocity $c=4.73\times10^5$ cm/s for longitudinal acoustic phonons in the (100) direction. Estimate the force constant $C_1$ of the &ldquo;elementary spring&rdquo; (ignoring interactions beyond the neighboring lattice planes).")

put(4, 2, r"""<b>Einstein model for the heat capacity.</b> In the Einstein model, only one frequency is allowed for the lattice oscillations.
This corresponds to a single optical branch ($\omega(k)=\omega_E=$ const.) of the phonon dispersion. Here the corresponding contribution to
the specific heat of a crystal lattice is to be calculated. Proceed as follows:""",
    a=r"Calculate the thermal energy of a crystal with $N$ primitive cells in this model. Hint: use the Bose-Einstein distribution function for the occupation number of each harmonic mode.",
    b=r"Derive the specific heat capacity.",
    c=r"What is the contribution to the heat capacity for high temperatures $T\gg\Theta_E$? And for low temperatures $T\ll\Theta_E$? Here $\Theta_E=\hbar\omega_E/k$ is the so-called Einstein temperature. Interpret these results.")

put(4, 3, r"""<b>Total heat capacity of a diatomic material.</b> One of the assumptions of the Einstein model is that every atom in a solid
oscillates with the same frequency $\omega_0$. However, if the solid contains different types of atoms, it is unreasonable to assume that
the atoms oscillate with the same frequency. Here we consider a lithium crystal that consists of 7.5% $^6$Li atoms and 92.5% $^7$Li atoms.
These are both stable isotopes and the percentages correspond to their natural abundance. We will calculate the heat capacity of this
crystal by extending the Einstein model to take into account the different masses of these isotopes. We call the total number of atoms in
the crystal $N$.""",
    a=r"Assume that the harmonic force constant (spring constant) $k$ experienced by each atom is the same. In the harmonic approximation, what are the two eigenfrequencies of the two different isotopes in the lithium crystal?",
    b=r"The lithium crystal is kept at temperature $T$. Write down the expectation value of the energy stored in the vibrations of the $^6$Li atoms. Do the same for the $^7$Li atoms. Write down the expectation value of the total energy stored in the vibrations of all the atoms in the lithium crystal.",
    c=r"Compute the heat capacity of the lithium crystal as a function of $T$. Below what temperature are all the atoms mostly in their ground state?")

# ---------------------------------------------------------------- Problem Set 5
put(5, 1, r"""<b>Deriving the density of states for the linear dispersion relation of the Debye model.</b> In the lecture, we found that the
linear dispersion of the Debye model yields a density of states $g(\omega)\propto\omega^2$ (in three dimensions). In this exercise, we
practice this important derivation again and extend it to 1D and 2D.""",
    a=r"Write down the dispersion relation of the vibrational modes in the Debye model.",
    b=r"Assume periodic boundary conditions. What is the distance between nearest-neighbour points in $k$-space? What is the density of $k$-points in 1, 2 and 3 dimensions? Assume the system size is $L$ in 1 dimension, $L\times L$ in 2 dimensions and $L\times L\times L$ in 3 dimensions.",
    c=r"Express the number of states between frequencies $0<\omega<\omega_0$ as an integral over $k$-space. Do so for 1D, 2D and 3D. Do not forget the possible polarizations: assume that in $d$ dimensions there are $p_d$ polarizations.",
    d=r"Transform these integrals into integrals over frequency for 1D, 2D and 3D using the dispersion relation. Indicate the integral boundaries. Extract the density of states.")

put(5, 2, r"""<b>Debye model in 2D.</b> Consider a solid material that is thin enough that phonons may only propagate in two dimensions. Here
we consider the isotropic Debye model in two dimensions.""",
    a=r"Formulate an integral expression for the energy stored in the vibrational modes of a two-dimensional Debye solid as a function of $T$.",
    b=r"Calculate the heat capacity in the high-$T$ limit.",
    c=r"At low $T$, show that $C_V=KT^n$. Find $n$. Express $K$ as an indefinite integral (similarly to what was done in the lecture).")

put(5, 3, r"""<b>Anisotropic sound velocities.</b> We consider a 3D solid in which the sound velocity is anisotropic, i.e. the sound velocity
depends on the direction in which the wave travels ($v_x\neq v_y\neq v_z$). As a result, the dispersion is
$$\omega=\sqrt{v_x^2k_x^2+v_y^2k_y^2+v_z^2k_z^2}.$$""",
    a=r"Express the thermal energy stored in the vibrational modes of the system as an integral over $k$-space.",
    b=r"Make a variable substitution to restore the spherical symmetry of the integrand. Express the integral in spherical coordinates.",
    c=r"Formulate an integral expression for the heat capacity. Make a variable substitution to extract the temperature dependence of the heat capacity in the low-$T$ limit. Is the scaling with temperature different from the case of isotropic sound velocities?")

put(5, 4, r"""<b>Influence of temperature on diffraction: the Debye-Waller factor.</b> Besides the internal structure of the unit cell of
the lattice, the lattice vibrations at finite temperature also change the diffraction pattern in scattering experiments.""",
    a=r"""The Debye-Waller factor describes the temperature dependence of the intensity of the radiation elastically scattered by a crystal
lattice. To describe the intensity of the reflections as a function of temperature, one starts from the structure factor of the corresponding
crystal structure:
$$S(\vec G)=\overline{\sum_i\gamma_i\exp[i\vec G\cdot(\vec r_i+\vec u)]}=\sum_i\gamma_i\exp[i\vec G\cdot\vec r_i]\;\overline{\exp(i\vec G\cdot\vec u)}\qquad(1)$$
where $\vec u(t)$ is the instantaneous displacement of a lattice atom from its equilibrium position due to thermal motion, and the bars
indicate time averaging. Derive the Debye-Waller factor $D(T)=e^{-|\vec G|^2\overline{u^2}/3}$, which describes the temperature dependence
of the scattered radiation, $I=D(T)\,I_0$. The temperature dependence is in the mean square deflection $\overline{u^2}$ of the atoms from
their rest position due to thermal excitation. Hint: assume that $\vec G\cdot\vec u$ is small compared to 1, so that $e^{i\vec G\cdot\vec u}$
can be expanded in a Taylor series. Keep only the first three terms of the series and assume that the atoms oscillate completely
independently around their rest positions.""",
    b=r"Calculate the value of the Debye-Waller factor for the $\vec G=\frac{2\pi}{a}(1,1,0)$ reflection when scattering on niobium (BCC structure) near the melting point ($T=T_S$). Hint: according to the &ldquo;Lindemann melting criterion&rdquo;, the crystal melts when the RMS amplitude of the thermal motion is about 20% of the distance to the nearest neighbors.")

# ---------------------------------------------------------------- Problem Set 6
put(6, 1, r"""<b>Low-dimensional electron systems.</b> Electronic structures with restricted dimensions can be produced at interfaces between
different materials. Two-dimensional electron systems occur, for example, at the interface between silicon and silicon dioxide in so-called
MOSFETs (Metal-Oxide-Semiconductor Field Effect Transistors), which play a major role in today's semiconductor electronics. Starting from
such two-dimensional electron systems, one- and zero-dimensional structures can also be realized by lateral confinement of the electron
motion using lithographic methods (so-called quantum wires, or quantum dots or &lsquo;artificial atoms&rsquo;).""",
    a=r"Calculate the density of states for electrons in 2- and 1-dimensional electron systems. Assume that the dispersion relation is $$E(k)=\frac{\hbar^2k^2}{2m}$$ and pay attention to spin degeneracy. What is the density of states for electrons in a 0-dimensional system? Plot the densities of states as a function of energy.",
    b=r"Give the Fermi wave vector $k_F$ for the 1D and 2D cases as a function of the electron density $n$. Note that in a 2D system the density of electrons is per unit area and in a 1D system per unit length.")

put(6, 2, r"""<b>The electron dispersion, density of states and heat capacity of graphene.</b> One of the most famous recently discovered
materials is graphene. It consists of carbon atoms arranged in a 2D honeycomb structure. Unlike in metals, electrons in graphene cannot be
treated as &lsquo;free&rsquo;. Instead, close to the Fermi level, the dispersion relation can be approximated by a linear relation:
$\epsilon(\mathbf k)=\pm c|\mathbf k|$. The $\pm$ means that there are two energy levels at a given $\mathbf k$. The Fermi level is set at
$\epsilon_F=0$.""",
    a=r"Make a sketch of the dispersion relation. Include both positive and negative energies. What other well-known particles have a linear dispersion relation?",
    b=r"Using the dispersion relation and assuming periodic boundary conditions, calculate the density of states $g(\epsilon)$ of graphene. Do not forget spin degeneracy, and take into account that graphene has an additional two-fold &lsquo;valley degeneracy&rsquo; (hence a total fourfold degeneracy instead of two). Your result should be linear in $|\epsilon|$.",
    c=r"At finite temperatures, assume that electrons close to the Fermi level (i.e. not more than $k_BT$ below the Fermi level) get thermally excited, thereby increasing their energy by $k_BT$. Calculate the difference between the energy of the thermally excited state and that of the ground state, $\Delta E(T)=E(T)-E_0$. To do so, first show that the number of electrons that get excited is (approximately) $$n_{ex}=\tfrac12\,g(-k_BT)\,k_BT.$$",
    d=r"Calculate the heat capacity $C_e$ as a function of the temperature $T$.")

put(6, 3, r"""<b>Energy of free electrons.</b>""",
    a=r"For a simple square lattice in two dimensions, show that the kinetic energy of a free electron at a corner of the first Brillouin zone is twice as large as that of an electron at the midpoint of a side of the zone.",
    b=r"For a simple cubic lattice in three dimensions, show that the kinetic energy of a free electron at a corner of the first Brillouin zone is three times as large as that of an electron at the center of one of the faces of the first Brillouin zone.")

# ---------------------------------------------------------------- Problem Set 7
put(7, 1, r"""<b>Fermi surface in two dimensions.</b> Consider a rectangular lattice with lattice constants $a_1=2\pi$ Å and $a_2=\pi$ Å with
one atom per lattice site. Let each atom give off three valence electrons, which move in the crystal like free electrons. Draw the Fermi
surface in the reduced zone scheme.""")

put(7, 2, r"""<b>Energy of electrons and phonons in solids.</b> Sodium crystallizes in a body-centered cubic lattice with lattice constant
$a=4.23$ Å and has one valence electron. (Figure 1 on the sheet: band structure of sodium, from W. Y. Ching and J. Callaway, Phys. Rev. B 11,
1324 (1975).)""",
    a=r"Estimate the maximum wave vector and the maximum energy of a phonon in this crystal, assuming that the speed of sound is 1000 m/s.",
    b=r"Also determine the maximum wave vector and the maximum energy of an electron.",
    c=r"An electron can transition to a higher band when energy is supplied from outside. In the band structure of sodium shown above, consider a scattering process of an electron sitting at the minimum $\Gamma_1$ with a phonon. Can the electron be excited into the minimum $F_3$ by this process? Justify your statement with the values of $k$ and $E$ calculated above. In what form could the energy be supplied instead?")

put(7, 3, r"""<b>Calculating the electronic band structure of a monatomic chain with both nearest- and next-nearest-neighbor hoppings.</b>
In the lecture, we focused on the most elementary 1D tight-binding chain, with a nearest-neighbor hopping $-t$ and an onsite energy $E_0$ for
all atoms. Introducing more interactions between the atomic orbitals leads to different dispersion relations. In this question, we study the
effect of including a next-nearest-neighbor interaction in the tight-binding analysis of the 1D monatomic chain.
<p>We have a monatomic chain with onsite energy $E_0$ and nearest-neighbor hopping $-t=\langle n|\hat H|n+1\rangle$. In addition, we include
a hopping $-t'$ between next-nearest neighbors: $$\langle n|\hat H|n+2\rangle=-t'\neq0.$$</p>""",
    a=r"Do you expect $t'<t$ or vice versa? Suppose we model the atoms by delta-function potential wells $\hat V_n=V_0\,\delta(x-na)$ for integer $n$, such that the atomic orbitals decay exponentially over a characteristic distance $d$. In other words, the atomic orbitals are $\Psi_n(x)\propto e^{-|x-na|/d}$, where $a$ is the lattice constant. Estimate the ratio $t'/t$ and discuss your answer.",
    b=r"Write down the equation of motion relating the probability amplitudes $\phi_n$ of the linear combination of atomic orbitals, $|\Psi\rangle=\sum_n\phi_n|n\rangle$, for this system.",
    c=r"Use the ansatz $\phi_n=\exp(ikna)\,\phi_0$ to solve the equation of motion and find the dispersion relation $E(k)$.",
    d=r"Calculate the effective mass $m^*(k)=\hbar^2\left[\frac{\partial^2E}{\partial k^2}\right]^{-1}$.")

# ---------------------------------------------------------------- Problem Set 8
put(8, 1, r"""<b>Miller planes and reciprocal lattice vectors.</b> Consider a family of Miller planes $(hkl)$ in a crystal.""",
    a=r"Prove that the reciprocal lattice vector $\mathbf G=h\mathbf a^*+k\mathbf b^*+l\mathbf c^*$ is perpendicular to the Miller plane $(hkl)$.",
    b=r"Show that the distance between two adjacent Miller planes $(hkl)$ is $d=2\pi/|\mathbf G_{min}|$, where $\mathbf G_{min}$ is the shortest reciprocal lattice vector perpendicular to these Miller planes.",
    c=r"In Problem Set 2, Exercise 1, you derived the reciprocal lattice vectors of the BCC lattice: $$\mathbf a^*=\frac{2\pi}{a}(\hat y+\hat z),\quad \mathbf b^*=\frac{2\pi}{a}(\hat x+\hat z),\quad \mathbf c^*=\frac{2\pi}{a}(\hat x+\hat y),$$ where $a$ is the side length of the conventional (simple) cubic cell. Use these vectors to find the family of Miller planes with the highest density of lattice points $\rho$. Hint: use that $\rho=d/V$, where $V$ is the volume of the primitive unit cell and $d$ the distance between adjacent planes derived in the previous subquestion.",
    d=r"Make a sketch of the BCC structure and identify a Miller plane with the highest density of lattice points.")

put(8, 2, r"""<b>Bulk modulus of solid argon.</b> Consider freezing argon gas at low temperature. It freezes in an FCC lattice with lattice
constant $a=5.25$ Å (the edge length of the conventional cubic cell). The interatomic interactions in solid argon are modeled very well by the
Lennard-Jones potential:
$$\phi(r)=4U_0\left[\left(\frac{\sigma}{r}\right)^{12}-\left(\frac{\sigma}{r}\right)^{6}\right]\qquad(1)$$""",
    a=r"Considering the unit cell, what is the interatomic spacing between argon atoms?",
    b=r"Given the unit cell above, what is the parameter $\sigma$ in the potential?",
    c=r"Write down an expression for the total energy per atom, $u$. Hint: count the number of bonds per atom.",
    d=r"The bulk modulus is $K=\Omega_0\left(\frac{\partial^2u}{\partial\Omega^2}\right)$ evaluated at $\Omega_0$, where $\Omega$ is the volume per atom and $\Omega_0$ the volume per atom at equilibrium. Find the bulk modulus of argon if $U_0/k_B=163$ K.")

put(8, 3, r"""<b>Photons in a box.</b> Consider a metal box with sides of length $L$. Inside the box, photons are in thermal equilibrium at
temperature $T$. The dispersion relation of photons is given by Planck's relation as $E=\hbar ck$, where $c$ is the speed of light.""",
    a=r"What is the density of states of the photons at a given energy $E$? Hint: there are two polarizations to account for when counting states.",
    b=r"Using Bose-Einstein statistics, as appropriate for photons in a metal box, write down an expression for the total energy of all photons.",
    c=r"What is the heat capacity of the photon gas?")

# ---------------------------------------------------------------- Problem Set 9
put(9, 1, r"""<b>The temperature dependence of resistance in the Drude model.</b> The Drude model is based on the kinetic theory of gases.
In this exercise, we try to explain the temperature dependence of the resistivity with this theory. It assumes that the characteristic
scattering time $\tau$ is set by the mean speed of the individual electrons (this speed is not the drift velocity $v$ of the electrons,
which, as argued in the lecture, is zero without an electric field). Statistical physics tells us that the average kinetic energy of a
particle in a gas at temperature $T$ is $3k_BT/2$, giving a root-mean-square speed $v=\sqrt{3k_BT/m}$. This speed depends on temperature.
<p>We consider copper, which has a density of 8960 kg/m$^3$, an atomic weight of 63.55 g/mol, and a room-temperature resistivity
$\rho=1/\sigma=1.68\cdot10^{-8}$ Ωm. Each copper atom provides one free electron.</p>""",
    a=r"From these numbers, calculate the Drude scattering time $\tau$ at room temperature.",
    b=r"Assume that the electrons move with the rms speed $v=\sqrt{3k_BT/m}$. Use this to estimate the electron mean free path $\lambda$, the average distance an electron travels between scattering events, at room temperature.",
    c=r"Now assume that the mean free path $\lambda$ is independent of temperature. How would the electrical resistivity $\rho$ depend on temperature under this assumption? Discuss how it scales with temperature.",
    d=r"Compare this temperature dependence of $\rho(T)$ with the case where electron scattering is caused by phonons.")

put(9, 2, r"""<b>Positive and negative charge carriers.</b> Measurements of the Hall voltage tell whether conduction in a sample is carried
by positive or negative charge carriers. In this question we analyze the Hall effect when there are both positive and negative charge
carriers in a sample (positive charge carriers come up later in the course, for semiconductors). The negative charge carriers have density
$n_e$, scattering time $\tau_e$ and charge $-e$. The positive charge carriers have density $n_h$, scattering time $\tau_h$ and charge $e$.
The goal is to derive the Hall voltage and coefficient.
<p>As before, we consider a 2D sample in the $xy$ plane. We push a current through the sample by connecting electrodes and applying an
electric field $E_x$ along $+x$. Furthermore, we apply a magnetic field $B_z$ along $+z$. The boundary conditions tell us that the net current
in the $y$-direction must be zero. However, this does not mean that the charge carriers do not move in the $y$-direction!</p>""",
    a=r"Express the current density $\mathbf J$ in terms of the drift velocities $\mathbf v_e$ and $\mathbf v_h$ of the charge carriers.",
    b=r"Show that the drift velocities are $\mathbf v_e=-\mu_e(\mathbf E+\mathbf v_e\times\mathbf B)$ and $\mathbf v_h=\mu_h(\mathbf E+\mathbf v_h\times\mathbf B)$, and find the expressions for $\mu_e$ and $\mu_h$.",
    c=r"Assume $E_x\gg|v_{e,y}|B_z$ and $E_x\gg|v_{h,y}|B_z$ to show that $J_x=eE_x(n_e\mu_e+n_h\mu_h)$. Discuss the two terms of this equation and why they add.",
    d=r"Under the same assumption, show that $J_y=eE_y(n_e\mu_e+n_h\mu_h)+eB_zE_x(n_e\mu_e^2-n_h\mu_h^2)$. What should $J_y$ be equal to?",
    e=r"Use the derived equations to show that the Hall electric field is $$E_y=J_xB_z\,\frac{n_h\mu_h^2-n_e\mu_e^2}{e(n_h\mu_h+n_e\mu_e)^2}.$$ Extract the Hall coefficient $R_H=E_y/(J_xB_z)$ and discuss what determines its sign.")

out = os.path.join(os.path.dirname(__file__), '../../../../game/content/solid-state/sheettext.json')
with open(os.path.normpath(out), 'w') as f:
    json.dump(T, f, ensure_ascii=False, indent=1)
print(len(T), 'sheet questions with their full wording ->', os.path.normpath(out))
