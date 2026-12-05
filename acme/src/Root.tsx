import React from 'react';
import {Composition, staticFile, type CalculateMetadataFunction} from 'remotion';
import {measureText} from '@remotion/layout-utils';
import {ACME, type AcmeProps} from './Video';
import {direct} from './director/director';
import {layoutLine, type Measure} from './director/layout';
import {loadAllFonts} from './engine/fonts';
import type {Analysis} from './engine/types';
import {LabRoot} from './lab/Lab';

const measure: Measure = (text, fontFamily, fontWeight, fontSize) => measureText({text, fontFamily, fontWeight, fontSize}).width;

/** Load the song analysis, direct it, and lay out every line once (fonts loaded, so measurements are real). */
const calculateMetadata: CalculateMetadataFunction<AcmeProps> = async ({props}) => {
  const res = await fetch(staticFile(`projects/${props.project}/analysis.json`));
  if (!res.ok) throw new Error(`projects/${props.project}/analysis.json not found: run the analysis first`);
  const analysis = (await res.json()) as Analysis;
  await loadAllFonts();
  await document.fonts.ready;
  const plan = direct(analysis, props.profile);
  const layouts = analysis.lines.map((line, li) => {
    const lp = plan.shots.flatMap((s) => s.lines).find((l) => l.index === li);
    return lp ? layoutLine(line, lp.layout, plan.fonts, plan.maxSize, lp.anchorY, measure) : null;
  });
  const fps = props.fps ?? plan.fps;
  return {fps, durationInFrames: Math.ceil(analysis.duration * fps), props: {...props, analysis, plan, layouts}};
};

const base: AcmeProps = {project: 'demo', profile: 'poetic', particles: true, showSafe: false, audio: true};

export const RemotionRoot: React.FC = () => (
  <>
    {(['poetic', 'luxury', 'pulse'] as const).map((profile) => (
      <Composition
        key={profile}
        id={`ACME-${profile}`}
        component={ACME}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={900}
        defaultProps={{...base, profile}}
        calculateMetadata={calculateMetadata}
      />
    ))}
    <LabRoot />
  </>
);
