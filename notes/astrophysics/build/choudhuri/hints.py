"""Graded hints for every step of the Choudhuri book exercises: HINTS['4.2'] = [[nudge, method, key step] per step].
A hint never repeats the step's explanation: the nudge points at what to think about, the method names the law/equation
(with its Choudhuri equation number where it has one), the key step gives the crucial intermediate expression, not the final number.
Used by build.py (step['hints'])."""
HINTS = {}
H = HINTS

# ---------------- Chapter 1 ----------------
H['1.1'] = [
    [r"The Sun is on a nearly circular orbit. What keeps anything on a circular orbit?",
     r"Centripetal acceleration $v^2/R$ supplied by gravity. Shell theorem: for a roughly spherical mass only what lies inside $R$ pulls.",
     r"$\dfrac{v^2}{R}=\dfrac{GM(<R)}{R^2}$."],
    [r"Isolate $M$; watch the units of $R$ (kpc) and $v$ (km/s).",
     r"Convert to SI: $1$ kpc $=3.09\times10^{19}$ m, $220$ km/s $=2.2\times10^5$ m/s; divide by $M_\odot$ at the end.",
     r"$M=v^2R/G$ with $R=2.5\times10^{20}$ m."],
    [r"Which part of the Galaxy did the Sun's orbit actually weigh?",
     r"Only $M(<R)$ enters a circular-orbit argument; think about what the rotation curve does beyond the Sun.",
     r"Flat $v(r)$ further out means $M(<r)\propto r$ keeps growing: the total is larger."],
]
H['1.2'] = [
    [r"The star is at 4 pc, closer than the reference distance. Brighter or fainter at 10 pc?",
     r"Distance modulus $m-M=5\log_{10}(d/10\,\mathrm{pc})$ (Choudhuri §1.4).",
     r"$M=m-5\log_{10}(4/10)=2-5\log_{10}0.4$."],
    [r"Absolute magnitudes compare luminosities directly (same distance).",
     r"$M_1-M_2=-2.5\log_{10}(L_1/L_2)$.",
     r"$L/L_\odot=10^{0.4(M_\odot-M)}$ with $M_\odot\approx5$."],
    [r"Just scale the solar luminosity.", r"Multiply the ratio by $L_\odot=3.9\times10^{26}$ W.", r"$L=(L/L_\odot)\,L_\odot$ with the ratio from the previous step."],
]
H['1.3'] = [
    [r"An interferometer is not one dish. What sets its resolution?",
     r"Resolution of an array $\approx\lambda/D$ with $D$ the longest baseline; GMRT works at metre wavelengths.",
     r"$D\approx10$ km, $\lambda\approx1$ m."],
    [r"Diffraction-limited resolution in radians, then convert.",
     r"$\theta\approx\lambda/D$ (or $1.22\lambda/D$); $1''=4.85\times10^{-6}$ rad.",
     r"$\theta=10^{-4}$ rad; divide by $4.85\times10^{-6}$."],
    [r"Same $\theta$, now with visible light: how big must $D$ be?",
     r"Invert $\theta=\lambda/D$ with $\lambda\approx500$ nm.",
     r"$D=\lambda/\theta=5\times10^{-7}\,\mathrm m/10^{-4}$."],
]

# ---------------- Chapter 2 ----------------
H['2.1'] = [
    [r"The integral over $\nu$ becomes dimensionless with the right substitution.",
     r"Put $x=h\nu/\kappa_BT$, so $\nu=\kappa_BTx/h$ and $d\nu=(\kappa_BT/h)dx$; the remaining integral is $\pi^4/15$.",
     r"$\nu^3d\nu=(\kappa_BT/h)^4x^3dx$, so all $T$-dependence comes out as $T^4$."],
    [r"Flux through a surface counts only the normal component of each ray, over one hemisphere.",
     r"$F=\int I\cos\theta\,d\Omega$ with isotropic $I$; for isotropic radiation $U=\frac{4\pi}cI$ (Choudhuri §2.2.1).",
     r"$\int_0^{2\pi}d\phi\int_0^1\mu\,d\mu=\pi$, so $F=\pi I=\frac c4U$."],
    [r"Maximise in the dimensionless variable, not in $\nu$ directly.",
     r"$\frac{d}{dx}\frac{x^3}{e^x-1}=0$ gives a transcendental equation; solve by iteration.",
     r"$3(e^x-1)=xe^x\iff x=3(1-e^{-x})$; iterate from $x=3$."],
    [r"Is the peak of a density per unit frequency the same as per unit wavelength?",
     r"Transform the distribution: $U_\lambda=U_\nu\,|d\nu/d\lambda|=U_\nu\,c/\lambda^2$; the extra factor shifts the maximum.",
     r"For $U_\lambda$ the condition becomes $x=5(1-e^{-x})$, root $4.965$, not $2.82$."],
]
H['2.2'] = [
    [r"Look from a patch of film back through the hole: which directions of the sky reach it?",
     r"Solid angle of a small area seen obliquely: $d\Omega=A\cos\theta/r^2$.",
     r"$A=\pi d^2/4$, $r=L/\cos\theta$, tilt factor $\cos\theta$."],
    [r"Flux on the film from a narrow pencil of intensity $I_\nu$.",
     r"$dF_\nu=I_\nu\cos\theta\,d\Omega$: the film is also hit obliquely (another $\cos\theta$).",
     r"$F_\nu=I_\nu\cos\theta\cdot\frac{\pi d^2}{4}\frac{\cos^3\theta}{L^2}$."],
    [r"Collect the powers of $\cos\theta$ and write $d/L$ via the focal ratio.",
     r"$f=L/d$.", r"$(d/L)^2=1/f^2$ and $\cos\theta\cdot\cos\theta\cdot\cos^2\theta=\cos^4\theta$."],
]
H['2.3'] = [
    [r"The problem fixes the density, not the pressure. Which variables are then natural?",
     r"Saha (2.29) in number densities: $\frac{n_en_p}{n_H}=\big(\frac{2\pi m_e\kappa_BT}{h^2}\big)^{3/2}e^{-\chi/\kappa_BT}$.",
     r"With $n_e=n_p=xn$, $n_H=(1-x)n$, $n=\rho/m_H$: left side $=\frac{x^2n}{1-x}$."],
    [r"For each $T$ the right-hand side is a number $S(T)$; then it is algebra in $x$.",
     r"Quadratic $nx^2+Sx-S=0$, take the positive root.",
     r"$x=\frac{-S+\sqrt{S^2+4nS}}{2n}$; for $x\ll1$ simply $x\approx\sqrt{S/n}$."],
    [r"Where does $x$ become of order one, and why so late compared with $\chi/\kappa_B\approx1.6\times10^5$ K?",
     r"Compare $S(T)$ with $n$; the exponential competes with the large prefactor and the high density.",
     r"$x=\frac12$ needs $S=n/2$: find $T$ where $\big(\frac{2\pi m_e\kappa_BT}{h^2}\big)^{3/2}e^{-\chi/\kappa_BT}\approx n/2$."],
]
H['2.4'] = [
    [r"You know $S(\tau)$ in the Eddington grey atmosphere. What does the formal solution do with it for outgoing rays?",
     r"Formal solution for $\mu>0$: $I(\tau,\mu)=\int_\tau^\infty S(t)e^{-(t-\tau)/\mu}dt/\mu$; Eddington: $S=\frac{3F}{4\pi}(t+\frac23)$ (2.69).",
     r"Substitute $s=t-\tau$ so the integral runs from $0$ to $\infty$."],
    [r"Two elementary integrals of an exponential.",
     r"$\int_0^\infty e^{-s/\mu}\frac{ds}\mu$ and $\int_0^\infty s\,e^{-s/\mu}\frac{ds}\mu$.",
     r"They equal $1$ and $\mu$; the bracket $(s+\tau+\frac23)$ then gives $\tau+\mu+\frac23$."],
    [r"Test the result where you know the answer.",
     r"Set $\tau=0$ (surface: limb darkening law) and $\tau\gg1$ (deep: nearly isotropic).",
     r"$I(0,\mu)\propto\mu+\frac23$; normalise by $I(0,1)$."],
]
H['2.5'] = [
    [r"Optically thin: each volume element along the line of sight adds its emission, nothing is absorbed.",
     r"Thin limit of the transfer equation: $I_\nu\approx\int j_\nu ds=\alpha_\nu B_\nu(T)\ell$ (Kirchhoff, §2.2.4).",
     r"Chord length at impact parameter $b$: $\ell=2\sqrt{R^2-b^2}$."],
    [r"Total power of a thin cloud = every volume element radiating isotropically.",
     r"Emission per volume $4\pi j_\nu$ integrated over $\nu$ with $j=\alpha B$; $\int B\,d\nu=\sigma T^4/\pi$. Then define $T_{\rm eff}$ by $L=4\pi R^2\sigma T_{\rm eff}^4$.",
     r"$L=\frac43\pi R^3\cdot4\alpha\sigma T^4$; compare with $4\pi R^2\sigma T_{\rm eff}^4$."],
    [r"Optically thick: what is the intensity of a ray that has passed many optical depths of gas at temperature $T$?",
     r"Formal solution: $I_\nu\to S_\nu=B_\nu(T)$ when $\tau_\nu\gg1$.",
     r"Every ray hitting the cloud carries $B_\nu(T)$, independent of $b$."],
]
H['2.6'] = [
    [r"The emergent intensity is built from the source function of all layers, weighted by how much of their light escapes.",
     r"Formal solution at $\tau=0$, $\mu=1$; LTE: $S_\nu=B_\nu(T(\tau))$; grey Eddington $T(\tau)$ from (2.69).",
     r"$I_\nu(0,1)=\int_0^\infty B_\nu(T(\tau))e^{-\tau}d\tau$ with $T^4=\frac34T_{\rm eff}^4(\tau+\frac23)$."],
    [r"Turn the integral into a sum on a grid; how deep do you need to go?",
     r"Trapezoid rule in $\tau$; the weight $e^{-\tau}$ makes layers below $\tau\approx10$ negligible.",
     r"Most weight comes from $\tau\approx2/3$, where $T=T_{\rm eff}$."],
    [r"If the real spectrum is brighter than the grey one at some $\nu$, which layers are you seeing there?",
     r"You see down to $\tau_\nu\approx1$; $T$ rises with depth.",
     r"Small $\alpha_\nu$ ⇒ $\tau_\nu=1$ deeper ⇒ hotter ⇒ brighter; large $\alpha_\nu$ (lines, edges) ⇒ higher, cooler ⇒ darker."],
]
H['2.7'] = [
    [r"Which particles scatter, and how many per volume?",
     r"Fully ionized hydrogen: one free electron per proton; $n_e=\rho/m_H$.",
     r"$\rho=1.29$ kg m$^{-3}$, $m_H=1.67\times10^{-27}$ kg."],
    [r"Attenuation of a beam by scattering out of it.",
     r"$I=I_0e^{-\tau}$ with $\tau=n_e\sigma_Ts$, $\sigma_T=6.65\times10^{-29}$ m$^2$ (2.84).",
     r"Half intensity: $n_e\sigma_Ts=\ln2$."],
    [r"Compare that length with cosmological distances before recombination.",
     r"Mean free path $1/(n_e\sigma_T)$ versus the horizon; what happens to $n_e$ when atoms form?",
     r"Recombination removes free electrons, so $n_e$ and the opacity drop by orders of magnitude."],
]

