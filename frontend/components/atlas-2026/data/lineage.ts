// ATLAS Lineage · 2026 NOW (3D world, VER 5) — data, strings and UI helpers.
// Design and strings: Claude Design hand-off (2026-11-30, DESIGN-SPEC.md).
// Data: derived from the archive in lib/world3d/data.ts. No company, state, date or count is typed here.
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Lang } from '@/lib/types';
import { EVENT_KIND_LABEL, STATE_LABEL, eventKind } from '@/components/botanical/BotanicalCanvas';
import { GROUPS, PATHS, US, US_EVENTS, TOTALS, terminalCommand } from '@/lib/world3d/data';
import { answerCounts, continueIndex, worldChapters } from '@/lib/world3d/watch';
export { answerCounts, continueIndex };
export { GROUPS, PATHS, US, US_EVENTS, TOTALS, terminalCommand };

/** Watch chapters with the event-kind label the other 2026 views use. */
export const chapters = (lang: Lang) =>
  worldChapters(lang).map((c) => ({ ...c, kind: EVENT_KIND_LABEL[eventKind(c.type)][lang === 'ko' ? 'ko' : 'en'] }));
const N = TOTALS;
/** State names come from the other 2026 views, so one state has one name everywhere. */
const stateNames = (l: 'en' | 'ko') => ({ still: STATE_LABEL.live[l], last: STATE_LABEL.last[l], ended: STATE_LABEL.ended[l], gap: STATE_LABEL.gap[l] });
export const STATE_ORDER = ['still', 'last', 'ended', 'gap'] as const;
export const STRINGS: Record<'en' | 'ko', any> = {
  en: {
    langName: 'English', langSwitch: '한국어', langSwitchLabel: 'Switch to Korean',
    kicker: 'ATLAS LINEAGE', kickerOrg: 'SEOUL ECONOMIC DAILY',
    title: '2026 NOW',
    dek: `Where the ${N.paths} pieces of the Daewoo Group stand today. Every claim links to a cited article or public record. Gaps are shown, not hidden.`,
    totals: `Korea: ${N.paths} paths · ${N.events} events · ${N.sources} source documents`,
    atlasLine: `${N.atlasGroups} ATLAS groups · ${N.named} named`,
    camera: 'Camera',
    presets: { world: 'World', groups: 'Groups today', underground: 'Underground', us: 'U.S.', reset: 'Reset' },
    year: 'Year', play: 'Play', pause: 'Pause', playLabel: 'Play 1998 to 2026', pauseLabel: 'Pause playback',
    yearLabel: 'Year, 1998 to 2026',
    searchLabel: 'Search a company, former name or group', searchPlaceholder: 'Search company, former name, group',
    noResults: 'No match in this archive.', clearSearch: 'Clear search',
    index: 'Index', indexLabel: `Open the index of ${N.paths} paths and ${N.us} U.S. companies`, indexTitle: 'Index · keyboard list', close: 'Close',
    states: stateNames('en'),
    stateLong: {
      still: 'A company with a 2026 record carries the old name or business on, often under a new owner.',
      last: 'Stops at the year of the last record.',
      ended: 'Stops with an end mark.',
      gap: 'Fades where the record stops. No line beyond it.',
    },
    dateLabel: { still: 'As of', last: 'Last record', ended: 'Ended', gap: 'Record stops' },
    usSection: 'U.S. · SEC filings', usKicker: 'U.S. COMPANY · SEC FILINGS', usIsland: `U.S. · ${N.us} companies · SEC filings`,
    usNote: 'Shown for comparison, from SEC filings. Labelled by the deciding filed event, never alive or dead.',
    decidingEvent: 'Deciding filed event',
    todaysGroup: "Today's group", noGroup: 'No ATLAS group', noGroupNote: 'Reaches the surface beside the city.',
    pathLabel: 'Path', stateLabel: 'State', events: 'Events', placeholder: 'Placeholder',
    placeholderNote: 'Each event opens its source in the microfilm reader, with the full text of Seoul Economic Daily articles.',
    eventTitleTbd: 'Event title', inGroup1998: 'in the Daewoo Group',
    recordLog: 'Record log', logEnd: (n: number, m: number) => `END OF RECORD · ${n} events · ${m} sources`, towerTitle: 'ATLAS group', towerSub: 'No former Daewoo piece in this archive',
    readArticle: 'Read the article', readFiling: 'Open the filing ↗', noSource: 'No source yet', source: 'source', sources: 'sources',
    graph: 'Graph and all sources →', terminal: 'Read it in the 1998 terminal ▸',
    chamber: 'DAEWOO GROUP · 1998', chamberKicker: 'THE CHAMBER', chamberDek: `One group in 1998. ${N.paths} lineage lines rise from here.`,
    strata: { y1998: '1998 · one group', y1999: '1999 · workout', y2000: '2000 · breakup', y2026: '2026 · today' },
    strataShort: { y1998: '1998', y1999: '1999', y2000: '2000', y2026: '2026' },
    legendTitle: 'Legend', legendDim: 'No record in this archive', legendUs: 'U.S. company · one floor per filed event',
    usStillBlock: 'Still filing in 2026', usEndedBlock: 'Filings ended',
    footnote: 'Tall towers only mark the 10 groups with a record in this archive. Heights, sizes and positions do not encode revenue, rank or value.',
    canvasLabel: `3D map of where the ${N.paths} pieces of the Daewoo Group stand in 2026. Above ground, ${N.atlasGroups} Korean business groups, ${N.named} of them named. Below ground, strata by year with ${N.paths} lineage lines rising from the Daewoo Group of 1998. Across the sea, ${N.us} U.S. companies. Use the index for a keyboard list of every item.`,
    selected: 'Selected', closePanel: 'Close details', lastRecordShort: 'last record', endedShort: 'ended', recordStopsShort: 'record stops',
    loading: 'Loading the 3D world…', noWebgl: 'This browser cannot draw the 3D world. The index lists every path.',
    paths18: `${N.paths} paths`, list: 'List',
    watch: 'Watch the story', watchLabel: 'Watching the story', watchPause: 'Pause', watchResume: 'Resume', watchPrev: 'Previous', watchNext: 'Next',
    watchArticle: 'Open the article', watchExit: 'Exit (Esc)', watchExitTouch: 'Exit', watchPrevShort: 'Prev', watchArticleShort: 'Article', watchLater: 'Later article', watchAgain: 'Watch again',
    watchChapter: (i: number, n: number) => `Chapter ${i} of ${n}`,
    watchContinued: (y: string) => `CONNECT 2026 · continuing from ${y}`, watchFromStart: 'From 1998',
    // The question is the 1998 terminal's own plaque line; the answer is counted from the paths.
    answerKicker: 'THE ANSWER · 2026', answerQuestion: 'In 1999 it was said to be over. Where did its pieces go?',
    answerNote: `${N.paths} pieces of the Daewoo Group, each counted by its own last record in this archive. "Still here" means a 2026 record carries the old name or business on, not that the 1998 company is the same legal entity — the 1998 terminal counts that stricter fate separately ("survives").`,
    answerIndex: 'See every piece', answerBye: 'Hang up (BYE)',
  },
  ko: {
    langName: '한국어', langSwitch: 'EN', langSwitchLabel: '영어로 전환',
    kicker: 'ATLAS LINEAGE', kickerOrg: '서울경제',
    title: '2026 지금',
    dek: `대우그룹의 ${N.paths}개 조각이 오늘 어디에 있는지 추적합니다. 모든 주장에 인용 기사나 공식 기록을 연결하고, 기록 공백은 숨기지 않습니다.`,
    totals: `한국: 경로 ${N.paths} · 사건 ${N.events} · 출처 문서 ${N.sources}`,
    atlasLine: `ATLAS 그룹 ${N.atlasGroups} · 이름 표시 ${N.named}`,
    camera: '카메라',
    presets: { world: '전체', groups: '오늘의 그룹', underground: '지하', us: '미국', reset: '처음으로' },
    year: '연도', play: '재생', pause: '일시정지', playLabel: '1998년부터 2026년까지 재생', pauseLabel: '재생 일시정지',
    yearLabel: '연도, 1998년부터 2026년',
    searchLabel: '회사, 옛 이름, 그룹 검색', searchPlaceholder: '회사·옛 이름·그룹 검색',
    noResults: '이 아카이브에 일치하는 항목이 없습니다.', clearSearch: '검색 지우기',
    index: '목록', indexLabel: `${N.paths}개 경로와 미국 기업 ${N.us}곳 목록 열기`, indexTitle: '목록 · 키보드 탐색', close: '닫기',
    states: stateNames('ko'),
    stateLong: {
      still: '2026년 기록이 있는 회사가 옛 이름이나 사업을 이어 갑니다. 소유주는 바뀌었을 수 있습니다.',
      last: '마지막 기록이 있는 해에서 멈춥니다.',
      ended: '끝 표시와 함께 멈춥니다.',
      gap: '기록이 끊긴 곳에서 흐려집니다. 그 너머는 그리지 않습니다.',
    },
    dateLabel: { still: '기준', last: '마지막 기록', ended: '종료', gap: '기록 중단' },
    usSection: '미국 · SEC 공시', usKicker: '미국 기업 · SEC 공시', usIsland: `미국 · ${N.us}개 기업 · SEC 공시`,
    usNote: '비교용입니다. 생존·소멸이 아니라 결정적 공시 사건으로 표시합니다.',
    decidingEvent: '결정적 공시 사건',
    todaysGroup: '현재 그룹', noGroup: 'ATLAS 그룹 없음', noGroupNote: '도시 옆 지표면에 닿습니다.',
    pathLabel: '경로', stateLabel: '상태', events: '사건', placeholder: '임시 문구',
    placeholderNote: '사건을 누르면 출처가 마이크로필름 판독기로 열립니다. 서울경제 기사는 전문이 나옵니다.',
    eventTitleTbd: '사건 제목', inGroup1998: '대우그룹 소속',
    recordLog: '기록 로그', logEnd: (n: number, m: number) => `기록 끝 · 사건 ${n}건 · 출처 ${m}건`, towerTitle: 'ATLAS 그룹', towerSub: '이 아카이브에 대우 계열 기록 없음',
    readArticle: '기사 읽기', readFiling: '공시 원문 ↗', noSource: '출처 확인 중', source: '출처', sources: '출처',
    graph: '그래프와 전체 출처 →', terminal: '1998 단말기에서 읽기 ▸',
    chamber: '대우그룹 · 1998', chamberKicker: '체임버', chamberDek: `1998년의 한 그룹. ${N.paths}개의 계보선이 여기서 올라갑니다.`,
    strata: { y1998: '1998 · 한 그룹', y1999: '1999 · 워크아웃', y2000: '2000 · 해체', y2026: '2026 · 오늘' },
    strataShort: { y1998: '1998', y1999: '1999', y2000: '2000', y2026: '2026' },
    legendTitle: '범례', legendDim: '이 아카이브에 기록 없음', legendUs: '미국 기업 · 층 하나가 공시 사건 하나',
    usStillBlock: '2026년에도 공시 중', usEndedBlock: '공시 끝남',
    footnote: '높은 건물은 이 아카이브에 기록이 있는 10개 그룹을 표시할 뿐입니다. 높이·크기·위치는 매출, 순위, 가치를 나타내지 않습니다.',
    canvasLabel: `대우그룹 ${N.paths}개 조각의 2026년 위치를 보여 주는 3D 지도. 지상에는 국내 기업집단 ${N.atlasGroups}곳, 그중 ${N.named}곳에 이름이 있습니다. 지하에는 연도별 지층과 1998년 대우그룹에서 올라가는 계보선 ${N.paths}개가 있습니다. 바다 건너에는 미국 기업 ${N.us}곳이 있습니다. 모든 항목은 목록에서 키보드로 볼 수 있습니다.`,
    selected: '선택됨', closePanel: '상세 닫기', lastRecordShort: '마지막 기록', endedShort: '종료', recordStopsShort: '기록 중단',
    loading: '3D 화면을 불러오는 중…', noWebgl: '이 브라우저는 3D 화면을 그릴 수 없습니다. 목록에서 모든 경로를 볼 수 있습니다.',
    paths18: `경로 ${N.paths}`, list: '목록',
    watch: '이야기 보기', watchLabel: '이야기 보는 중', watchPause: '멈춤', watchResume: '이어서', watchPrev: '이전', watchNext: '다음',
    watchArticle: '원문 열기', watchExit: '나가기 (Esc)', watchExitTouch: '나가기', watchPrevShort: '이전', watchArticleShort: '원문', watchLater: '회고 기사', watchAgain: '다시 보기',
    watchChapter: (i: number, n: number) => `${n}장 중 ${i}장`,
    watchContinued: (y: string) => `CONNECT 2026 · ${y}년부터 이어서`, watchFromStart: '1998부터 보기',
    // 질문은 1998 단말기 안내판의 문장 그대로, 답은 경로에서 센 수.
    answerKicker: '답 · 2026', answerQuestion: '1999년, 끝났다고들 했다. 그 조각들은 지금 어디에?',
    answerNote: `대우그룹의 조각 ${N.paths}개를, 이 아카이브에 남은 각자의 마지막 기록으로 셌습니다. '아직 여기에'는 2026년 기록이 옛 이름이나 사업을 이어 간다는 뜻이고, 1998년 회사가 같은 법인이라는 뜻은 아닙니다(그 더 엄격한 기준은 1998 단말기의 '존속'이 따로 셀니다).`,
    answerIndex: '조각 모두 보기', answerBye: '회선 끊기 (BYE)',
  },
};

