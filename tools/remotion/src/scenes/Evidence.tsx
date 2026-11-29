import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import demo from '../data/demo.json';
import { Backdrop, Caption, Head, Inset, Reveal } from '../parts';
import { C, MONO, SANS } from '../theme';

const DY = 100, Y0 = 170;

/** 4. 한 계열사의 근거 사슬(대우조선해양 → 한화오션)과 원문 기사 카드 */
export const Evidence: React.FC<{ total: number }> = ({ total }) => {
  const f = useCurrentFrame();
  const ch = demo.chain;
  const nodes = [{ date: '1998', title: 'An affiliate of the Daewoo Group', source: ch.name, reporter: '', ownerChange: false }, ...ch.steps];
  const lineP = interpolate(f, [30, 30 + nodes.length * 18], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const card = ch.originalCard;
  return (
    <AbsoluteFill>
      <Backdrop />
      <Head n={3} total={total} name="Every step has a source" />
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <line x1={90} y1={Y0} x2={90} y2={Y0 + (nodes.length - 1) * DY * lineP} stroke={C.cyan} strokeWidth={4} />
      </svg>
      {nodes.map((n, i) => (
        <Reveal key={i} delay={30 + i * 18} x={-40} y={0} style={{ position: 'absolute', left: 60, top: Y0 - 22 + i * DY, width: 900 }}>
          <div style={{ display: 'flex', gap: 28, alignItems: 'flex-start' }}>
            <div style={{ width: 28, height: 28, borderRadius: 14, background: n.ownerChange ? C.cyan : '#0c141c', border: `4px solid ${C.cyan}`, marginTop: 4 }} />
            <div>
              <div style={{ fontFamily: MONO, fontSize: 22, color: C.amber, fontWeight: 700 }}>{n.date}</div>
              <div style={{ fontFamily: SANS, fontSize: 27, fontWeight: 700, color: n.ownerChange ? C.cyan : C.text, lineHeight: 1.2 }}>{n.title}</div>
              {i > 0 && <div style={{ fontFamily: MONO, fontSize: 15, color: C.sub, marginTop: 3 }}>[{n.source}] {n.reporter}</div>}
            </div>
          </div>
        </Reveal>
      ))}
      <Reveal delay={30 + nodes.length * 18 + 8} y={30} style={{ position: 'absolute', left: 60, top: Y0 - 22 + nodes.length * DY + 6, width: 900, border: `2px solid ${C.cyan}`, background: 'rgba(62,232,255,.07)', padding: '12px 22px' }}>
        <div style={{ fontFamily: MONO, fontSize: 16, letterSpacing: 3, color: C.cyan }}>TODAY (AS RECORDED)</div>
        <div style={{ fontFamily: SANS, fontSize: 52, fontWeight: 800, color: '#fff' }}>{ch.today}</div>
        <div style={{ fontFamily: MONO, fontSize: 17, color: C.sub }}>verified {ch.asOf?.slice(0, 7)} · {ch.ownerChanges} owner changes · {ch.sources} sources</div>
      </Reveal>
      <Inset src="footage/S4.mp4" x={1060} y={120} w={760} label="real app: click a line, lineage, original" delay={24} />
      <Reveal delay={125} y={40} style={{ position: 'absolute', left: 1060, top: 600, width: 760, background: C.paper, color: C.ink, padding: '20px 28px', boxShadow: '0 24px 60px rgba(0,0,0,.55)' }}>
        <div style={{ fontFamily: MONO, fontSize: 15, letterSpacing: 2, color: '#7a6a4a' }}>ORIGINAL ARTICLE · {card.publisher}</div>
        <div style={{ fontFamily: SANS, fontSize: 28, fontWeight: 800, lineHeight: 1.25, margin: '6px 0 8px' }}>{card.headline}</div>
        <div style={{ fontFamily: SANS, fontSize: 21, lineHeight: 1.5, borderLeft: `5px solid ${C.amber}`, paddingLeft: 14 }}>“{card.excerpt}”</div>
        <div style={{ fontFamily: MONO, fontSize: 15, color: '#7a6a4a', marginTop: 8 }}>Verbatim excerpt · {card.chars} characters (max 200) · Korean original</div>
      </Reveal>
      <Caption items={[{ text: 'Every step cites a Seoul Economic Daily article', from: 22, to: 190 }]} />
    </AbsoluteFill>
  );
};
