// Theory cards added by the coverage audit (Dec 2026): Choudhuri sections that had no card that actually teaches them.
// §7.2 (virial theorem for N bodies), §6.3.2-6.3.3 + §7.7 (solar motion, velocity ellipsoid, two subsystems), §8.2 (fluid equations),
// §4.8 + §8.6-8.9 (solar rotation and magnetism, buoyancy, dynamo, Parker instability, reconnection), §8.13 (plasma waves, pulsar dispersion),
// §5.5.1-5.5.2 (binary and millisecond pulsars), §9.7 (gamma-ray bursts), §10.1-10.2 (what general relativity is).
import { t, exam, choud, P, EQ, INT, PIT, EXQ, MC } from '../lib.mjs';

const L = (id, title, source, blocks, check) => ({ type: 'lesson', id, title, tier: 'theory', minutes: 10, xp: 15, source, blocks, check });

const virial = L('L5', 'The virial theorem for N bodies: 2T + V = 0 and cluster masses',
  [choud('§7.2, eqs. (7.1)-(7.9)'), exam('s24', 'open Q5 (virial theorem for an N-body system, 9 pt)'), exam('p25', 'open Q5 (virial ⟨v²⟩, 7 pt)')],
  [
    P(t`<b>Why a relation must exist.</b> A star cluster or galaxy that neither expands nor collapses must have the inward pull of gravity balanced by the random motions of its members, just as thermal pressure balances gravity in a star (§3.2.2). Choudhuri derives it for point masses, valid whether the system is collisionally relaxed or not.`),
    P(t`<b>Derivation (Choudhuri 7.1-7.8).</b> For particle $i$ with momentum $\mathbf p_i=m_i\mathbf v_i$: $\frac{d}{dt}(\mathbf p_i\cdot\mathbf x_i)=\mathbf F_i\cdot\mathbf x_i+2T_i$ (7.1). Average over a long time $\tau$ and sum over particles: $\frac1\tau\,\delta\big(\sum_i\mathbf p_i\cdot\mathbf x_i\big)=\overline{\sum_i\mathbf F_i\cdot\mathbf x_i}+2\overline T$ (7.3). For a system of fixed size $\sum\mathbf p_i\cdot\mathbf x_i$ stays bounded, so the left side vanishes: $\overline{\sum\mathbf F_i\cdot\mathbf x_i}+2\overline T=0$ (7.4).`),
    P(t`Now insert Newton's gravity, $\mathbf F_i=\sum_{j\ne i}Gm_im_j(\mathbf x_j-\mathbf x_i)/|\mathbf x_j-\mathbf x_i|^3$ (7.5). Each pair $(i,j)$ appears twice; together the two terms give $\frac{Gm_im_j}{|\mathbf x_j-\mathbf x_i|^3}[(\mathbf x_j-\mathbf x_i)\cdot\mathbf x_i+(\mathbf x_i-\mathbf x_j)\cdot\mathbf x_j]=-\frac{Gm_im_j}{|\mathbf x_j-\mathbf x_i|}$, the pair's potential energy. Hence`),
    EQ(t`2T+V=0,\qquad V=-\sum_{\rm pairs}\frac{Gm_im_j}{|\mathbf x_j-\mathbf x_i|}`, 'Virial theorem in stellar dynamics, Choudhuri (7.7)-(7.8): time averages, same form as 2E_T + E_G = 0 for a star'),
    P(t`<b>Cluster masses (7.9).</b> $N$ stars of mass $m$: about $N^2/2$ pairs at typical separation $\sim R$, so $V\approx-\frac{N^2Gm^2}{2R}$; and $2T=Nm\langle v^2\rangle$. Then $Nm\langle v^2\rangle\approx\frac{N^2Gm^2}{2R}$, i.e.`),
    EQ(t`\langle v^2\rangle\approx\frac{GM}{R}\qquad\Longrightarrow\qquad M\approx\frac{\langle v^2\rangle R}{G},\qquad \langle v^2\rangle=3\sigma_{\rm los}^2\ \text{(isotropic)}`, 'Choudhuri (7.9): virial mass from velocity dispersion and size, order-of-magnitude'),
    P(t`Recipe used by astronomers: $\sigma_{\rm los}$ from Doppler widths of the members' lines, $R$ from the angular size times the distance, then $M$. If the measured $\langle v^2\rangle$ is too small, the system cannot be in equilibrium: it shrinks, $V$ decreases, the released energy goes into $T$, until (7.9) holds. Total energy $E=T+V=-T<0$: like a star, a bound self-gravitating system has <b>negative heat capacity</b> (losing energy makes its members faster).`),
    INT(t`Gravity's pull is quadratic in $N$ (pairs) while the kinetic energy is linear in $N$, so $\langle v^2\rangle\sim GNm/R=GM/R$: the mass per radius sets the speeds. The same estimate gives galaxy cluster masses (Zwicky, §9.5) and the case for dark matter.`),
    PIT(t`(1) Use the 3D $\langle v^2\rangle$; spectra give only the line-of-sight part, $\langle v^2\rangle=3\sigma_{\rm los}^2$ if isotropic. (2) Only valid for a bound, <b>virialized</b> system (not one still collapsing or flying apart). (3) For a uniform sphere $V=-\frac35\frac{GM^2}R$ (exact prefactor); the $N^2/2$ estimate drops such O(1) factors, so keep the factor the exam gives.`),
    EXQ(t`HS24 summer Q5: derive $2T+V=0$ for an N-body system from $d(\mathbf p\cdot\mathbf x)/dt$; HS25 practice: estimate $\langle v^2\rangle$ or a mass from the virial theorem; Plummer sphere (HS25 winter) uses its exact $V$.`),
  ],
  [
    MC(t`In the derivation, why does $\frac1\tau\delta(\sum\mathbf p_i\cdot\mathbf x_i)$ vanish?`, ['momentum is conserved', 'for a system of fixed size the sum stays bounded, so divided by a long time it goes to zero', 'the forces cancel in pairs', 'T is constant'], 1, t`Choudhuri 7.3-7.4: bounded quantity, long averaging time.`),
    MC(t`A cluster has $\sigma_{\rm los}=1$ km/s and $R=3$ pc. Its virial mass is about ($G=4.3\times10^{-3}$ pc M$_\odot^{-1}$ (km/s)$^2$)`, ['$700\,M_\odot$', '$2000\,M_\odot$', '$7\times10^4\,M_\odot$', '$20\,M_\odot$'], 1, t`$M\approx3\sigma^2R/G=3\cdot1\cdot3/4.3\times10^{-3}\approx2100\,M_\odot$.`),
    MC(t`A virialized cluster loses energy (e.g. by ejecting a fast star). Its remaining members on average`, ['slow down', 'speed up, as the cluster contracts', 'keep their speeds', 'become unbound'], 1, t`$E=-T$: lower $E$ means larger $T$ (negative heat capacity).`),
  ]);

