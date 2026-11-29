import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import demo from '../data/demo.json';
import { Backdrop, Caption, Head, Inset, Reveal } from '../parts';
import { C, MONO, SANS } from '../theme';

/** 6. 증명하지 못하면 거절한다: 실제 엔진 출력 */
export const Refusal: React.FC<{ total: number }> = ({ total }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cmd = 'TRACE 9999';
  const typed = Math.max(0, Math.min(cmd.length, Math.floor((f - 24) / 3)));
  const lines = demo.refusal;
  const shown = Math.max(0, Math.floor((f - 70) / 10));
  const stamp = spring({ frame: f - 150, fps, config: { damping: 9, mass: 0.7 } });
  const stampScale = interpolate(stamp, [0, 1], [2.4, 1]);
  return (
    <AbsoluteFill>
      <Backdrop />
      <Head n={5} total={total} name="Says so when it can't prove" />
      <Reveal delay={10} y={30} style={{ position: 'absolute', left: 90, top: 150, width: 1040, minHeight: 640, background: '#050403', border: `2px solid ${C.line}`, padding: '28px 34px', fontFamily: MONO, fontSize: 25, lineHeight: 1.5, color: C.amber }}>
        <div>ATLAS&gt; {cmd.slice(0, typed)}<span style={{ opacity: f % 20 < 10 ? 1 : 0 }}>█</span></div>
        {lines.slice(0, shown).map((l, i) => (
          <div key={i} style={{ whiteSpace: 'pre-wrap', color: i === 0 ? '#050403' : C.text, background: i === 0 ? C.amber : undefined, fontWeight: i === 0 ? 700 : 400 }}>{l}</div>
        ))}
      </Reveal>
      <div style={{ position: 'absolute', left: 1230, top: 230, width: 620, textAlign: 'center' }}>
        <div style={{ display: 'inline-block', transform: `rotate(-6deg) scale(${stampScale})`, opacity: stamp, border: `8px solid ${C.red}`, color: C.red, fontFamily: MONO, fontWeight: 800, fontSize: 62, padding: '10px 28px', letterSpacing: 2 }}>NOT IN ARCHIVE</div>
        <Reveal delay={190} style={{ marginTop: 36 }}>
          <div style={{ fontFamily: SANS, fontSize: 30, color: C.text, lineHeight: 1.3 }}>It would rather say nothing<br />than invent a link.</div>
        </Reveal>
      </div>
      <Inset src="footage/S6.mp4" x={1270} y={580} w={540} label="real app recording" delay={200} />
      <Caption items={[{ text: 'Ask for something it can’t prove, and it says so', from: 24, to: 160 }]} />
    </AbsoluteFill>
  );
};
