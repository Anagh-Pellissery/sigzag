export function lessonSignalSamples(visual, count = 321) {
  return Array.from({ length: Math.max(2, count) }, (_, index) => {
    const u = index / (Math.max(2, count) - 1);
    if (visual.kind === 'decay') return [u, Math.exp(-3 * u) * Math.sin(2 * Math.PI * 3 * u)];
    if (visual.kind === 'am') {
      const envelope = 1 + (visual.index ?? 0.7) * Math.cos(2 * Math.PI * (visual.message ?? 1) * u);
      return [u, envelope * Math.cos(2 * Math.PI * (visual.carrier ?? 8) * u), envelope];
    }
    if (visual.kind === 'fourierSum') {
      const terms = Math.max(1, Math.ceil((visual.harmonics ?? 9) / 2));
      const value = Array.from({ length: terms }, (_, harmonicIndex) => {
        const harmonic = harmonicIndex * 2 + 1;
        return Math.sin(2 * Math.PI * harmonic * u) / harmonic;
      }).reduce((sum, value) => sum + value, 0) * (4 / Math.PI);
      return [u, value];
    }
    const raw = visual.square ? Math.sign(Math.sin(4 * Math.PI * (visual.frequency ?? 2) * u + (visual.phase ?? 0))) : Math.sin(4 * Math.PI * (visual.frequency ?? 2) * u + (visual.phase ?? 0));
    return [u, raw];
  });
}
