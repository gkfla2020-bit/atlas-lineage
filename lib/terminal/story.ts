/**
 * STORY [연도] — 1막 "해체": PC통신 이야기 화면(1998, 1999, 2000).
 * 80x25 격자에 맞춘 한 화면(22줄)을 엔진이 ANSI 텍스트로 그린다. 웹, SSH, telnet이 같은 화면을 받는다.
 * 틀은 ASCII(+ - |)만 쓴다: CP949의 선 문자는 두 칸으로 계산되어 격자가 어긋나기 때문이다.
 *
 * 화면의 역할(겹치지 않게 나눈 것):
 *   1998-2000 해체(이 화면): 그 시점의 사건과 그때의 계열사 상태. 오늘의 운명(8/3/2/5)은 보여주지 않는다.
 *   그 뒤(TO 2026): 2026 화면의 월드와 타임머신 도시가 해마다의 변화와 오늘의 지도를 보여준다.
 * 내용은 전부 아카이브에서 온다: 사건, 그 해의 사건 목록, 사건의 출처 기사 발췌.
 */
import type { Lang } from '@/lib/types';
import { PublicRepo, type ArchiveRepo } from '@/lib/archive/repo';
import { affiliateById, bylineLabel, events, L, publisherLabel } from '@/lib/archive/load';
import { STAGES, stageEvent } from '@/lib/story/model';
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
/** 본문 줄 수. 화면 틀이 있으면 한 쪽이 21줄이라(session.ts PAGE_LINES_FRAMED) 전체가 21줄 안에 들어야 쪽이 넘어가지 않는다. */
const CONTENT_ROWS = 9;

/** 이 화면이 다루는 해. 그 뒤의 해는 TO 2026(타임머신 도시)이 다룬다. */
export const STORY_YEARS = [1998, 1999, 2000] as const;
const ACT1 = STAGES.slice(0, 3);
/** 회선이 끊기는 단계(0=1998, 1=1999, 2=2000): 1999-08-26 워크아웃. */
const DROP_STAGE = 1;

/** 계열사의 그 해 기록 유형을 짧은 표시로. */
const TAG: Record<string, { tag: string; color: string }> = {
  workout: { tag: '[W]', color: YELLOW },
  split: { tag: '[S]', color: CYAN },
  'workout-exit': { tag: '[X]', color: GREEN },
  'creditor-support': { tag: '[K]', color: CYAN },
  liquidation: { tag: '[L]', color: RED },
  acquired: { tag: '[A]', color: CYAN },
};

const cell = (text: string, w: number, code?: string) => {
  const body = padEndToWidth(truncateToWidth(text, w), w);
  return code ? paint(code, body) : body;
};

/** 시간선: 1998-2000만 고르고, 끝에 2026으로 가는 길(TO 2026)을 안내한다. */
function timeline(stage: number): string {
  const parts = ACT1.map((s, i) => (i === stage ? paint(ACTIVE_STAGE, `[>${s.year}<]`) : `[${s.year}]`));
  const bar = parts.join(paint(WHITE, '----'));
  const next = paint(CYAN, '--> 2026: TO 2026');
  return ` ${bar}${paint(WHITE, '--')}${next}`;
}

type Ev = NonNullable<ReturnType<typeof stageEvent>>;

