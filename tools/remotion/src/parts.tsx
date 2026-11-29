import React from 'react';
import { AbsoluteFill, Img, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, MONO, SANS } from './theme';

export const useIn = (delay = 0, damping = 18) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping } });
};

export const Reveal: React.FC<{ delay?: number; y?: number; x?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ delay = 0, y = 24, x = 0, children, style }) => {
  const p = useIn(delay);
  return <div style={{ opacity: p, transform: `translate(${(1 - p) * x}px, ${(1 - p) * y}px)`, ...style }}>{children}</div>;
};

export const CountUp: React.FC<{ to: number; delay?: number; dur?: number; style?: React.CSSProperties }> = ({ to, delay = 0, dur = 24, style }) => {
  const f = useCurrentFrame();
  const v = interpolate(f, [delay, delay + dur], [0, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <span style={style}>{Math.round(v)}</span>;
};

export const Backdrop: React.FC = () => {
  const f = useCurrentFrame();
  const shift = (f * 0.2) % 48;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(1300px 760px at 72% 18%, #0e1e29 0%, ${C.bg} 62%)` }}>
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${C.line} 1.6px, transparent 1.7px)`, backgroundSize: '48px 48px', backgroundPosition: `${shift}px ${shift}px`, opacity: 0.5 }} />
    </AbsoluteFill>
  );
};

/** 장면 머리글: 왼쪽 브랜드, 오른쪽 장면 번호와 이름 */
export const Head: React.FC<{ n: number; total: number; name: string }> = ({ n, total, name }) => {
  const p = useIn(0);
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: 38, display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 20, letterSpacing: 2, opacity: p }}>
      <span style={{ color: C.amber, fontWeight: 700 }}>ATLAS LINEAGE</span>
      <span style={{ color: C.sub }}>{String(n).padStart(2, '0')} / {String(total).padStart(2, '0')} · {name}</span>
    </div>
  );
};

export type Cap = { text: string; from: number; to: number };
export const Caption: React.FC<{ items: Cap[] }> = ({ items }) => {
  const f = useCurrentFrame();
  const it = items.find((i) => f >= i.from && f < i.to);
  if (!it) return null;
  const o = Math.min(interpolate(f, [it.from, it.from + 8], [0, 1], { extrapolateRight: 'clamp' }), interpolate(f, [it.to - 8, it.to], [1, 0], { extrapolateLeft: 'clamp' }));
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 44, display: 'flex', justifyContent: 'center', opacity: o, transform: `translateY(${(1 - o) * 10}px)` }}>
      <div style={{ background: 'rgba(5,4,3,.88)', border: `2px solid ${C.cyan}`, padding: '12px 28px', fontFamily: SANS, fontWeight: 700, fontSize: 34, color: C.text, maxWidth: 1560, textAlign: 'center', lineHeight: 1.25 }}>{it.text}</div>
    </div>
  );
};

/** 실제 앱 녹화를 담은 작은 창: "프로젝트가 실제로 동작하는 모습" 규정을 인포그래픽 안에서 충족한다. */
export const Inset: React.FC<{ src: string; x: number; y: number; w: number; label: string; delay?: number; startFrom?: number }> = ({ src, x, y, w, label, delay = 0, startFrom = 0 }) => {
  const p = useIn(delay, 16);
  const h = Math.round(((w - 4) * 9) / 16);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, opacity: p, transform: `translateY(${(1 - p) * 34}px)` }}>
      <div style={{ border: `2px solid ${C.line}`, borderRadius: 10, overflow: 'hidden', background: '#000', boxShadow: '0 22px 60px rgba(0,0,0,.65)' }}>
        <div style={{ height: 28, background: '#101a22', display: 'flex', alignItems: 'center', gap: 7, padding: '0 12px', fontFamily: MONO, fontSize: 14, color: C.sub }}>
          <span style={{ width: 9, height: 9, borderRadius: 5, background: C.red }} />
          <span style={{ width: 9, height: 9, borderRadius: 5, background: C.amber }} />
          <span style={{ width: 9, height: 9, borderRadius: 5, background: C.green }} />
          <span style={{ marginLeft: 8 }}>{label}</span>
        </div>
        <OffthreadVideo src={staticFile(src)} startFrom={startFrom} muted style={{ width: w - 4, height: h, display: 'block', objectFit: 'cover' }} />
      </div>
    </div>
  );
};

export const Pill: React.FC<{ color: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ color, children, style }) => (
  <span style={{ display: 'inline-block', border: `2px solid ${color}`, color, fontFamily: MONO, fontWeight: 700, fontSize: 20, padding: '4px 14px', borderRadius: 4, ...style }}>{children}</span>
);

/** 영상이 시작되기 전에 같은 자리에 흐리게 보여 주는 정지 화면(실제 앱 캡처) */
export const Poster: React.FC<{ src: string; x: number; y: number; w: number; label: string; delay?: number }> = ({ src, x, y, w, label, delay = 0 }) => {
  const p = useIn(delay, 16);
  const h = Math.round(((w - 4) * 9) / 16);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, opacity: p * 0.55, transform: `translateY(${(1 - p) * 34}px)` }}>
      <div style={{ border: `2px dashed ${C.line}`, borderRadius: 10, overflow: 'hidden', background: '#000' }}>
        <div style={{ height: 28, background: '#101a22', display: 'flex', alignItems: 'center', padding: '0 12px', fontFamily: MONO, fontSize: 14, color: C.sub }}>{label}</div>
        <Img src={staticFile(src)} style={{ width: w - 4, height: h, display: 'block', objectFit: 'cover' }} />
      </div>
    </div>
  );
};