# ---------------- Chapter 3 ----------------
H['3.1'] = [
    [r"Thermal energy is $\frac32\kappa_BT$ per particle. How many particles does the Sun have?",
     r"Fully ionized gas: mean mass per particle $\mu m_H$ with $\mu\approx0.6$ (3.24).",
     r"$N=M_\odot/(\mu m_H)$."],
    [r"Multiply the particle number by the energy per particle.", r"$E_{\rm th}=\frac32N\kappa_BT$ with $T\sim10^7$ K.", r"$\frac32\times N\times1.38\times10^{-23}\times10^7$ J."],
    [r"Order-of-magnitude gravitational energy of a ball of mass $M$, radius $R$.",
     r"$|E_G|\sim GM^2/R$; compare with the virial theorem $2E_{\rm th}+E_G=0$ (3.10).",
     r"$G M_\odot^2/R_\odot$ with $R_\odot=7\times10^8$ m."],
]
H['3.2'] = [
    [r"If contraction powers the Sun, where does the released gravitational energy go?",
     r"Virial theorem: half of $\Delta|E_G|$ heats the star, half is radiated (§3.2.2).",
     r"$L=\frac12\,d|E_G|/dt$ with $|E_G|\approx GM^2/R$."],
    [r"Differentiate $GM^2/R$ with respect to time at fixed $M$.",
     r"$\frac{d}{dt}\frac{GM^2}{R}=-\frac{GM^2}{R^2}\dot R$.",
     r"$|\dot R|=2LR^2/(GM^2)$; convert m/s to m/yr with $3.15\times10^7$ s."],
    [r"Is tens of metres per year measurable? And what time scale does this energy source give?",
     r"Kelvin–Helmholtz time $\tau_{KH}\approx|E_G|/(2L)$; compare with the age of the Earth from geology.",
     r"$\tau_{KH}\approx GM^2/(2RL)$."],
]
H['3.3'] = [
    [r"Radiation pressure of blackbody radiation at temperature $T_c$.",
     r"$P_{\rm rad}=\frac13a_BT^4$, $a_B=7.56\times10^{-16}$ J m$^{-3}$K$^{-4}$.",
     r"Use $T_c\approx1.5\times10^7$ K: $T_c^4\approx5\times10^{28}$ K$^4$."],
    [r"Ideal gas of ions and electrons at the centre.",
     r"$P_{\rm gas}=\frac{\rho\kappa_BT}{\mu m_H}$ (3.23) with $\rho_c\approx1.5\times10^5$ kg m$^{-3}$, $\mu\approx0.6$.",
     r"$\rho_c\kappa_BT_c/(0.6\,m_H)$."],
    [r"Divide, and look at how the ratio scales with $T$ and $\rho$.",
     r"$P_{\rm rad}/P_{\rm gas}\propto T^3/\rho$.",
     r"Hotter, less dense centres (massive stars) push the ratio up."],
]
H['3.4'] = [
    [r"Equation (3.22) is the adiabatic temperature gradient. What relation between $P$ and $T$ does it integrate to?",
     r"$\frac{d\ln T}{d\ln P}=1-\frac1\gamma$ with $\gamma=\frac53$; combine with the ideal gas law.",
     r"$P\propto T^{\gamma/(\gamma-1)}=T^{5/2}$, then $\rho\propto P/T$."],
    [r"Replace $dP/dr$ using hydrostatic equilibrium.",
     r"$\frac{dT}{dr}=\frac25\frac TP\frac{dP}{dr}$, $\frac{dP}{dr}=-\frac{GM\rho}{r^2}$ (3.26), and $\frac{P}{\rho T}=\frac{\kappa_B}{\mu m_H}$.",
     r"$T\rho/P=\mu m_H/\kappa_B$ removes $\rho$ and $P$ entirely."],
    [r"$dT/dr\propto1/r^2$ integrates immediately. Which boundary condition fixes the constant?",
     r"Integrate from $r$ to $R$ with $T(R)\approx0$.",
     r"$T(r)=\frac25\frac{GM\mu m_H}{\kappa_B}\big(\frac1r-\frac1R\big)$."],
    [r"Put in solar numbers at $r=0.7R_\odot$.",
     r"$\frac{GM_\odot\mu m_H}{\kappa_BR_\odot}\approx1.4\times10^7$ K for $\mu=0.6$.",
     r"$T_b=\frac25\times1.4\times10^7\,\mathrm K\times\big(\frac1{0.7}-1\big)$."],
]
H['3.5'] = [
    [r"Which outward force can beat gravity on the outer layers of a very luminous star?",
     r"Radiation force per unit mass $=\chi F/c$ with $F=L/4\pi r^2$ (momentum flux of radiation).",
     r"$\frac{\chi L}{4\pi r^2c}<\frac{GM}{r^2}$: the $r^2$ cancels."],
    [r"Thomson opacity per unit mass of ionized hydrogen.",
     r"$\chi=\sigma_T/m_H$; then $(L/M)_{\max}=4\pi cG/\chi$.",
     r"$\sigma_T/m_H=6.65\times10^{-29}/1.67\times10^{-27}$ m$^2$kg$^{-1}$."],
    [r"With a mass–luminosity law, $L/M$ grows with $M$. Where does it hit the limit?",
     r"$L=L_\odot(M/M_\odot)^3$ (3.45) ⇒ $L/M=\frac{L_\odot}{M_\odot}(M/M_\odot)^2$.",
     r"$(M_{\max}/M_\odot)^2=\frac{(L/M)_{\max}}{L_\odot/M_\odot}$."],
]
H['3.6'] = [
    [r"An apparent-magnitude diagram becomes a distance once you know the absolute magnitude of one feature.",
     r"Standard candle: horizontal branch ($M_V\approx0.6$) or main-sequence fitting against Fig. 3.5.",
     r"Distance modulus $m-M=5\log_{10}(d/10\,\mathrm{pc})$."],
    [r"Read the apparent magnitude of the feature in Fig. 3.8.",
     r"Horizontal branch of M3 at $V\approx15.6$.",
     r"$d=10^{(m-M+5)/5}$ pc with $m-M\approx15$."],
    [r"Which effects could make the cluster look fainter or brighter than distance alone implies?",
     r"Error propagation: $\delta d/d=0.46\,\delta m$; physical effects: extinction, metallicity.",
     r"$0.3$ mag ⇒ $\approx15\%$ in $d$."],
]
H['3.7'] = [
    [r"Peak wavelength needs a temperature. Where do you get $T_{\rm eff}$ for a main-sequence star of given mass?",
     r"Locate the masses on the main sequence (spectral types: $9M_\odot$ ≈ early B, $0.25M_\odot$ ≈ M dwarf).",
     r"Read $T_{\rm eff}$ from the HR diagram (Fig. 3.5)."],
    [r"Convert temperature to peak wavelength.", r"Wien: $\lambda_{\max}T=2.9\times10^{-3}$ m K.", r"$\lambda_{\max}=2.9\times10^{-3}/T_{\rm eff}$."],
    [r"What would the simple scaling laws predict, and why is it off?",
     r"$L=4\pi R^2\sigma T^4$ with $L\propto M^3$, $R\propto M$ ⇒ $T\propto M^{1/4}$.",
     r"Compare $5800\,\mathrm K\times9^{1/4}$ with the observed B-star temperature."],
]

# ---------------- Chapter 4 ----------------
H['4.1'] = [
    [r"Express the Coulomb energy through the classical turning point to make the integrand dimensionless.",
     r"$E=\frac{Z_1Z_2e^2}{4\pi\epsilon_0r_1}$ ⇒ $\frac{Z_1Z_2e^2}{4\pi\epsilon_0r}=E\frac{r_1}{r}$.",
     r"Pull out $\sqrt{2mE/\hbar^2}$; what remains is $\int\sqrt{r_1/r-1}\,dr$."],
    [r"The suggested substitution turns the square root into a trigonometric function.",
     r"$r=r_1\cos^2\theta$: $\frac{r_1}{r}-1=\tan^2\theta$, $dr=-2r_1\cos\theta\sin\theta\,d\theta$.",
     r"Integrand becomes $2r_1\sin^2\theta\,d\theta$; use $\sin^2=\frac12(1-\cos2\theta)$."],
    [r"Nuclear radius $r_0\ll r_1$: what is $\theta_0$ then?",
     r"$\cos^2\theta_0=r_0/r_1\to0$.", r"$\theta_0\to\pi/2$, $\sin\theta_0\cos\theta_0\to0$: integral $\to\pi r_1/2$."],
    [r"Put the pieces together and eliminate $r_1$ in favour of $E$.",
     r"Exponent $=-2\sqrt{2mE/\hbar^2}\cdot\frac\pi2r_1$ with $r_1=\frac{Z_1Z_2e^2}{4\pi\epsilon_0E}$.",
     r"$\sqrt E\cdot\frac1E=\frac1{\sqrt E}$: the exponent is $\propto Z_1Z_2e^2\sqrt m/\sqrt E$ (4.7)."],
]
H['4.2'] = [
    [r"The rate integrand is a product of a falling Maxwell tail and a rising tunnelling probability. Where is it largest?",
     r"Gamow peak: maximise $f(E)=-E/\kappa_BT-\sqrt{E_G/E}$; then evaluate $f$ there (4.19).",
     r"$f'(E_0)=0$ ⇒ $E_0^{3/2}=\frac12\sqrt{E_G}\kappa_BT$; $f(E_0)=-3(E_G/4\kappa_BT)^{1/3}$."],
    [r"For two protons, collect all constants into one temperature $T_G=E_G/(4\kappa_B)$.",
     r"Reduced mass $m=m_p/2$, $Z_1=Z_2=1$; $E_G/4=\frac{e^4m}{32\epsilon_0^2\hbar^2}$.",
     r"$T_G=\frac{e^4(m_p/2)}{32\epsilon_0^2\hbar^2\kappa_B}$ in SI."],
    [r"Rewrite $3(T_G/T)^{1/3}$ so that $T$ appears in units of $10^6$ K.",
     r"Factor $(T_G/T)^{1/3}=(T_G/10^6\,\mathrm K)^{1/3}(10^6/T)^{1/3}$.",
     r"$3\times(1.4\times10^3)^{1/3}$."],
]
H['4.3'] = [
    [r"Compute the temperature factor that appears in both rates first.",
     r"$(10^6/T)^{1/3}$ with $T=1.56\times10^7$ K; then the exponentials of (4.25)–(4.26).",
     r"$e^{-33.8\times0.400}$ for pp and $e^{-152.3\times0.400}$ for CNO."],
    [r"Insert into the prefactors of the rate formulas with the given composition.",
     r"(4.25): $\varepsilon_{pp}\propto\rho X_H^2(10^6/T)^{2/3}e^{-33.8(\ldots)^{1/3}}$; (4.26): $\varepsilon_{CNO}\propto\rho X_HX_{CNO}(\ldots)^{2/3}e^{-152.3(\ldots)^{1/3}}$.",
     r"Note which powers of $X$ and $\rho$ each rate carries."],
    [r"Energy per volume from energy per mass.", r"Multiply by $\rho$.", r"$\rho\,\varepsilon$ with $\rho=1.48\times10^5$ kg m$^{-3}$."],
    [r"How steeply does each rate rise with $T$?",
     r"Logarithmic derivative $\frac{d\ln\varepsilon}{d\ln T}$ of $T^{-2/3}e^{-a(10^6/T)^{1/3}}$.",
     r"$-\frac23+\frac a3(10^6/T)^{1/3}$ with $a=33.8$ or $152.3$."],
]
H['4.4'] = [
    [r"Sound speed of an ideal gas depends only on temperature (and composition).",
     r"$c_s=\sqrt{\gamma\kappa_BT/(\mu m_H)}$ with $\gamma=\frac53$, $\mu\approx0.6$.",
     r"Evaluate at the centre, at a typical interior $T$, and near the surface."],
    [r"Time = distance / typical speed; which speed dominates the travel time?",
     r"$t\approx2R_\odot/\langle c_s\rangle$; the slow outer layers are thin, the interior dominates.",
     r"$2\times7\times10^8$ m divided by a few $10^5$ m/s."],
    [r"Why would astronomers care about the sound crossing time?",
     r"Acoustic oscillation frequencies are set by $c_s(r)$ along the path.", r"Mode frequencies ⇒ $c_s(r)$ ⇒ $T(r)$: helioseismology."],
]
H['4.5'] = [
    [r"Mass per second through a sphere of radius 1 AU.",
     r"$\dot M=4\pi r^2\,n\,m_p\,v$ (steady, spherically symmetric wind).",
     r"$n=10$ cm$^{-3}=10^7$ m$^{-3}$, $v=4\times10^5$ m/s, $r=1.5\times10^{11}$ m."],
    [r"Multiply by the age of the Sun in seconds.", r"$4.5\times10^9$ yr $\times3.15\times10^7$ s/yr.", r"$\Delta M/M_\odot=\dot Mt/2\times10^{30}$ kg."],
    [r"The Sun also loses mass by radiating. How much per second?",
     r"$\dot M_{\rm rad}=L_\odot/c^2$.", r"$3.8\times10^{26}/(9\times10^{16})$ kg/s; compare with the wind."],
]
H['4.6'] = [
    [r"A massive particle with $E\gg mc^2$ is only slightly slower than light. By how much?",
     r"$v/c=\sqrt{1-(mc^2/E)^2}$; expand for $mc^2\ll E$.",
     r"$\frac cv-1\approx\frac{m^2c^4}{2E^2}$, so the delay is $\frac dc\frac{m^2c^4}{2E^2}$."],
    [r"The spread is between the lowest- and highest-energy neutrinos, emitted (at most) simultaneously.",
     r"Difference of the two delays must not exceed the observed 12 s.",
     r"$\frac dc\frac{m^2c^4}2\big(\frac1{E_1^2}-\frac1{E_2^2}\big)\le12$ s, $d/c=5.7\times10^{12}$ s."],
    [r"Solve for $mc^2$; keep energies in MeV to get eV out.",
     r"$m^2c^4\le\frac{2\times12\,\mathrm s}{(d/c)(1/36-1/1521)\,\mathrm{MeV}^{-2}}$.",
     r"Take the square root; MeV$^2\to$ eV$^2$ needs $10^{12}$."],
]

