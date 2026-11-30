'use client';
// ATLAS Lineage · 2026 NOW — React wrapper + HTML UI around the three.js world.
// Next.js: import with next/dynamic and { ssr: false } so three.js loads on this screen only.

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createAtlasWorld } from '../engine/AtlasWorld.js';
import { t, search as searchArchive, indexSections, detail as getDetail, hoverText } from '../data/lineage';
import './atlas2026.css';

const VIEWS = ['world', 'groups', 'underground', 'us'];
const TICKS = [1998, 2005, 2010, 2015, 2020, 2026];
const MOBILE_MAX = 720;

const Icon = {
  search: <svg className="al-ico" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>,
  close: <svg className="al-ico" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>,
  play: <svg className="al-ico-fill" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" /></svg>,
  pause: <svg className="al-ico-fill" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z" /></svg>,
  list: <svg className="al-ico" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg>,
};

export const LegendGlyph = ({ kind }) => <span className="al-glyph" data-kind={kind} aria-hidden="true" />;

/**
 * @param {object} props
 * @param {'en'|'ko'} [props.lang]
 * @param {'world'|'groups'|'underground'|'us'} [props.initialView]
 * @param {string|null} [props.initialSelect]  path id, U.S. id ("us-enron") or "chamber"
 * @param {number} [props.initialYear]  1998–2026
 * @param {boolean} [props.still]  no idle drift / ambient motion (for screenshots, embeds)
 * @param {(href: string, ctx: object) => void} [props.onNavigate]  wire "Read the article", graph and terminal links
 * @param {boolean} [props.hideLang]  the host page has its own language switch
 * @param {() => void} [props.onNoWebgl]  WebGL is not available: the host shows another view
 */