export const t = (lang: Lang) => (lang === 'ko' ? STRINGS.ko : STRINGS.en);
const L = (obj: any, lang: Lang): string => (obj ? obj[lang] || obj.en : '');

export const groupById = (id: string | null) => GROUPS.find((g) => g.id === id) || null;
export const pathById = (id: string) => PATHS.find((p) => p.id === id) || null;
export const usById = (id: string) => US.find((u) => u.id === id) || null;
export const pathForGroup = (gid: string) => PATHS.find((p) => p.group === gid) || null;

/** "2026-11" → 2026.875 (mid-month); "2005" → 2005.5 (mid-year); "2001-12-02" → day precision. */
export function dateToDecimal(s: string): number {
  const [y = 0, m, d] = s.split('-').map(Number);
  if (!m) return y + 0.5;
  if (!d) return y + (m - 0.5) / 12;
  return y + (m - 1 + (d - 0.5) / 31) / 12;
}

export function pathName(p: any, lang: Lang) {
  return L(p.to || p.from, lang);
}
export function pathTitle(p: any, lang: Lang) {
  const from = L(p.from, lang);
  const to = p.to ? L(p.to, lang) : null;
  return to && to !== from ? `${from} → ${to}` : from;
}
export function stateLine(p: any, lang: Lang) {
  const s = t(lang);
  return `${s.states[p.state]} · ${s.dateLabel[p.state]} ${p.date}`;
}

