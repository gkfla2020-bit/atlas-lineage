import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import demo from '../data/demo.json';
import { Backdrop, Caption, CountUp, Head, Inset, Reveal, useIn } from '../parts';
import { C, MONO, SANS, STATE_COLOR } from '../theme';

const Y0 = 150, DY = 46, TX = 260;
const END = { live: 980, last: 980, ended: 720, gap: 640 } as const;

/** 2~3. 하나의 선이 18갈래로: 신호 지도(데이터는 아카이브에서) */
export const Signal: React.FC<{ total: number }> = ({ total }) => {
  const f = useCurrentFrame();
  const br = demo.branches as { from: string; to: string; state: 'live' | 'last' | 'ended' | 'gap'; asOf: string | null }[];
  const ck = (a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bell = f < 56;
  const shake = Math.sin(f * 1.4) * 9;
  const yMid = Y0 + ((br.length - 1) * DY) / 2;
  const liveGlow = ck(420, 440) * (1 - ck(530, 545));
  const gapGlow = ck(540, 556) * (1 - ck(640, 660));
  const chip = (n: number, label: string, color: string, delay: number, i: number) => (
    <Reveal delay={delay} x={50} y={0} style={{ position: 'absolute', left: 1480, top: 160 + i * 96, width: 380, border: `2px solid ${color}`, background: 'rgba(8,16,22,.85)', padding: '8px 18px', display: 'flex', alignItems: 'center', gap: 18 }}>
      <CountUp to={n} delay={delay} dur={24} style={{ fontFamily: MONO, fontWeight: 800, fontSize: 56, color, minWidth: 60 }} />
      <span style={{ fontFamily: SANS, fontSize: 22, color: C.text, lineHeight: 1.2 }}>{label}</span>
    </Reveal>
  );
  return (
    <AbsoluteFill>
      <Backdrop />
      <Head n={2} total={total} name="One line, eighteen branches" />
      {bell && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', opacity: 1 - ck(40, 56) }}>
          <div style={{ textAlign: 'center' }}>
            <svg width={300} height={200} viewBox="0 0 160 110" style={{ transform: `rotate(${shake}deg)` }}>
              <g transform="rotate(-24 80 60)">
                <path d="M26 62 C 26 40, 134 40, 134 62" fill="none" stroke={C.cyan} strokeWidth={12} strokeLinecap="round" />
                <path d="M16 58 h26 v26 a6 6 0 0 1 -6 6 h-14 a6 6 0 0 1 -6 -6 z" fill={C.cyan} />
                <path d="M118 58 h26 v26 a6 6 0 0 1 -6 6 h-14 a6 6 0 0 1 -6 -6 z" fill={C.cyan} />
              </g>
              <path d="M6 22 q-6 12 0 24" fill="none" stroke={C.cyan} strokeWidth={4} strokeLinecap="round" opacity={0.5 + 0.5 * Math.sin(f * 0.8)} />
              <path d="M154 22 q6 12 0 24" fill="none" stroke={C.cyan} strokeWidth={4} strokeLinecap="round" opacity={0.5 + 0.5 * Math.sin(f * 0.8)} />
            </svg>
            <div style={{ fontFamily: MONO, fontSize: 56, fontWeight: 800, color: C.cyan, letterSpacing: 8 }}>DIAL 1998</div>
          </div>
        </div>
      )}
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {/* 시작점 */}
        <g opacity={ck(40, 60)}>
          <rect x={60} y={yMid - 55} width={170} height={110} fill="#06161c" stroke={C.cyan} strokeWidth={3} />
          <text x={145} y={yMid - 8} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={28} fill={C.cyan}>DAEWOO</text>
          <text x={145} y={yMid + 28} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={30} fill={C.amber}>1998</text>
        </g>
        <line x1={230} y1={yMid} x2={230 + (TX - 230) * ck(54, 66)} y2={yMid} stroke={C.cyan} strokeWidth={4} />
        <line x1={TX} y1={Y0} x2={TX} y2={Y0 + (Y0 + (br.length - 1) * DY - Y0) * ck(60, 96)} stroke={C.cyan} strokeWidth={4} />
        {br.map((b, i) => {
          const y = Y0 + i * DY;
          const d = 66 + i * 5;
          const p = ck(d, d + 26);
          const ex = TX + (END[b.state] - TX) * p;
          const col = STATE_COLOR[b.state];
          const live = b.state === 'live';
          const glow = live ? liveGlow : 0;
          const phase = (f * 5 + i * 41) % (END[b.state] - TX);
          const tail = b.state === 'ended' ? `× ended ${b.asOf?.slice(0, 7) ?? ''}` : b.state === 'gap' ? '[GAP] no verified successor' : b.to;
          const suffix = b.state === 'last' ? `last verified ${b.asOf?.slice(0, 4)}` : '';
          return (
            <g key={i}>
              <line x1={TX} y1={y} x2={ex} y2={y} stroke={col} strokeWidth={live ? 3 + glow * 4 : 2.4} strokeDasharray={b.state === 'gap' ? '7 8' : undefined} opacity={b.state === 'last' ? 0.8 : 1} style={{ filter: live ? `drop-shadow(0 0 ${4 + glow * 10}px ${C.cyan})` : undefined }} />
              {live && p >= 1 && f > d + 40 && <circle cx={TX + phase} cy={y} r={5} fill="#ffffff" opacity={0.9} />}
              <text x={TX + 22} y={y - 8} fontFamily={SANS} fontSize={15} fill={C.sub} opacity={p}>{b.from}</text>
              <text x={END[b.state] + 16} y={y + 7} fontFamily={MONO} fontWeight={b.state === 'gap' ? 400 : 700} fontSize={b.state === 'gap' ? 19 : 22} fill={b.state === 'gap' ? C.gray : col} opacity={p}>{tail}{suffix && <tspan dx={12} fontFamily={SANS} fontSize={16} fontWeight={400} fill={C.sub}>{suffix}</tspan>}</text>
              {b.state === 'gap' && gapGlow > 0 && <rect x={END.gap + 8} y={y - 17} width={400} height={32} fill="none" stroke={C.amber} strokeWidth={2} opacity={gapGlow} />}
            </g>
          );
        })}
      </svg>
      {chip(demo.counts.live, 'live in 2026 (verified)', C.cyan, 380, 0)}
      {chip(demo.counts.last, 'last verified earlier', C.yellow, 398, 1)}
      {chip(demo.counts.ended, 'ended (liquidated)', C.red, 416, 2)}
      {chip(demo.counts.gap, 'no record: left blank', C.gray, 434, 3)}
      <Reveal delay={600} style={{ position: 'absolute', left: 1480, top: 560, width: 380 }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, color: C.amber, lineHeight: 1.2 }}>No line without a source.</div>
      </Reveal>
      <Inset src="footage/S3.mp4" x={1480} y={640} w={380} label="real app recording" delay={470} />
      <Caption items={[{ text: 'Dial 1998. One line: Daewoo. And it splits.', from: 22, to: 190 }, { text: 'Eighteen records. Eight still carry a signal in 2026.', from: 384, to: 560 }, { text: 'Five end in a gap. We don’t draw a line we can’t source.', from: 560, to: 760 }]} />
    </AbsoluteFill>
  );
};
