const MAX_SPECTRUM_SAMPLES = 512;

export function estimateSpectrum(points, sampleRate) {
  if (!points.length || !Number.isFinite(sampleRate) || sampleRate <= 0) return [];
  const stride = Math.max(1, Math.ceil(points.length / MAX_SPECTRUM_SAMPLES));
  const samples = points.filter((_, index) => index % stride === 0).map(([, value]) => value ?? 0);
  const effectiveRate = sampleRate / stride;
  const binCount = Math.floor(samples.length / 2) + 1;
  const bins = [];
  for (let bin = 0; bin < binCount; bin += 1) {
    let real = 0;
    let imaginary = 0;
    for (let index = 0; index < samples.length; index += 1) {
      const angle = (2 * Math.PI * bin * index) / samples.length;
      real += samples[index] * Math.cos(angle);
      imaginary -= samples[index] * Math.sin(angle);
    }
    bins.push({
      frequency: (bin * effectiveRate) / samples.length,
      magnitude: (2 * Math.hypot(real, imaginary)) / samples.length,
    });
  }
  return bins;
}
