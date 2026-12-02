'use client';
/**
 * 2026 arrival, version 5: the 3D world (Claude Design hand-off of 2026-11-30, see DESIGN-SPEC.md).
 * three.js loads only when this view opens (next/dynamic, no server render). Data: lib/world3d/data.ts.
 */
import { useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Inter, JetBrains_Mono, Newsreader } from 'next/font/google';
import type { Lang } from '@/lib/types';
import { PATHS, US, terminalCommand } from '@/lib/world3d/data';
import './world3d-host.css';

/** Fetch the 3D code while the visitor reads the terminal, so the first click on 2026 only builds the scene. */
export const preloadWorld3D = () => import('./react/Atlas2026');
const Atlas2026 = dynamic(preloadWorld3D, { ssr: false, loading: () => <div className="w3d-loading" aria-hidden /> });
// Latin only and not preloaded: the fonts download when this view opens; Korean falls back to the app's fonts.
const sans = Inter({ subsets: ['latin'], variable: '--font-w3d-sans', display: 'swap', preload: false });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-w3d-mono', display: 'swap', preload: false });
const serif = Newsreader({ subsets: ['latin'], variable: '--font-w3d-serif', display: 'swap', preload: false, style: ['normal', 'italic'] });

const KNOWN = new Set([...PATHS.map((p) => p.id), ...US.map((u) => u.id)]);

interface Props {
  lang: Lang;
  onFilm: (eventId: string, sourceIndex?: number) => void;
  onTerminal?: (cmd: string) => void;
  onExplore: () => void;
  onSelect?: (companyKey: string) => void;
  initialCompanyKey?: string | null;
  /** No WebGL in this browser: show another version instead. */
  onNoWebgl?: () => void;
  /** The visitor redialed from the terminal: Watch starts by itself, from chapter 1 or after the line drop (lib/world3d/watch.ts). */
  autoWatch?: 'start' | 'after-drop' | null;
}

export default function World3DHost({ lang, onFilm, onTerminal, onExplore, onSelect, initialCompanyKey, onNoWebgl, autoWatch = null }: Props) {
  const ui = lang === 'ko' ? 'ko' : 'en';
  const navigate = useCallback(
    (href: '#article' | '/graph' | '/terminal', ctx: { id: string; eventId?: string; cmd?: string }) => {
      if (href === '#article' && ctx.eventId) onFilm(ctx.eventId);
      else if (href === '/graph') {
        if (KNOWN.has(ctx.id)) onSelect?.(ctx.id);
        onExplore();
      } else if (href === '/terminal') onTerminal?.(ctx.cmd ?? terminalCommand(ctx.id, ui));
    },
    [onFilm, onSelect, onExplore, onTerminal, ui],
  );
  return (
    <div className={`w3d-host ${sans.variable} ${mono.variable} ${serif.variable}`}>
      <Atlas2026
        lang={ui}
        hideLang
        initialSelect={initialCompanyKey && KNOWN.has(initialCompanyKey) ? initialCompanyKey : null}
        onNavigate={navigate}
        onNoWebgl={onNoWebgl}
        autoWatch={autoWatch}
      />
    </div>
  );
}