const solarMotion = L('L6', 'Solar motion, the Schwarzschild velocity ellipsoid and the two subsystems',
  [choud('§6.3.2-6.3.3 eqs. (6.39)-(6.50), §7.7, Fig. 7.5')],
  [
    P(t`<b>Solar motion (§6.3.2).</b> The local standard of rest (LSR) moves on the circular orbit through the Sun's position. Stars near the Sun move on epicycles about it, so on average they have no radial ($\Pi$) or vertical ($Z$) velocity: $\langle\Pi\rangle=\langle Z\rangle=0$ (6.39). Measuring velocities <i>relative to the Sun</i> (Doppler for the line-of-sight part, proper motion for the transverse part) and averaging therefore gives minus the Sun's own motion: $\langle\Pi-\Pi_\odot\rangle=-\Pi_\odot$ (6.40-6.41).`),
    EQ(t`\Pi_\odot=-10.0\ \mathrm{km\,s^{-1}},\qquad Z_\odot=7.2\ \mathrm{km\,s^{-1}},\qquad \Theta_\odot-\Theta_0=5.2\ \mathrm{km\,s^{-1}}`, 'Solar motion relative to the LSR, Choudhuri (6.42), (6.45)'),
    P(t`The tangential part is harder: $\langle\Theta\rangle$ of nearby stars is <b>less</b> than $\Theta_0$. Beyond linear epicycle theory the guiding centre lags, because a star spends longer on the slow outer part of its epicycle (asymmetric drift, §7.6.2). So $\Theta_\odot-\Theta_0=-\langle\Theta-\Theta_\odot\rangle+(\langle\Theta\rangle-\Theta_0)$ (6.44) needs the drift correction. Amplitude ~10 km/s, so radial excursions $\Pi_0/\kappa\sim1$ kpc.`),
    P(t`<b>Velocity ellipsoid (§6.3.3).</b> A star with guiding centre $R_g$ seen at $R_0=R_g+\xi$ has tangential velocity relative to the LSR $2B\xi=\frac{2B}\kappa\Pi_0\sin\kappa t$ (6.48), while its radial velocity is $\Pi_0\cos\kappa t$. With $\kappa^2=-4B(A-B)$ the ratio of the random velocities is fixed by the Oort constants:`),
    EQ(t`\frac{\sigma_\Pi}{\sigma_\Theta}=\frac{\kappa}{-2B}=\sqrt{\frac{A-B}{-B}}\approx1.48,\qquad f\propto\exp\Big[-\frac{\Pi^2}{\sigma_\Pi^2}-\frac{(\Theta-\Theta_0)^2}{\sigma_\Theta^2}-\frac{Z^2}{\sigma_Z^2}\Big]`, 'Schwarzschild velocity ellipsoid, Choudhuri (6.49)-(6.50)'),
    P(t`Observed: redder (older) stars have larger dispersions, but the ratio stays near 1.48 (Fig. 6.7). <b>Two subsystems (§7.7).</b> Oort's 1928 plot of $(\Pi,\Theta)$ for nearby stars (Fig. 7.5): most stars form the ellipsoid within ~65 km/s of the LSR (disk, nearly circular orbits, first subsystem). Stars with much larger velocities are members of the second subsystem (halo), which has little systematic rotation; no stars exceed ~365 km/s, presumably the escape velocity.`),
    INT(t`Seen from a carousel (the LSR), riders on the carousel barely move, while people standing still on the ground (halo stars, little rotation) rush past at the carousel's speed. High-velocity stars are mostly slow in the Galactic frame.`),
    PIT(t`(1) Averages of stellar velocities measured from the Sun give <b>minus</b> the solar motion. (2) $\sigma_\Pi>\sigma_\Theta$: the ellipsoid is elongated radially. (3) Sign of $B$ is negative in the Galaxy ($B\approx-12$ km/s/kpc), so $-B>0$ in the formula.`),
    EXQ(t`MC material: what the LSR is, why $\sigma_\Pi/\sigma_\Theta$ is set by Oort constants, why high-velocity stars belong to the halo (Pop II). Pairs with the Oort constants card.`),
  ],
  [
    MC(t`Averaging the radial velocities of nearby stars relative to the Sun gives $+10$ km/s outward. The Sun's radial motion w.r.t. the LSR is`, ['+10 km/s outward', '10 km/s inward (towards the centre)', '0', '20 km/s'], 1, t`$\langle\Pi-\Pi_\odot\rangle=-\Pi_\odot$; Choudhuri's sign convention gives $\Pi_\odot=-10$ km/s.`),
    MC(t`With $A=15$, $B=-12$ km/s/kpc, $\sigma_\Pi/\sigma_\Theta=$`, ['$\approx1.5$', '$\approx0.8$', '$\approx2.3$', '$1$ exactly'], 0, t`$\sqrt{27/12}=1.50$.`),
    MC(t`Stars with velocities > 65 km/s relative to the LSR are mostly`, ['young disk stars', 'halo stars of the slowly rotating second subsystem', 'stars in spiral arms', 'binary stars'], 1, t`Choudhuri §7.7.`),
  ]);

