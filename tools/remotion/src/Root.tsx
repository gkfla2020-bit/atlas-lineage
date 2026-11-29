import React from 'react';
import { Composition } from 'remotion';
import { Demo, demoFrames } from './Demo';
import { FPS } from './theme';

export const Root: React.FC = () => (
  <Composition id="Demo" component={Demo} width={1920} height={1080} fps={FPS} durationInFrames={demoFrames} />
);
