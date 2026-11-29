import React from 'react';
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from 'remotion';
import { Backdrop, Caption, Head, Inset, Pill, Poster, Reveal } from '../parts';
import { C, MONO, SANS } from '../theme';

const NODES = [
  { k: 'HOOK', title: 'Question card', sub: 'one question, a sourced answer', color: C.amber },
  { k: 'ACT I', title: '1998 terminal', sub: 'the breakup, 1998-2000', color: C.yellow },
  { k: 'ACT II', title: 'Signal view', sub: 'the journey to 2026', color: C.cyan },
  { k: 'ACT III', title: '2026 map', sub: 'the arrival, today', color: C.green },
];

/** 7~8. 화면 구조: 한 정보는 한 화면에. 같은 엔진이 웹, SSH, telnet에 */
export const Flow: React.FC<{ total: number }> = ({ total }) => {
  const f = useCurrentFrame();
  const ck = (a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill>
      <Backdrop />
      <Head n={6} total={total} name="One fact, one screen" />
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {[0, 1, 2].map((i) => {
          const x1 = 90 + i * 455 + 400, x2 = 90 + (i + 1) * 455, p = ck(50 + i * 25, 72 + i * 25);
          return (
            <g key={i}>
              <line x1={x1} y1={195} x2={x1 + (x2 - x1) * p} y2={195} stroke={C.sub} strokeWidth={3} />
              {p > 0.95 && <polygon points={`${x2},195 ${x2 - 14},186 ${x2 - 14},204`} fill={C.sub} />}
            </g>
          );
        })}
      </svg>
      {NODES.map((n, i) => (
        <Reveal key={i} delay={20 + i * 22} y={30} style={{ position: 'absolute', left: 90 + i * 455, top: 120, width: 400, height: 150, border: `3px solid ${n.color}`, background: 'rgba(8,16,22,.9)', padding: '14px 20px' }}>
          <div style={{ fontFamily: MONO, fontSize: 17, letterSpacing: 3, color: n.color, fontWeight: 700 }}>{n.k}</div>
          <div style={{ fontFamily: SANS, fontSize: 36, fontWeight: 800, color: C.text }}>{n.title}</div>
          <div style={{ fontFamily: SANS, fontSize: 20, color: C.sub }}>{n.sub}</div>
        </Reveal>
      ))}
      <Reveal delay={120} style={{ position: 'absolute', left: 545, top: 292, width: 400, display: 'flex', gap: 10, alignItems: 'center' }}>
        <Pill color={C.amber} style={{ fontSize: 18 }}>Web</Pill>
        <Pill color={C.amber} style={{ fontSize: 18 }}>SSH</Pill>
        <Pill color={C.amber} style={{ fontSize: 18 }}>telnet</Pill>
        <span style={{ fontFamily: SANS, fontSize: 18, color: C.sub }}>same engine</span>
      </Reveal>
      <Inset src="footage/S7.mp4" x={100} y={400} w={800} label="terminal: the breakup screen (web)" delay={30} />
      <Sequence durationInFrames={372}>
        <Poster src="footage/S8-still.png" x={1010} y={400} w={800} label="next: the 2026 map" delay={60} />
      </Sequence>
      <Inset src="footage/S8.mp4" x={1010} y={400} w={800} label="TO 2026: records become a map" delay={360} startFrom={0} />
      <Caption items={[{ text: 'The same engine answers on the web, over SSH and over telnet', from: 24, to: 250 }, { text: 'Then step into 2026, where the same records become a map', from: 384, to: 540 }]} />
    </AbsoluteFill>
  );
};
