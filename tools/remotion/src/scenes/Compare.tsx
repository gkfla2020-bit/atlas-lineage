import React from 'react';
import { AbsoluteFill } from 'remotion';
import demo from '../data/demo.json';
import { Backdrop, Caption, Head, Pill, Reveal } from '../parts';
import { C, MONO, SANS } from '../theme';

/** 5. 같은 근거 원칙: SEC 공시와 서울경제 기사 인용 */
export const Compare: React.FC<{ total: number }> = ({ total }) => {
  const { us, kr } = demo.compare;
  const card = (badge: string, color: string, event: string, title: string, meta: string, quote: string, chars: number, delay: number, x: number, left: number) => (
    <Reveal delay={delay} x={x} y={0} style={{ position: 'absolute', left, top: 170, width: 800, minHeight: 500, background: 'rgba(8,16,22,.9)', border: `2px solid ${C.line}`, padding: '26px 32px' }}>
      <Pill color={color}>{badge}</Pill>
      <div style={{ fontFamily: MONO, fontSize: 20, color: C.sub, margin: '16px 0 6px' }}>{event}</div>
      <div style={{ fontFamily: SANS, fontSize: 38, fontWeight: 800, color: C.text, lineHeight: 1.2 }}>{title}</div>
      <div style={{ fontFamily: MONO, fontSize: 19, color: C.sub, margin: '8px 0 20px' }}>{meta}</div>
      <div style={{ fontFamily: SANS, fontSize: 26, lineHeight: 1.5, color: C.text, borderLeft: `6px solid ${C.amber}`, background: 'rgba(255,180,58,.06)', padding: '14px 20px' }}>“{quote}”</div>
      <div style={{ fontFamily: MONO, fontSize: 17, color: C.sub, marginTop: 12 }}>Verbatim · {chars} characters (max 200)</div>
    </Reveal>
  );
  return (
    <AbsoluteFill>
      <Backdrop />
      <Head n={4} total={total} name="Same rule for U.S. filings" />
      {card('U.S. SEC FILING', '#7fb4ff', us.event, us.company, `Form ${us.form} · filed ${us.filed}`, us.quote, us.chars, 22, -80, 110)}
      {card('SEOUL ECONOMIC DAILY', C.amber, kr.event, kr.headline, `${kr.published} · ${kr.reporter}`, kr.quote, kr.chars, 40, 80, 1010)}
      <Reveal delay={60} style={{ position: 'absolute', left: 910, top: 420, fontFamily: MONO, fontSize: 64, color: C.sub }}>×</Reveal>
      <Reveal delay={110} style={{ position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center' }}>
        <span style={{ fontFamily: SANS, fontSize: 34, fontWeight: 700, color: C.amber }}>Both quotes are verbatim. Nothing is paraphrased.</span>
      </Reveal>
      <Caption items={[{ text: 'Same discipline for U.S. filings: Enron’s SEC 8-K beside a Seoul Economic Daily report', from: 24, to: 220 }]} />
    </AbsoluteFill>
  );
};
