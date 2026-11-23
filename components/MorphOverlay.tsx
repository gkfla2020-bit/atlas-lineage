'use client';
/**
 * TO 2026 전환 막. 1998 화면에 보이던 글자(GridSnapshot)가 2026 그래프 노드 자리로 모인다.
 * 대시보드는 이 막 아래에서 바로 그려진다. 아무 키·클릭이면 건너뛴다. 3.1초 뒤 스스로 사라진다.
 */
import { useEffect, useRef } from 'react';
import type { GridSnapshot } from './Terminal1998';
import { MORPH, assignTargets, curtain, frame, mixColor, rand, type Particle, type Rect } from '@/lib/terminal/morph';

const AMBER: [number, number, number] = [255, 180, 58];
const GREEN: [number, number, number] = [61, 255, 143];
const CYAN: [number, number, number] = [62, 232, 255];
const FONT = '"D2Coding", "NanumGothicCoding", Menlo, Consolas, monospace';

function nodeRects(): Rect[] {
  const els = Array.from(document.querySelectorAll<HTMLElement>('.dash .react-flow__node'));
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const out: Rect[] = [];
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width > 2 && r.right > 0 && r.bottom > 0 && r.left < vw && r.top < vh) out.push({ x: r.left, y: r.top, w: r.width, h: r.height });
  }
  if (out.length) return out;
  // 좁은 화면: 그래프 대신 목록과 숫자 카드로 모인다
  return Array.from(document.querySelectorAll<HTMLElement>('.dash .kpi-card, .dash .rail-list button'))
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width > 2 && r.top < vh)
    .map((r) => ({ x: r.left, y: r.top, w: r.width, h: r.height }));
}

export default function MorphOverlay({ snapshot, onDone }: { snapshot: GridSnapshot; onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const W = window.innerWidth;
    const H = window.innerHeight;
    cv.width = Math.ceil(W * dpr);
    cv.height = Math.ceil(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = snapshot.theme === 'green' ? GREEN : AMBER;
    const { rect, cellW, cellH } = snapshot;
    const parts: Particle[] = snapshot.glyphs.map((g, i) => ({
      sx: rect.left + g.x * cellW,
      sy: rect.top + g.y * cellH,
      tx: W / 2,
      ty: H / 2,
      ch: g.ch,
      delay: rand(i * 31 + 7),
    }));
    let targeted = false;
    let raf = 0;
    let finished = false;
    const t0 = performance.now();
    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      doneRef.current();
    };
    // TO 2026을 친 Enter가 아직 전달되는 중일 수 있다. 막이 뜬 뒤에 누른 키·클릭만 건너뛰기로 본다.
    const skip = (e: Event) => {
      if (e.timeStamp < t0 + 30) return;
      finish();
    };
    window.addEventListener('keydown', skip);
    window.addEventListener('pointerdown', skip);

    const tick = (now: number) => {
      const t = now - t0;
      ctx.clearRect(0, 0, W, H);
      if (reduced) {
        const a = 1 - Math.min(1, t / MORPH.reduced);
        ctx.fillStyle = `rgba(3,5,10,${a})`;
        ctx.fillRect(0, 0, W, H);
        if (t >= MORPH.reduced) return finish();
        raf = requestAnimationFrame(tick);
        return;
      }
      if (!targeted && t >= MORPH.dissolve - 20) {
        const tg = assignTargets(parts.length, nodeRects(), { x: W / 2, y: H / 2 });
        parts.forEach((p, i) => {
          p.tx = tg[i]!.x;
          p.ty = tg[i]!.y;
        });
        targeted = true;
      }
      const cur = curtain(t);
      if (cur > 0) {
        ctx.fillStyle = `rgba(3,5,10,${cur})`;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.font = `${Math.round(cellH / 1.2)}px ${FONT}`;
      ctx.textBaseline = 'top';
      for (const p of parts) {
        const f = frame(p, t, Math.min(cellW, cellH));
        if (f.alpha <= 0) continue;
        ctx.globalAlpha = f.alpha;
        const color = mixColor(from, CYAN, f.mix);
        ctx.fillStyle = color;
        if (f.text) ctx.fillText(p.ch, f.x, f.y, cellW * 2);
        else {
          ctx.shadowColor = color;
          ctx.shadowBlur = 6 * f.mix;
          ctx.fillRect(f.x, f.y, f.size, f.size);
        }
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      if (t >= MORPH.fadeEnd) return finish();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
    };
  }, [snapshot]);

  return (
    <div className="morph" aria-hidden data-morph="running">
      <canvas ref={canvasRef} className="morph-canvas" />
    </div>
  );
}