# ---------------- Chapter 5 ----------------
H['5.1'] = [
    [r"Pick particles of one momentum $p$ and one direction $\theta$. Which of them reach the wall in time $dt$?",
     r"Those inside a slanted cylinder of base $dA$ and length $v\,dt$: volume $v\cos\theta\,dA\,dt$. Directions are isotropic.",
     r"Solid-angle fraction of a ring: $\frac{2\pi\sin\theta\,d\theta}{4\pi}$."],
    [r"What happens to the momentum component along the wall normal in an elastic bounce?",
     r"Only the normal component changes; the tangential one is unchanged.", r"Change $=p\cos\theta-(-p\cos\theta)$."],
    [r"Pressure = momentum transferred per unit area per unit time. Collect the $\theta$ dependence.",
     r"Product of flux $\propto\cos\theta\sin\theta$ and transfer $\propto\cos\theta$; only particles moving towards the wall count.",
     r"$\int_0^{\pi/2}\cos^2\theta\sin\theta\,d\theta$ with $u=\cos\theta$."],
    [r"Use the Maxwellian and recognise the integral as an average.",
     r"$v=p/m$, so the integrand is $\frac{p^2}{m}f$; $\int p^2f\,4\pi p^2dp=n\langle p^2\rangle$.",
     r"Equipartition: $\langle p^2\rangle/2m=\frac32\kappa_BT$."],
]
H['5.2'] = [
    [r"The given substitution makes the square root a single hyperbolic function.",
     r"$1+\sinh^2\theta=\cosh^2\theta$; don't forget $dp$.", r"$\frac{p^4c^2\,dp}{m_ec^2\cosh\theta}$ with $p=m_ec\sinh\theta$, $dp=m_ec\cosh\theta\,d\theta$."],
    [r"Reduce $\sinh^4$ to hyperbolic cosines of multiple angles, then express the result through $x=\sinh\theta_F$.",
     r"$\sinh^2\theta=\frac12(\cosh2\theta-1)$, square it and use the same identity again; $\theta_F=\sinh^{-1}x$.",
     r"$\sinh2\theta=2\sinh\theta\cosh\theta$, $\cosh\theta=\sqrt{1+x^2}$, $\sinh4\theta=2\sinh2\theta\cosh2\theta$."],
    [r"Expand $f(x)$ for small and large $x$. Which power of $p_F$, hence of $\rho$, appears?",
     r"For $x\ll1$ the terms cancel up to $x^5$ (Taylor expand); for $x\gg1$ the $2x^4$ term dominates. $p_F\propto n_e^{1/3}\propto\rho^{1/3}$.",
     r"$P\propto x^5\propto\rho^{5/3}$ and $P\propto x^4\propto\rho^{4/3}$."],
    [r"The crossover is where electrons at the Fermi surface become relativistic.",
     r"$x=1$ means $p_F=m_ec$; $p_F=h(3n_e/8\pi)^{1/3}$ and $\rho=\mu_em_Hn_e$.",
     r"$n_e=\frac{8\pi}{3}\big(\frac{m_ec}{h}\big)^3$."],
]
H['5.3'] = [
    [r"Non-relativistic limit: $v=p/m_e$. Fill all states up to $p_F$.",
     r"$P=\frac{8\pi}{3h^3}\int_0^{p_F}\frac{p^4}{m_e}dp$ and $n_e=\frac{8\pi}{3h^3}p_F^3$; write $n_e=\rho/(\mu_em_H)$.",
     r"$P=\frac{8\pi}{15h^3m_e}p_F^5$; eliminate $p_F$."],
    [r"Relativistic limit: $v=c$.", r"$P=\frac{8\pi c}{3h^3}\int_0^{p_F}p^3dp$.", r"$P=\frac{2\pi c}{3h^3}p_F^4$; again eliminate $p_F$ via $n_e$."],
    [r"Each boundary line is where two candidate pressures are equal. Write each pressure as a function of $T$ and $\rho$.",
     r"$P_{\rm gas}=\frac{\rho\kappa_BT}{\mu m_H}$, $P_{\rm rad}=\frac13a_BT^4$, $K_1\rho^{5/3}$, $K_2\rho^{4/3}$.",
     r"E.g. $\frac{\rho\kappa_BT}{\mu m_H}=K_1\rho^{5/3}\Rightarrow T\propto\rho^{2/3}$; lines are straight in $\log T$–$\log\rho$."],
    [r"Why is the largest candidate the right one? Test it on a known point.",
     r"Pressures add; when one dominates, the others are corrections. Place the solar centre on the diagram.",
     r"Compare $T_c$ with $228\,\rho_c^{2/3}$ K."],
]
H['5.4'] = [
    [r"For $n=0$ the right-hand side is just $-1$. Integrate twice.",
     r"Multiply by $\xi^2$, integrate once; the integration constant must vanish so that $\theta'(0)=0$ (and $\theta$ stays finite).",
     r"$\xi^2\theta'=-\xi^3/3$; the surface $\xi_1$ is where $\theta=0$."],
    [r"Differentiate $\chi/\xi$ and form $\xi^2\theta'$.",
     r"$\theta'=\chi'/\xi-\chi/\xi^2$.", r"$\frac{d}{d\xi}(\xi\chi'-\chi)=\xi\chi''$."],
    [r"For $n=1$ the $\chi$ equation is a familiar one.",
     r"$\chi''=-\chi$: harmonic oscillator. Impose regularity at the centre and $\theta(0)=1$.",
     r"$\cos\xi/\xi$ diverges at 0; $\sin\xi/\xi\to1$. First zero of $\sin\xi$."],
    [r"Expand both solutions near $\xi=0$ and compare.",
     r"$\sin\xi=\xi-\xi^3/6+\dots$", r"Every solution: $\theta\approx1-\xi^2/6$ (put $\theta=1+a\xi^2$ into the equation)."],
]
H['5.5'] = [
    [r"Two pressure laws share the same $T$: one for the gas part, one for radiation. Eliminate $T$.",
     r"$\beta P=\frac{\rho\kappa_BT}{\mu m_H}$ and $(1-\beta)P=\frac13a_BT^4$.",
     r"Solve the first for $T$, substitute in the second, collect powers of $P$ and $\rho$."],
    [r"$P=K\rho^{4/3}$ is an $n=3$ polytrope. What is special about the mass of an $n=3$ polytrope?",
     r"$M=4\pi\alpha^3\rho_c\,\xi_1^2|\theta'(\xi_1)|$ with $\alpha^2=\frac{(n+1)K}{4\pi G}\rho_c^{1/n-1}$; for $n=3$ the $\rho_c$ cancels ($\xi_1^2|\theta'|=2.018$).",
     r"$M\propto K^{3/2}$, so $K^3\propto M^2$ and $K^3\propto(1-\beta)/\beta^4$."],
    [r"Evaluate $C$ in SI, then solve $(1-\beta)/\beta^4=CM^2$ for several $M$.",
     r"Plug $\mu=0.6$; the quartic is easiest to solve iteratively: $\beta=\big(\frac{1-\beta}{CM^2}\big)^{1/4}$ or by bisection.",
     r"For $1M_\odot$ the right side is tiny ⇒ $1-\beta$ tiny."],
    [r"How does $\beta$ change as $(1-\beta)/\beta^4$ grows?",
     r"The left side is monotonically decreasing in $\beta$.", r"Link to the Eddington luminosity limit (Ex. 3.5)."],
]
H['5.6'] = [
    [r"Hydrostatic equilibrium plus mass continuity, but the equation of state is not a power law. How do you get $d\rho/dr$?",
     r"Chain rule: $\frac{dP}{dr}=\frac{dP}{d\rho}\frac{d\rho}{dr}$; $\frac{dP}{d\rho}=\frac{dP/dx}{d\rho/dx}$ with $\rho\propto x^3$.",
     r"$\frac{df}{dx}=\frac{8x^4}{\sqrt{1+x^2}}$ (differentiate $f$)."],
    [r"Where do you start, and when do you stop?",
     r"Avoid the singularity at $r=0$: start at small $r$ with series values; integrate (e.g. RK4) until $\rho$ drops to zero.",
     r"Scan $\rho_c$ over several decades to trace $R(M)$."],
    [r"What happens to the equation of state, and hence the polytropic index, as $\rho_c\to\infty$?",
     r"Electrons relativistic everywhere ⇒ $P=K_2\rho^{4/3}$, $n=3$; the $n=3$ mass does not depend on $\rho_c$.",
     r"$M=4\pi\times2.018\,(K_2/\pi G)^{3/2}$."],
]
H['5.7'] = [
    [r"Which quantity is conserved, and how does it depend on $R$ at fixed mass?",
     r"$L=I\Omega$, $I=kMR^2$ (assume the same structure constant $k$).", r"$P\propto1/\Omega\propto R^2$."],
    [r"Insert a white-dwarf radius.", r"$R_{WD}\approx6.4\times10^6$ m (Earth size).", r"$27\,\mathrm d\times(R_{WD}/R_\odot)^2$; convert days to seconds."],
    [r"Now a neutron star of radius $\sim10$ km. Is the result physical?",
     r"Same scaling; compare with the break-up period $2\pi\sqrt{R^3/GM}$.", r"Observed pulsars spin slower: where did the angular momentum go?"],
]
H['5.8'] = [
    [r"Get $\dot P$ from the given characteristic time.", r"$\dot P=P/(P/\dot P)$; convert years to seconds.", r"$0.033/(2.5\times10^3\times3.15\times10^7)$."],
    [r"Energy stored in rotation, and its time derivative.",
     r"$E=\frac12I\Omega^2$, $\Omega=2\pi/P$ ⇒ $\dot\Omega=-2\pi\dot P/P^2$.", r"$|\dot E|=I\Omega|\dot\Omega|$ with $I=\frac25MR^2$ ($1.4M_\odot$, 10 km)."],
    [r"Magnetic dipole radiation must carry away this power. Solve (5.35) for $B$.",
     r"(5.35): power $\propto B_p^2R^6\Omega^4\sin^2\alpha/(\mu_0c^3)$; set equal to $I\Omega|\dot\Omega|$.",
     r"$B_p^2=\frac{3\mu_0c^3I|\dot\Omega|}{2\pi R^6\Omega^3}$, take $\sin\alpha=1$."],
]
H['5.9'] = [
    [r"Polytrope relations give $R$ and $M$ in terms of $\alpha$ and $\rho_c$. Eliminate $\rho_c$.",
     r"$R=\xi_1\alpha$, $M=4\pi\alpha^3\rho_c\,\xi_1^2|\theta'(\xi_1)|$, $\alpha^2=\frac{(n+1)K_1}{4\pi G}\rho_c^{-1/3}$ for $n=3/2$.",
     r"From $\alpha^2$: $\rho_c\propto\alpha^{-6}$, so $M\propto\alpha^{-3}$ ⇒ $R\propto M^{-1/3}$."],
    [r"A brown dwarf is mostly hydrogen. How does that change $\mu_e$ and $K_1$?",
     r"$\mu_e=2/(1+X)$; $K_1\propto\mu_e^{-5/3}$ and $R\propto K_1$ at fixed $M$.",
     r"Scale the white-dwarf constant by $(2/\mu_e)^{5/3}$ and by $(0.08)^{-1/3}$."],
    [r"Gravitational energy of an $n=3/2$ polytrope, and what the virial theorem says about it.",
     r"$E_G=-\frac{3}{5-n}\frac{GM^2}{R}$; half of $|E_G|$ goes into heat.", r"$\frac67\frac{GM^2}{R}$ with $M=0.08M_\odot$."],
    [r"Convert thermal energy into a temperature.",
     r"$E_{\rm th}=\frac32N\kappa_BT$, $N=M/(\mu m_H)$.", r"Compare with the ignition temperature $10^7$ K."],
]

