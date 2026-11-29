/**
 * STORY [연도] — PC통신 이야기 화면(시안 story-screen v1).
 * 80x25 격자에 맞춘 한 화면(22줄)을 엔진이 ANSI 텍스트로 그린다. 웹, SSH, telnet이 같은 화면을 받는다.
 * 틀은 ASCII(+ - |)만 쓴다: CP949의 선 문자는 두 칸으로 계산되어 격자가 어긋나기 때문이다.
 * 내용은 전부 아카이브에서 온다: 선의 상태(신호 지도), 그해의 사건, 사건의 출처 기사 발췌.
 */
import type { Lang } from '@/lib/types';
import { PublicRepo, type ArchiveRepo } from '@/lib/archive/repo';
import { affiliateById, bylineLabel, L, publisherLabel } from '@/lib/archive/load';
import { buildBranches, countStates, isActive, STAGES, stageEvent, type Branch, type State } from '@/lib/story/model';
import type { StoryPulse } from './pulse';
import { displayWidth, padEndToWidth, truncateToWidth, wrapToWidth } from './format';
import { t } from './format';

const ESC = '\x1b[';
const paint = (code: string, s: string) => (s === '' ? s : `${ESC}${code}m${s}${ESC}0m`);
const CYAN = '36';
const YELLOW = '33';
const GREEN = '32';
const RED = '31';
const WHITE = '37';
const ACTIVE_STAGE = '30;46';

/** 전체 폭은 79칸(80칸 화면의 마지막 칸을 비워 줄바꿈이 생기지 않게 한다). */
export const STORY_WIDTH = 79;
const LW = 44;
const RW = 32;
const CONTENT_ROWS = 10;
/** 연결선이 시작하는 칸: '|'(0) + 공백(1) + 이름(2-19) + 공백(20) */
const PULSE_COL = 21;

const STATE_COLOR: Record<State, string> = { live: CYAN, last: YELLOW, ended: RED, gap: WHITE };
const CONN: Record<State, string> = { live: '===>', last: '--->', ended: '--x ', gap: '-.- ' };

const cell = (text: string, w: number, code?: string) => {
  const body = padEndToWidth(truncateToWidth(text, w), w);
  return code ? paint(code, body) : body;
};

/** 시간선 막대: 현재 해만 반전. 막대 오른쪽에는 그 사건에 속한 계열사 수. */
function timeline(stage: number, affiliates: number, lang: Lang): string {
  const parts = STAGES.map((s, i) => (i === stage ? paint(ACTIVE_STAGE, `[>${s.year}<]`) : `[${s.year}]`));
  const bar = parts.join(paint(WHITE, '----'));
  const right = affiliates > 0 ? paint(YELLOW, `| ${affiliates} ${t(lang, 'RECORDS LINKED', '연결된 기록')}`) : '';
  return ` ${bar} ${right}`;
}

const COMPACT: [RegExp, string][] = [
  [/Industries/g, 'Ind.'],
  [/Corporation/g, 'Corp.'],
  [/International/g, "Int'l"],
  [/Engineering/g, 'Eng.'],
  [/Construction/g, 'Constr.'],
  [/Electronic Components/g, 'Electronic Comp.'],
];
/** 영문 이름을 줄여 서로 다른 계열사가 같은 글자로 잘리지 않게 한다. */
const compact = (name: string) => COMPACT.reduce((acc, [re, to]) => acc.replace(re, to), name);

/** 상태별 대표 행. 네 가지 상태(살아 있음, 마지막 확인, 청산, 빈칸)가 모두 보이게 고른다. */
const QUOTA: Record<State, number> = { live: 4, last: 2, ended: 1, gap: 2 };
function pickRows(act: Branch[], max: number): Branch[] {
  const picked = new Set<Branch>();
  for (const st of ['live', 'last', 'ended', 'gap'] as State[]) {
    act.filter((b) => b.state === st).slice(0, QUOTA[st]).forEach((b) => picked.add(b));
  }
  for (const b of act) if (picked.size < max && !picked.has(b)) picked.add(b);
  return act.filter((b) => picked.has(b)).slice(0, max);
}