const fluids = L('L7', 'The fluid equations: continuity, Euler, adiabatic energy, and how Jeans linearises them',
  [choud('§8.2, eqs. (8.1)-(8.10); §8.3 (8.11)-(8.20)')],
  [
    P(t`<b>State of a fluid (§8.2).</b> At every point: density $\rho(\mathbf x,t)$, temperature or pressure, and velocity $\mathbf v(\mathbf x,t)$. Two time derivatives: Eulerian $\partial/\partial t$ at a fixed point, Lagrangian $d/dt$ following a fluid element; Taylor expansion gives`),
    EQ(t`\frac{dQ}{dt}=\frac{\partial Q}{\partial t}+\mathbf v\cdot\nabla Q`, 'Lagrangian vs Eulerian derivative, Choudhuri (8.2)'),
    P(t`<b>Mass conservation:</b> mass in a fixed volume changes only by the flux $\rho\mathbf v\cdot d\mathbf S$ through its surface; Gauss turns this into the continuity equation. <b>Newton for a fluid element</b> $\rho\,\delta V$: body force $\rho\,\delta V\,\mathbf F$ (gravity: $\mathbf F=-\nabla\Phi$) plus the surface force $-\oint P\,d\mathbf S=-\nabla P\,\delta V$ (ideal fluid, no viscosity). <b>Energy</b> for an adiabatic perfect gas: $P/\rho^\gamma$ is carried along unchanged.`),
    EQ(t`\frac{\partial\rho}{\partial t}+\nabla\cdot(\rho\mathbf v)=0,\qquad \frac{\partial\mathbf v}{\partial t}+(\mathbf v\cdot\nabla)\mathbf v=-\frac1\rho\nabla P+\mathbf F,\qquad \frac{d}{dt}\Big(\frac P{\rho^\gamma}\Big)=0`, 'Continuity (8.3), Euler (8.9), adiabatic energy equation (8.10)'),
    P(t`Special cases you already know: $\mathbf v=0$ gives hydrostatic equilibrium $\nabla P=\rho\mathbf F$ (stellar structure, §3.2.1); a steady flow gives Bernoulli, $\frac12v^2+\int dP/\rho+\Phi=$ const along a streamline (Exercise 8.1).`),
    P(t`<b>Linearising (Jeans, §8.3).</b> Write $\rho=\rho_0+\rho_1$, $P=P_0+P_1$, $\mathbf v=\mathbf v_1$, $\Phi=\Phi_0+\Phi_1$, keep first order, with $P_1=c_s^2\rho_1$ and Poisson $\nabla^2\Phi_1=4\pi G\rho_1$. Continuity: $\partial_t\rho_1+\rho_0\nabla\cdot\mathbf v_1=0$. Euler: $\partial_t\mathbf v_1=-\frac{c_s^2}{\rho_0}\nabla\rho_1-\nabla\Phi_1$. Take $\partial_t$ of the first and the divergence of the second:`),
    EQ(t`\frac{\partial^2\rho_1}{\partial t^2}=c_s^2\nabla^2\rho_1+4\pi G\rho_0\rho_1\ \ \xrightarrow{\ e^{i(kx-\omega t)}\ }\ \ \omega^2=c_s^2k^2-4\pi G\rho_0`, 'Linearised fluid + Poisson equations: sound waves plus self-gravity (Jeans dispersion relation)'),
    INT(t`Without gravity this is the wave equation: sound at speed $c_s$. Gravity adds a term of the opposite sign that wins for long wavelengths. The whole Jeans analysis is these three fluid equations plus Poisson, linearised.`),
    PIT(t`(1) $d/dt$ (moving with the fluid) is not $\partial/\partial t$; the $(\mathbf v\cdot\nabla)\mathbf v$ term is the difference and is dropped only after linearising. (2) The uniform static background with gravity is not an exact equilibrium (the 'Jeans swindle'); one ignores $\Phi_0$. (3) Isothermal $c_s^2=k_BT/m$, adiabatic $c_s^2=\gamma P/\rho$.`),
    EXQ(t`Derivation questions: 'derive the Jeans criterion from the fluid equations' needs exactly these steps. MC: Lagrangian vs Eulerian derivative, which equation is mass conservation.`),
  ],
  [
    MC(t`The term $(\mathbf v\cdot\nabla)\mathbf v$ in the Euler equation comes from`, ['viscosity', 'converting the Lagrangian acceleration $d\mathbf v/dt$ into Eulerian form', 'gravity', 'pressure'], 1, t`Choudhuri (8.2), (8.8)-(8.9).`),
    MC(t`Setting $\mathbf v=0$ in the Euler equation with $\mathbf F=-\nabla\Phi$ gives`, ['the continuity equation', 'hydrostatic equilibrium $\nabla P=-\rho\nabla\Phi$', 'Bernoulli', 'the Jeans criterion'], 1, t`The fluid at rest: pressure gradient balances gravity.`),
    MC(t`In the linearised equations without gravity, density perturbations obey`, ['a diffusion equation', 'a wave equation with speed $c_s$', 'exponential growth', 'nothing: they are frozen'], 1, t`$\partial_t^2\rho_1=c_s^2\nabla^2\rho_1$: sound waves.`),
  ]);

