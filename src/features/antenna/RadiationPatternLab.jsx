import React, { useMemo, useState } from 'react';
import { LabFrame, RangeControl, SegmentedControl, StatusPill } from '../communication/LabControls';
import { MetricRow, PolarPlot } from './AntennaViews';
import Pattern3D from './Pattern3D';
import { circularBeamwidth, directivity, patchDesign, patternCut } from './antennaMath';

const sources = {
  isotropic: { label: 'Isotropic', description: 'The ideal reference: the same power in every direction. No real antenna does this, but every gain figure in dBi is measured against it.' },
  dipole: { label: 'Dipole', description: 'A straight wire fed at its centre. It radiates best at right angles to the wire and nothing along it, so its 3D pattern is a doughnut.' },
  patch: { label: 'Patch', description: 'A metal rectangle on a thin dielectric over a ground plane. The ground blocks the lower half-space, so the power forms one broad lobe pointing straight up that fades to nothing along the ground. (The model assumes an infinite ground plane; a real board also leaks a small back lobe.)' },
};

const referencePatch = patchDesign({ frequencyGHz: 9.5, er: 3.5, height: 1.5 });

const countLobes = (samples) => {
  let lobes = 0;
  for (let index = 0; index < samples.length - 1; index += 1) {
    const previous = samples[(index - 1 + samples.length - 1) % (samples.length - 1)][1];
    const value = samples[index][1];
    const next = samples[index + 1][1];
    if (value > previous && value >= next && value > 0.001) lobes += 1;
  }
  return lobes;
};

const RadiationPatternLab = () => {
  const [source, setSource] = useState('dipole');
  const [dipoleLength, setDipoleLength] = useState(0.5);
  const [patchWidth, setPatchWidth] = useState(Number((referencePatch.width / referencePatch.lambda0).toFixed(2)));
  const [plane, setPlane] = useState('E');
  const [scale, setScale] = useState('db');
  const [view, setView] = useState('2d');

  const params = useMemo(() => (source === 'dipole'
    ? { lengthWavelengths: dipoleLength }
    : { lengthWavelengths: referencePatch.length / referencePatch.lambda0, widthWavelengths: patchWidth, er: 3.5, heightWavelengths: 1.5 / referencePatch.lambda0 }), [source, dipoleLength, patchWidth]);

  const { cut, gain, beam, lobes } = useMemo(() => {
    const samples = patternCut(source, plane, params);
    const flat = samples.every(([, value]) => value > 0.999);
    return {
      cut: samples,
      gain: directivity(source, params),
      beam: flat ? null : circularBeamwidth(samples),
      lobes: flat ? 0 : countLobes(samples),
    };
  }, [source, plane, params]);

  const planeNote = source === 'dipole'
    ? (plane === 'E' ? 'E-plane: any cut that contains the wire.' : 'H-plane: the cut around the wire. A dipole is omnidirectional here.')
    : source === 'patch'
      ? (plane === 'E' ? 'E-plane: the cut along the patch length (the feed direction).' : 'H-plane: the cut along the patch width.')
      : 'Every cut of an isotropic source is a circle.';

  return (
    <LabFrame
      title="Where the power goes"
      status={<StatusPill tone={gain.dbi > 5 ? 'success' : 'cyan'}>{gain.dbi.toFixed(2)} dBi directivity</StatusPill>}
      stage={(
        <div className="ant-stage">
          {view === '3d'
            ? <Pattern3D type={source} params={params} scale={scale} />
            : <PolarPlot title={`${sources[source].label} · ${plane}-plane cut`} scale={scale} traces={[{ samples: cut, color: '#3bf3a1', label: scale === 'db' ? 'relative power (dB)' : 'relative field', fill: true }]} description={`Polar radiation pattern of the ${source} in the ${plane}-plane.`} />}
          <MetricRow items={[
            { label: 'Directivity', value: gain.dbi.toFixed(2), unit: 'dBi' },
            { label: 'Peak vs isotropic', value: `× ${gain.linear.toFixed(2)}` },
            { label: 'Half-power beamwidth', value: beam === null ? 'none' : `${beam.toFixed(0)}°` },
            { label: 'Lobes in this cut', value: lobes === 0 ? 'none' : lobes },
          ]} />
        </div>
      )}
      controls={(
        <>
          <SegmentedControl label="Antenna" value={source} onChange={setSource} options={Object.entries(sources).map(([value, item]) => ({ value, label: item.label }))} />
          {source === 'dipole' && <RangeControl label="Dipole length" value={dipoleLength} min={0.1} max={2} step={0.05} unit=" λ" onChange={setDipoleLength} hint="0.5 λ is the classic half-wave dipole." />}
          {source === 'patch' && <RangeControl label="Patch width" value={patchWidth} min={0.2} max={1} step={0.01} unit=" λ₀" onChange={setPatchWidth} hint="A wider patch narrows the H-plane beam." />}
          <SegmentedControl label="Cut" value={plane} onChange={setPlane} options={[{ value: 'E', label: 'E-plane' }, { value: 'H', label: 'H-plane' }]} />
          <SegmentedControl label="Scale" value={scale} onChange={setScale} options={[{ value: 'db', label: 'dB (30 dB range)' }, { value: 'linear', label: 'Linear field' }]} />
          <SegmentedControl label="View" value={view} onChange={setView} options={[{ value: '2d', label: '2D cut' }, { value: '3d', label: '3D pattern' }]} />
        </>
      )}
      description={sources[source].description}
      formula="D = 4π·U_max / P_rad"
      prompt="Choose the dipole and drag its length from 0.5 λ to 1.5 λ. Directivity climbs until about 1.25 λ, then the main lobe breaks apart."
      note={planeNote}
    />
  );
};

export default RadiationPatternLab;
