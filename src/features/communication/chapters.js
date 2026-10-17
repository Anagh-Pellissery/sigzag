export const communicationChapters = [
  {
    id: 'system',
    number: '01',
    eyebrow: 'Start here',
    title: 'Communication System',
    shortTitle: 'System',
    outcome: 'Follow information from a source, through a noisy channel, and back into a useful message.',
    topics: ['Signal flow', 'Transmitters', 'Channels', 'Receivers'],
    accent: 'cyan',
  },
  {
    id: 'am',
    number: '02',
    eyebrow: 'Shape the envelope',
    title: 'Amplitude Modulation',
    shortTitle: 'AM',
    outcome: 'See how a slow message reshapes a fast carrier—and when an envelope detector stops working.',
    topics: ['AM', 'Switching modulation', 'Spectrum', 'Envelope detection'],
    accent: 'magenta',
  },
  {
    id: 'sidebands',
    number: '03',
    eyebrow: 'Spend bandwidth wisely',
    title: 'Sidebands & Multiplexing',
    shortTitle: 'Sidebands',
    outcome: 'Compare what AM, DSB-SC, SSB, VSB, and QAM keep, remove, or combine.',
    topics: ['DSB-SC', 'SSB & VSB', 'QAM', 'FDM'],
    accent: 'violet',
  },
  {
    id: 'angle',
    number: '04',
    eyebrow: 'Bend frequency and phase',
    title: 'Angle Modulation',
    shortTitle: 'FM / PM',
    outcome: 'Watch information move into instantaneous frequency or phase instead of amplitude.',
    topics: ['NBFM & WBFM', 'Carson bandwidth', 'PLL', 'Pre-emphasis'],
    accent: 'amber',
  },
  {
    id: 'sampling',
    number: '05',
    eyebrow: 'Cross into digital',
    title: 'Sampling, Quantization & Noise',
    shortTitle: 'Sampling',
    outcome: 'Turn an analog wave into numbers and discover exactly where aliasing and quantization appear.',
    topics: ['Nyquist rate', 'PCM', 'Quantization', 'Noise & SNR'],
    accent: 'green',
  },
];

export function getCommunicationChapter(id) {
  return communicationChapters.find((chapter) => chapter.id === id) ?? communicationChapters[0];
}