/** Label text for 3D hover / selection. Full names, never truncated. */
export function hoverText(id: string | null, lang: Lang): any {
  const s = t(lang);
  if (!id) return null;
  if (id === 'chamber') return { title: s.chamber, sub: s.paths18 };
  const p = pathById(id);
  if (p) {
    const g = p.group ? L(groupById(p.group), lang) : null;
    return { title: g ? `${g} · ${pathName(p, lang)}` : pathTitle(p, lang), sub: stateLine(p, lang), state: p.state };
  }
  const u = usById(id);
  if (u) return { title: L(u, lang), sub: `${L(US_EVENTS[u.event], lang)} · ${u.date}`, state: 'us' };
  if (id.startsWith('tower:')) return { title: s.towerTitle, sub: s.towerSub, state: 'gap' };
  return null;
}

/** Sections for the accessible index (keyboard twin of the 3D world). */
export function indexSections(lang: Lang): any[] {
  const s = t(lang);
  const sections: any[] = STATE_ORDER.map((state) => ({
    key: state,
    title: s.states[state],
    note: s.stateLong[state],
    items: PATHS.filter((p) => p.state === state).map((p) => ({
      id: p.id, kind: 'path', state,
      title: pathTitle(p, lang),
      meta: `${p.group ? L(groupById(p.group), lang) : state === 'still' ? s.noGroup : s.dateLabel[state]}${state === 'still' ? ` · ${s.dateLabel.still} ${p.date}` : ` ${p.date}`}`,
    })),
  }));
  sections.push({
    key: 'us', title: s.usSection, note: s.usNote,
    items: US.map((u) => ({ id: u.id, kind: 'us', state: 'us', title: L(u, lang), meta: `${L(US_EVENTS[u.event], lang)} · ${u.date}` })),
  });
  return sections;
}

