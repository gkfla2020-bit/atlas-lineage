'use client';

import type { Lang } from '@/lib/types';

export type Mode = 'terminal' | 'modern';

interface Props {
  mode: Mode;
  lang: Lang;
  crt: boolean;
  phosphor: 'amber' | 'green' | 'ansi';
  onMode: (m: Mode) => void;
  onLang: (l: Lang) => void;
  onCrt: (on: boolean) => void;
  onPhosphor: (p: 'amber' | 'green' | 'ansi') => void;
  onSignal: () => void;
}

export default function TopBar({ mode, lang, crt, phosphor, onMode, onLang, onCrt, onPhosphor, onSignal }: Props) {
  const ko = lang === 'ko';
  return (
    <header className={`topbar topbar-${mode} topbar-ph-${phosphor}`}>
      <div className="brand">
        <span className="brand-mark" aria-hidden>
          AL
        </span>
        <span className="brand-text">
          <strong>ATLAS Lineage</strong>
          <small>{ko ? '대우그룹 1967–2000 · 서울경제 아카이브' : 'Daewoo Group 1967–2000 · Seoul Economic Daily archive'}</small>
        </span>
      </div>

      <div className="mode-switch" role="tablist" aria-label={ko ? '화면 모드' : 'View mode'}>
        <button
          role="tab"
          aria-selected={mode === 'terminal'}
          className={`seg seg-term ${mode === 'terminal' ? 'on' : ''}`}
          onClick={() => onMode('terminal')}
        >
          <span className="seg-dot" />
          {ko ? '1998 그때' : '1998 THEN'}
        </button>
        <button
          role="tab"
          aria-selected={mode === 'modern'}
          className={`seg seg-modern ${mode === 'modern' ? 'on' : ''}`}
          onClick={() => onMode('modern')}
        >
          <span className="seg-dot" />
          {ko ? '2026 지금' : '2026 NOW'}
        </button>
        <span className={`seg-thumb ${mode}`} aria-hidden />
      </div>

      <div className="top-tools">
        <button className="tool tool-signal" onClick={onSignal} title={ko ? '1998 전화선에서 갈라지는 신호' : 'The 1998 line and where its signals went'}>
          {ko ? '신호' : 'SIGNAL'}
        </button>
        {mode === 'terminal' && (
          <>
            <button className="tool" onClick={() => onCrt(!crt)} aria-pressed={crt} title="CRT">
              CRT {crt ? 'ON' : 'OFF'}
            </button>
            <button
              className="tool"
              onClick={() => onPhosphor(phosphor === 'amber' ? 'green' : phosphor === 'green' ? 'ansi' : 'amber')}
              title={ko ? '화면 색' : 'Phosphor colour'}
              aria-label={`${ko ? '화면 색' : 'Phosphor colour'}: ${phosphor.toUpperCase()}`}
            >
              <span className={`swatch ${phosphor}`} /> {phosphor === 'amber' ? 'AMBER' : phosphor === 'green' ? 'GREEN' : 'ANSI'}
            </button>
          </>
        )}
        <div className="lang" role="group" aria-label="Language">
          <button className={lang === 'en' ? 'on' : ''} aria-pressed={lang === 'en'} onClick={() => onLang('en')}>
            EN
          </button>
          <button className={lang === 'ko' ? 'on' : ''} aria-pressed={lang === 'ko'} onClick={() => onLang('ko')}>
            한국어
          </button>
        </div>
      </div>
    </header>
  );
}
