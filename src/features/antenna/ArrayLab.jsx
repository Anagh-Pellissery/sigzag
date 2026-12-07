import React, { useMemo, useState } from 'react';
import { LabFrame, RangeControl, SegmentedControl, StatusPill } from '../communication/LabControls';
import { MetricRow, PolarPlot } from './AntennaViews';
import { arrayPattern, gratingLobeSpacingLimit, patternMetrics, wavelengthMm } from './antennaMath';

const DEG = Math.PI / 180;

export function ElementRow({ elements, spacingLabel, phaseStep = 0 }) {
  const count = Math.max(1, elements);
  const gap = Math.min(110, 520 / count);
  const first = 320 - ((count - 1) * gap) / 2;
  return (
    <svg className="ant-drawing ant-element-row" viewBox="0 0 640 96" role="img" aria-label={`${count} patch element${count === 1 ? '' : 's'} in a row${count > 1 ? `, spaced ${spacingLabel}` : ''}.`}>
      <rect x="30" y="58" width="580" height="6" className="ant-metal" opacity="0.5" />
      {Array.from({ length: count }, (_, index) => {
        const x = first + index * gap;
        const phase = (((index * phaseStep) % 360) + 540) % 360 - 180;
        return (
          <g key={index}>
            <rect x={x - 17} y="40" width="34" height="14" className="ant-patch" />
            <text x={x} y="30" textAnchor="middle" className="ant-dim">{Math.abs(phaseStep) < 0.5 ? '0°' : `${phase.toFixed(0)}°`}</text>
          </g>
        );
      })}
      {count > 1 && <>
        <line x1={first} x2={first + gap} y1="76" y2="76" className="ant-dim-line" />
        <text x={first + gap / 2} y="92" textAnchor="middle" className="ant-dim ant-dim-muted">d = {spacingLabel}</text>
      </>}
      <text x="34" y="18" className="ant-dim ant-dim-muted">feed phase of each element</text>
    </svg>
  );
}

const ArrayLab = () => {
  const [elements, setElements] = useState(2);
  const [spacingMm, setSpacingMm] = useState(21);
  const [frequencyGHz, setFrequency] = useState(9.5);
  const [steerDeg, setSteerDeg] = useState(0);
  const [element, setElement] = useState('patch');

  const lambda = wavelengthMm(frequencyGHz);
  const spacing = spacingMm / lambda;
  const steerRad = steerDeg * DEG;

  const { pattern, single, metrics } = useMemo(() => {
    const samples = arrayPattern({ elements, spacingWavelengths: spacing, steerRad, elementPattern: element === 'patch' });
    return { pattern: samples, single: arrayPattern({ elements: 1, spacingWavelengths: spacing, elementPattern: element === 'patch' }), metrics: patternMetrics(samples) };
  }, [elements, spacing, steerRad, element]);

  const limit = gratingLobeSpacingLimit(steerRad);
  const grating = elements > 1 && spacing >= limit;
  const phaseStep = -360 * spacing * Math.sin(steerRad);
  const sideLobe = metrics.hasSideLobe ? metrics.sideLobeDb : null;
  const status = grating
    ? { tone: 'danger', label: 'Grating lobe in view' }
    : sideLobe !== null && sideLobe > -10 ? { tone: 'warning', label: `Side lobes at ${sideLobe.toFixed(1)} dB` }
      : { tone: 'success', label: `${metrics.halfPowerBeamwidth.toFixed(0)}° beam` };

  const note = elements === 1
    ? 'One element: the beam is the element pattern itself. Add elements to see the array factor take over.'
    : grating
      ? `At ${spacing.toFixed(2)} λ a second full-strength beam fits into view. Keep the spacing under ${limit.toFixed(2)} λ for this steering angle.`
      : `Spacing is ${spacing.toFixed(2)} λ at ${frequencyGHz.toFixed(1)} GHz. The same ${spacingMm} mm is ${(spacingMm / wavelengthMm(8.5)).toFixed(2)} λ at 8.5 GHz and ${(spacingMm / wavelengthMm(10.5)).toFixed(2)} λ at 10.5 GHz.`;

  return (
    <LabFrame
      title="Add elements, shape the beam"
      status={<StatusPill tone={status.tone}>{status.label}</StatusPill>}
      stage={(
        <div className="ant-stage">
          <PolarPlot
            half title={`${elements}-element row · ${spacing.toFixed(2)} λ spacing`}
            traces={[
              ...(elements > 1 ? [{ samples: single, color: '#7b8290', label: 'one element', dashed: true, width: 1.4 }] : []),
              { samples: pattern, color: '#3bf3a1', label: 'array pattern (dB)', fill: true },
            ]}
            rays={steerDeg !== 0 ? [{ angle: steerDeg, label: `steering direction ${steerDeg}°` }] : []}
            description="Array radiation pattern from minus ninety to plus ninety degrees around broadside."
          />
          <ElementRow elements={elements} spacingLabel={`${spacingMm} mm = ${spacing.toFixed(2)} λ`} phaseStep={phaseStep} />
          <MetricRow items={[
            { label: 'Spacing', value: spacing.toFixed(2), unit: 'λ', tone: grating ? 'danger' : undefined },
            { label: 'Half-power beamwidth', value: metrics.halfPowerBeamwidth.toFixed(1), unit: '°' },
            { label: 'Highest side lobe', value: sideLobe === null ? 'none' : sideLobe.toFixed(1), unit: sideLobe === null ? undefined : 'dB' },
            { label: 'Array gain over one element', value: `+${(10 * Math.log10(elements)).toFixed(1)}`, unit: 'dB' },
            { label: 'Phase step', value: phaseStep.toFixed(0), unit: '°' },
          ]} />
        </div>
      )}
      controls={(
        <>
          <RangeControl label="Elements in the row" value={elements} min={1} max={8} step={1} onChange={setElements} hint="A 2×2 array is a 2-element row in each plane." />
          <RangeControl label="Element spacing" value={spacingMm} min={10} max={45} step={0.5} unit=" mm" onChange={setSpacingMm} />
          <RangeControl label="Frequency" value={frequencyGHz} min={8} max={11} step={0.1} unit=" GHz" onChange={setFrequency} hint="Spacing in wavelengths grows with frequency." />
          <RangeControl label="Steering angle" value={steerDeg} min={-60} max={60} step={1} unit="°" onChange={setSteerDeg} />
          <SegmentedControl label="Element pattern" value={element} onChange={setElement} options={[{ value: 'patch', label: 'Patch (cos θ)' }, { value: 'isotropic', label: 'Isotropic' }]} />
        </>
      )}
      description="The pattern of an array is the pattern of one element multiplied by the array factor. The array factor depends only on the number of elements, their spacing in wavelengths, and the phase step between them."
      formula="AF = sin(Nψ / 2) / (N · sin(ψ / 2))"
      prompt="Keep 2 elements at 21 mm and drag the frequency from 8.5 to 10.5 GHz. Then switch the element pattern to Isotropic to see what the patch was hiding."
      note={note}
    />
  );
};

export default ArrayLab;