const norm = (x: string | null | undefined) => (x || '').toLowerCase().replace(/[\s·.,&()-]+/g, '');

/** Search across current name, former name, group and U.S. names, both languages. */
export function search(query: string, lang: Lang, limit = 8): any[] {
  const q = norm(query);
  if (!q) return [];
  const out: any[] = [];
  for (const p of PATHS) {
    const g = p.group ? groupById(p.group) : null;
    const hay = [p.from.en, p.from.ko, p.to?.en, p.to?.ko, g?.en, g?.ko].map(norm);
    const hit = hay.findIndex((h) => h && h.includes(q));
    if (hit >= 0) {
      const why = hit < 2 ? 'former' : hit < 4 ? 'current' : 'group';
      out.push({ id: p.id, kind: 'path', state: p.state, title: pathTitle(p, lang), meta: g ? L(g, lang) : t(lang).states[p.state], why, rank: hay[hit]!.startsWith(q) ? 0 : 1 });
    }
  }
  for (const u of US) {
    const hay = [u.en, u.ko].map(norm);
    if (hay.some((h) => h.includes(q))) out.push({ id: u.id, kind: 'us', state: 'us', title: L(u, lang), meta: `${L(US_EVENTS[u.event], lang)} · ${u.date}`, rank: hay.some((h) => h.startsWith(q)) ? 0 : 1 });
  }
  return out.sort((a, b) => a.rank - b.rank).slice(0, limit);
}

