import React from 'react';
import {Composition} from 'remotion';
import {ChoiceCliffhanger, ScriptProps} from './ChoiceCliffhanger';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="ChoiceCliffhanger"
    component={ChoiceCliffhanger as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={1200}
    defaultProps={{} as unknown as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const p = props as unknown as ScriptProps;
      return {durationInFrames: p.durationInFrames ?? 1200, fps: p.fps ?? 30};
    }}
  />
);
