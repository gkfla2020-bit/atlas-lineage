import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Backdrop, Reveal, useIn } from '../parts';
import { C, MONO, SANS } from '../theme';

export const Close: React.FC<{ total: number }> = () => {
  const word = 'ATLAS LINEAGE'.split('');
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <Backdrop />
      <div style={{ position: 'relative' }}>
        <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 110, letterSpacing: 10, color: C.amber, display: 'flex', justifyContent: 'center' }}>
          {word.map((ch, i) => <Letter key={i} ch={ch} delay={i * 2} />)}
        </div>
        <Reveal delay={40}><div style={{ fontFamily: SANS, fontSize: 52, color: C.text, marginTop: 24 }}>Daewoo ended. The signal didn&apos;t.</div></Reveal>
        <Reveal delay={70}><div style={{ fontFamily: MONO, fontSize: 24, color: C.sub, marginTop: 40 }}>Built at Seoul Economic Daily · Kiroween 2026 · Resurrection</div></Reveal>
      </div>
    </AbsoluteFill>
  );
};
const Letter: React.FC<{ ch: string; delay: number }> = ({ ch, delay }) => {
  const p = useIn(delay, 14);
  return <span style={{ display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * 40}px)`, whiteSpace: 'pre' }}>{ch}</span>;
};