const sunMag = L('L8', 'Rotation and magnetism of the Sun: sunspots, buoyancy, dynamo, Parker instability, reconnection',
  [choud('§4.8 (eq. 4.38, Figs. 4.15-4.18), §8.6 (8.37)-(8.39), §8.7, §8.8, §8.9')],
  [
    P(t`<b>Solar rotation (§4.8).</b> The Sun rotates differentially: about 25 days at the equator, more than 30 days near the poles. Helioseismology maps the interior: normal modes $\mathbf v\propto e^{-i\omega_{nlm}t}\xi_{nlm}(r)Y_{lm}(\theta,\phi)$ (4.38) would have $m$-independent frequencies in a non-rotating Sun; rotation splits the $m$-degeneracy (like a magnetic field splits hydrogen levels). Result (Fig. 4.15): differential rotation confined to the convection zone ($0.7R_\odot$ to $R_\odot$), with a radial shear layer at its base.`),
    P(t`<b>Sunspot facts.</b> Fields $\sim0.3$ T (Hale 1908, Zeeman splitting). Spots come in pairs of opposite polarity aligned roughly east-west; the order is opposite in the two hemispheres and reverses every cycle (Hale's laws). The number of spots cycles with ~11 years; spots first appear near $\pm40^\circ$ latitude and later ever closer to the equator (butterfly diagram). The full magnetic cycle is 22 years.`),
    P(t`<b>Why spots are dark (§8.6).</b> Magnetic tension opposes convective motions; convection sweeps fields into bundles where it is suppressed, so less heat arrives there. <b>Magnetic buoyancy</b> (Parker 1955): pressure balance across a flux tube gives $P_i<P_e$, so at equal $T$ the tube is lighter and rises; where it pierces the surface you get a bipolar pair.`),
    EQ(t`P_e=P_i+\frac{B^2}{2\mu_0}\qquad\Rightarrow\qquad \frac{\rho_e-\rho_i}{\rho_e}=\frac{B^2}{2\mu_0P_e}\ \ (\text{equal }T)`, 'Magnetic buoyancy of a flux tube, Choudhuri (8.37)-(8.39)'),
    P(t`<b>Dynamo (§8.7).</b> Toroidal and poloidal fields regenerate each other: differential rotation stretches poloidal field lines into a strong toroidal field (Fig. 8.4); helical turbulent convection in the rotating Sun twists toroidal field into poloidal loops that diffuse into a large-scale poloidal field (Parker 1955, Fig. 8.6). <b>Parker instability (§8.8):</b> in the galactic disk, gas drains along bulging field lines into the valleys, making the bulges lighter and rising further: the ISM becomes clumpy (beads on a string, M81). <b>Reconnection (§8.9):</b> even with huge magnetic Reynolds number, in a thin current sheet between opposite fields the diffusion term $\eta\nabla^2\mathbf B$ matters; the field annihilates, the pressure drop sucks in fresh field, and field lines are cut and re-joined. It powers solar flares (up to $10^{26}$ J in minutes).`),
    INT(t`Three MHD ingredients explain the whole sunspot story: flux freezing (rotation winds up the field), magnetic pressure (tubes are buoyant) and tension (convection is suppressed in spots).`),
    PIT(t`(1) Buoyancy needs $P_i<P_e$ and similar temperatures; it is not that 'magnetic fields are light'. (2) The 11-year sunspot cycle is half the 22-year magnetic cycle. (3) Reconnection needs steep gradients, not a large $\eta$.`),
    EXQ(t`C-priority topic: MC on sunspot facts (0.3 T, 11/22 years, butterfly diagram), why spots are dark, why flux tubes rise, what powers flares.`),
  ],
  [
    MC(t`Why are sunspots darker than their surroundings?`, ['They are holes in the photosphere', 'Strong magnetic fields suppress convection, so less heat reaches the surface there', 'They are colder because they rotate faster', 'Dust absorbs the light'], 1, t`Choudhuri §8.6.`),
    MC(t`Rotation splits helioseismic mode frequencies with different`, ['$n$', '$l$', '$m$', 'none'], 2, t`Like the Zeeman effect lifting the $m$-degeneracy (§4.8).`),
    MC(t`A flux tube with $B=0.1$ T where $P_e=10^4$ Pa (equal $T$) has a density deficit $(\rho_e-\rho_i)/\rho_e$ of about ($\mu_0=4\pi\times10^{-7}$)`, ['0.4', '0.04', '4', '0.004'], 0, t`$B^2/2\mu_0=0.01/2.51\times10^{-6}\approx4\times10^3$ Pa; divided by $10^4$ Pa: 0.4.`),
  ]);

