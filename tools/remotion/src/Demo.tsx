import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { Opening } from './scenes/Opening';
import { Signal } from './scenes/Signal';
import { Evidence } from './scenes/Evidence';
import { Compare } from './scenes/Compare';
import { Refusal } from './scenes/Refusal';
import { Flow } from './scenes/Flow';
import { Kiro } from './scenes/Kiro';
import { Close } from './scenes/Close';
import { C, MONO, sec } from './theme';

const TRANS = 12;
/** 내레이션 파일과 장면 안 시작 프레임. 파일은 prep.mjs가 합성 음성(초안)으로 채운다. 사람 녹음으로 교체하면 된다. */
type Narr = { file: string; at: number };
const SCENES: { id: string; frames: number; C: React.FC<{ total: number }>; narr: Narr[] }[] = [
  { id: 'opening', frames: sec(9), C: Opening, narr: [{ file: 'S1', at: 18 }] },
  { id: 'signal', frames: sec(28), C: Signal, narr: [{ file: 'S2', at: 18 }, { file: 'S3', at: 378 }] },
  { id: 'evidence', frames: sec(14), C: Evidence, narr: [{ file: 'S4', at: 18 }] },
  { id: 'compare', frames: sec(12), C: Compare, narr: [{ file: 'S5', at: 18 }] },
  { id: 'refusal', frames: sec(11), C: Refusal, narr: [{ file: 'S6', at: 18 }] },
  { id: 'flow', frames: sec(22), C: Flow, narr: [{ file: 'S7', at: 18 }, { file: 'S8', at: 378 }] },
  { id: 'kiro', frames: sec(28), C: Kiro, narr: [{ file: 'S9', at: 18 }] },
  { id: 'close', frames: sec(6), C: Close, narr: [{ file: 'S10', at: 24 }] },
];
export const demoFrames = SCENES.reduce((a, s) => a + s.frames, 0) - TRANS * (SCENES.length - 1);

export const Demo: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <TransitionSeries>
      {SCENES.flatMap((s, i) => {
        const items = [
          <TransitionSeries.Sequence key={s.id} durationInFrames={s.frames}>
            <s.C total={SCENES.length - 1} />
            {s.narr.map((n) => (
              <Sequence key={n.file} from={n.at}>
                <Audio src={staticFile(`audio/${n.file}.wav`)} />
              </Sequence>
            ))}
          </TransitionSeries.Sequence>,
        ];
        if (i < SCENES.length - 1) items.push(<TransitionSeries.Transition key={`t${i}`} presentation={fade()} timing={linearTiming({ durationInFrames: TRANS })} />);
        return items;
      })}
    </TransitionSeries>
    <div style={{ position: 'absolute', left: 60, bottom: 14, fontFamily: MONO, fontSize: 15, color: '#ff6b6b', opacity: 0.9 }}>PROTOTYPE · Remotion (evaluation use only) · synthetic voice</div>
  </AbsoluteFill>
);