# ---------------- Chapter 6 ----------------
H['6.1'] = [
    [r"Count stars in a thin spherical shell inside the solid angle.", r"Volume of the shell segment: $\omega r^2dr$.", r"Multiply by the density $D(r)$."],
    [r"At a fixed distance, apparent and absolute magnitude are linked one to one.",
     r"$m=M+5\log_{10}r-5+a(r)$ ($r$ in pc). Solve for $M$.", r"At fixed $r$: $dM=dm$, so the fraction is $\Phi(M)\,dm$."],
    [r"Equal stars: $\Phi$ is a delta function. How does a delta of a function of $r$ act?",
     r"$\delta(g(r))=\delta(r-r_0)/|g'(r_0)|$ with $g(r)=m+5-5\log_{10}r-M_0$.",
     r"$g'(r)=-\frac{5}{r\ln10}$; then $r_0^3\propto10^{3(m-M_0)/5}$."],
    [r"If counts deviate from the $10^{0.6m}$ law, what could be the cause?", r"Look at which assumptions went into (6.3).", r"Either $D(r)$ or $a(r)$ is not as assumed."],
]
H['6.2'] = [
    [r"A magnitude difference is a flux ratio. Write extinction as a flux factor.",
     r"$F/F_0=10^{-0.4\Delta m}$ and $10^y=e^{y\ln10}$.", r"$\Delta m=1.5\,r$ with $r$ in kpc."],
    [r"Read off $\alpha$ and convert units.", r"$\alpha=0.4\times1.5\ln10$ kpc$^{-1}$.", r"1 kpc $=3.09\times10^{19}$ m."],
    [r"What does $\alpha r$ mean physically, and what does it imply for the galactic centre?",
     r"$\alpha r$ is the optical depth $\tau$; $\Delta m=1.086\tau$.", r"$\tau$ at $r=8$ kpc."],
]
H['6.3'] = [
    [r"Inverse-square force ⇒ circular velocity law.", r"$\Theta^2/R=GM/R^2$ and $\omega=\Theta/R$.", r"$\omega\propto R^{-3/2}$; take $d\omega/dR$."],
    [r"Insert into the definitions of the Oort constants.", r"(6.21): $A=-\frac12R_0\big(\frac{d\omega}{dR}\big)_0$; (6.22): $B=A-\omega_0$.", r"$-\frac12R_0\cdot(-\frac32\omega_0/R_0)$."],
    [r"Epicyclic frequency in terms of $B$ and $\omega_0$.", r"$\kappa^2=-4B\omega_0$.", r"$-4\cdot(-\frac14\omega_0)\cdot\omega_0$."],
    [r"Equal radial and orbital frequencies: what does the orbit look like?",
     r"The radial oscillation completes exactly once per revolution.", r"Closed ellipse (Kepler); compare $\kappa=\sqrt2\omega$ for a flat rotation curve."],
]
H['6.4'] = [
    [r"Infinite slab: by symmetry the field is vertical and vanishes at the mid-plane. Which law gives it?",
     r"Gauss's law for gravity, $\oint\mathbf g\cdot d\mathbf A=-4\pi GM_{\rm enc}$, with a pillbox from $-z$ to $z$.",
     r"$2g_zA=-4\pi G\rho\cdot2zA$."],
    [r"Newton's law with a restoring force proportional to $z$.", r"$\ddot z=g_z$.", r"Compare with $\ddot z=-\omega^2z$."],
    [r"Numbers: convert the number density of hydrogen atoms into a mass density.",
     r"$\rho=nm_H$; $P_z=2\pi/\sqrt{4\pi G\rho}$. Orbital period $2\pi R/\Theta$.",
     r"$n=5\times10^6$ m$^{-3}$, $R=8$ kpc, $\Theta=220$ km/s."],
    [r"Compare the two periods.", r"Ratio $P_{\rm orb}/P_z$.", r"Number of disk crossings per orbit $=2P_{\rm orb}/P_z$."],
]
H['6.5'] = [
    [r"§2.7 treated absorption classically. What did it neglect compared with §6.6?",
     r"Stimulated emission: the factor $1-e^{-h\nu_0/\kappa_BT}$ in (6.65), and the lower-level population.",
     r"Optical lines: $h\nu_0/\kappa_BT\gg1$."],
    [r"Write both absorption coefficients and set them equal.",
     r"Classical: $\frac{e^2}{4\epsilon_0m_ec}nf\phi(\nu)$; Einstein: $\frac{h\nu_0}{c}n_lB_{lu}\phi(\nu)\times[\dots]$.",
     r"With $[\dots]=1$, $n_l=n$, compare coefficients."],
    [r"Interpret, and say where the classical picture fails.", r"$f$ is a dimensionless measure of transition strength.", r"21 cm: $h\nu_0\ll\kappa_BT$, the bracket matters."],
]
H['6.6'] = [
    [r"In steady state, rate into each upper level = rate out. Levels 2 and 3 only connect to 1.",
     r"Out of 2: spontaneous $A_{21}$ plus collisional de-excitation $\gamma_{21}n_e$; in: collisional excitation $n_1\gamma_{12}n_e$.",
     r"Same for level 3 with indices $31$, $13$."],
    [r"Divide the two balance equations; $n_1$ and one $n_e$ drop out. Relate the up and down collision rates.",
     r"Detailed balance (thermal electrons): $\frac{\gamma_{1j}}{\gamma_{j1}}=\frac{g_j}{g_1}e^{-E_{1j}/\kappa_BT}$.",
     r"$\frac{\gamma_{13}}{\gamma_{12}}=\frac{g_3\gamma_{31}}{g_2\gamma_{21}}e^{-(E_{13}-E_{12})/\kappa_BT}$, then pull $\gamma_{j1}n_e$ out of each bracket."],
    [r"What happens when collisions dominate over spontaneous decay?", r"$A/(n_e\gamma)\to0$.", r"The bracket ratio $\to1$."],
    [r"Inversion needs the bracket ratio to beat the Boltzmann factor. Which level must empty faster?",
     r"Compare $A_{21}/n_e\gamma_{21}$ with $A_{31}/n_e\gamma_{31}$; level 2 lies lower ($E_{23}>0$).",
     r"Need $A_{21}/\gamma_{21}\gg A_{31}/\gamma_{31}$ at moderate $n_e$: the maser principle."],
]
H['6.7'] = [
    [r"Classical rotor energy in terms of angular momentum; then quantise $L^2$.", r"$E=L^2/2I$.", r"Eigenvalues of $\hat L^2$: $\hbar^2J(J+1)$."],
    [r"Energy of the photon emitted in $J\to J-1$.", r"$J(J+1)-(J-1)J=2J$.", r"$h\nu=\frac{\hbar^2}{I}J$: equal spacing."],
    [r"From the line spacing to $I$, then to the bond length.",
     r"$I=\frac{\hbar}{2\pi\nu_1}$ with $\nu_1=115$ GHz; $I=m_{\rm red}r^2$.", r"$m_{\rm red}=\frac{m_Cm_O}{m_C+m_O}$."],
]