const plasma = L('L9', 'Waves in a cold plasma: plasma frequency, radio cut-off and pulsar dispersion',
  [choud('§8.13, eqs. (8.72)-(8.82); §6.7 (pulsar dispersion)')],
  [
    P(t`<b>Set-up (§8.13).</b> MHD drops the displacement current, so for EM waves treat the plasma as electrons (cold: no thermal motion) on a fixed ion background. Electron equation of motion $m_e\partial_t\mathbf v=-e\mathbf E$ (8.72), Maxwell $\nabla\times\mathbf B=-\mu_0n_ee\mathbf v+\epsilon_0\mu_0\partial_t\mathbf E$, $\nabla\times\mathbf E=-\partial_t\mathbf B$. With $e^{-i\omega t}$: $\mathbf v=\frac{e}{i\omega m_e}\mathbf E$ (8.75), and the electron current just rescales the displacement current by $(1-\omega_p^2/\omega^2)$:`),
    EQ(t`\omega_p^2=\frac{n_ee^2}{\epsilon_0m_e}`, 'Plasma frequency, Choudhuri (8.77)'),
    P(t`With $e^{i\mathbf k\cdot\mathbf x-i\omega t}$ and $\mathbf k=k\mathbf e_z$, the matrix equation (8.80) has two kinds of solution (Tonks and Langmuir 1929):`),
    EQ(t`\text{longitudinal: }E_x=E_y=0,\ \omega^2=\omega_p^2;\qquad \text{transverse: }E_z=0,\ \omega^2=\omega_p^2+k^2c^2`, 'Plasma (Langmuir) oscillations (8.81) and EM waves in a plasma (8.82)'),
    P(t`<b>Langmuir oscillations</b> do not propagate ($\partial\omega/\partial k=0$): layers of electrons oscillate against the ions, driven by the charge imbalance. <b>EM waves</b>: for $\omega\gg\omega_p$ the vacuum relation returns; for $\omega<\omega_p$, $k$ is imaginary and the wave is reflected. Earth's ionosphere has $\nu_p\approx30$ MHz: radio astronomy needs $\nu>30$ MHz ($\lambda<10$ m), while short-wave radio below 30 MHz bounces around the Earth.`),
    P(t`<b>Pulsar dispersion (§6.7).</b> From (8.82) the group velocity is $v_g=d\omega/dk=c^2k/\omega=c\sqrt{1-\omega_p^2/\omega^2}$: lower frequencies travel slower. Expanding $1/v_g\approx\frac1c(1+\frac{\omega_p^2}{2\omega^2})$ and integrating along the path gives an extra delay proportional to the column of electrons, the dispersion measure $\mathrm{DM}=\int n_e\,dl$:`),
    EQ(t`\Delta t=\frac{e^2}{8\pi^2\epsilon_0m_ec}\,\frac{\mathrm{DM}}{\nu^2}\approx4.15\ \mathrm{ms}\,\Big(\frac{\mathrm{DM}}{\mathrm{pc\,cm^{-3}}}\Big)\Big(\frac{\nu}{\mathrm{GHz}}\Big)^{-2}`, 'Dispersion delay of a radio pulse: measure Δt at two frequencies, get DM, and with a model of n_e the distance'),
    INT(t`Electrons are light and respond to slow fields; above $\omega_p$ they cannot follow and the plasma becomes transparent. Low frequencies feel the plasma most, which is why pulse arrival times sweep from high to low radio frequency.`),
    PIT(t`(1) $\omega_p$ is an angular frequency; $\nu_p=\omega_p/2\pi\approx8.98\,\mathrm{kHz}\sqrt{n_e/\mathrm{cm^{-3}}}$. (2) Phase velocity $\omega/k>c$ in a plasma, group velocity $<c$; signals travel at $v_g$. (3) The ion motion is neglected because $m_p\gg m_e$.`),
    EXQ(t`C-priority: MC on why low-frequency radio cannot pass the ionosphere, what the dispersion measure of a pulsar measures (electron column), Langmuir oscillation frequency.`),
  ],
  [
    MC(t`An EM wave with $\omega<\omega_p$ hitting a plasma is`, ['transmitted faster', 'reflected (evanescent inside)', 'absorbed by the ions', 'converted to a Langmuir wave'], 1, t`$k^2=(\omega^2-\omega_p^2)/c^2<0$ (Choudhuri 8.82).`),
    MC(t`A pulse is seen at 1 GHz and 0.5 GHz. Relative to 1 GHz, the 0.5 GHz pulse arrives`, ['earlier', 'later by 3× the 1 GHz dispersion delay', 'at the same time', 'later by 2× the 1 GHz delay'], 1, t`Delay $\propto\nu^{-2}$: 4× at 0.5 GHz, so 3× the 1 GHz delay later.`),
    MC(t`Plasma frequency scales with electron density as`, ['$n_e$', '$n_e^{1/2}$', '$n_e^{-1/2}$', '$n_e^2$'], 1, t`$\omega_p^2\propto n_e$.`),
  ]);