/** Everything the side panel / bottom sheet shows for one selection. Events are the archive's own. */
export function detail(id: string | null, lang: Lang): any {
  const s = t(lang);
  if (!id) return null;
  if (id === 'chamber') {
    return {
      kind: 'chamber', id, kicker: s.chamberKicker, title: s.chamber, dek: s.chamberDek,
      rows: PATHS.map((p) => ({ id: p.id, state: p.state, title: pathTitle(p, lang), meta: stateLine(p, lang) })),
    };
  }
  const p = pathById(id);
  if (p) {
    const from = L(p.from, lang);
    const to = p.to ? L(p.to, lang) : null;
    const g = p.group ? groupById(p.group) : null;
    return {
      kind: 'path', id, state: p.state, stateLabel: s.states[p.state], stateNote: s.stateLong[p.state],
      kicker: `${s.pathLabel.toUpperCase()} · ${s.states[p.state].toUpperCase()}`,
      from, to, sameName: !!to && to === from,
      title: to || from,
      dateLabel: s.dateLabel[p.state], date: p.date,
      group: g ? L(g, lang) : p.state === 'still' ? s.noGroup : null,
      groupLabel: s.todaysGroup,
      events: p.events.map((e) => ({
        date: e.date, title: L(e.title, lang), eventId: e.eventId,
        meta: e.sourceCount ? `${e.sourceCount} ${e.sourceCount === 1 ? s.source : s.sources}` : s.noSource,
        action: e.sourceCount ? s.readArticle : null,
        src: e.sources.map((x) => `${x.id} · ${L(x.publisher, lang)} · ${x.date}`),
      })),
      logCmd: `ATLAS> TRACE ${from}`,
      logEnd: s.logEnd(p.events.length, new Set(p.events.flatMap((e) => e.sources.map((x) => x.id))).size),
    };
  }
  const u = usById(id);
  if (u) {
    return {
      kind: 'us', id, state: 'us', kicker: s.usKicker, title: u.full,
      eventLabel: s.decidingEvent, event: L(US_EVENTS[u.event], lang), date: u.date, note: s.usNote,
      events: u.filings.map((f) => ({
        date: f.date, title: L(f.title, lang), url: f.url, meta: f.form ?? '',
        action: f.url ? s.readFiling : null,
        src: [`SEC EDGAR${f.form ? ` · ${f.form}` : ''} · ${f.date}`],
      })),
      logCmd: `ATLAS> TRACE ${u.full}`,
      logEnd: s.logEnd(u.filings.length, u.filings.length),
    };
  }
  return null;
}
