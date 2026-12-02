'use client';
// ATLAS Lineage · 2026 NOW — React wrapper + HTML UI around the three.js world.
// Next.js: import with next/dynamic and { ssr: false } so three.js loads on this screen only.

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createAtlasWorld } from '../engine/AtlasWorld.js';
import { t, search as searchArchive, indexSections, detail as getDetail, hoverText, chapters as getChapters, continueIndex, answerCounts, STATE_ORDER } from '../data/lineage';
import { isTouchOnly } from '../../touch';
import './atlas2026.css';

const VIEWS = ['world', 'groups', 'underground', 'us'];
const TICKS = [1998, 2005, 2010, 2015, 2020, 2026];
const MOBILE_MAX = 720;
/** Watch pacing: one year every WATCH_STEP_MS while time runs forward, then the chapter card holds. */
const WATCH_STEP_MS = 180;
const WATCH_HOLD_MS = 6000;
const WATCH_HOLD_REDUCED_MS = 8000;
/** Watch shots come in from alternating sides, this many degrees off the usual camera direction. */
const CINEMA_SIDE_DEG = 18;
const prefersReduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** A phone has no Esc key, so its exit button does not name one. Client only: this file loads with ssr: false. */
const TOUCH_ONLY = isTouchOnly();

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
export default function Atlas2026({ lang: langProp = 'en', initialView = 'world', initialSelect = null, initialYear = 2026, still = false, onNavigate, hideLang = false, onNoWebgl, autoWatch = null }) {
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
  /** 1 once the scene exists (it is built one frame after mount): effects that talk to the world run again then. */
  const [worldTick, setWorldTick] = useState(0);
  const [announce, setAnnounce] = useState('');
  /** Watch: { index, year, paused, done } while the story plays, null otherwise. `year` is Watch's own clock. */
  const [watch, setWatch] = useState(null);

  const s = t(lang);
  const exitLabel = TOUCH_ONLY ? s.watchExitTouch : s.watchExit;
  const chapters = useMemo(() => getChapters(lang), [lang]);

  // ── mount the world once ──
  useEffect(() => {
    const root = rootRef.current;
    const isMobile = root.getBoundingClientRect().width <= MOBILE_MAX;
    setMobile(isMobile);
    // Build the scene one frame later: the title, search and buttons paint first, so a slow machine
    // never shows a dead page while the scene is made.
    let cancelled = false, world = null, ro = null, raf = 0, timer = 0;
    raf = requestAnimationFrame(() => { timer = window.setTimeout(() => { if (!cancelled) mountWorld(); }, 0); });
    function mountWorld() {
    world = createAtlasWorld(canvasRef.current, {
      lang, mobile: isMobile, still, view: initialView, year: initialYear, selected: initialSelect,
      monoFont: getComputedStyle(root).getPropertyValue('--al-mono').trim() || undefined,
      // The engine reports only the visitor's own picks: a pick in the world leaves Watch.
      onSelect: (id) => { setWatch(null); setSelected(id); },
      onYear: (y) => setYearState(y),
      onPlay: (p) => setPlaying(p),
      onView: (v) => setView(v),
      onReady: () => setStatus('ready'),
      onError: () => setStatus('error'),
    });
    if (!world) { setStatus('error'); return; }
    worldRef.current = world;
    setWorldTick(1);
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug')) window.__atlasWorld = world;
    ro = new ResizeObserver(([e]) => {
      const m = e.contentRect.width <= MOBILE_MAX;
      setMobile(m); world.setMobile(m);
    });
    ro.observe(root);
    }
    return () => {
      cancelled = true; cancelAnimationFrame(raf); clearTimeout(timer); ro?.disconnect(); worldRef.current = null;
      // Release the GPU after the terminal is on screen: on a machine without a graphics card the teardown took 2.4 s and
      // showed as a frozen blue band between 2026 and 1998.
      const w = world;
      if (w) window.setTimeout(() => w.dispose(), 700);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { setLang(langProp); }, [langProp]);
  useEffect(() => { worldRef.current?.setLang(lang); }, [lang, worldTick]);
  useEffect(() => { if (status === 'error') onNoWebgl?.(); }, [status, onNoWebgl]);

  // keep the selected object clear of the panel / sheet, and while Watch plays, of the chapter card
  const watchCardRef = useRef(null);
  const watchOn = watch !== null;
  useEffect(() => {
    const w = worldRef.current; if (!w) return;
    const card = watchOn ? watchCardRef.current?.getBoundingClientRect() : null;
    const root = rootRef.current?.getBoundingClientRect();
    const cardBottom = card && root ? Math.round(root.bottom - card.top + 16) : 0;
    if (!selected) w.setInsets({ right: 0, bottom: cardBottom });
    else if (mobile) w.setInsets({ right: 0, bottom: watchOn ? cardBottom : Math.round((rootRef.current?.clientHeight || 800) * 0.6) });
    else w.setInsets({ right: 404, bottom: cardBottom });
  }, [selected, mobile, watchOn, worldTick]);

  useEffect(() => {
    if (!selected) { setAnnounce(''); return; }
    const h = hoverText(selected, lang);
    if (h) setAnnounce(`${s.selected}: ${h.title}. ${h.sub || ''}`);
  }, [selected, lang, s.selected]);

  // ── actions (UI → world) ──
  const select = useCallback((id, focus = true) => {
    setWatch(null);
    setSelected(id); setQuery(''); setSearchOpen(false);
    worldRef.current?.select(id, { focus });
  }, []);
  const goTo = useCallback((v) => {
    setWatch(null);
    if (v === 'reset') { setQuery(''); setIndexOpen(false); }
    worldRef.current?.goTo(v);
    if (v === 'reset') { setSelected(null); setYearState(2026); setView('world'); } else setView(v);
  }, []);
  const onYearInput = (e) => { setWatch(null); const y = Number(e.target.value); setYearState(y); worldRef.current?.setYear(y); };
  const togglePlay = () => { setWatch(null); worldRef.current?.togglePlay(); };

  // ── Watch: the eleven chapters (lib/world3d/watch.ts). Time runs forward to each chapter's year,
  // the camera flies to the chapter's object (the engine's own focus), the card holds, then the next one. ──
  /** `from` > 0 continues the story: time starts at the previous chapter's year (the line drop) and runs on. */
  const startWatch = useCallback((from = 0) => {
    const w = worldRef.current; if (!w || !chapters.length) return;
    const startYear = from > 0 ? chapters[from - 1].year : chapters[0].year;
    w.pause(); setIndexOpen(false); setQuery(''); setSearchOpen(false);
    w.setYear(startYear, { instant: true }); setYearState(startYear);
    setWatch({ index: from, year: startYear, paused: false, done: false, from });
  }, [chapters]);
  // the seam: a visitor who redialed from the terminal gets the story by itself, once, when the world is ready.
  // If they saw STORY's line drop, it goes on after it; otherwise it starts at 1998.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!autoWatch || autoStarted.current || status !== 'ready') return;
    autoStarted.current = true;
    startWatch(autoWatch === 'after-drop' ? continueIndex(chapters) : 0);
  }, [autoWatch, status, chapters, startWatch]);
  const gotoChapter = useCallback((i) => {
    const n = Math.max(0, Math.min(chapters.length - 1, i));
    worldRef.current?.setYear(chapters[n].year); setYearState(chapters[n].year);
    setWatch((cur) => ({ index: n, year: chapters[n].year, paused: false, done: false, from: cur ? cur.from : 0 }));
  }, [chapters]);
  // the answer: after the last chapter the camera pulls back to the whole world and the panel closes
  const watchDone = !!(watch && watch.done);
  useEffect(() => {
    const w = worldRef.current;
    if (!watchDone || !w) return;
    setSelected(null); w.select(null); w.goTo('world', { cinematic: true });
  }, [watchDone]);
  const counts = useMemo(() => answerCounts(), []);
  const watchRef = useRef(null);
  useEffect(() => { watchRef.current = watch; }, [watch]);
  const watchIndex = watch ? watch.index : -1;
  const watching = watch !== null;
  // a new chapter: fly to its object and open its record
  useEffect(() => {
    const c = chapters[watchIndex]; const w = worldRef.current;
    if (!c || !w || watchDone) return;
    setSelected(c.focus);
    // alternate the side the camera comes from, so consecutive shots do not repeat the same frame
    w.select(c.focus, { focus: true, cinematic: true, azimuth: watchIndex % 2 ? -CINEMA_SIDE_DEG : CINEMA_SIDE_DEG });
  }, [watchIndex, watchDone, chapters]);
  // the camera moves like a film while the story plays, and stops when the visitor leaves it
  useEffect(() => { worldRef.current?.cinema(watching); }, [watching]);
  // the clock: step the year toward the chapter, then hold the card
  useEffect(() => {
    if (!watch || watch.paused) return undefined;
    const c = chapters[watch.index]; const w = worldRef.current;
    if (!c || !w) return undefined;
    if (watch.year !== c.year) {
      const reduce = prefersReduced();
      const id = setTimeout(() => {
        const y = reduce ? c.year : watch.year + Math.sign(c.year - watch.year);
        w.setYear(y); setYearState(y);
        setWatch((cur) => (cur ? { ...cur, year: y } : cur));
      }, reduce ? 0 : WATCH_STEP_MS);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setWatch((cur) => {
      if (!cur) return cur;
      return cur.index >= chapters.length - 1 ? { ...cur, paused: true, done: true } : { ...cur, index: cur.index + 1 };
    }), prefersReduced() ? WATCH_HOLD_REDUCED_MS : WATCH_HOLD_MS);
    return () => clearTimeout(id);
  }, [watch, chapters]);
  // keys while watching: Space pause, ← → chapters, Esc leaves
  useEffect(() => {
    if (!watching) return undefined;
    const onKey = (e) => {
      const tag = e.target instanceof HTMLElement ? e.target.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      // the microfilm reader (or any dialog) owns the keys while it is open: its Esc closes it, not the story
      if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setWatch(null); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault(); e.stopPropagation();
        const cur = watchRef.current;
        if (cur) gotoChapter(cur.index + (e.key === 'ArrowRight' ? 1 : -1));
      } else if (e.key === ' ' && tag !== 'BUTTON') { e.preventDefault(); e.stopPropagation(); setWatch((cur) => (cur ? { ...cur, paused: !cur.paused } : cur)); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [watching, gotoChapter]);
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
    <div ref={rootRef} className="al-root" lang={lang} data-mobile={mobile ? 'true' : 'false'} data-panel={d ? 'open' : 'closed'} data-watch={watching ? 'on' : 'off'}>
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
        {!watching && status === 'ready' && <button type="button" className="al-watch-start" onClick={() => startWatch(0)}>{Icon.play}<span>{s.watch}</span></button>}
      </header>

      {watch && watch.done && (
        <section ref={watchCardRef} className="al-watch al-answer" aria-label={s.answerKicker}>
          <div aria-live="polite">
            <p className="al-watch-meta"><span>{s.answerKicker}</span></p>
            <h2 className="al-watch-title">{s.answerQuestion}</h2>
            <ul className="al-answer-rows">
              {STATE_ORDER.map((k) => <li key={k}><LegendGlyph kind={k} /><b>{counts[k]}</b><span>{s.states[k]}</span></li>)}
            </ul>
            <p className="al-watch-src">{s.answerNote}</p>
          </div>
          <div className="al-watch-ctl">
            <button type="button" className="al-chip" onClick={() => startWatch(0)}>{s.watchAgain}</button>
            <button type="button" className="al-chip" onClick={() => { setWatch(null); setIndexOpen(true); }}>{s.answerIndex}</button>
            <button type="button" className="al-chip" data-kind="bye" onClick={() => { setWatch(null); navigate('/terminal', { id: '', cmd: 'BYE' }); }}>{s.answerBye} ▸</button>
            <button type="button" className="al-chip" data-kind="reset" onClick={() => setWatch(null)}>{exitLabel}</button>
          </div>
        </section>
      )}
      {watch && !watch.done && chapters[watch.index] && (() => {
        const c = chapters[watch.index];
        return (
          <section ref={watchCardRef} className="al-watch" aria-label={s.watchLabel}>
            {watch.from > 0 && watch.index === watch.from && (
              <p className="al-watch-continued"><span>{s.watchContinued(c.date.slice(0, 4))}</span><button type="button" className="al-linkbtn" onClick={() => startWatch(0)}>{s.watchFromStart}</button></p>
            )}
            <div aria-live="polite">
              <p className="al-watch-meta"><span>{watch.index + 1} / {chapters.length}</span><span>{c.date}</span><span>{c.kind}</span></p>
              <h2 className="al-watch-title">{c.title}</h2>
              {c.source && <p className="al-watch-src">{c.retrospective && <b>{s.watchLater}</b>}{c.source.publisher} · {c.source.publishedAt} · {c.source.title}</p>}
            </div>
            <div className="al-watch-ctl">
              <button type="button" className="al-chip" onClick={() => setWatch({ ...watch, paused: !watch.paused })}>{watch.paused ? s.watchResume : s.watchPause}</button>
              <button type="button" className="al-chip" disabled={watch.index === 0} onClick={() => gotoChapter(watch.index - 1)} aria-label={s.watchPrev}>← {mobile ? s.watchPrevShort : s.watchPrev}</button>
              <button type="button" className="al-chip" disabled={watch.index === chapters.length - 1} onClick={() => gotoChapter(watch.index + 1)}>{s.watchNext} →</button>
              <button type="button" className="al-chip" onClick={() => { setWatch((cur) => (cur ? { ...cur, paused: true } : cur)); navigate('#article', { id: c.focus, eventId: c.eventId }); }} aria-label={s.watchArticle}>{mobile ? s.watchArticleShort : s.watchArticle} ▸</button>
              <button type="button" className="al-chip" data-kind="reset" onClick={() => setWatch(null)}>{exitLabel}</button>
            </div>
            <ol className="al-watch-dots">
              {chapters.map((x, i) => (
                <li key={x.eventId}><button type="button" className={i === watch.index ? 'on' : ''} aria-label={`${s.watchChapter(i + 1, chapters.length)}: ${x.date} ${x.title}`} aria-current={i === watch.index ? 'step' : undefined} onClick={() => gotoChapter(i)} /></li>
              ))}
            </ol>
          </section>
        );
      })()}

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
  // Like a terminal: while lines arrive, the box keeps the newest line in view; when the log is complete it returns to the top,
  // so the record is always read from its first line.
  const box = useRef(null);
  useEffect(() => { if (box.current) box.current.scrollTop = shown < total ? box.current.scrollHeight : 0; }, [shown, total]);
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