const pulsars = L('L5', 'The binary pulsar and millisecond pulsars: GR tested, pulsars recycled',
  [choud('§5.5.1, §5.5.2, Fig. 5.5')],
  [
    P(t`<b>Hulse-Taylor binary pulsar (§5.5.1, 1975).</b> Pulse period 0.059 s, varying up and down with an 8 h period: Doppler shifts from orbiting an unseen companion. The orbit parameters give both masses, each $\approx1.4\,M_\odot$, right at the white dwarf limit: the companion is very likely another neutron star. The orbit is very eccentric ($e=0.62$).`),
    P(t`General relativity predicts that such a binary radiates gravitational waves, loses orbital energy and spirals in, so the orbital period shrinks:`),
    EQ(t`\dot P_{\rm orb}^{\rm GR}=-2.40\times10^{-12},\qquad \dot P_{\rm orb}^{\rm obs}=(-2.30\pm0.22)\times10^{-12}`, 'Orbital decay of the binary pulsar: indirect evidence for gravitational radiation (Choudhuri §5.5.1)'),
    P(t`<b>Millisecond pulsars (§5.5.2).</b> Periods of a few ms (first: 1.56 ms, 1982), most in binaries, with magnetic fields $\sim10^4$ T, far below ordinary pulsars ($\sim10^8$ T), from $B$ estimated with $P$ and $\dot P$ (5.35). In the $B$-$P$ diagram (Fig. 5.5) they form a separate group at the lower left. A pulsar ages towards longer $P$ (age $\approx P/\dot P$) until it crosses the <b>death line</b> and stops emitting.`),
    P(t`<b>Recycling scenario.</b> A neutron star born as an ordinary pulsar in a binary dies (death line). Later its companion becomes a red giant, fills its Roche lobe (§4.5.1) and transfers mass; the accreted matter carries angular momentum and <b>spins the neutron star up</b> (it is seen as a binary X-ray source meanwhile, §5.6), while the field decays. It reappears as a millisecond pulsar below the spin-up line. Single ms pulsars had their binary disrupted.`),
    INT(t`Two populations, one life story: ordinary pulsars are young and strongly magnetized; millisecond pulsars are old neutron stars rejuvenated by a companion. The binary pulsar is a clock in orbit, precise enough to test GR.`),
    PIT(t`(1) The binary pulsar is indirect evidence for gravitational waves (energy loss), not a detection of the waves themselves. (2) Millisecond pulsars are old, not young, despite spinning fast. (3) Pulse period variation over the orbit is a Doppler effect, not intrinsic spin change.`),
    EXQ(t`MC: what the Hulse-Taylor pulsar tested, why ms pulsars are in binaries with weak fields, the meaning of the death line, age $\approx P/\dot P$.`),
  ],
  [
    MC(t`The 8-hour variation of the binary pulsar's period is due to`, ['spin-down', 'Doppler shifts from orbital motion', 'precession', 'glitches'], 1, t`Choudhuri §5.5.1.`),
    MC(t`Millisecond pulsars are thought to be`, ['newborn neutron stars', 'old neutron stars spun up by accretion from a binary companion', 'white dwarfs', 'magnetars'], 1, t`Recycling scenario, §5.5.2.`),
    MC(t`The orbital period of the binary pulsar decreases because`, ['tidal friction', 'gravitational radiation carries away orbital energy', 'mass transfer', 'magnetic braking'], 1, t`Agreement with GR to ~10% (Choudhuri's numbers).`),
  ]);