# ---------------- Chapter 7 ----------------
H['7.1'] = [
    [r"$f$ depends on $(\mathbf x,\mathbf v)$ only through $K$. Apply the chain rule to every derivative in the CBE.",
     r"$\nabla f=f'(K)\nabla K$, $\partial_{\mathbf v}f=f'(K)\partial_{\mathbf v}K$; $K$ has no explicit $t$.",
     r"Factor out $f'(K)$."],
    [r"The remaining bracket is a total derivative. Of what, along what?",
     r"Along an orbit $\frac{dK}{dt}=\dot{\mathbf x}\cdot\nabla K+\dot{\mathbf v}\cdot\partial_{\mathbf v}K$.", r"Use $\dot{\mathbf x}=\mathbf v$, $\dot{\mathbf v}=-\nabla\Phi$."],
    [r"Give examples of integrals of motion and the systems they describe.", r"Spherical potential: $E$ and $\mathbf L$; axisymmetric: $E$, $L_z$.", r"$f(E)$ ⇒ isotropic velocity distribution."],
]
H['7.2'] = [
    [r"Write $\dot{\mathbf x}$ and $\dot{\mathbf v}$ in cylindrical components; the unit vectors rotate.",
     r"Velocities $(\Pi,\Theta,Z)$; acceleration components contain centrifugal $\Theta^2/r$ and Coriolis $-\Pi\Theta/r$ terms.",
     r"$\dot\Pi=\frac{\Theta^2}{r}-\partial_r\Phi$, $\dot\Theta=-\frac{\Pi\Theta}{r}-\frac1r\partial_\theta\Phi$, $\dot Z=-\partial_z\Phi$."],
    [r"Spatial and time derivatives commute with the velocity integral.", r"$\int\Pi\,\partial_rf\,d^3v=\partial_r\int\Pi f\,d^3v$.", r"$\int\Pi f\,d^3v=n\langle\Pi\rangle$."],
    [r"Acceleration terms: integrate by parts in velocity. When does a term survive?",
     r"$\int a\,\partial_\Pi f\,d^3v=-\int f\,\partial_\Pi a\,d^3v$; it vanishes unless the coefficient depends on the variable being differentiated.",
     r"$\partial_\Theta(\Pi\Theta/r)=\Pi/r$ — the only survivor."],
    [r"Compare with the continuity equation's divergence in cylindrical coordinates.", r"$(\nabla\cdot\mathbf A)_r$ part $=\frac1r\partial_r(rA_r)$.", r"Expand the product rule."],
]
H['7.3'] = [
    [r"Integrate the whole equation over velocity. What happens to the force term?",
     r"$F_i$ does not depend on $\mathbf v$ (gravity); $\int\partial_{v_i}f\,d^3v$ is a boundary term.", r"$f\to0$ at $|\mathbf v|\to\infty$."],
    [r"Multiply by $mv_j$ first, then integrate. Integrate the force term by parts.",
     r"$\int v_j\partial_{v_i}f\,d^3v=-\delta_{ij}\int f\,d^3v$.", r"$\int mv_j\frac{F_i}{m}\partial_{v_i}f\,d^3v=-F_jn$."],
    [r"Split $\langle v_iv_j\rangle$ into mean flow and dispersion, then use (2) to remove the time derivative of $nm$.",
     r"$\langle v_iv_j\rangle=\langle v_i\rangle\langle v_j\rangle+P_{ij}/(nm)$; product rule on $\partial_t(nm\langle v_j\rangle)$ and $\partial_i(nm\langle v_i\rangle\langle v_j\rangle)$.",
     r"Collect the terms multiplying $\langle v_j\rangle$: they form (2)."],
    [r"Which fluid equations are these? What is missing compared with a gas?",
     r"Compare (5) with the Euler equation; $P_{ij}$ plays the role of pressure.", r"No collisions ⇒ no equation of state to close the hierarchy."],
]
H['7.4'] = [
    [r"Density = $\int f\,d^3v$ over bound velocities only. What is the escape speed at potential $\Phi$?",
     r"$E<0\iff v<v_e=\sqrt{-2\Phi}$; split into $\int e^{-\beta E}$ and $\int1$; substitute $s=\sqrt{\beta/2}\,v$.",
     r"$\int_0^{\sqrt W}s^2e^{-s^2}ds=\frac{\sqrt\pi}{4}\mathrm{erf}\sqrt W-\frac12\sqrt We^{-W}$ (by parts)."],
    [r"Poisson's equation with $\rho$ now a known function of $\Phi$.",
     r"$\nabla^2\Phi=4\pi G\rho$, spherical; rewrite for $W=-\beta\Phi$. Boundary conditions at the centre.",
     r"Choose a length unit (core radius) that makes the equation dimensionless."],
    [r"Integrate numerically outward from the centre for each $W_0$. Where do you stop?",
     r"RK4 with small-$r$ series start; stop at $W=0$ (then $\rho=0$).", r"Record $r_t/r_0$ for $W_0=3,6,9,12$."],
    [r"Why is the radius finite here but not for the isothermal sphere?",
     r"What does subtracting the constant (the $-1$) do to $f$ near $E=0$?", r"Compare with $\rho\propto r^{-2}$ of (7.16)."],
]

# ---------------- Chapter 8 ----------------
H['8.1'] = [
    [r"Steady: drop $\partial_t$. Rewrite the advective term with a vector identity.",
     r"$(\mathbf v\cdot\nabla)\mathbf v=\nabla(\frac12v^2)-\mathbf v\times(\nabla\times\mathbf v)$.", r"Euler: $(\mathbf v\cdot\nabla)\mathbf v=-\nabla p/\rho-\nabla\Phi$."],
    [r"Which term disappears when you take the component along $\mathbf v$?",
     r"Dot with $\mathbf v$; for $p=p(\rho)$ define $\int dp/\rho$ so that its gradient is $\nabla p/\rho$.", r"$\mathbf v\cdot(\mathbf v\times\boldsymbol\omega)=0$."],
    [r"$\mathbf v\cdot\nabla Q=0$ means what for $Q$?", r"Directional derivative along the flow vanishes.", r"$Q$ constant on each streamline; trade-off between $v^2$ and $p$."],
]
H['8.2'] = [
    [r"Perfect conductor: which equation governs $\mathbf B$?", r"Induction: $\partial_t\mathbf B=\nabla\times(\mathbf v\times\mathbf B)$. Start with the cross product.", r"$\hat e_x\times\hat e_y=\hat e_z$."],
    [r"Curl of a field pointing along $z$ that depends only on $y$.", r"$\nabla\times(F\hat e_z)=\partial_yF\,\hat e_x-\partial_xF\,\hat e_y$.", r"$\partial_y(v_0B_0e^{-y^2})$."],
    [r"Does the cross product change as $B_x$ grows?", r"$\mathbf v\times\mathbf B$ only involves $B_y$, which is constant.", r"$\partial_tB_x$ is time independent ⇒ integrate trivially."],
    [r"Field-line equation: $dx/dy=B_x/B_y$.", r"Note $\frac{d}{dy}e^{-y^2}=-2ye^{-y^2}$.", r"Compare with the displacement of a fluid element, $v_xt$."],
]
H['8.3'] = [
    [r"Symmetry gives a purely azimuthal field. Which law?", r"Ampère's law around a circle of radius $r<a$.", r"$\oint\mathbf B\cdot d\mathbf l=\mu_0I_{\rm enc}$."],
    [r"Static equilibrium: $\nabla P=\mathbf j\times\mathbf B$. Split the Lorentz force into pressure and tension.",
     r"$(\nabla\times\mathbf B)\times\mathbf B=(\mathbf B\cdot\nabla)\mathbf B-\nabla\frac{B^2}{2}$.",
     r"$(\mathbf B\cdot\nabla)\mathbf B$ for circular lines: centripetal, $-\frac{B_\theta^2}{r}\hat e_r$."],
    [r"Insert $B_\theta\propto r$ and integrate.", r"Compute both magnetic terms; both are $\propto r$.", r"Boundary condition: $P(a)=0$."],
    [r"Which way do the magnetic forces push, and is this equilibrium stable?", r"Sign of the magnetic force on the column.", r"Pinch effect; think of the sausage and kink modes."],
]
H['8.4'] = [
    [r"Linearise both the induction equation and the momentum equation for transverse perturbations.",
     r"$\partial_t\mathbf b=\nabla\times(\mathbf v\times B_0\hat e_z)$; keep only first-order terms in the Lorentz force.",
     r"$\nabla\times(v_x\hat e_x\times B_0\hat e_z)$ with $\hat e_x\times\hat e_z=-\hat e_y$."],
    [r"Eliminate $b_x$: two first-order equations ⇒ one second-order equation.", r"Differentiate the momentum equation in $t$ and substitute $\partial_tb_x$.", r"Compare with $\partial_t^2u=v^2\partial_z^2u$."],
    [r"Mechanical analogy: what plays the role of tension and of mass density?", r"String wave speed $\sqrt{T/\mu}$.", r"Tension $B^2/\mu_0$; insert ISM numbers."],
]
H['8.5'] = [
    [r"Pressure balance across the tube boundary, and equal temperature inside and out.",
     r"$P_e=P_i+\frac{B^2}{2\mu_0}$; isothermal ⇒ $\rho\propto P$.", r"$\Delta\rho/\rho=\Delta P/P$."],
    [r"Buoyancy per unit length = weight deficit of the displaced gas.", r"$\Delta\rho\,g\times$ cross-section; then use $\Lambda=P/(\rho g)$.", r"$\frac{g}{P}=\frac{1}{\rho\Lambda}$."],
    [r"Terminal speed: net force zero.", r"Set buoyancy equal to $\frac12C_D\rho v^2a$ and solve for $v$.", r"Recognise $B^2/(\mu_0\rho)=v_A^2$."],
    [r"Where in astrophysics does this matter?", r"Flux tubes made deep in the Sun.", r"Emergence at the surface."],
]
H['8.6'] = [
    [r"Elastic reflection is simple in the reflector's rest frame. Use Lorentz transformations twice.",
     r"For $E\approx pc$: $E'=\gamma(E+\beta pc)$ going in, reflect, $E''=\gamma(E'+\beta p'c)$ coming back.", r"$\gamma^2(1+\beta)^2=\frac{1+\beta}{1-\beta}$."],
    [r"Reflector moving away: same calculation with $\beta\to-\beta$.", r"Flip the sign of $U$.", r"$\gamma^2(1-\beta)^2$."],
    [r"Which collisions happen more often?", r"Collision rate $\propto$ relative speed.", r"Relative speeds $c\pm U$, normalised by their sum $2c$."],
    [r"Weighted average of the energy changes.", r"$E_\pm-E$ weighted with $\frac{1\pm\beta}{2}$.", r"Combine over the common denominator $1-\beta^2$; keep the lowest order in $\beta$."],
]
H['8.7'] = [
    [r"Now both species move. Write Newton, continuity and Gauss's law for the perturbations.",
     r"Two-fluid, cold, linearised; charge density $e(Zn_i'-n_e')$.", r"Ions feel $+ZeE$, electrons $-eE$."],
    [r"Take $\partial_t^2$ of Gauss's law and replace $\ddot n'$ via continuity and Newton.",
     r"$\ddot n'=-n\nabla\cdot\dot{\mathbf v}$, and $\dot{\mathbf v}\propto\mathbf E$.", r"Each species contributes $n_sq_s^2/(\epsilon_0m_s)$."],
    [r"Use quasi-neutrality of the background.", r"$n_e=Zn_i$.", r"$\frac{n_iZ^2}{n_e}=Z$."],
]
H['8.8'] = [
    [r"Group velocity is $d\omega/dk$. Differentiate the dispersion relation.", r"Implicit differentiation of $\omega^2=\omega_p^2+k^2c^2$.", r"$kc=\sqrt{\omega^2-\omega_p^2}$."],
    [r"Expand $1/v_{gr}$ for $\omega_p\ll\omega$, then integrate along the path.",
     r"$(1-x)^{-1/2}\approx1+x/2$ with $x=\omega_p^2/\omega^2$; $\omega_p^2=\frac{n_ee^2}{\epsilon_0m_e}$.", r"$n_e$ varies along the path; keep it inside the integral."],
    [r"Differentiate the arrival time with respect to $\omega$.", r"Only the $\omega^{-2}$ term depends on $\omega$.", r"$\frac{d}{d\omega}\omega^{-2}=-2\omega^{-3}$."],
]