function leftRows(branches: Branch[], year: string, lang: Lang): { rows: string[]; meta: (Branch | null)[] } {
  const act = branches.filter((b) => isActive(b, year));
  const shown = pickRows(act, CONTENT_ROWS - 1);
  const rows = shown.map((b) => {
    const color = STATE_COLOR[b.state];
    let tail: string;
    if (b.state === 'ended') tail = `${t(lang, 'ended', '청산')} ${b.asOf?.slice(0, 7) ?? ''}`;
    else if (b.state === 'gap') tail = t(lang, '[GAP] no record', '[GAP] 기록 없음');
    else tail = lang === 'en' ? abbreviation(b.to) : b.to;
    const from = lang === 'en' ? compact(b.from) : b.from;
    return ` ${cell(from, 18)} ${paint(color, CONN[b.state])} ${paint(color, cell(tail, LW - 26))}`;
  });
  const meta: (Branch | null)[] = shown.slice();
  if (act.length > shown.length) { rows.push(` ${paint(WHITE, `+${act.length - shown.length} ${t(lang, 'more (see 1998 or 2026)', '더 있음')}`)}`); meta.push(null); }
  if (act.length === 0) rows.push(` ${t(lang, 'No branch has a record in this year.', '이 해에 기록이 있는 계열사가 없습니다.')}`);
  while (rows.length < CONTENT_ROWS) { rows.push(''); meta.push(null); }
  return { rows, meta };
}

/** "Korea Aerospace Industries (KAI)"처럼 괄호 안에 짧은 약칭이 있으면 약칭을 쓴다. */
function abbreviation(name: string): string {
  const m = /\(([A-Za-z&. ]{2,8})\)\s*$/.exec(name);
  return m ? `${name.replace(/\s*\(.*\)\s*$/, '').split(' ').slice(0, 2).join(' ')} (${m[1]})` : name;
}

function rightRows(
  ev: ReturnType<typeof stageEvent>,
  counts: Record<State, number>,
  lang: Lang,
): string[] {
  const rows: string[] = [];
  rows.push(` ${paint(GREEN, `[1. ${t(lang, 'EVENT', '사건')}]`)}`);
  if (ev) {
    rows.push(` ${paint(YELLOW, ev.date)}`);
    const title = wrapToWidth(L(ev.title, lang), RW - 2);
    rows.push(` ${truncateToWidth(title[0] ?? '', RW - 2)}`);
    rows.push(` ${title[1] ? truncateToWidth(title.slice(1).join(' '), RW - 2) : ''}`);
  } else {
    rows.push(` ${t(lang, 'No event recorded', '기록된 사건 없음')}`, '', '');
  }
  rows.push(` ${paint(GREEN, `[2. ${t(lang, 'AFFILIATES', '관련 계열사')}]`)}`);
  const ids = ev?.affiliateIds ?? [];
  const names = ids.slice(0, 4).map((id) => {
    const a = affiliateById.get(id);
    return a ? (lang === 'ko' ? a.name.ko : a.name.en) : id;
  });
  const joined = ids.length
    ? names.map((n) => n.replace(/\s*\(.*\)\s*$/, '')).join(', ') + (ids.length > 4 ? ` +${ids.length - 4}` : '')
    : t(lang, 'not specified', '지정되지 않음');
  const nl = wrapToWidth(joined, RW - 2);
  rows.push(` ${truncateToWidth(nl[0] ?? '', RW - 2)}`);
  rows.push(` ${nl[1] ? truncateToWidth(nl.slice(1).join(' '), RW - 2) : ''}`);
  rows.push(` ${paint(GREEN, `[3. ${t(lang, 'SIGNAL', '신호 현황')}]`)}`);
  rows.push(` ${paint(CYAN, String(counts.live))} ${t(lang, 'live', '살아있음')}  ${paint(YELLOW, String(counts.last))} ${t(lang, 'last seen', '마지막 확인')}`);
  rows.push(` ${paint(RED, String(counts.ended))} ${t(lang, 'ended', '청산')}  ${paint(WHITE, String(counts.gap))} ${t(lang, 'gap', '빈칸')}`);
  while (rows.length < CONTENT_ROWS) rows.push('');
  return rows.slice(0, CONTENT_ROWS);
}

export function stageIndex(year: number | null): number {
  if (year === null) return 1;
  const i = STAGES.findIndex((s) => Number(s.year) === year);
  return i;
}