const grb = L('L5', 'Gamma-ray bursts: from spy satellites to the most energetic explosions',
  [choud('§9.7'), choud('§8.11 (relativistic beaming), §5.5.1 (neutron star binaries)')],
  [
    P(t`<b>What they are (§9.7).</b> Bursts of $\gamma$-rays lasting typically seconds. Discovered by the US Vela satellites built to detect nuclear tests (Klebesadel et al. 1973). After 1991 the Compton Gamma Ray Observatory saw many: their directions are <b>isotropic</b>, not concentrated to the Galactic plane, pointing to an extragalactic origin.`),
    P(t`<b>Afterglows (van Paradijs et al. 1997).</b> A fading optical source at the burst position, often in a faint galaxy with a measurable redshift, gave distances. With distance $d$ and measured fluence $\mathcal F$ (energy per area) the isotropic energy is`),
    EQ(t`E_{\rm iso}=4\pi d^2\,\mathcal F`, 'Isotropic-equivalent energy of a burst; an overestimate if the emission is beamed (§8.11)'),
    P(t`Example: $\mathcal F=10^{-8}$ J m$^{-2}$ at $d\approx3$ Gpc gives $E_{\rm iso}\approx10^{45}$ J, about ten times what the Sun radiates in its whole 10 Gyr life, released in seconds. If the source moves relativistically towards us, beaming concentrates the emission in a cone of angle $\sim1/\gamma$ and the true energy is smaller. Choudhuri: possibly the most energetic explosions after the Big Bang.`),
    P(t`<b>Mechanism (open in the book).</b> Candidates discussed: neutron star mergers (binaries like the Hulse-Taylor pulsar spiral in by gravitational radiation), but the estimated merger rate seemed too low to explain all bursts; extreme supernovae; AGN-related events. Several mechanisms may be at work. (Beyond the book: today short bursts are linked to neutron star mergers, confirmed with gravitational waves in 2017, and long bursts to the collapse of massive stars.)`),
    INT(t`Isotropy on the sky is the classic argument for 'far away': anything in the Milky Way's disk would cluster along the Galactic plane.`),
    PIT(t`(1) Isotropic distribution argues for extragalactic (or very local) origin, not Galactic disk. (2) $E_{\rm iso}$ assumes isotropic emission; beaming reduces the true energy by the beaming fraction. (3) Fluence (J/m²) is not flux (W/m²).`),
    EXQ(t`C-priority MC: how GRBs were discovered, why isotropy implies extragalactic, what afterglows gave (redshifts, distances).`),
  ],
  [
    MC(t`The isotropic sky distribution of GRBs suggested that they are`, ['in the Galactic disk', 'extragalactic (cosmological)', 'in the solar system', 'in globular clusters'], 1, t`Choudhuri §9.7.`),
    MC(t`What made redshift measurements of GRBs possible?`, ['their gamma-ray spectra', 'optical afterglows locating faint host galaxies', 'radio pulses', 'gravitational waves'], 1, t`van Paradijs et al. 1997.`),
    MC(t`If a burst is beamed into a cone of solid angle $\Delta\Omega\ll4\pi$, the true energy is`, ['larger than $E_{\rm iso}$', '$E_{\rm iso}\,\Delta\Omega/4\pi$', 'equal to $E_{\rm iso}$', 'zero'], 1, t`Only the fraction $\Delta\Omega/4\pi$ of the sphere receives the emission.`),
  ]);