# ---------------- Chapter 9 ----------------
H['9.1'] = [
    [r"The awkward piece is $r^{1/4}$ in the exponent. Make it the new variable.",
     r"$u=(r/r_e)^{1/4}$; express $r\,dr$ through $u$ and pull out the constant $e^{b}$.", r"$r\,dr=r_eu^4\cdot4r_eu^3du$."],
    [r"$\int_0^\infty u^ne^{-bu}du$ is a standard integral.", r"Gamma function: $\int_0^\infty u^ne^{-bu}du=n!/b^{n+1}$.", r"$n=7$, $b=7.67$; compute $e^{b}\,7!\,/\,b^8$."],
    [r"Light inside $r_e$ means $u$ from 0 to 1: an incomplete gamma function.",
     r"$\gamma(8,b)/\Gamma(8)$ = probability that a Poisson variable with mean $b$ is $\ge8$.",
     r"$1-e^{-b}\sum_{k=0}^{7}b^k/k!$."],
]
H['9.2'] = [
    [r"A power law is a straight line in a log–log plot. What are the axes of Fig. 9.5?",
     r"Convert magnitudes to luminosity: $\log_{10}L=-0.4M+$ const.", r"Plot $\log\sigma$ against $\log L$."],
    [r"Slope = $\Delta\log\sigma/\Delta\log L$. Read two well-separated points on the band.",
     r"Choose points 5 magnitudes apart (factor 100 in $L$).", r"$\alpha=\log(\sigma_2/\sigma_1)/\log100$."],
    [r"Can you derive the exponent from the virial theorem?", r"$\sigma^2\sim GM/R$; assume $M/L$ = const and $L/R^2$ = const.", r"Eliminate $M$ and $R$ in favour of $L$."],
]
H['9.3'] = [
    [r"Apparent transverse velocity $\beta_{\rm app}=\frac{\beta\sin\theta}{1-\beta\cos\theta}$. Find its maximum in $\theta$.",
     r"Quotient rule; set the numerator of the derivative to zero.", r"$\cos\theta(1-\beta\cos\theta)-\beta\sin^2\theta=0$."],
    [r"Insert $\cos\theta=\beta$ back into $\beta_{\rm app}$.", r"$\sin\theta=\sqrt{1-\beta^2}=1/\gamma$.", r"$\beta_{\rm app}=\beta\gamma$ with $\beta=0.98$."],
    [r"Why is this not a violation of relativity?", r"Compare the emission times of two blobs of light with their arrival times.", r"Arrival interval $=\Delta t(1-\beta\cos\theta)$."],
]
H['9.4'] = [
    [r"Synchrotron radiation peaks near $\gamma^2$ times the gyrofrequency.", r"$\nu\sim\gamma^2\nu_g$ with $\nu_g=eB/(2\pi m_e)$.", r"$\nu_g$ for $B=10^{-10}$ T; then $\gamma=\sqrt{\nu/\nu_g}$."],
    [r"Cooling time = energy / power radiated.", r"(8.59): $P=\frac43\sigma_Tc\gamma^2U_B$ (for $\beta\approx1$), $U_B=B^2/2\mu_0$.", r"$t=\gamma m_ec^2/P$; convert to years."],
    [r"Travel time along the jet.", r"$t=L/v$ with $L=1$ Mpc $=3.09\times10^{22}$ m.", r"$v=0.1c$."],
    [r"Is synchrotron loss the only loss? Which radiation field fills all of space?",
     r"Inverse Compton loss has the same form with $U_B\to U_{\rm rad}$.", r"$U_{\rm CMB}=a_BT^4$ with $T=2.73$ K; add it to $U_B$."],
]
H['9.5'] = [
    [r"Typical cluster size and galaxy speed.", r"$R\sim1$ Mpc, velocity dispersion $\sim1000$ km/s.", r"$T_{\rm cross}=R/v$."],
    [r"Relaxation by two-body encounters needs about how many crossing times?", r"$T_{\rm rel}\sim\frac{N}{8\ln N}T_{\rm cross}$ or roughly $N T_{\rm cross}$ with $N\sim10^3$ galaxies.", r"Compare with the age of the Universe."],
    [r"Relaxed and virialized are different. What does the virial theorem actually require?",
     r"A steady state in the time average — reachable by violent relaxation in a few crossing times.", r"Count crossing times in $10^{10}$ yr."],
]

# ---------------- Chapter 10 ----------------
H['10.1'] = [
    [r"List the observables in a virial mass and the density of clusters, and which of them need a distance.",
     r"Redshift-based velocities: no $h$. Distances $d=cz/H_0\propto h^{-1}$; angular size $\to$ physical size via $d$.",
     r"$M_{\rm vir}\sim\sigma^2R/G$."],
    [r"Combine into a mass density.", r"Number density of clusters in a survey volume $\propto d^{-3}$.", r"$\rho\propto h^{3}\cdot h^{-1}$."],
    [r"Critical density's $h$ dependence.", r"$\rho_c=3H_0^2/(8\pi G)$.", r"Ratio of two $h^2$ scalings."],
]
H['10.2'] = [
    [r"Flat matter-only universe: how does $a$ grow with $t$?", r"$a\propto t^{2/3}$ and $1+z=1/a$.", r"$t/t_0=a^{3/2}$."],
    [r"Open universe: no simple power law. Set up the integral for $t(a)$.",
     r"$\dot a=H_0\sqrt{\Omega_{M,0}/a+1-\Omega_{M,0}}$; $t(a)=\int_0^a da'/\dot a'$, divide by $t_0=t(1)$.",
     r"Evaluate at $a=1/2$ and $a=1/5$ (numerically or with the parametric cycloid solution)."],
    [r"Same for $\Omega_{M,0}=1.5$.", r"Now $1-\Omega_{M,0}<0$: the integrand still works for $a<1$.", r"Percentage difference from the EdS value."],
    [r"Why does the difference grow with $z$?", r"Early on, the matter term $\Omega/a$ dominates over curvature.", r"Compare ratios of $t/t_0$, not absolute ages."],
]
H['10.3'] = [
    [r"Friedmann equation with matter and curvature only. Express $kc^2$ through today's values.",
     r"$H^2=H_0^2[\Omega_{M,0}a^{-3}+(1-\Omega_{M,0})a^{-2}]$.", r"$t_0=\int_0^1\frac{da}{aH}$."],
    [r"Evaluate $H_0t_0$ numerically for a range of $\Omega_{M,0}$. Check the special cases analytically.",
     r"Simpson or substitution $a=s^2$ to tame the $a\to0$ end.", r"$\Omega=1$: $\int_0^1\sqrt a\,da$."],
    [r"Convert to years.", r"$1/H_0=977.8/h$ Gyr.", r"Compare with globular cluster ages (12–13 Gyr)."],
]
H['10.4'] = [
    [r"Radiation density scales as $a^{-4}$. Write the Friedmann equation and multiply by $a^2$.",
     r"$\dot a^2=\frac{C}{a^2}-kc^2$; the substitution $u=a^2$ linearises the square root's argument.", r"$\dot u=2a\dot a$."],
    [r"$k=0$: separate variables.", r"$\dot u=2\sqrt C$.", r"$u(0)=0$."],
    [r"$k=\pm1$: separate $du/\sqrt{C-kc^2u}=2\,dt$.", r"$\frac{d}{du}\sqrt{C-kc^2u}=-\frac{kc^2}{2\sqrt{C-kc^2u}}$.", r"Solve for $u$, then $a=\sqrt u$."],
    [r"Compare the three curves at early and late times.", r"Small $t$: expand each solution.", r"Separation when $kc^2a^2\sim C$."],
]
H['10.5'] = [
    [r"Constant density in an expanding volume: how fast must particles be added?", r"Comoving volume $\propto a^3$; $\frac{d}{dt}\ln a^3=3H$.", r"$\dot N/V=3Hn$."],
    [r"Get the number density of hydrogen atoms from the matter density.",
     r"$\rho=\Omega_{M,0}\rho_c$, $\rho_c=3H_0^2/8\pi G$, $n=\rho/m_H$.", r"Multiply $3H_0n$ by $10^9$ m$^3$ and $3.15\times10^7$ s."],
    [r"Could this ever be measured, and what killed the theory?", r"Compare with laboratory sensitivity.", r"Think of the CMB."],
]

# ---------------- Chapter 11 ----------------
H['11.1'] = [
    [r"Expand the Bose factor as a geometric series and integrate term by term.",
     r"$\frac1{e^x-1}=\sum_{k\ge1}e^{-kx}$; each term is a Gamma integral.", r"$\int_0^\infty x^ne^{-kx}dx=n!/k^{n+1}$."],
    [r"Substitute $x=E/\kappa_BT$ (with $E=pc$) in (11.7) and (11.8).",
     r"$p^2dp=\big(\frac{\kappa_BT}{c}\big)^3x^2dx$; insert $I_2^-$ and $I_3^-$.", r"Recognise $a_B=\frac{\pi^2\kappa_B^4}{15\hbar^3c^3}$."],
    [r"Put the two fractions over a common denominator.", r"$(e^x+1)-(e^x-1)=2$, $(e^x-1)(e^x+1)=e^{2x}-1$.", r"Then substitute $y=2x$."],
    [r"Solve the relation for $I_n^+$.", r"$I_n^+=I_n^--2^{-n}I_n^-$.", r"$n=2$ for the number density, $n=3$ for the energy density."],
]
H['11.2'] = [
    [r"In equilibrium the neutron-to-proton ratio is a Boltzmann factor. With which energy difference?",
     r"$n_n/n_p=e^{-Q/\kappa_BT}$, $Q=(m_n-m_p)c^2=1.29$ MeV.", r"Evaluate at $\kappa_BT=0.4$ MeV."],
    [r"Nearly all neutrons end up in $^4$He. What mass fraction follows?",
     r"Each He nucleus takes 2 n and 2 p; mass fraction $Y=\frac{2n_n}{n_n+n_p}$.", r"$Y=\frac{2(n_n/n_p)}{1+n_n/n_p}$."],
    [r"What sets the freeze-out temperature, and what does the sensitivity tell us?",
     r"Freeze-out when the weak rate $\Gamma\propto T^5$ drops below $H\propto T^2\sqrt{g_*}$.", r"Faster expansion (more neutrino species) ⇒ earlier freeze-out ⇒ more He."],
]
H['11.3'] = [
    [r"Compare the $e^-$ and $e^+$ distributions when $\mu=0$.", r"Fermi–Dirac $1/(e^{(E-\mu)/\kappa_BT}+1)$; reaction $e^-+e^+\leftrightarrow2\gamma$ conserves chemical potential.", r"$\mu_-+\mu_+=2\mu_\gamma=0$."],
    [r"What physical condition fixes the size of the excess?", r"The Universe is electrically neutral.", r"Excess electrons = protons $=\eta n_\gamma$."],
    [r"Write $n_--n_+$ for small $\mu/\kappa_BT$.",
     r"Expand $f(E-\mu)-f(E+\mu)\approx-2\mu\,\partial f/\partial E$; integrate by parts, or use the exact result $n_--n_+=\frac{g}{6\pi^2}\big(\frac{\kappa_BT}{\hbar c}\big)^3\big[\pi^2\frac{\mu}{\kappa_BT}+(\frac{\mu}{\kappa_BT})^3\big]$.",
     r"Keep the linear term and set it equal to $\eta\frac{2\zeta(3)}{\pi^2}(\kappa_BT/\hbar c)^3$."],
]
H['11.4'] = [
    [r"Scale today's CMB temperature and baryon density back to $z=1100$.", r"$T\propto(1+z)$, $n\propto(1+z)^3$.", r"$n_0\approx0.25$ m$^{-3}$ baryons; $P=n\kappa_BT$."],
    [r"Saha equation for hydrogen with the ionization fraction $x$.",
     r"$\frac{x^2}{1-x}=\frac{1}{n}\big(\frac{2\pi m_e\kappa_BT}{h^2}\big)^{3/2}e^{-\chi/\kappa_BT}$, $\chi=13.6$ eV; at fixed pressure $n=P/\kappa_BT$.",
     r"Solve the quadratic for $x$ at each $T$."],
    [r"Where does $x$ cross $1/2$, and why is that far below $\chi/\kappa_B$?",
     r"Interpolate your table; compare $\kappa_BT$ with $\chi$.", r"Large photon-to-baryon ratio: the prefactor is huge."],
]
H['11.5'] = [
    [r"Two observables depend on $n_e$ differently. Remove $n_e$ first.", r"Solve the SZ relation for $n_e$.", r"Insert into $\epsilon_\nu\propto n_e^2$."],
    [r"Substitute $\epsilon_\nu$ into the flux formula.", r"$\frac{\frac43\pi R_c^3}{4\pi D^2}=\frac{R_c^3}{3D^2}$.", r"$R_c$ powers: $R_c^3/R_c^2$."],
    [r"Physical radius from the angular diameter.", r"$R_c=\theta D/2$ (small angle; ignore cosmological corrections).", r"Solve for $D$."],
    [r"Why can two measurements give an absolute distance?", r"Different powers of $n_e$ ⇒ size of the cloud.", r"No standard candle or ruler is assumed."],
]
H['11.6'] = [
    [r"Mass inside the shell is unchanged; expand Newton's law to first order in $l$.",
     r"$\frac{1}{(a+l)^2}\approx\frac1{a^2}\big(1-\frac{2l}{a}\big)$; the zeroth order is the background equation.", r"$M=\frac43\pi a^3\rho$."],
    [r"Why $\delta=-3l/a$? Then substitute and use the background acceleration.",
     r"Mass conserved: $\rho\propto r^{-3}$ ⇒ $\delta\rho/\rho=-3\,\delta r/r$. Differentiate $l=-a\delta/3$ twice.", r"$\ddot a/a=-\frac{4\pi G}{3}\rho$."],
    [r"Einstein–de Sitter background.", r"$a\propto t^{2/3}$ and $H^2=\frac{8\pi G}{3}\rho$.", r"$\dot a/a=\frac{2}{3t}$ ⇒ $4\pi G\rho=\frac32H^2$."],
    [r"Equidimensional ODE: try a power law.", r"$\delta=t^s$ gives a quadratic for $s$.", r"$s^2+\frac13s-\frac23=0$; relate $t^{2/3}$ to $a$."],
]

