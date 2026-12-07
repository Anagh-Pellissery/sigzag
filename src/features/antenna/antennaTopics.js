// Antenna Design: chapter catalogue, lesson scripts and the questions each chapter answers.

const scene = (id, caption, visual, options = {}) => ({ id, duration: options.duration ?? 3600, caption, visual, checkpoint: options.checkpoint });
const lesson = (title, scenes) => ({ title, scenes });
const route = (id) => `/antenna/lab?chapter=${id}`;

export const ANTENNA_VISUAL_KINDS = [
  'ant-radiate', 'ant-pattern', 'ant-microstrip', 'ant-line', 'ant-s11', 'ant-patch',
  'ant-mode', 'ant-transformer', 'ant-qwt-s11', 'ant-array', 'ant-ellipse', 'ant-search',
];

export const antennaTopics = [
  {
    id: 'radiation', route: route('radiation'), subject: 'antenna', title: 'Radiation & Patterns', shortTitle: 'Patterns', simulationKey: 'antenna-radiation',
    summary: 'See how an antenna spreads power into space, and read lobes, beamwidth, and directivity from its pattern.',
    formula: 'D = 4π·U_max / P_rad   ·   G = e·D',
    card: { eyebrow: 'Start here', accent: 'green', outcome: 'Turn a current into a radiation pattern and read its main lobe, nulls, beamwidth, and directivity.', pills: ['Lobes & nulls', 'HPBW', 'Directivity & gain', 'E-plane / H-plane'] },
    lesson: lesson('From a current to a pattern', [
      scene('radiate', 'A changing current launches a wave that spreads outward like a growing sphere.', { kind: 'ant-radiate', label: 'radiated wavefronts' }),
      scene('isotropic', 'An imaginary isotropic antenna would radiate equally in every direction. It is the reference for gain.', { kind: 'ant-pattern', source: 'isotropic', label: 'isotropic · 0 dBi' }),
      scene('dipole', 'A half-wave dipole squeezes power out sideways and leaves nulls along its own axis.', { kind: 'ant-pattern', source: 'dipole', length: 0.5, label: 'λ/2 dipole · 2.15 dBi' }),
      scene('lobes', 'Make it longer than a wavelength and the main lobe splits into several lobes.', { kind: 'ant-pattern', source: 'dipole', length: 1.5, label: '1.5 λ dipole' }, { checkpoint: { prompt: 'Stretch the dipole until the pattern breaks into more than two lobes.' } }),
      scene('patch', 'A patch over a ground plane sends one broad lobe straight up. That direction is called broadside.', { kind: 'ant-pattern', source: 'patch', label: 'patch · broadside beam' }),
    ]),
    playgroundStarter: null,
    prompts: ['Compare the E-plane and H-plane of the patch.', 'Find the dipole length with the highest directivity.', 'Switch between dB and linear scale and watch the side lobes.'],
    relatedConcepts: ['Directivity', 'Gain', 'HPBW', 'E-plane / H-plane', 'Side lobes', 'Far field'],
    questions: [
      { q: 'What is the difference between directivity and gain?', a: 'Directivity only describes the shape of the pattern: how much stronger the peak is than an isotropic source radiating the same power. Gain multiplies it by radiation efficiency, and realized gain also subtracts mismatch loss (1 − |S11|²). That is why realized gain drops at the band edges even when the pattern still looks good.' },
      { q: 'What are the E-plane and the H-plane?', a: 'The E-plane is the cut that contains the electric field and the direction of maximum radiation. The H-plane is the cut at right angles to it, containing the magnetic field. For a patch fed along its length, the E-plane runs along the length and the H-plane along the width.' },
      { q: 'What does broadside mean?', a: 'The direction perpendicular to the antenna surface: θ = 0° for a patch lying flat. A healthy patch or patch array keeps its peak there across the whole band. A dip at broadside means another mode or a feed imbalance is spoiling the pattern.' },
      { q: 'Why do side lobes matter?', a: 'Side lobes are power sent where you did not aim. They waste gain and pick up interference. Their level is quoted in dB below the main beam; about −13 dB is what a uniformly fed array gives.' },
    ],
  },
  {
    id: 'line-match', route: route('line-match'), subject: 'antenna', title: 'Lines, Impedance & S11', shortTitle: 'Lines & S11', simulationKey: 'antenna-line',
    summary: 'Set a microstrip line’s impedance with its width, then watch a mismatch turn into reflection, VSWR, and S11.',
    formula: 'Γ = (Z_L − Z₀) / (Z_L + Z₀)   ·   S11 = 20·log|Γ|',
    card: { eyebrow: 'Feed the antenna', accent: 'cyan', outcome: 'Find out why 50 Ω is a strip width on one substrate and a different width on another, and what S11 really measures.', pills: ['Microstrip Z₀', 'Quasi-TEM', 'Reflection Γ', 'VSWR & return loss'] },
    lesson: lesson('Why 50 Ω is a geometry, not a number', [
      scene('line', 'A microstrip line guides a quasi-TEM wave between a strip and the ground plane.', { kind: 'ant-microstrip', ratio: 2.3, label: 'strip over ground' }),
      scene('width', 'A wider strip adds capacitance and lowers the impedance. A thicker substrate raises it.', { kind: 'ant-microstrip', ratio: 5, label: 'wider strip → lower Z₀' }),
      scene('matched', 'When the load equals Z₀, the wave is absorbed completely. Nothing comes back.', { kind: 'ant-line', gamma: 0, label: 'matched · Γ = 0' }),
      scene('mismatch', 'A mismatched load sends part of the wave back. Forward and reflected waves form a standing wave.', { kind: 'ant-line', gamma: 0.5, label: 'mismatch · Γ = 0.5' }, { checkpoint: { prompt: 'Find the strip width that gives 50 Ω on a 1.5 mm, εr 3.5 substrate.' } }),
      scene('s11', 'S11 states that reflection in dB. At −10 dB, 10% of the power comes back.', { kind: 'ant-s11', q: 14, resistance: 50, label: 'S11 in dB' }),
    ]),
    playgroundStarter: null,
    prompts: ['Halve the substrate height and find the new 50 Ω width.', 'Set the load to 25 Ω and to 100 Ω: compare the VSWR.', 'Find the load that reflects exactly 10% of the power.'],
    relatedConcepts: ['Characteristic impedance', 'Quasi-TEM', 'VSWR', 'Return loss', 'Effective permittivity', 'Guided wavelength'],
    questions: [
      { q: 'Why did my 50 Ω width change between two designs?', a: '50 Ω is set by the ratio of strip width to the dielectric height under the strip, together with εr. The same width gives a different impedance if the strip sits at a different height above ground, is buried inside the dielectric, or the substrate changes. Recompute the width for the layer the line is actually on.' },
      { q: 'Is the feed line TEM, TE, or TM?', a: 'Any line with two conductors (strip and ground, or a coax) carries a TEM wave: E and H are both perpendicular to the direction of travel. Microstrip is called quasi-TEM because part of the field is in air and part in dielectric. TE and TM modes with a cutoff frequency belong to hollow waveguides and to the patch cavity, not to the feed line.' },
      { q: 'How do −10 dB, VSWR 2, and “matched” relate?', a: 'S11 = −10 dB means |Γ| = 0.316: 10% of the power is reflected, 90% is delivered, and VSWR ≈ 1.92. S11 = −20 dB means 1% reflected. −10 dB is the usual pass line for an antenna band.' },
      { q: 'Waveguide port or discrete port in a simulator?', a: 'A waveguide port launches the true mode of the line, and is the accurate choice when it can sit on a clean piece of line at the model boundary. A discrete port is a lumped source with a fixed impedance between two points; it works anywhere, including inside the model, but adds a small parasitic inductance. Each reports S11 against its own reference impedance, so check that value before comparing results.' },
    ],
  },
  {
    id: 'bandwidth', route: route('bandwidth'), subject: 'antenna', title: 'Resonance & Bandwidth', shortTitle: 'Bandwidth', simulationKey: 'antenna-bandwidth',
    summary: 'Read an S11 curve: where the dip sits, how deep it goes, and how wide the −10 dB band really is.',
    formula: 'BW% = (f_H − f_L) / f_c × 100   ·   BW ≈ 1 / (√2·Q)',
    card: { eyebrow: 'Read the dip', accent: 'magenta', outcome: 'Shape a single resonance, then add a second one and merge the dips into one wide band.', pills: ['−10 dB band', 'Q factor', 'Dual resonance', 'L-probe & slots'] },
    lesson: lesson('From one dip to a wide band', [
      scene('dip', 'A patch behaves like a resonant circuit. Near one frequency it accepts power, and S11 dips.', { kind: 'ant-s11', q: 14, resistance: 50, label: 'one resonance' }),
      scene('narrow', 'The band is the span where S11 stays below −10 dB. High Q gives a deep but narrow dip.', { kind: 'ant-s11', q: 30, resistance: 50, label: 'high Q · narrow' }),
      scene('wider', 'A thicker or lower-permittivity substrate lowers Q and widens the dip.', { kind: 'ant-s11', q: 7, resistance: 50, label: 'low Q · wider' }),
      scene('two', 'Add a second resonance from the feed, and two dips appear side by side.', { kind: 'ant-s11', q: 10, resistance: 120, slope: 620, label: 'two separate dips' }, { checkpoint: { prompt: 'Merge two dips until one band covers 8.5–10.5 GHz.' } }),
      scene('merged', 'Tune their spacing and coupling until the hump between them stays under −10 dB: one wide band.', { kind: 'ant-s11', q: 7.8, resistance: 95, slope: 200, label: 'merged · ≈ 20%' }),
    ]),
    playgroundStarter: null,
    prompts: ['Reach 20% bandwidth with the fewest changes.', 'Raise the resonant resistance above 50 Ω and watch the centre hump.', 'Move the feed resonance off-centre: which dip gets deeper?'],
    relatedConcepts: ['Fractional bandwidth', 'Q factor', 'Over-coupling', 'L-probe feed', 'U-slot', 'Stacked patch'],
    questions: [
      { q: 'How is percentage bandwidth calculated?', a: 'Take the −10 dB edges and divide their difference by the centre frequency. 8.5 to 10.5 GHz is 2 ÷ 9.5 = 21%.' },
      { q: 'Why do I get two or three dips instead of one?', a: 'Each dip is a separate resonance: the patch mode, the feed (an L-probe, a slot, a stacked patch), or a section of the feed network. They show as separate dips when they are too far apart or too weakly coupled. Bring them closer in frequency, or adjust the coupling, until the humps between them fall below −10 dB.' },
      { q: 'One deep dip or one wide band?', a: 'They trade off. A perfect match at one frequency gives the deepest dip. A slightly over-coupled design (resistance above 50 Ω at the centre) gives a wider band with shallower ripple. Decide the depth you must have, then widen until the humps touch your limit.' },
      { q: 'What actually increases bandwidth?', a: 'First lower the Q: thicker substrate, lower εr, wider patch. Then add resonances: an L-probe or capacitive feed, a U-slot, stacked or parasitic patches. A thick substrate costs you surface waves and a more inductive probe, which is exactly what the L-probe compensates.' },
    ],
  },
  {
    id: 'patch', route: route('patch'), subject: 'antenna', title: 'Microstrip Patch Design', shortTitle: 'Patch', simulationKey: 'antenna-patch',
    summary: 'Size a rectangular patch from its frequency and substrate, then slide the inset feed to find 50 Ω.',
    formula: 'L = c / (2·f·√ε_eff) − 2ΔL   ·   W = (c / 2f)·√(2 / (ε_r + 1))',
    card: { eyebrow: 'Size the element', accent: 'amber', outcome: 'Get the width, length, and inset depth of a patch for any frequency and substrate, and see what each dimension controls.', pills: ['Length & width', 'Fringing ΔL', 'Inset feed', 'Substrate choice'] },
    lesson: lesson('Size a patch in four steps', [
      scene('half-wave', 'A patch is a half-wavelength resonator. Its length sets the frequency.', { kind: 'ant-patch', label: 'L ≈ λg / 2' }),
      scene('fringing', 'The fields fringe past the edges, so the patch acts longer than it is. Subtract ΔL at each end.', { kind: 'ant-patch', fringe: true, label: 'fringing length ΔL' }),
      scene('width', 'Width does not set the frequency. It sets the radiation resistance and the bandwidth.', { kind: 'ant-patch', wide: true, label: 'wider patch' }),
      scene('inset', 'The edge is high impedance and the centre is zero. An inset moves the feed to the 50 Ω point.', { kind: 'ant-patch', inset: 0.36, label: 'inset feed' }, { checkpoint: { prompt: 'Slide the inset until the patch shows 50 Ω.' } }),
      scene('substrate', 'Higher permittivity shrinks the patch. A thicker substrate widens the band.', { kind: 'ant-s11', q: 9, resistance: 50, label: 'thicker → wider band' }),
    ]),
    playgroundStarter: null,
    prompts: ['Design for 9.5 GHz on εr 3.5, 1.5 mm, then match it with the inset.', 'Double εr: how much smaller does the patch get?', 'Overshoot the inset and watch S11 get worse again.'],
    relatedConcepts: ['Transmission-line model', 'Fringing fields', 'Edge resistance', 'Inset feed', 'Surface waves', 'Effective permittivity'],
    questions: [
      { q: 'Which dimension tunes the frequency?', a: 'The length along the feed direction. A longer patch resonates lower, by roughly the same percentage. Width has only a small second-order effect on frequency.' },
      { q: 'How does the inset feed change the match?', a: 'Input resistance follows cos²(π·y₀ / L): highest at the radiating edge (a few hundred ohms) and zero at the centre. The inset depth picks a point on that curve. It changes the depth of the match, not the resonant frequency, apart from a small shift caused by the notch.' },
      { q: 'What does substrate thickness trade off?', a: 'Thicker: wider bandwidth and higher efficiency, but more surface-wave loss, more feed inductance, and more cross-polarization. Thinner: a clean pattern but a narrow band.' },
      { q: 'What are surface waves?', a: 'Waves trapped in the grounded dielectric that travel along the board instead of radiating. They grow with thickness and εr, take power from the main beam, couple neighbouring elements, and diffract at the board edge, which ripples the pattern.' },
    ],
  },
  {
    id: 'modes', route: route('modes'), subject: 'antenna', title: 'Cavity Modes & Shorting Pins', shortTitle: 'Modes', simulationKey: 'antenna-modes',
    summary: 'Look under the patch at its standing-wave modes, see which ones your feed excites, and where a shorting pin can remove one.',
    formula: 'f_mn = c / (2√ε_eff) · √((m / L)² + (n / W)²)',
    card: { eyebrow: 'Look under the patch', accent: 'violet', outcome: 'Tell TM10 from TM02 by field and current, predict which modes a feed excites, and place a pin that removes the unwanted one.', pills: ['TM10 · TM02', 'Surface current', 'Why TM, not TE', 'Shorting pins'] },
    lesson: lesson('What is resonating under the patch', [
      scene('tm', 'Under the patch the field stands between two metal plates: vertical E, horizontal H. That makes it a TM mode.', { kind: 'ant-mode', m: 1, n: 0, label: 'Ez under the patch' }),
      scene('tm10', 'TM10 is the wanted mode: half a wave along the length, uniform across the width.', { kind: 'ant-mode', m: 1, n: 0, currents: true, label: 'TM10 · current along L' }),
      scene('tm02', 'A wide patch also supports TM02: two half-waves across the width, at a nearby frequency.', { kind: 'ant-mode', m: 0, n: 2, currents: true, label: 'TM02 · current across W' }),
      scene('feed', 'A feed on the centre line sits on a null of every odd mode, so it excites only TM10 and TM02.', { kind: 'ant-mode', m: 0, n: 1, feed: true, label: 'TM01 · null at the feed' }, { checkpoint: { prompt: 'Narrow the patch until TM02 leaves the 8.5–10.5 GHz band.' } }),
      scene('pin', 'A shorting pin forces E to zero. On a TM10 null and a TM02 maximum, it pushes only TM02 away.', { kind: 'ant-mode', m: 0, n: 2, pin: true, feed: true, label: 'pin on the TM02 maximum' }),
    ]),
    playgroundStarter: null,
    prompts: ['Set the width to twice the length: where does TM02 land?', 'Move the feed off the centre line and see TM01 wake up.', 'Slide the pin until it disturbs TM02 but not TM10.'],
    relatedConcepts: ['Cavity model', 'TM10 / TM02', 'Mode nulls', 'Shorting pin', 'Folded strip', 'Cross-polarization'],
    questions: [
      { q: 'Why TM modes and not TE?', a: 'The name says which field has no component along z, the axis perpendicular to the patch. In a thin patch E is vertical and H lies flat, so H has no z-component: transverse magnetic. A TE mode would need a horizontal E field between two metal plates about a millimetre apart, and that cannot exist until tens of gigahertz.' },
      { q: 'Why TM02, and not TM01 or TM03?', a: 'A feed on the centre line of the width sits exactly on the null of every mode with an odd number of half-waves across the width, so TM01, TM11, and TM03 are not excited. TM02 is the first even mode. TM20 needs two half-waves along the short length and sits near twice the operating frequency.' },
      { q: 'How do I recognise TM02 in a simulation?', a: 'Three signs together: an extra S11 dip near the predicted f₀₂; surface current running across the width with a sign flip at the centre line; and a far-field pattern with a dip at broadside and raised cross-polarization off to the sides.' },
      { q: 'Where does a shorting pin go, and does it cost bandwidth?', a: 'Put it where the wanted mode has zero vertical field (the centre line across the length for TM10) and the unwanted mode is strong. There it barely loads TM10 but shifts TM02 upward. A pin where TM10 is strong detunes the wanted mode and can shrink the band. A thicker pin or a wider strip is a stronger short and shifts the mode further.' },
      { q: 'Pin or folded strip on a flexible antenna?', a: 'Electrically they do the same job: connect the patch to ground at a chosen point. A flat strip or flexible via survives repeated bending better than a rigid pin and has lower inductance. Its width plays the part of the pin radius: wider is a stronger short.' },
    ],
  },
  {
    id: 'feed', route: route('feed'), subject: 'antenna', title: 'Matching & Feed Networks', shortTitle: 'Feed network', simulationKey: 'antenna-feed',
    summary: 'Join two different impedances with a quarter-wave section, then build the tree that feeds a 2×2 array.',
    formula: 'Z_q = √(Z₀·Z_L)   ·   length = λ_g / 4',
    card: { eyebrow: 'Split the power', accent: 'cyan', outcome: 'Design a quarter-wave transformer, see how wide its match is, and trace the impedances through a corporate feed.', pills: ['Quarter-wave transformer', 'T-junctions', 'Corporate feed', 'Line widths'] },
    lesson: lesson('A quarter wavelength that hides a mismatch', [
      scene('junction', 'Two 50 Ω branches joined in parallel look like 25 Ω. Connected directly, that step reflects.', { kind: 'ant-transformer', load: 25, sections: 0, label: '50 Ω → 25 Ω step' }),
      scene('insert', 'Insert a line a quarter-wavelength long with impedance √(50 × 25) = 35.4 Ω.', { kind: 'ant-transformer', load: 25, sections: 1, label: 'λg/4 at 35.4 Ω' }),
      scene('cancel', 'The small reflections from its two ends return half a wave apart, and cancel.', { kind: 'ant-line', gamma: 0, label: 'reflections cancel' }),
      scene('band', 'The cancellation is exact only at the design frequency, so a transformer has its own bandwidth.', { kind: 'ant-qwt-s11', load: 25, sections: 1, label: 'one section' }, { checkpoint: { prompt: 'Detune the transformer length and watch the null slide.' } }),
      scene('two', 'Two gentler steps instead of one big one hold the match over a wider band.', { kind: 'ant-qwt-s11', load: 25, sections: 2, label: 'two sections' }),
    ]),
    playgroundStarter: null,
    prompts: ['Match 100 Ω to 50 Ω and note the transformer width.', 'Make the transformer 10% too long: where does the null go?', 'Compare one and two sections across 8.5–10.5 GHz.'],
    relatedConcepts: ['Quarter-wave transformer', 'T-junction', 'Corporate feed', 'Binomial transformer', 'Electrical length'],
    questions: [
      { q: 'Why can’t I connect everything with 50 Ω lines?', a: 'At every T-junction the two branches appear in parallel. Two 50 Ω lines make 25 Ω, which reflects 11% of the power on a 50 Ω line (S11 ≈ −9.5 dB). A quarter-wave section, or 100 Ω branches that combine back to 50 Ω, removes that step.' },
      { q: 'Why is the transformer narrower or wider than the 50 Ω line?', a: 'Its impedance is different. A 70.7 Ω section is narrower and a 35.4 Ω section is wider. The width follows from the impedance and the substrate, not from the 50 Ω line next to it.' },
      { q: 'My array has more dips than the single patch. Why?', a: 'The feed network adds its own resonances: the lines between junctions and transformers act as extra tuned sections. Tuned well, they widen the band; tuned badly, they show up as separate dips.' },
      { q: 'What order should I tune a feed network in?', a: 'Fix the element first. Then set the transformer impedances (widths), then their lengths, then the lengths of the connecting lines. Change one at a time, and leave only the last few percent to an optimizer.' },
    ],
  },
  {
    id: 'array', route: route('array'), subject: 'antenna', title: 'Arrays & Beam Shape', shortTitle: 'Arrays', simulationKey: 'antenna-array',
    summary: 'Combine elements to narrow the beam, and find the spacing where side lobes turn into grating lobes.',
    formula: 'AF = sin(Nψ / 2) / (N·sin(ψ / 2))   ·   ψ = k·d·sinθ + β',
    card: { eyebrow: 'Combine elements', accent: 'green', outcome: 'Choose a spacing for a 2×2 array, predict its beamwidth and side lobes, and steer the beam with phase.', pills: ['Array factor', 'Spacing in λ', 'Side & grating lobes', 'Beam steering'] },
    lesson: lesson('Many small antennas, one sharp beam', [
      scene('one', 'One patch gives one broad beam.', { kind: 'ant-array', elements: 1, spacing: 0.5, label: '1 element' }),
      scene('two', 'Two patches add in phase straight ahead and cancel off to the side. The beam narrows.', { kind: 'ant-array', elements: 2, spacing: 0.5, label: '2 elements · 0.5 λ' }),
      scene('more', 'More elements, or wider spacing, narrow the beam further and add side lobes.', { kind: 'ant-array', elements: 4, spacing: 0.6, label: '4 elements · 0.6 λ' }),
      scene('grating', 'Past about one wavelength of spacing, a full-strength copy of the beam appears: a grating lobe.', { kind: 'ant-array', elements: 4, spacing: 1.15, label: '4 elements · 1.15 λ' }, { checkpoint: { prompt: 'Increase the spacing until a grating lobe appears, then back off.' } }),
      scene('steer', 'A phase step between elements tilts the beam without moving anything.', { kind: 'ant-array', elements: 4, spacing: 0.5, steer: 25, label: 'steered 25°' }),
    ]),
    playgroundStarter: null,
    prompts: ['Set 21 mm spacing and sweep frequency from 8.5 to 10.5 GHz.', 'Switch the element pattern off to see the bare array factor.', 'Steer to 40° and find the largest spacing with no grating lobe.'],
    relatedConcepts: ['Array factor', 'Pattern multiplication', 'Grating lobes', 'Side-lobe level', 'Mutual coupling', 'Phased array'],
    questions: [
      { q: 'How far apart should the elements be?', a: 'Between about 0.5 λ and 0.8 λ at the highest frequency. Closer than 0.5 λ the patches couple strongly and leave no room for the feed; beyond about 0.8–0.9 λ the side lobes grow toward grating lobes. The spacing in wavelengths grows with frequency: 21 mm is 0.60 λ at 8.5 GHz and 0.74 λ at 10.5 GHz.' },
      { q: 'Does making an array increase bandwidth?', a: 'Not the element bandwidth. The feed network can add resonances that widen or split the S11 band, but the pattern bandwidth is set by the elements and by how the spacing in wavelengths changes with frequency.' },
      { q: 'How much gain do I get?', a: 'Each doubling of the number of elements adds up to 3 dB, minus feed-line loss. A 2×2 array gives about 6 dB over one element.' },
      { q: 'Why is the pattern bad only at the top of the band?', a: 'Two usual causes. The spacing in wavelengths is largest there, so side lobes are highest. Or a higher-order element mode such as TM02 has moved into the band and radiates off-broadside. Check the single-element pattern at that frequency first.' },
    ],
  },
  {
    id: 'polarization', route: route('polarization'), subject: 'antenna', title: 'Polarization & Cross-Pol', shortTitle: 'Polarization', simulationKey: 'antenna-polarization',
    summary: 'Trace the tip of the electric field, and separate the polarization you want from the cross-polarization you don’t.',
    formula: 'AR = major axis / minor axis   ·   XPD = 20·log(E_co / E_cross)',
    card: { eyebrow: 'Watch the field tip', accent: 'magenta', outcome: 'Read linear, elliptical, and circular polarization from one ellipse, and see how a mirrored pair cancels cross-pol.', pills: ['Co-pol & cross-pol', 'Axial ratio', 'LHCP / RHCP', 'Mirrored elements'] },
    lesson: lesson('Which way the field points', [
      scene('linear', 'Polarization is the direction the electric field swings as the wave passes. A patch swings it along its length.', { kind: 'ant-ellipse', ay: 0, phase: 0, label: 'linear · co-polar' }),
      scene('cross', 'Unwanted currents across the patch add a small field at right angles: cross-polarization.', { kind: 'ant-ellipse', ay: 0.35, phase: 0, label: 'cross-pol tilts the line' }),
      scene('ellipse', 'If that extra field is also out of phase, the tip traces an ellipse.', { kind: 'ant-ellipse', ay: 0.5, phase: 70, label: 'elliptical' }),
      scene('circle', 'Equal amplitudes 90° apart draw a circle: circular polarization, axial ratio 0 dB.', { kind: 'ant-ellipse', ay: 1, phase: -90, label: 'circular · RHCP' }, { checkpoint: { prompt: 'Make the ellipse a circle, then flatten it back to a line.' } }),
      scene('mirror', 'Mirror a neighbouring element and feed it in antiphase: the cross-polar parts cancel at broadside.', { kind: 'ant-ellipse', ay: 0.5, phase: 70, mirrored: true, label: 'mirrored pair' }),
    ]),
    playgroundStarter: null,
    prompts: ['Find the settings for left-hand circular polarization.', 'Rotate the receive antenna to 90° on a linear wave.', 'Add the mirrored partner and read the new cross-pol level.'],
    relatedConcepts: ['Co-pol / cross-pol', 'Axial ratio', 'Ludwig-3', 'Polarization loss', 'LHCP / RHCP'],
    questions: [
      { q: 'What are co-pol and cross-pol?', a: 'Co-polarization is the field component you designed for. Cross-polarization is the component at right angles to it. Cross-pol level is quoted in dB below the co-pol peak; −20 dB or better is a common target.' },
      { q: 'What is Ludwig-3?', a: 'A standard definition of the co- and cross-polar directions over the whole sphere. It matches what you would measure by rotating a linearly polarized probe around the antenna. In a simulator, “Ludwig 3 horizontal / vertical” gives those two components.' },
      { q: 'Why check cross-pol off-broadside, not just at θ = 0?', a: 'Many cross-pol sources, including higher-order modes such as TM02, radiate nothing straight ahead by symmetry and peak 40°–60° off-axis in the H-plane. A broadside-only check can miss them completely.' },
      { q: 'Does mirroring elements really reduce cross-pol?', a: 'Yes, at and near broadside. Mirrored elements fed 180° apart keep their co-polar fields in phase, while their cross-polar fields are opposite and cancel. Away from broadside the path difference spoils the cancellation, so cross-pol lobes can remain off-axis. It treats the symptom in the array, not the cause in the element.' },
    ],
  },
  {
    id: 'tuning', route: route('tuning'), subject: 'antenna', title: 'Sweeps & Optimizers', shortTitle: 'Tuning', simulationKey: 'antenna-tuning',
    summary: 'See what a parameter sweep and an optimizer actually do to a design, and when to hand over from one to the other.',
    formula: 'goal:  max S11(f) over the band  <  −10 dB',
    card: { eyebrow: 'Tune with a plan', accent: 'amber', outcome: 'Walk a design across its goal landscape by hand, then watch a Nelder–Mead simplex finish the job.', pills: ['Parameter sweep', '0D results', 'Nelder–Mead', 'Local minima'] },
    lesson: lesson('Tune by hand first, then let the optimizer finish', [
      scene('goal', 'Every simulation run gives one S11 curve. One number summarises it: the worst S11 inside your band.', { kind: 'ant-s11', q: 5, resistance: 80, slope: 420, label: 'worst S11 in the band' }),
      scene('landscape', 'Plot that number for every pair of dimensions and you get a landscape. Green is where the goal is met.', { kind: 'ant-search', mode: 'map', label: 'goal landscape' }),
      scene('sweep', 'A parameter sweep changes one dimension and holds the rest: a straight walk across the landscape.', { kind: 'ant-search', mode: 'sweep', label: 'sweep one parameter' }),
      scene('optimizer', 'An optimizer changes several parameters at once, guided only by the goal.', { kind: 'ant-search', mode: 'simplex', steps: 3, label: 'simplex · 3 steps' }, { checkpoint: { prompt: 'Start the optimizer from two different corners and compare how many runs each one needs.' } }),
      scene('converge', 'Nelder–Mead flips a triangle of trial designs away from its worst corner, step by step, toward the goal.', { kind: 'ant-search', mode: 'simplex', steps: 12, label: 'simplex · 12 steps' }),
    ]),
    playgroundStarter: null,
    prompts: ['Reach the goal with sweeps only: how many moves did it take?', 'Run the optimizer from a far corner, then from a near one.', 'Count the simulation runs each method used.'],
    relatedConcepts: ['Parameter sweep', '0D result', 'Goal function', 'Nelder–Mead', 'Trust Region', 'Local minimum'],
    questions: [
      { q: 'What does the optimizer do?', a: 'It runs the simulation repeatedly, changing the parameters you allow within the bounds you set, and scores every run against your goal (for example S11 < −10 dB from 8.5 to 10.5 GHz). It keeps moving toward better scores until it stops improving or runs out of evaluations.' },
      { q: 'What is Nelder–Mead?', a: 'A search that needs no gradients. With N parameters it keeps N + 1 trial designs (a triangle for two parameters), discards the worst and replaces it by reflecting it through the others, stretching when that works and shrinking when it does not. It is robust but slow, and suits two to five parameters.' },
      { q: 'And Trust Region?', a: 'It builds a local model of how the goal changes around the current design, takes the best step inside a region where it trusts that model, and grows or shrinks the region depending on how well the prediction matched. Started close to the answer, it usually needs fewer runs than Nelder–Mead.' },
      { q: 'When should I hand over to the optimizer?', a: 'After manual sweeps have brought the design close: the right number of dips, and roughly the right band. Optimizers find the nearest valley, not the best one, so a poor start gives a poor result. Give it few parameters and tight bounds, about ±10%.' },
      { q: 'What is a 0D result?', a: 'A single number extracted from each run: S11 at one frequency, the worst S11 in a band, the gain at broadside. Plotting a 0D result against a swept parameter gives one clean curve instead of a stack of S11 plots.' },
    ],
  },
];

export const antennaChapters = antennaTopics.map((topic, index) => ({
  id: topic.id,
  number: String(index + 1).padStart(2, '0'),
  title: topic.title,
  shortTitle: topic.shortTitle,
  eyebrow: topic.card.eyebrow,
  outcome: topic.card.outcome,
  topics: topic.card.pills,
  accent: topic.card.accent,
}));

export function getAntennaChapter(id) {
  return antennaChapters.find((chapter) => chapter.id === id) ?? antennaChapters[0];
}