const gr = L('L5', 'What general relativity is: equivalence, curvature and the metric',
  [choud('§10.1-10.2, eqs. (10.1)-(10.10), Figs. 10.1-10.2')],
  [
    P(t`<b>Why Newton fails for the Universe (§10.1).</b> In an infinite uniform universe symmetry says $\mathbf g=0$ everywhere, yet Poisson's equation $\nabla\cdot\mathbf g=-4\pi G\rho$ demands $\nabla\cdot\mathbf g\neq0$: a contradiction. In GR space itself is dynamic: galaxies stay put while <b>space expands</b> between them.`),
    P(t`<b>Why a field theory (§10.2).</b> Coulomb's law $F=q_1q_2/4\pi\epsilon_0r^2$ (10.1) would transmit a change instantly when a charge moves; Maxwell's field equations transmit it at $c$. Newton's gravity has the same problem, so gravity needs a field theory consistent with special relativity. Two complications: (1) <b>equivalence principle</b>: all bodies fall with the same acceleration, so locally a gravitational field is equivalent to an accelerated frame; (2) <b>nonlinearity</b>: the field's own energy is mass-energy and gravitates.`),
    P(t`<b>Gravity as curvature (Einstein 1916).</b> Free bodies follow the straightest possible paths (geodesics) of curved spacetime; since the path depends only on the geometry, all masses follow the same path: the equivalence principle is built in. Curvature is meant <b>intrinsically</b>: ants on a surface can detect it by measuring triangles. A triangle of two meridians and the equator on a sphere has angle sum $>180^\circ$ (Fig. 10.1). A cylinder is intrinsically flat: it unrolls onto a plane without stretching.`),
    EQ(t`ds^2=\sum_{\alpha,\beta}g_{\alpha\beta}\,dx^\alpha dx^\beta;\qquad \text{sphere: }ds^2=a^2(d\theta^2+\sin^2\theta\,d\phi^2)`, 'Metric tensor, Choudhuri (10.4)-(10.5): distances between neighbouring points decide flatness'),
    EQ(t`ds^2=a^2(dx_1^2+x_1^2dx_2^2),\qquad ds^2=a^2(dx_1^2+\sin^2x_1\,dx_2^2),\qquad ds^2=a^2(dx_1^2+\sinh^2x_1\,dx_2^2)`, 'Flat (10.7), positive curvature 2/a² (10.8), negative curvature −2/a² (10.9): the three spatial geometries reappear in the FRW metric (k = 0, +1, −1)'),
    P(t`The structure parallels electromagnetism: charges and currents produce fields (Maxwell) and fields move charges (Lorentz force, 10.10); in GR mass-energy produces curvature (Einstein's equation, §12.4.2) and curvature tells masses how to move (geodesics).`),
    INT(t`The $(\sinh)$ metric is a surface where every point is a saddle; no such surface fits in 3D space, but it is perfectly well defined by its metric. That is how an open universe can be 'negatively curved' without being embedded in anything.`),
    PIT(t`(1) Curvature here is intrinsic: a cylinder is flat. (2) The equivalence principle is local (small region where the field is uniform). (3) 'Space expands' is not galaxies moving through space; redshift is the stretching of wavelengths with $a(t)$.`),
    EXQ(t`Background for the Friedmann questions (FRW metric with $k=0,\pm1$). MC: equivalence principle, why Newtonian gravity is inconsistent with special relativity, how to tell curvature intrinsically.`),
  ],
  [
    MC(t`A triangle on a sphere made of two meridians 90° apart and the equator has angle sum`, ['180°', '270°', '90°', '360°'], 1, t`Three right angles: $90^\circ\times3$; excess over 180° signals positive curvature.`),
    MC(t`Intrinsically, the surface of a cylinder is`, ['positively curved', 'flat', 'negatively curved', 'not a surface'], 1, t`It unrolls onto a plane without stretching (Choudhuri §10.2).`),
    MC(t`Why must a relativistic theory of gravity be nonlinear?`, ['Because masses are positive', 'Because the field carries energy, which is equivalent to mass and gravitates', 'Because of the equivalence principle', 'Because space is 3D'], 1, t`Choudhuri §10.2.`),
  ]);

export const extend = {
  'galactic-dynamics': [virial, solarMotion],
  'interstellar-medium': [fluids, sunMag, plasma],
  'degenerate-matter': [pulsars],
  'active-galaxies': [grb],
  'expanding-universe': [gr],
};