# ---------------- Chapter 12 ----------------
H['12.1'] = [
    [r"Christoffel symbols from the metric; then the one independent Riemann component in 2D.",
     r"$\Gamma^i_{kl}=\frac12g^{im}(\partial_kg_{ml}+\partial_lg_{mk}-\partial_mg_{kl})$; only $g_{\theta\theta}=r^2$ depends on a coordinate.",
     r"Compute $R^r{}_{\theta r\theta}$ with the book's (12.37)."],
    [r"Same steps for the sphere; only $g_{\phi\phi}$ depends on $\theta$.", r"$\partial_\theta(a^2\sin^2\theta)=2a^2\sin\theta\cos\theta$.", r"$R=g^{ik}R_{ik}$ with $g^{\theta\theta}=1/a^2$."],
    [r"Pseudosphere: compare term by term with the sphere.", r"$\sinh'=\cosh$, $\cosh'=+\sinh$ — the sign in the second derivative changes.", r"Track where $\frac{d^2}{d\chi^2}\sinh=+\sinh$ enters $R_{\chi\chi}$."],
    [r"In 2D, $R$ and the Gaussian curvature are related simply.", r"$K=R/2$.", r"Compare with the three spatial geometries of cosmology."],
]
H['12.2'] = [
    [r"Apply the covariant derivative twice. The first result $A^i{}_{;l}$ is a mixed tensor with two indices.",
     r"A covariant index gets $-\Gamma$, a contravariant one $+\Gamma$.", r"$(A^i{}_{;l})_{;k}=\partial_kA^i{}_{;l}+\Gamma^i_{nk}A^n{}_{;l}-\Gamma^n_{lk}A^i{}_{;n}$."],
    [r"Swap $k\leftrightarrow l$ and subtract. Which terms are symmetric?",
     r"$\partial_k\partial_l$ symmetric; $\Gamma^n_{lk}$ symmetric (torsion-free). Cross terms $\Gamma^i_{ml}\partial_kA^m$ and $\Gamma^i_{nk}\partial_lA^n$ cancel pairwise.",
     r"Only terms proportional to $A^m$ without derivatives remain."],
    [r"Compare the bracket with the book's definition of the Riemann tensor (12.37).", r"Match index positions carefully.", r"Overall sign difference: $-R^i{}_{mlk}$."],
]
H['12.3'] = [
    [r"Lower the index with $g_{in}$ and move it inside the derivative.",
     r"Product rule: $g_{in}\partial_k\Gamma^n_{lm}=\partial_k(g_{in}\Gamma^n_{lm})-\Gamma^n_{lm}\partial_kg_{in}$, and $g_{in}\Gamma^n_{lm}=\Gamma_{i,lm}$.",
     r"$\partial_kg_{in}=\Gamma_{i,nk}+\Gamma_{n,ik}$."],
    [r"Read the symmetries off the explicit formula.", r"Simplest in a locally geodesic frame ($\Gamma=0$): only the second-derivative part survives.", r"Swap pairs of indices and check signs term by term."],
    [r"Use symmetries to bring the contracted indices to the positions of the Ricci definition.",
     r"Pair symmetry $R_{iklm}=R_{lmik}$ plus antisymmetry in each pair.", r"Compare with (12.41) $R_{kl}=R^i{}_{kil}$."],
]
H['12.4'] = [
    [r"Write the geodesic equation for both curves and subtract, keeping terms linear in $\delta x$.",
     r"Taylor-expand $\Gamma^i_{kl}(x+\delta x)$; $\Gamma$ is symmetric so the two cross terms combine.", r"$\Gamma(x+\delta x)\approx\Gamma+\partial_m\Gamma\,\delta x^m$."],
    [r"Replace ordinary $d/ds$ by the covariant derivative along the curve.",
     r"$\frac{D\delta x^i}{Ds}=\frac{d\delta x^i}{ds}+\Gamma^i_{kl}\frac{dx^k}{ds}\delta x^l$; apply $D/Ds$ again.",
     r"Use $\ddot x^m=-\Gamma^m_{pq}\dot x^p\dot x^q$ wherever $\ddot x$ appears."],
    [r"Collect all terms multiplying $\dot x^k\dot x^m\delta x^l$.", r"Rename dummy indices so that they line up.", r"Compare with (12.37); interpret as a tidal acceleration."],
]
H['12.5'] = [
    [r"Geodesic equations on the sphere: use the Christoffel symbols of Ex. 12.1.",
     r"$\ddot x^i+\Gamma^i_{kl}\dot x^k\dot x^l=0$ for $i=\theta$.", r"$\Gamma^\theta_{\phi\phi}=-\sin\theta\cos\theta$."],
    [r"Insert a circle of constant latitude, moving at constant speed.", r"$\dot\theta=\ddot\theta=0$, $\dot\phi\neq0$.", r"When is $\sin\theta_0\cos\theta_0=0$?"],
    [r"Check the $\phi$ equation too, then interpret.", r"$\Gamma^\phi_{\theta\phi}=\cot\theta$ multiplies $\dot\theta$.", r"Which way must a plane flying due east at 60° N keep turning?"],
]
H['12.6'] = [
    [r"Invert the transformation to write $x,y$ in terms of $x',y',t$, then take differentials.",
     r"Rotation by $-\Omega t$: $x=x'\cos\Omega t-y'\sin\Omega t$, $y=x'\sin\Omega t+y'\cos\Omega t$. The time dependence gives $dt$ terms.",
     r"$dx^2+dy^2$: cross terms in $\cos\sin$ cancel."],
    [r"Read off the metric components from $ds^2$.", r"A term $2g_{tx}\,dt\,dx'$ appears twice in $g_{ik}dx^idx^k$.", r"$g_{tx}$ is half the coefficient of $dt\,dx'$."],
    [r"Invert the $4\times4$ matrix (the $z$ block is trivial).",
     r"Guess $g^{tt}$ first from the $tt$ row; block inversion or cofactors.", r"Verify one row of $g^{ik}g_{km}=\delta^i_m$ explicitly."],
    [r"Where does $g_{tt}$ change sign, and what do the off-diagonal terms do?", r"$g_{tt}=0$ ⇔ co-rotating speed $=c$.", r"Is the Riemann tensor changed by a coordinate transformation?"],
]
H['12.7'] = [
    [r"Weak field: linearise the Ricci tensor; only time-independent $h_{00}$ is non-zero.",
     r"$R_{ik}\approx\frac12(\partial_l\partial_ih^l_k+\partial_l\partial_kh^l_i-\partial_i\partial_kh-\Box h_{ik})$, static ⇒ drop time derivatives.",
     r"$h_{00}=-2\Phi/c^2$, $h=-h_{00}$ with signature $-+++$."],
    [r"$G_{xx}=R_{xx}-\frac12g_{xx}R$.", r"$g_{xx}=1$; use $R$ from the previous step.", r"$\nabla^2-\partial_x^2$."],
    [r"Right side of Einstein's equation for slow matter.", r"$T_{xx}\sim P\ll\rho c^2$.", r"Compare with $G_{xx}$ inside a mass distribution."],
    [r"Which part of the metric did we drop, and why does particle motion not care?",
     r"Slow particles feel only $g_{00}$ ($\dot x^i\ll c$); light and the field equations need $g_{ij}$ at the same order.", r"Try $g_{ij}=(1-2\Phi/c^2)\delta_{ij}$."],
]