/** 왼쪽: 그 사건에 묶인 계열사의 "그때" 상태. 묶인 계열사가 없으면 그 해의 사건 목록. */
function leftRows(ev: Ev | null, year: string, lang: Lang): { title: string; rows: string[] } {
  const rows: string[] = [];
  const ids = ev?.affiliateIds ?? [];
  const inYear = ids
    .map((id) => {
      const a = affiliateById.get(id);
      const tr = a?.transitions.find((x) => x.date.startsWith(year));
      return a && tr ? { a, tr } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  if (inYear.length > 0) {
    const shown = inYear.slice(0, CONTENT_ROWS - 1);
    shown.forEach(({ a, tr }, i) => {
      const t0 = TAG[tr.type] ?? { tag: '[ ]', color: WHITE };
      const name = (lang === 'ko' ? a.name.ko : a.name.en).replace(/\s*\(.*\)\s*$/, '');
      rows.push(` ${String(i + 1).padStart(2, '0')} ${cell(name, LW - 9)} ${paint(t0.color, t0.tag)}`);
    });
    if (inYear.length > shown.length) rows.push(` ${paint(WHITE, `+${inYear.length - shown.length} ${t(lang, 'more', '더 있음')}`)}`);
    return { title: `${year} - ${inYear.length} ${t(lang, 'NAMED IN THIS EVENT', '이 사건에 오른 이름')}`, rows };
  }
  const list = events.filter((e) => e.date.startsWith(year)).sort((x, y) => x.date.localeCompare(y.date));
  const shown = list.slice(0, CONTENT_ROWS - 1);
  for (const e of shown) rows.push(` ${paint(YELLOW, cell(e.date.slice(0, 7), 8))}${cell(L(e.title, lang), LW - 10)}`);
  if (list.length > shown.length) rows.push(` ${paint(WHITE, `+${list.length - shown.length} ${t(lang, 'more', '더 있음')}`)}`);
  if (list.length === 0) rows.push(` ${t(lang, 'No event recorded.', '기록된 사건이 없습니다.')}`);
  return { title: `${year} - ${t(lang, 'EVENTS OF THE YEAR', '그해의 사건')}`, rows };
}

function rightRows(ev: Ev | null, lang: Lang): string[] {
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
  rows.push(` ${paint(GREEN, `[2. ${t(lang, 'WHAT CHANGED', '무엇이 바뀌었나')}]`)}`);
  const sum = ev?.summary ? wrapToWidth(L(ev.summary, lang), RW - 2) : [];
  for (let i = 0; i < 2; i++) {
    const line = sum[i];
    rows.push(line === undefined ? '' : ` ${i === 1 && sum.length > 2 ? truncateToWidth(sum.slice(1).join(' '), RW - 2) : line}`);
  }
  rows.push(` ${paint(GREEN, `[3. ${t(lang, 'NEXT', '다음')}]`)}`);
  rows.push(` ${paint(CYAN, 'TO 2026')} ${t(lang, "today's map", '오늘의 지도')}`);
  while (rows.length < CONTENT_ROWS) rows.push('');
  return rows.slice(0, CONTENT_ROWS);
}

/** 연도(또는 null)를 1막 안의 위치로. 1막 밖이면 -1. */
export function stageIndex(year: number | null): number {
  if (year === null) return 1;
  return STORY_YEARS.indexOf(year as (typeof STORY_YEARS)[number]);
}

/** 이 STORY 화면이 회선이 끊기는 화면(NO CARRIER)인가. 웹은 이걸 보고 2026에서 이야기를 끊긴 다음부터 잇는다. */
export function isLineDrop(year: number | null): boolean {
  return stageIndex(year) === DROP_STAGE;
}

export function storyPage(year: number | null, lang: Lang, cols: number, _repo: ArchiveRepo = PublicRepo): { lines: string[]; menu?: string[] } {
  void _repo;
  const idx = stageIndex(year);
  if (idx < 0) {
    return {
      lines: [
        t(lang, ` STORY covers the breakup: ${STORY_YEARS.join(', ')}.  Example: STORY 1999`, ` STORY는 해체의 순간(${STORY_YEARS.join(', ')})을 보여줍니다.  예: STORY 1999`),
        t(lang, ' For 2005-2026 use TO 2026.', ' 2005-2026은 TO 2026에서 이어집니다.'),
      ],
    };
  }
  if (cols < STORY_WIDTH + 1) {
    return { lines: [t(lang, ' STORY needs an 80-column screen.', ' STORY는 80칸 화면이 필요합니다.')] };
  }
  const st = ACT1[idx]!;
  const ev = stageEvent(st.year, st.prefer);
  const lines: string[] = [];
  const bar = paint(CYAN, '+');
  const dash = (n: number) => paint(CYAN, '-'.repeat(n));
  const v = paint(CYAN, '|');

  const left = leftRows(ev, st.year, lang);
  const right = rightRows(ev, lang);
  lines.push(timeline(idx));
  lines.push(bar + dash(LW) + bar + dash(RW) + bar);
  lines.push(v + paint(YELLOW, cell(` ${left.title}`, LW)) + v + paint(YELLOW, cell(` ${t(lang, 'THE RECORD', '기록')}`, RW)) + v);
  lines.push(bar + dash(LW) + bar + dash(RW) + bar);
  for (let i = 0; i < CONTENT_ROWS; i++) {
    lines.push(v + padVisible(left.rows[i] ?? '', LW) + v + padVisible(right[i] ?? '', RW) + v);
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
  const hint = t(lang, '1-3 pick a year  |  TO 2026  |  GO MAIN', '1-3 연도 선택  |  TO 2026  |  GO MAIN');
  // 1999-08-26(워크아웃) 화면에서 회선이 끊긴다: 붕괴를 풀어 쓰지 않고 모뎀의 응답어 한 줄만 남긴다(narrative/pc-tongsin-storyline.md 막 2).
  // 다시 걸려면 TO 2026(F5) 또는 ATDT 2026.
  if (idx === DROP_STAGE) {
    const redial = t(lang, 'ATDT 2026 to redial', 'ATDT 2026으로 다시 걸기');
    lines.push(' ' + paint(RED, 'NO CARRIER') + '  ' + truncateToWidth(redial, STORY_WIDTH - 14));
  } else {
    lines.push(' ' + truncateToWidth(hint, STORY_WIDTH - 1));
  }
  return { lines, menu: STORY_YEARS.map((y) => `STORY ${y}`) };
}

/** ANSI가 섞인 문자열을 보이는 폭 기준으로 채운다. */
function padVisible(s: string, w: number): string {
  // eslint-disable-next-line no-control-regex
  const visible = s.replace(/\x1b\[[0-9;]*m/g, '');
  const gap = w - displayWidth(visible);
  return gap > 0 ? s + ' '.repeat(gap) : s;
}
