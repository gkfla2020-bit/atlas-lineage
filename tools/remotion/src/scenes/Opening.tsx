import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import demo from '../data/demo.json';
import { Backdrop, Caption, CountUp, Head, Reveal } from '../parts';
import { C, MONO, SANS } from '../theme';

/** 1. 훅: 질문과 근거 있는 사실 3개(제목에서 읽은 수치) */
export const Opening: React.FC<{ total: number }> = ({ total }) => {
  const f = useCurrentFrame();
  const o = demo.opening;
  const line = interpolate(f, [150, 240], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const stat = (n: React.ReactNode, label: string, delay: number, color: string = C.cyan) => (
    <Reveal delay={delay} x={60} y={0} style={{ display: 'flex', alignItems: 'baseline', gap: 22, borderLeft: `4px solid ${color}`, padding: '8px 0 8px 24px', marginBottom: 26 }}>
      <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 96, color, minWidth: 190 }}>{n}</span>
      <span style={{ fontFamily: SANS, fontSize: 30, color: C.text, lineHeight: 1.25, maxWidth: 420 }}>{label}</span>
    </Reveal>
  );
  return (
    <AbsoluteFill>
      <Backdrop />
      <Head n={1} total={total} name="The question" />
      <div style={{ position: 'absolute', left: 110, top: 220, width: 960, fontFamily: SANS, color: C.text }}>
        <Reveal delay={6}><div style={{ fontSize: 44, color: C.sub, marginBottom: 10 }}>In 1999,</div></Reveal>
        <Reveal delay={16}><div style={{ fontSize: 78, fontWeight: 800, lineHeight: 1.08 }}>Korea&apos;s {o.rankText}<br />business group<br />came apart.</div></Reveal>
        <Reveal delay={62} style={{ marginTop: 44 }}><div style={{ fontSize: 96, fontWeight: 800, color: C.amber, lineHeight: 1.05 }}>Where did its<br />pieces go?</div></Reveal>
      </div>
      <div style={{ position: 'absolute', left: 1130, top: 250, width: 700 }}>
        {stat(<CountUp to={o.affiliates} delay={50} dur={30} />, 'affiliates in 1998', 40)}
        {stat(<span>#2</span>, 'among Korean business groups', 64, C.amber)}
        {stat(<CountUp to={o.workout} delay={110} dur={26} />, `affiliates placed under creditor workout, ${o.workoutDate}`, 92, C.red)}
        <Reveal delay={130}><div style={{ fontFamily: MONO, fontSize: 20, color: C.sub, marginTop: 6 }}>Source: Seoul Economic Daily archive</div></Reveal>
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <path d="M1140 560 H1900" stroke={C.cyan} strokeWidth={4} strokeDasharray="10 8" strokeDashoffset={-f * 4} opacity={line * 0.0} />
      </svg>
      <Caption items={[{ text: 'Where did Daewoo’s pieces go?', from: 30, to: 230 }]} />
    </AbsoluteFill>
  );
};