# ---------------- Chapter 13 ----------------
H['13.1'] = [
    [r"Area element on the sphere $r=R$, $t$ = const: which metric components enter?", r"$dA=\sqrt{g_{\theta\theta}g_{\phi\phi}}\,d\theta d\phi$.", r"$g_{rr}$ does not enter."],
    [r"Proper radial distance and volume with $g_{rr}=(1-Ar^2)^{-1}$.",
     r"$\ell=\int\sqrt{g_{rr}}dr$, $V=\int\sqrt{g_{rr}g_{\theta\theta}g_{\phi\phi}}\,dr\,d\theta\,d\phi$; 4-volume uses $\sqrt{-g}$.",
     r"Substitute $\sqrt Ar=\sin u$."],
    [r"Same with $g_{rr}=1-Ar^2$.", r"$\int\sqrt{1-Ar^2}dr$: the same substitution, now $\cos^2u$.", r"$\cos^2u=\frac12(1+\cos2u)$."],
    [r"Sanity check: what must every answer reduce to?", r"Expand for small $A$.", r"$\arcsin y\approx y+y^3/6$."],
]
H['13.2'] = [
    [r"Use the general static spherical metric $-e^{2\alpha}c^2dt^2+e^{2\beta}dr^2+r^2d\Omega^2$ and compute $\Gamma$.",
     r"Only $\alpha(r)$, $\beta(r)$ and the $r^2$, $r^2\sin^2\theta$ factors have derivatives.", r"E.g. $\Gamma^t_{tr}=\frac12g^{tt}\partial_rg_{tt}$."],
    [r"Build $R_{tt}$, $R_{rr}$, $R_{\theta\theta}$ from the Christoffel symbols.",
     r"$R_{ik}=\partial_l\Gamma^l_{ik}-\partial_k\Gamma^l_{il}+\Gamma^l_{lm}\Gamma^m_{ik}-\Gamma^l_{km}\Gamma^m_{il}$.", r"Spherical symmetry: $R_{\phi\phi}=\sin^2\theta R_{\theta\theta}$."],
    [r"Find a combination of $R_{tt}$ and $R_{rr}$ that removes $\alpha''$.",
     r"Add them with the weight $e^{2(\beta-\alpha)}/c^2$; then use $R_{\theta\theta}=0$.", r"$\alpha'+\beta'=0$ and $\alpha,\beta\to0$ at infinity; match the Newtonian limit for the constant."],
]
H['13.3'] = [
    [r"Differentiate the trial orbit and insert both sides into (13.28) without the $1/r^3$ term.",
     r"Newtonian $V_{\rm eff}(u)=-Mu+\frac12l^2u^2$ ($G=c=1$).", r"Write everything in terms of $\cos\phi$ and $\sin^2\phi=1-\cos^2\phi$."],
    [r"The equation holds for all $\phi$: compare coefficients of $1$, $\cos\phi$, $\cos^2\phi$.",
     r"The $\cos^2\phi$ terms match automatically. Use the $\cos\phi$ terms for $p$, the constants for $\epsilon$.", r"$\epsilon\neq0$ can be divided out."],
    [r"Bound orbit: closest and farthest points, and the semimajor axis.", r"$u_{\max,\min}=(1\pm\epsilon)/p$; $2a=r_{\min}+r_{\max}$.", r"Express $e^2-1$ via $\epsilon^2-1$ and $p=l^2/M$."],
    [r"Interpret $e$ and the combination $(e^2-1)/2$.", r"$e=E/(mc^2)$ is close to 1 for slow orbits.", r"$e^2-1\approx2(e-1)$."],
]
H['13.4'] = [
    [r"Precession per orbit from the relativistic correction.", r"$\Delta\phi=\frac{6\pi GM_\odot}{c^2a(1-\epsilon^2)}$.", r"$GM_\odot=1.33\times10^{20}$ m$^3$s$^{-2}$, $a$ in metres."],
    [r"Number of orbits per century, then radians to arcseconds.", r"$36525/88.0$ orbits.", r"1 rad $=206265''$."],
    [r"Deflection of a ray grazing the Sun.", r"$\delta=\frac{4GM}{c^2b}$ with $b=R_\odot$.", r"$R_\odot=6.96\times10^8$ m."],
]
H['13.5'] = [
    [r"The angle must be measured by a local static observer, in proper lengths.",
     r"Proper radial length $\sqrt{g_{rr}}dr$, tangential $r\,d\phi$.", r"$\tan\alpha=\frac{r\,d\phi}{dr/\sqrt{1-2M/r}}$."],
    [r"Use the photon orbit equation to replace $dr/d\phi$ by the impact parameter.",
     r"$\big(\frac{1}{r^2}\frac{dr}{d\phi}\big)^2=\frac1{b^2}-\frac1{r^2}\big(1-\frac{2M}r\big)$.", r"Then convert $\tan^2\alpha$ to $\sin^2\alpha$."],
    [r"Outgoing photon inside the photon sphere: when does it clear the potential peak?",
     r"Effective potential $\frac1{r^2}(1-\frac{2M}{r})$ has its maximum at $r=3M$.", r"Peak value $\frac1{27M^2}$; need $1/b^2$ above it."],
    [r"Take $r_i\to2M$.", r"The factor $1-2M/r_i$.", r"Cone half-angle $\to0$."],
]
H['13.6'] = [
    [r"Linearise Schwarzschild at large $r$. Which coordinates make the spatial part isotropic?",
     r"Isotropic radius: $ds^2\approx-(1-\frac{2GM}{c^2r})c^2dt^2+(1+\frac{2GM}{c^2r})(dx^2+dy^2+dz^2)$.", r"Read off $h_{tt}$, $h_{ij}$; check the harmonic gauge condition."],
    [r"What are the defining properties of TT gauge (13.84)?", r"Transverse to propagation, traceless, purely spatial, wave-like dependence.", r"Does a static field have a propagation direction?"],
    [r"Gauge transformations don't change the linearised Riemann tensor. Compare a gauge-invariant quantity.",
     r"Compute $R_{titj}$ for the static field from $\Phi=-GM/r$.", r"Is $\partial_i\partial_j\Phi$ transverse to any direction, or time-dependent?"],
]
H['13.7'] = [
    [r"In TT gauge, what are the Christoffel symbols for a particle at rest?", r"Geodesic equation with $\dot x^i=0$: only $\Gamma^i_{tt}$ matters.", r"$\Gamma^i_{tt}\propto\partial_th_{ti}-\frac12\partial_ih_{tt}$."],
    [r"Coordinates stay fixed, but proper distance uses the metric.", r"$L=\int\sqrt{g_{ij}dx^idx^j}$ to first order in $h$.", r"$\sqrt{1+h}\approx1+h/2$."],
    [r"After the wave train has passed, what is $h_{ij}$?", r"Linear wave: finite train ⇒ $h\to0$.", r"Also check $\dot L$."],
]

# ---------------- Chapter 14 ----------------
H['14.1'] = [
    [r"Diagonal metric: Christoffel symbols come from derivatives of $\sin^2\chi$ and $\sin^2\theta$.",
     r"For diagonal $g$: $\Gamma^i_{jj}=-\frac{1}{2g_{ii}}\partial_ig_{jj}$, $\Gamma^j_{ij}=\frac12\partial_i\ln g_{jj}$.", r"$\partial_\chi(a^2\sin^2\chi)$."],
    [r"Compute $R_{\chi\chi}$ and $R_{\theta\theta}$; argue $R_{\phi\phi}$ by symmetry.", r"Maximally symmetric space: $R_{ij}\propto g_{ij}$.", r"Find the constant from one component."],
    [r"Contract with $g^{ij}$.", r"Three dimensions: $g^{ij}g_{ij}=3$.", r"$\sin\to\sinh$ flips which sign?"],
    [r"Where do these spaces appear in cosmology?", r"Spatial part of the Robertson–Walker metric.", r"$k=+1$, $-1$."],
]
H['14.2'] = [
    [r"Split indices into time and space; the spatial metric is $a^2(t)\gamma_{\alpha\beta}$.",
     r"$\Gamma^t_{\alpha\beta}=-\frac12g^{tt}\partial_tg_{\alpha\beta}$, $\Gamma^\alpha_{t\beta}=\frac12g^{\alpha\gamma}\partial_tg_{\gamma\beta}$, with $g_{tt}=-c^2$.",
     r"$\partial_t(a^2)=2a\dot a$."],
    [r"$R_{tt}$: which Christoffel symbols survive?", r"$\Gamma^t_{tt}=0$ and $\Gamma^\alpha_{tt}=0$.", r"$\Gamma^\alpha_{t\alpha}=3\dot a/a$; use $\frac{d}{dt}\frac{\dot a}{a}=\frac{\ddot a}{a}-\frac{\dot a^2}{a^2}$."],
    [r"$R_{\alpha\beta}$: separate time-derivative pieces from the purely spatial Ricci tensor.", r"The spatial part is Ex. 14.1's result, $2k\gamma_{\alpha\beta}$.", r"Collect $\gamma_{\alpha\beta}$ terms and rewrite with $g_{\alpha\beta}=a^2\gamma_{\alpha\beta}$."],
    [r"What comes next to get the Friedmann equations?", r"Einstein equation with a perfect-fluid $T_{ik}$.", r"$tt$ and $\alpha\beta$ components."],
]
H['14.3'] = [
    [r"Acceleration equation with $P=0$ and $\Lambda$. Static means?", r"$\frac{\ddot a}{a}=-\frac{4\pi G}{3}\rho+\frac{\Lambda c^2}{3}$.", r"Set $\ddot a=0$."],
    [r"Perturb $a=a_0+a_1$; density follows $\rho\propto a^{-3}$.", r"$\ddot a=-\frac{4\pi G}{3}\frac{\rho_0a_0^3}{a^2}+\frac{\Lambda c^2}{3}a$; Taylor expand to first order in $a_1$.", r"$\frac{1}{a^2}\approx\frac{1}{a_0^2}(1-\frac{2a_1}{a_0})$."],
    [r"$\ddot a_1=+\omega^2a_1$: what kind of solution?", r"Exponentials, not oscillations.", r"Physical picture: what happens to $\rho$ if $a$ grows a bit?"],
]
H['14.4'] = [
    [r"Write the action for a particle moving only in $\chi$. Which coordinate does the Lagrangian not contain?",
     r"$\int\sqrt{c^2dt^2-a^2(t)d\chi^2}$; Euler–Lagrange for a cyclic coordinate.", r"Conjugate momentum $\propto a^2\,d\chi/d\tau$."],
    [r"How does the momentum distribution evolve after decoupling?",
     r"Each $p\propto1/a$; phase-space density conserved (Liouville).", r"$f(p)$ with $p\to p\,a/a_{\rm dec}$ is the same form with $T\propto1/a$."],
    [r"Is the parameter $T$ a temperature in the thermodynamic sense?", r"Does the distribution depend on $E$ or on $p$?", r"Non-relativistic: $E\neq pc$."],
    [r"Energy density of non-relativistic relics.", r"$\rho=mn$; $n$ fixed by the relativistic number density at decoupling.", r"Today's relic neutrino density per species."],
]
H['14.5'] = [
    [r"Radial light ray in Robertson–Walker with $k=-1$: separate $r$ and $t$.",
     r"$\frac{dr}{\sqrt{1+r^2}}=\frac{c\,dt}{a}$; convert $dt$ to $dz$ with $1+z=a_0/a$.", r"$\int\frac{dr}{\sqrt{1+r^2}}=\sinh^{-1}r$."],
    [r"Do the $z$ integral, then take $\sinh$.", r"Substitute $1+z=1/x$ or $u=\sqrt{1+\Omega z}$; $k=-1$ fixes $a_0H_0/c=1/\sqrt{1-\Omega}$.", r"Use $\sinh(A-B)$ and $\cosh$ identities."],
    [r"Compare with the $k=+1$ formula (14.32).", r"Where does the curvature sign enter?", r"Check the $\Omega\to1$ limit."],
]
H['14.6'] = [
    [r"Proper volume of a thin comoving shell in the Robertson–Walker metric.", r"$dV=a_0^3\frac{r^2dr}{\sqrt{1-kr^2}}d\Omega$.", r"Multiply by $n$ and convert $dr$ to $dz$."],
    [r"Use the light-ray equation to express $dr/dz$.", r"$\frac{dr}{\sqrt{1-kr^2}}=\frac{c\,dt}{a}$ and $dz=-(1+z)H\,dt$.", r"$\frac{c\,dt}{a}=\frac{c\,dz}{a_0H}$."],
    [r"EdS example: insert $r(z)$ and $H(z)$.", r"$a_0r=\frac{2c}{H_0}(1-(1+z)^{-1/2})$, $H=H_0(1+z)^{3/2}$.", r"Small-$z$ limit."],
]
H['14.7'] = [
    [r"Flat models: what does the curvature function in (14.51) reduce to?", r"$k=0$ ⇒ $S(x)=x$.", r"$E(z)=\sqrt{\Omega_M(1+z)^3+\Omega_\Lambda}$."],
    [r"Evaluate the integral numerically (or analytically for the two pure cases).",
     r"(i) $E=(1+z)^{3/2}$; (ii) $E=1$; (iii) numerical (Simpson).", r"Multiply by $(1+z)$."],
    [r"Convert distances to apparent brightness and compare models.", r"$l=L/(4\pi d_L^2)$; magnitude difference $5\log_{10}(d_{L,1}/d_{L,2})$.", r"At $z=0.5$ compare (iii) with (i)."],
]
H['14.8'] = [
    [r"Use the orthogonality of Legendre polynomials.", r"$\int_{-1}^1P_lP_{l'}dx=\frac{2}{2l+1}\delta_{ll'}$.", r"Multiply both sides by $P_{l'}$ and integrate."],
    [r"Numerical integration: which range of $\theta$ matters, and how do you get $P_l$ for large $l$?",
     r"Gaussian decays fast: integrate to a few $\theta_0$; upward recurrence for $P_l$ is stable.", r"Step size much smaller than $\pi/l_{\max}$."],
    [r"Small-angle approximation: $P_l(\cos\theta)\approx J_0((l+\frac12)\theta)$; or just inspect your numbers.",
     r"$C_l\approx\pi\theta_0^2e^{-l(l+1)\theta_0^2/4}$; maximise $l(l+1)C_l$.", r"$\frac{d}{dx}(xe^{-x\theta_0^2/4})=0$ with $x=l(l+1)$."],
    [r"Relate the peak multipole to an angular scale on the CMB.", r"$l\sim\pi/\theta$.", r"First acoustic peak at $l\approx200$."],
]
