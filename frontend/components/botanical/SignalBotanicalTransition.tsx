'use client';

import { useEffect, useMemo, useState } from 'react';
import type { BotanicalPathState } from '@/lib/botanical/model';

export interface SignalTransitionPoint {
  key: string;
  state: BotanicalPathState;
  x: number;
  y: number;
}

export interface SignalTransitionSnapshot {
  root: { x: number; y: number };
  points: SignalTransitionPoint[];
}

interface TargetPoint extends SignalTransitionPoint {
  tx: number;
  ty: number;
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

function center(element: Element | null) {
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

export default function SignalBotanicalTransition({ snapshot, selectedKey, onDone }: { snapshot: SignalTransitionSnapshot; selectedKey: string; onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  const [targetRoot, setTargetRoot] = useState<{ x: number; y: number } | null>(null);
  const [targets, setTargets] = useState<TargetPoint[]>([]);

  useEffect(() => {
    let frame = 0;
    let attempts = 0;
    const measure = () => {
      const root = center(document.querySelector('.bt-origin circle'));
      const next = snapshot.points.flatMap((point) => {
        const target = center(document.querySelector(`.bt-end[data-path="${point.key}"] .bt-state, .bt-end[data-path="${point.key}"] text`));
        return target ? [{ ...point, tx: target.x, ty: target.y }] : [];
      });
      if (!root || next.length < snapshot.points.length) {
        if (attempts++ < 8) return void (frame = requestAnimationFrame(measure));
        const fallbackRoot = { x: window.innerWidth / 2, y: window.innerHeight * 0.24 };
        setTargetRoot(fallbackRoot);
        setTargets(snapshot.points.map((point, index) => ({ ...point, tx: 40 + index * ((window.innerWidth - 80) / Math.max(snapshot.points.length - 1, 1)), ty: window.innerHeight * 0.82 })));
        return;
      }
      setTargetRoot(root);
      setTargets(next);
    };
    frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [snapshot]);

  useEffect(() => {
    if (!targetRoot || targets.length === 0) {
      if (window.matchMedia('(max-width: 720px), (prefers-reduced-motion: reduce)').matches) {
        const timer = window.setTimeout(onDone, 260);
        return () => window.clearTimeout(timer);
      }
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const timer = window.setTimeout(onDone, 260);
      return () => window.clearTimeout(timer);
    }
    let animation = 0;
    let finished = false;
    const start = performance.now();
    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(animation);
      onDone();
    };
    const skip = () => finish();
    window.addEventListener('keydown', skip);
    window.addEventListener('pointerdown', skip);
    const tick = (now: number) => {
      const value = clamp((now - start) / 3600);
      setProgress(value);
      if (value >= 1) return finish();
      animation = requestAnimationFrame(tick);
    };
    animation = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animation);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
    };
  }, [onDone, targetRoot, targets]);

  const paths = useMemo(() => {
    if (!targetRoot) return [];
    const amount = ease(clamp((progress - 0.08) / 0.72));
    return targets.map((point) => {
      const rootX = mix(snapshot.root.x, targetRoot.x, amount);
      const rootY = mix(snapshot.root.y, targetRoot.y, amount);
      const x = mix(point.x, point.tx, amount);
      const y = mix(point.y, point.ty, amount);
      const c1x = mix(snapshot.root.x + 90, targetRoot.x, amount);
      const c1y = mix(snapshot.root.y, targetRoot.y + (y - targetRoot.y) * 0.2, amount);
      const c2x = mix(point.x - 130, point.tx, amount);
      const c2y = mix(point.y, targetRoot.y + (y - targetRoot.y) * 0.35, amount);
      return { ...point, d: `M${rootX},${rootY} C${c1x},${c1y} ${c2x},${c2y} ${x},${y}` };
    });
  }, [progress, snapshot.root.x, snapshot.root.y, targetRoot, targets]);
  const backdrop = 0.96 * (1 - clamp((progress - 0.5) / 0.42));
  const lineOpacity = 1 - clamp((progress - 0.8) / 0.2);

  return (
    <div className="bt-transition" aria-hidden data-signal-transition="running" style={{ backgroundColor: `rgba(2,4,7,${backdrop})` }}>
      <svg width="100%" height="100%">
        {paths.map((path) => <path key={path.key} d={path.d} className={`s-${path.state} ${path.key === selectedKey ? 'is-selected' : ''}`} style={{ opacity: lineOpacity }} />)}
      </svg>
      <span>{progress < 0.25 ? 'SIGNAL · 2023' : progress < 0.78 ? 'THE SAME 18 LINES ARE REORIENTING' : 'BOTANICAL LINEAGE · 2026'}</span>
    </div>
  );
}