export function storyPage(year: number | null, lang: Lang, cols: number, repo: ArchiveRepo = PublicRepo): { lines: string[]; menu?: string[]; pulses?: StoryPulse[] } {
  const idx = stageIndex(year);
  const stages = STAGES.map((s) => s.year).join(', ');
  if (idx < 0) {
    return { lines: [t(lang, ` STORY: choose one of ${stages}.  Example: STORY 1999`, ` STORY: ${stages} 중에서 고르세요.  예: STORY 1999`)] };
  }
  if (cols < STORY_WIDTH + 1) {
    return { lines: [t(lang, ' STORY needs an 80-column screen.', ' STORY는 80칸 화면이 필요합니다.')] };
  }
  const st = STAGES[idx]!;
  const ev = stageEvent(st.year, st.prefer);
  const branches = buildBranches(lang, repo, 40);
  const counts = countStates(branches);
  const lines: string[] = [];
  const bar = paint(CYAN, '+');
  const dash = (n: number) => paint(CYAN, '-'.repeat(n));
  const v = paint(CYAN, '|');

  lines.push(timeline(idx, ev?.affiliateIds.length ?? 0, lang));
  lines.push(bar + dash(LW) + bar + dash(RW) + bar);
  lines.push(v + paint(YELLOW, cell(` ${t(lang, 'SIGNAL MAP', '신호 지도')} - ${st.year}`, LW)) + v + paint(YELLOW, cell(` ${t(lang, '3-LAYER STORY', '3층 이야기')}`, RW)) + v);
  lines.push(bar + dash(LW) + bar + dash(RW) + bar);
  const { rows: left, meta } = leftRows(branches, st.year, lang);
  const pulses: StoryPulse[] = [];
  meta.forEach((b, i) => {
    if (b && (b.state === 'live' || b.state === 'last')) pulses.push({ row: lines.length + i, col: PULSE_COL, state: b.state, text: CONN[b.state] });
  });
  const right = rightRows(ev, counts, lang);
  for (let i = 0; i < CONTENT_ROWS; i++) {
    lines.push(v + padVisible(left[i]!, LW) + v + padVisible(right[i]!, RW) + v);
  }
  lines.push(bar + dash(LW) + bar + dash(RW) + bar);

  const src = ev?.sourceArticle;
  const inner = STORY_WIDTH - 4;
  const boxLine = (s: string) => v + ' ' + padVisible(s, inner) + ' ' + v;
  if (src) {
    const head = `[${publisherLabel(src, lang)} ${src.publishedAt}]  ${bylineLabel(src, lang)}`;
    lines.push(boxLine(paint(YELLOW, truncateToWidth(head, inner))));
    lines.push(boxLine(paint(YELLOW, truncateToWidth(src.title, inner))));
    const ex = src.excerpt ? wrapToWidth(`"${src.excerpt}"`, inner) : [t(lang, 'Excerpt being verified.', '발췌 확인 중')];
    lines.push(boxLine(ex[0] ?? ''));
    lines.push(boxLine(ex.length > 2 ? truncateToWidth(`${ex[1]} ${ex.slice(2).join(' ')}`, inner) : (ex[1] ?? '')));
    lines.push(boxLine(paint(CYAN, `SOURCE ${src.id}  ${t(lang, '(full excerpt and link)', '(전체 발췌와 링크)')}`)));
  } else {
    lines.push(boxLine(t(lang, 'No article is linked to this stage.', '이 단계에 연결된 기사가 없습니다.')), boxLine(''), boxLine(''), boxLine(''), boxLine(''));
  }
  lines.push(bar + dash(STORY_WIDTH - 2) + bar);
  lines.push(
    ' ' + truncateToWidth(t(lang, '1-6 pick a year (1=1998 ... 6=2026)  |  TO 2026  |  GO MAIN', '1-6 연도 선택 (1=1998 ... 6=2026)  |  TO 2026  |  GO MAIN'), STORY_WIDTH - 1),
  );
  return { lines, menu: STAGES.map((s) => `STORY ${s.year}`), pulses };
}

/** ANSI가 섞인 문자열을 보이는 폭 기준으로 채운다. */
function padVisible(s: string, w: number): string {
  // eslint-disable-next-line no-control-regex
  const visible = s.replace(/\x1b\[[0-9;]*m/g, '');
  const gap = w - displayWidth(visible);
  return gap > 0 ? s + ' '.repeat(gap) : s;
}
