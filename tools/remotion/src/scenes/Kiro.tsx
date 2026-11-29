import React from 'react';
import { AbsoluteFill } from 'remotion';
import demo from '../data/demo.json';
import { Backdrop, Caption, CountUp, Head, Reveal } from '../parts';
import { C, MONO, SANS } from '../theme';

// 아래 사례는 docs/DEVLOG.md의 2026-11-20 기록 그대로다.
const CATCHES = [
  { rule: 'Steering: never cite an unfetched URL', effect: 'Two search-result links answered 404; the only source for one company was dropped', ref: 'DEVLOG #1' },
  { rule: 'Steering: never infer a successor', effect: 'A well-known successor that no fetched article states got no edge in the graph', ref: 'DEVLOG #4' },
  { rule: 'Steering: roles follow the source', effect: '"Founder" stayed empty: articles say "the late Chairman" or "former Chairman"', ref: 'DEVLOG #3' },
  { rule: 'Validator + save hook: excerpt length', effect: 'A 31-word sentence was cut to a verbatim 29-word excerpt', ref: 'DEVLOG #5' },
];

/** 9. Kiro가 한 일: 수량은 .kiro 파일에서 셈, 사례는 DEVLOG */
export const Kiro: React.FC<{ total: number }> = ({ total }) => {
  const k = demo.kiro;
  const rows = [
    { n: k.specs, label: 'specs', sub: 'requirements before code', d: 50 },
    { n: k.steering, label: 'steering files', sub: 'rules the agent must follow', d: 140 },
    { n: k.hooks, label: 'agent hooks', sub: 'validate on every save', d: 290 },
    { n: k.mcpTools, label: `MCP tools (${k.mcpServers} server)`, sub: 'the archive as an agent tool', d: 380 },
    { n: k.propertyTestFiles, label: 'property-test files', sub: 'fast-check on terminal input', d: 450 },
  ];
  return (
    <AbsoluteFill>
      <Backdrop />
      <Head n={7} total={total} name="What Kiro did here" />
      {rows.map((r, i) => (
        <Reveal key={i} delay={r.d} x={-40} y={0} style={{ position: 'absolute', left: 90, top: 150 + i * 118, display: 'flex', alignItems: 'baseline', gap: 26 }}>
          <CountUp to={r.n} delay={r.d} dur={22} style={{ fontFamily: MONO, fontWeight: 800, fontSize: 92, color: C.cyan, minWidth: 130, textAlign: 'right' }} />
          <div>
            <div style={{ fontFamily: SANS, fontSize: 34, fontWeight: 700, color: C.text }}>{r.label}</div>
            <div style={{ fontFamily: SANS, fontSize: 20, color: C.sub }}>{r.sub}</div>
          </div>
        </Reveal>
      ))}
      <Reveal delay={170} style={{ position: 'absolute', left: 820, top: 140, fontFamily: MONO, fontSize: 18, letterSpacing: 3, color: C.amber }}>REAL ERRORS IT STOPPED (2026-11-20 LOG)</Reveal>
      {CATCHES.map((c, i) => (
        <Reveal key={i} delay={200 + i * 70} x={60} y={0} style={{ position: 'absolute', left: 820, top: 190 + i * 142, width: 1020, borderLeft: `6px solid ${C.amber}`, background: 'rgba(8,16,22,.85)', padding: '10px 22px' }}>
          <div style={{ fontFamily: MONO, fontSize: 21, fontWeight: 700, color: C.cyan }}>{c.rule}</div>
          <div style={{ fontFamily: SANS, fontSize: 26, color: C.text, lineHeight: 1.25, margin: '4px 0' }}>{c.effect}</div>
          <div style={{ fontFamily: MONO, fontSize: 15, color: C.sub }}>{c.ref} · docs/DEVLOG.md</div>
        </Reveal>
      ))}
      <Reveal delay={560} style={{ position: 'absolute', left: 820, top: 770, width: 1020, height: 150, border: `3px dashed ${C.line}`, display: 'grid', placeItems: 'center', fontFamily: SANS, fontSize: 26, color: C.sub }}>
        Kiro screen recording goes here (prototype placeholder)
      </Reveal>
      <Reveal delay={600} style={{ position: 'absolute', left: 90, top: 770 }}>
        <div style={{ fontFamily: SANS, fontSize: 28, color: C.text, lineHeight: 1.35 }}>All of it lives in the repository&apos;s<br /><b style={{ color: C.amber, fontFamily: MONO }}>.kiro</b> folder and <b style={{ color: C.amber, fontFamily: MONO }}>docs/kiro</b></div>
      </Reveal>
      <Caption items={[{ text: 'Kiro kept this archive honest.', from: 22, to: 140 }, { text: 'Steering stopped us from citing links we never fetched', from: 200, to: 420 }, { text: 'Hooks validate every save. MCP lets the agent query the archive.', from: 460, to: 700 }]} />
    </AbsoluteFill>
  );
};
