import React from 'react';
import {Composition} from 'remotion';
import {ChoiceCliffhanger, ScriptProps} from './ChoiceCliffhanger';
import {CartoonCliffhanger, Episode} from './cartoon/CartoonCliffhanger';
import {RigLineup, RigPreview, PREVIEW_STEPS, STEP} from './cartoon/RigPreview';

type AnyProps = Record<string, unknown>;

export const RemotionRoot: React.FC = () => (
  <>
    {/* 2D cutout cartoon series (current choice-cliffhanger format) */}
    <Composition
      id="CartoonCliffhanger"
      component={CartoonCliffhanger as unknown as React.FC<AnyProps>}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={1350}
      defaultProps={{} as AnyProps}
      calculateMetadata={({props}) => {
        const p = props as unknown as Episode;
        return {durationInFrames: p.durationInFrames ?? 1350, fps: p.fps ?? 30};
      }}
    />
    {/* rig turntable: every expression + pose */}
    <Composition id="RigPreview" component={RigPreview} width={1080} height={1920} fps={30} durationInFrames={PREVIEW_STEPS.length * STEP} />
    {/* any characters + poses side by side: npx remotion still RigLineup out.png --props='{"items":[…]}' */}
    <Composition id="RigLineup" component={RigLineup as unknown as React.FC<AnyProps>} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={{} as AnyProps} />
    {/* legacy first-person POV format (used by the 2026-12-20 Mike short) */}
    <Composition
      id="ChoiceCliffhanger"
      component={ChoiceCliffhanger as unknown as React.FC<AnyProps>}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={1200}
      defaultProps={{} as AnyProps}
      calculateMetadata={({props}) => {
        const p = props as unknown as ScriptProps;
        return {durationInFrames: p.durationInFrames ?? 1200, fps: p.fps ?? 30};
      }}
    />
  </>
);