export default function Atlas2026({ lang: langProp = 'en', initialView = 'world', initialSelect = null, initialYear = 2026, still = false, onNavigate, hideLang = false, onNoWebgl }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const worldRef = useRef(null);
  const searchRef = useRef(null);
  const uid = useId();

  const [lang, setLang] = useState(langProp);
  const [view, setView] = useState(initialView);
  const [year, setYearState] = useState(initialYear);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState(initialSelect);
  const [query, setQuery] = useState('');
  const [indexOpen, setIndexOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [announce, setAnnounce] = useState('');

  const s = t(lang);

  // ── mount the world once ──
  useEffect(() => {
    const root = rootRef.current;
    const isMobile = root.getBoundingClientRect().width <= MOBILE_MAX;
    setMobile(isMobile);
    const world = createAtlasWorld(canvasRef.current, {
      lang, mobile: isMobile, still, view: initialView, year: initialYear, selected: initialSelect,
      monoFont: getComputedStyle(root).getPropertyValue('--al-mono').trim() || undefined,
      onSelect: (id) => setSelected(id),
      onYear: (y) => setYearState(y),
      onPlay: (p) => setPlaying(p),
      onView: (v) => setView(v),
      onReady: () => setStatus('ready'),
      onError: () => setStatus('error'),
    });
    if (!world) { setStatus('error'); return undefined; }
    worldRef.current = world;
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug')) window.__atlasWorld = world;
    const ro = new ResizeObserver(([e]) => {
      const m = e.contentRect.width <= MOBILE_MAX;
      setMobile(m); world.setMobile(m);
    });
    ro.observe(root);
    return () => { ro.disconnect(); world.dispose(); worldRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { setLang(langProp); }, [langProp]);
  useEffect(() => { worldRef.current?.setLang(lang); }, [lang]);
  useEffect(() => { if (status === 'error') onNoWebgl?.(); }, [status, onNoWebgl]);

  // keep the selected object clear of the panel / sheet
  useEffect(() => {
    const w = worldRef.current; if (!w) return;
    if (!selected) w.setInsets({ right: 0, bottom: 0 });
    else if (mobile) w.setInsets({ right: 0, bottom: Math.round((rootRef.current?.clientHeight || 800) * 0.6) });
    else w.setInsets({ right: 404, bottom: 0 });
  }, [selected, mobile]);

  useEffect(() => {
    if (!selected) { setAnnounce(''); return; }
    const h = hoverText(selected, lang);
    if (h) setAnnounce(`${s.selected}: ${h.title}. ${h.sub || ''}`);
  }, [selected, lang, s.selected]);

  // ── actions (UI → world) ──
  const select = useCallback((id, focus = true) => {
    setSelected(id); setQuery(''); setSearchOpen(false);
    worldRef.current?.select(id, { focus });
  }, []);
  const goTo = useCallback((v) => {
    if (v === 'reset') { setQuery(''); setIndexOpen(false); }
    worldRef.current?.goTo(v);
    if (v === 'reset') { setSelected(null); setYearState(2026); setView('world'); } else setView(v);
  }, []);
  const onYearInput = (e) => { const y = Number(e.target.value); setYearState(y); worldRef.current?.setYear(y); };
  const togglePlay = () => worldRef.current?.togglePlay();
  const navigate = (href, ctx) => (onNavigate ? onNavigate(href, ctx) : undefined);

  const results = useMemo(() => searchArchive(query, lang), [query, lang]);
  const sections = useMemo(() => indexSections(lang), [lang]);
  const d = useMemo(() => getDetail(selected, lang), [selected, lang]);
  const pct = `${((year - 1998) / 28) * 100}%`;

  const onSearchKey = (e) => {
    if (e.key === 'Enter' && results[0]) { e.preventDefault(); select(results[0].id); }
    if (e.key === 'Escape') { setQuery(''); if (mobile) setSearchOpen(false); }
  };

  const showSearch = !mobile || searchOpen;
  const stateVar = d && d.kind === 'path' ? { '--al-state': `var(--al-${d.state === 'still' ? 'cyan' : d.state === 'last' ? 'lavender' : d.state === 'ended' ? 'red' : 'grey'})` } : undefined;

  return (
    <div ref={rootRef} className="al-root" lang={lang} data-mobile={mobile ? 'true' : 'false'} data-panel={d ? 'open' : 'closed'}>
      <button type="button" className="al-skip" onClick={() => setIndexOpen(true)}>{s.indexLabel}</button>

      <div className="al-stage">
        <canvas ref={canvasRef} className="al-canvas" role="img" aria-label={s.canvasLabel} />
      </div>
      <div className="al-shade" aria-hidden="true" />
      {status !== 'ready' && <div className="al-status" role="status">{status === 'error' ? s.noWebgl : s.loading}</div>}

      <header className="al-header">
        <p className="al-kicker">{s.kicker}<span className="al-kicker-org"> · {s.kickerOrg}</span></p>
        <h1 className="al-title">{s.title}</h1>
        <p className="al-dek">{s.dek}</p>
        <p className="al-totals"><span>{s.totals}</span><span>{s.atlasLine}</span></p>
      </header>

      <div className="al-topbar">
        {showSearch && (
          <div className="al-search" role="search">
            <label className="al-search-field">
              {Icon.search}
              <span className="al-sr">{s.searchLabel}</span>
              <input ref={searchRef} className="al-search-input" type="search" value={query} placeholder={s.searchPlaceholder}
                onChange={(e) => setQuery(e.target.value)} onKeyDown={onSearchKey} aria-controls={query ? `${uid}-results` : undefined} autoComplete="off" />
              {query && <button type="button" className="al-search-clear" onClick={() => setQuery('')} aria-label={s.clearSearch}>{Icon.close}</button>}
            </label>
            {query && (
              <ul id={`${uid}-results`} className="al-results" aria-label={s.searchLabel}>
                {results.length === 0 && <li className="al-empty">{s.noResults}</li>}
                {results.map((r) => (
                  <li key={r.id}>
                    <button type="button" className="al-result" onClick={() => select(r.id)}>
                      <i className="al-dot" data-state={r.state} aria-hidden="true" />
                      <span><span className="al-result-title">{r.title}</span><span className="al-result-meta">{r.meta}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {mobile && (
          <button type="button" className="al-iconbtn" aria-expanded={searchOpen} aria-label={s.searchLabel}
            onClick={() => { setSearchOpen((o) => !o); setTimeout(() => searchRef.current?.focus(), 0); }}>{Icon.search}</button>
        )}
        <button type="button" className="al-iconbtn" aria-expanded={indexOpen} aria-label={s.indexLabel} onClick={() => setIndexOpen((o) => !o)}>
          {Icon.list}{!mobile && <span>{s.index}</span>}
        </button>
        {!hideLang && <button type="button" className="al-iconbtn" lang={lang === 'en' ? 'ko' : 'en'} aria-label={s.langSwitchLabel} onClick={() => setLang(lang === 'en' ? 'ko' : 'en')}>
          {s.langSwitch}
        </button>}
      </div>

      <nav className="al-presets" aria-label={s.camera}>
        <span className="al-presets-label" aria-hidden="true">{s.camera.toUpperCase()}</span>
        <div className="al-presets-row">
          {VIEWS.map((v) => (
            <button key={v} type="button" className="al-chip" aria-pressed={view === v} onClick={() => goTo(v)}>{s.presets[v]}</button>
          ))}
          <button type="button" className="al-chip" data-kind="reset" onClick={() => goTo('reset')}>{s.presets.reset}</button>
        </div>
      </nav>

      <div className="al-timeline">
        <button type="button" className="al-play" onClick={togglePlay} aria-label={playing ? s.pauseLabel : s.playLabel} aria-pressed={playing}>
          {playing ? Icon.pause : Icon.play}
        </button>
        <div className="al-range-wrap">
          <input className="al-range" type="range" min="1998" max="2026" step="1" value={year} onChange={onYearInput}
            aria-label={s.yearLabel} aria-valuetext={String(year)} style={{ '--pct': pct }} />
          <div className="al-ticks" aria-hidden="true">
            {TICKS.map((y) => <span key={y} style={{ left: `${((y - 1998) / 28) * 100}%` }}>{y}</span>)}
          </div>
        </div>
        <div className="al-yearout" aria-live="off"><small>{s.year.toUpperCase()}</small><strong>{year}</strong></div>
      </div>

      <ul className="al-legend" aria-label={s.legendTitle}>
        <li className="al-legend-title" aria-hidden="true">{s.legendTitle.toUpperCase()}</li>
        {['still', 'last', 'ended', 'gap'].map((k) => <li key={k}><LegendGlyph kind={k} /><span><b>{s.states[k]}</b></span></li>)}
        <li><LegendGlyph kind="chamber" /><span>{s.chamber}</span></li>
        <li><LegendGlyph kind="us" /><span>{s.legendUs}</span></li>
        <li><LegendGlyph kind="dim" /><span>{s.legendDim}</span></li>
      </ul>

      <p className="al-footnote">{s.footnote}</p>

      {d && (
        <aside className="al-panel" aria-label={d.title} style={stateVar}>
          <div className="al-panel-head">
            <p className="al-panel-kicker"><i className="al-dot" data-state={d.kind === 'chamber' ? 'chamber' : d.state} aria-hidden="true" />{d.kicker}</p>
            <button type="button" className="al-close" onClick={() => select(null, false)} aria-label={s.closePanel}>{Icon.close}</button>
          </div>
          <div className="al-panel-body">
            <h2 className="al-panel-title">{d.title}</h2>

            {d.kind === 'path' && (<>
              <ol className="al-pathline" aria-label={s.pathLabel}>
                <li><small>1998</small><span>{d.from}</span></li>
                <li><small>{d.date}</small><span>{d.to || `${d.from} · ${d.stateLabel}`}</span></li>
              </ol>
              <RecordLog key={`${d.id}-${lang}`} d={d} s={s} onArticle={(eventId) => navigate('#article', { id: d.id, eventId })} />
              <dl className="al-facts">
                <div><dt>{s.stateLabel}</dt><dd><i className="al-dot" data-state={d.state} aria-hidden="true" />{d.stateLabel}</dd></div>
                <div><dt>{d.dateLabel}</dt><dd>{d.date}</dd></div>
                {d.group && <div className="al-wide"><dt>{d.groupLabel}</dt><dd>{d.group}</dd></div>}
              </dl>
              <p className="al-note">{d.stateNote}</p>
            </>)}

            {d.kind === 'us' && (<>
              <dl className="al-facts">
                <div className="al-wide"><dt>{d.eventLabel}</dt><dd><i className="al-dot" data-state="us" aria-hidden="true" />{d.event}</dd></div>
                <div className="al-wide"><dt>{s.dateLabel.still}</dt><dd>{d.date}</dd></div>
              </dl>
              <p className="al-note">{d.note}</p>
              <RecordLog key={`${d.id}-${lang}`} d={d} s={s} onArticle={(eventId) => navigate('#article', { id: d.id, eventId })} />
            </>)}

            {d.kind === 'chamber' && (<>
              <p className="al-note">{d.dek}</p>
              <ul className="al-rows">
                {d.rows.map((r) => (
                  <li key={r.id}><button type="button" onClick={() => select(r.id)}><i className="al-dot" data-state={r.state} aria-hidden="true" /><span>{r.title}<small>{r.meta}</small></span></button></li>
                ))}
              </ul>
            </>)}

          </div>
          <div className="al-panel-foot">
            <button type="button" className="al-cta" onClick={() => navigate('/graph', { id: d.id })}>{s.graph}</button>
            <button type="button" className="al-cta" data-kind="terminal" onClick={() => navigate('/terminal', { id: d.id })}>{s.terminal}</button>
          </div>
        </aside>
      )}

      {indexOpen && (
        <nav className="al-index" aria-label={s.indexTitle}>
          <div className="al-index-head">
            <h2>{s.indexTitle.toUpperCase()}</h2>
            <button type="button" className="al-close" onClick={() => setIndexOpen(false)} aria-label={s.close} autoFocus>{Icon.close}</button>
          </div>
          <div className="al-index-body">
            <button type="button" className="al-index-item" aria-current={selected === 'chamber'} onClick={() => select('chamber')}>
              <span>{s.chamber}</span><small>{s.paths18}</small>
            </button>
            {sections.map((sec) => (
              <section key={sec.key} aria-labelledby={`${uid}-${sec.key}`}>
                <h3 id={`${uid}-${sec.key}`}><i className="al-dot" data-state={sec.key} aria-hidden="true" />{sec.title} <small>{sec.items.length}</small></h3>
                <p>{sec.note}</p>
                <ul>
                  {sec.items.map((it) => (
                    <li key={it.id}>
                      <button type="button" className="al-index-item" aria-current={selected === it.id} onClick={() => { select(it.id); if (mobile) setIndexOpen(false); }}>
                        <span>{it.title}</span><small>{it.meta}</small>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </nav>
      )}

      <div className="al-sr" aria-live="polite">{announce}</div>
    </div>
  );
}

/* Record log: opening a building prints its record like a terminal, line by line (about 40 ms a line),
   then each event keeps its button. Reduced motion prints everything at once. */
const LOG_MS = 40;
function RecordLog({ d, s, onArticle }) {
  const total = 1 + d.events.reduce((n, e) => n + 1 + (e.src?.length || 0), 0) + 1;
  const [shown, setShown] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? total : 1);
  useEffect(() => {
    if (shown >= total) return undefined;
    const id = setTimeout(() => setShown((n) => Math.min(total, n + 1)), LOG_MS);
    return () => clearTimeout(id);
  }, [shown, total]);
  // Like a terminal: while lines arrive, the box keeps the newest line in view.
  const box = useRef(null);
  useEffect(() => { if (shown < total && box.current) box.current.scrollTop = box.current.scrollHeight; }, [shown, total]);
  let line = 1; // line 0 is the command
  const busy = shown < total;
  return (<>
    <div className="al-events-head"><h3>{s.recordLog.toUpperCase()}</h3><span className="al-tag">{d.events.length}</span></div>
    <div ref={box} className="al-log" role="log" aria-live="off" aria-label={s.recordLog} aria-busy={busy} tabIndex={0}>
      <p className="al-log-cmd">{d.logCmd}{busy && <i className="al-log-cursor" aria-hidden="true" />}</p>
      <ul className="al-events">
        {d.events.map((e, i) => {
          const at = line; line += 1 + (e.src?.length || 0);
          if (at >= shown) return null;
          const src = (e.src || []).slice(0, Math.max(0, shown - at - 1));
          return (
            <li key={i} className="al-event">
              <span className="al-event-date">{e.date}</span>
              <span className="al-event-title">{e.title}</span>
              {src.map((x, k) => <span key={k} className="al-log-src">└ {x}</span>)}
              {e.action && e.url && <a className="al-event-act" href={e.url} target="_blank" rel="noopener noreferrer">{e.action}</a>}
              {e.action && !e.url && <button type="button" className="al-event-act" onClick={() => onArticle(e.eventId)}>{e.action}</button>}
            </li>
          );
        })}
      </ul>
      {!busy && <p className="al-log-end">{d.logEnd}</p>}
    </div>
    <p className="al-note al-log-note">{s.placeholderNote}</p>
  </>);
}
