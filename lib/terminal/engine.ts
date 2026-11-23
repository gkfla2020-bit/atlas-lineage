/**
 * Mockup command engine. Input: one command line. Output: ANSI lines + UI effects.
 * Isomorphic (no DOM), so the later SSH/telnet adapters can reuse it (spec 01, D1).
 * Mockup scope: HELP, LIST, TRACE, EVENT, READ, ASK, GAPS, LANG, COLOR, CRT, CLS, MODERN, BYE.
 */
import type { Affiliate, Lang } from '@/lib/types';
import { daewoo, events, eventById, eventNo, L, publisherLabel, bylineLabel, shortSource } from '@/lib/archive/load';
import { padEndToWidth, truncateToWidth, wrapToWidth } from '@/lib/text/width';
import { children, stateAt, TRANSITION_LABEL, YEAR_MAX } from '@/lib/mock/lineage-state';
import { ask, PREPARED } from '@/lib/mock/archivist';
import { yearOf } from '@/lib/lineage/dates';
import { PublicRepo, type ArchiveRepo } from '@/lib/archive/repo';
import { A, header, para, rule, t } from './format';
import { parse } from './parser';
import { help as mainHelp, lineage, sourcePanel, toYear, traceCount, whois } from './commands';

export { A };

export type Effect =
  | { type: 'clear' }
  | { type: 'mode'; mode: 'modern'; year?: number; requestedAt?: number }
  | { type: 'lang'; lang: Lang }
  | { type: 'color'; theme: 'amber' | 'green' }
  | { type: 'crt'; on: boolean }
  | { type: 'microfilm'; eventId: string }
  | { type: 'bye' };

export interface EngineContext {
  lang: Lang;
  cols: number;
  /** 조회 데이터. 없으면 공개 데이터만 쓴다. */
  repo?: ArchiveRepo;
  /** 시각 함수(테스트에서 고정). */
  now?: () => number;
}

export interface EngineOutput {
  lines: string[];
  effects: Effect[];
}

const T = {
  unknown: { en: 'unknown command', ko: '알 수 없는 명령' },
};

export function banner(lang: Lang, cols: number, today: string, repo: ArchiveRepo = PublicRepo): string[] {
  const roster = repo.roster();
  const privLine = roster
    ? t(lang, `PRIVATE ARCHIVE CONNECTED (local only): ${roster.rows.length} AFFILIATES (KFTC 1998-04-15)`, `비공개 아카이브 연결됨(로컬 전용): 계열사 ${roster.rows.length}곳 (공정위 1998-04-15)`)
    : t(lang, 'PUBLIC DATA ONLY: company-by-company 1998 roster not connected', '공개 데이터만: 1998 회사별 명단 미연결');
  const art = [
    '    _  _____ _        _    ____  ',
    '   / \\|_   _| |      / \\  / ___| ',
    '  / _ \\ | | | |     / _ \\ \\___ \\ ',
    ' / ___ \\| | | |___ / ___ \\ ___) |',
    '/_/   \\_\\_| |_____/_/   \\_\\____/ ',
  ];
  return [
    ...art.map((l) => A.hi(A.b(l))),
    A.b('   L I N E A G E   ::   1 9 9 8   T E R M I N A L'),
    '',
    rule(cols, '='),
    ...para(
      t(
        lang,
        'SEOUL ECONOMIC DAILY ARCHIVE BBS  ::  DAEWOO GROUP (1967-2000) AND WHERE ITS COMPANIES WENT',
        '서울경제 아카이브 BBS  ::  대우그룹(1967-2000)과 옛 계열사들의 행방',
      ),
      cols,
      ' ',
    ),
    ...para(
      t(
        lang,
        `GUEST LOGIN OK   SYSTEM DATE ${today}   ${daewoo.sources.length} ARTICLES  ${daewoo.affiliates.length} COMPANIES  ${daewoo.events.length} EVENTS  ${daewoo.gaps.length} GAPS`,
        `손님 접속 확인   시스템 날짜 ${today}   기사 ${daewoo.sources.length}건  기업 ${daewoo.affiliates.length}곳  사건 ${daewoo.events.length}건  미확인 ${daewoo.gaps.length}건`,
      ),
      cols,
      ' ',
      A.d,
    ),
    ...para(privLine, cols, ' '),
    rule(cols, '='),
    '',
    ...para(
      t(lang, 'Type HELP and press Enter.  Try:  TRACE 37   WHOIS 대우조선해양   LINEAGE 대우중공업   SOURCE sed-10099961   TO 2026',
        'HELP 입력 후 Enter.  예:  TRACE 37   WHOIS 대우조선해양   LINEAGE 대우중공업   SOURCE sed-10099961   TO 2026'),
      cols,
      ' ',
    ),
    '',
  ];
}

const affiliates = daewoo.affiliates;

function nowLine(a: Affiliate, lang: Lang): string {
  const s = stateAt(a, YEAR_MAX);
  if (a.successor) {
    const g = a.successor.group ? L(a.successor.group, lang) : '';
    const grp = g && !L(a.successor.name, lang).includes(g) ? ` (${g})` : '';
    const tag = a.successor.current ? '' : t(lang, ` [last verified ${a.successor.asOf}]`, ` [마지막 확인 ${a.successor.asOf}]`);
    return `-> ${L(a.successor.name, lang)}${grp}${tag}`;
  }
  if (s.ended && s.last) {
    const q = s.last.dateQualifier === 'by' ? t(lang, 'by ', '') : '';
    return `${L(TRANSITION_LABEL[s.last.type], lang)} ${q}${s.last.date}${s.last.dateQualifier === 'by' && lang === 'ko' ? ' 이전' : ''}`;
  }
  return t(lang, '-> successor being verified (확인 중)', '-> 승계 법인 확인 중');
}

function list(lang: Lang, cols: number): string[] {
  const out = [...header(t(lang, 'DAEWOO GROUP :: 18 COMPANY RECORDS', '대우그룹 :: 기업 기록 18건'), cols)];
  const nameW = Math.min(36, Math.max(18, Math.floor((cols - 8) * 0.45)));
  out.push(A.d(`  NO  ${padEndToWidth(t(lang, '1998 COMPANY', '1998년 회사'), nameW)}${t(lang, 'NOW (LATEST VERIFIED)', '현재 (최신 확인)')}`));
  affiliates.forEach((a, i) => {
    const no = String(i + 1).padStart(2, '0');
    const nm = (a.parentId ? ' +- ' : '') + L(a.name, lang);
    const now = nowLine(a, lang);
    const restW = Math.max(16, cols - 1 - 6 - nameW);
    const nowLines = wrapToWidth(now, restW);
    const flag = a.workout1999 ? '*' : ' ';
    out.push(`  ${A.b(no)}${flag} ${padEndToWidth(truncateToWidth(nm, nameW - 1), nameW)}${a.successor ? A.b(nowLines[0]!) : A.d(nowLines[0]!)}`);
    for (const l of nowLines.slice(1)) out.push(' '.repeat(6 + nameW) + l);
  });
  out.push('');
  out.push(...para(t(lang, '* = one of the 12 affiliates placed under workout on 1999-08-26.  LINEAGE #<no> for details.',
    '* = 1999-08-26 워크아웃 대상 12개사.  자세히: LINEAGE #<번호>'), cols, '  ', A.d));
  return out;
}

function traceGroup(lang: Lang, cols: number): string[] {
  const out = [...header(`TRACE :: ${L(daewoo.name, lang)}  ${daewoo.era.founded}-${daewoo.era.dissolved}`, cols)];
  out.push(...para(L(daewoo.summary, lang), cols, '  '));
  out.push('');
  out.push(`  ${A.hi(A.b(L(daewoo.name, lang).toUpperCase()))}`);
  const roots = affiliates.filter((a) => !a.parentId);
  roots.forEach((r, i) => {
    const lastRoot = i === roots.length - 1;
    const kids = children(r.id);
    const head = `  ${lastRoot ? '`--' : '+--'} `;
    const lineText = kids.length ? `${L(r.name, lang)}  ${A.d(nowLine(r, lang))}` : `${L(r.name, lang)}  ${r.successor ? A.b(nowLine(r, lang)) : A.d(nowLine(r, lang))}`;
    out.push(head + lineText);
    kids.forEach((k, j) => {
      const lastKid = j === kids.length - 1;
      const pre = `  ${lastRoot ? '    ' : '|   '} ${lastKid ? '`--' : '+--'} `;
      out.push(pre + `${L(k.name, lang)}  ${k.successor ? A.b(nowLine(k, lang)) : A.d(nowLine(k, lang))}`);
    });
  });
  out.push('');
  out.push(...para(t(lang, 'LINEAGE #<no> for one company.  EVENT 1999 for the year of the collapse.', 'LINEAGE #<번호>로 한 회사 보기.  EVENT 1999로 붕괴의 해 보기.'), cols, '  ', A.d));
  return out;
}

function eventLines(year: number, lang: Lang, cols: number): string[] {
  const list = events.filter((e) => yearOf(e.date) === year);
  const out = [...header(t(lang, `EVENT ${year} :: ${list.length} TURNING POINT(S)`, `${year}년 :: 분기점 ${list.length}건`), cols)];
  if (list.length === 0) {
    const years = [...new Set(events.map((e) => yearOf(e.date)))].join(' ');
    out.push(...para(t(lang, `No recorded event in ${year}. Years with events: ${years}`, `${year}년 기록된 사건이 없습니다. 사건이 있는 해: ${years}`), cols, '  '));
    return out;
  }
  for (const e of list) {
    const no = eventNo.get(e.id)!;
    out.push(`  ${A.b(`[#${String(no).padStart(2, '0')}]`)} ${A.b(padEndToWidth(e.date, 10))} ${e.key ? A.hi('*') : ' '} ${L(e.title, lang)}`);
    out.push(...para(L(e.summary, lang), cols, '                  '));
    out.push(...para(`${shortSource(e.sourceArticle, lang)}   READ ${no}`, cols, '                  ', A.d));
  }
  return out;
}

function read(arg: string, lang: Lang, cols: number, effects: Effect[]): string[] {
  const n = Number(arg.replace('#', ''));
  const e = Number.isInteger(n) ? events[n - 1] : events.find((x) => x.id === arg);
  if (!e) return para(t(lang, `No event #${arg}. Event numbers run 1-${events.length}.`, `#${arg} 사건이 없습니다. 번호는 1-${events.length}.`), cols, ' ');
  effects.push({ type: 'microfilm', eventId: e.id });
  const s = e.sourceArticle;
  const out = [...header(t(lang, `MICROFILM READER :: REEL ${e.date.slice(0, 7)}  FRAME #${eventNo.get(e.id)}`, `마이크로필름 판독기 :: ${e.date.slice(0, 7)} 릴  #${eventNo.get(e.id)}`), cols)];
  out.push(...para(s.title, cols, '  ', A.b));
  out.push(...para(`${publisherLabel(s, lang)} · ${bylineLabel(s, lang)} · ${t(lang, 'input', '입력')} ${s.publishedAt}`, cols, '  ', A.d));
  out.push('');
  if (s.excerpt) out.push(...para(`"${s.excerpt}"`, cols, '    '));
  else if (s.wireSummary) out.push(...para(t(lang, 'Excerpt being verified. Archive summary: ', '발췌 확인 중. 아카이브 요약: ') + L(s.wireSummary, lang), cols, '    ', A.d));
  if (s.editorNote) out.push(...para(L(s.editorNote, lang), cols, '    ', A.hi));
  out.push('');
  out.push(`  ${A.link(s.url)}`);
  out.push(...para(t(lang, '(Microfilm viewer opened. Esc closes it.)', '(마이크로필름 뷰어가 열렸습니다. Esc로 닫기)'), cols, '  ', A.d));
  return out;
}

function askLines(q: string, lang: Lang, cols: number): string[] {
  const out = [...header(t(lang, 'AI ARCHIVIST :: DEMO (prepared answers, no live model)', 'AI 아키비스트 :: 시연 (준비된 답변, 실제 모델 없음)'), cols)];
  if (!q) {
    out.push(...para(t(lang, 'Usage: ASK <question>. Prepared questions:', '사용법: ASK <질문>. 준비된 질문:'), cols, '  '));
    for (const p of PREPARED) out.push(...para(`ASK ${L(p.question, lang)}`, cols, '    ', A.b));
    return out;
  }
  out.push(...para(`Q. ${q}`, cols, '  ', A.b));
  const ans = ask(q, lang);
  if (!ans.matched) {
    out.push(...para(`A. ${ans.text}`, cols, '  ', A.hi));
    return out;
  }
  ans.sentences.forEach((s, i) => {
    const mark = s.dateBasis.length ? `[${i + 1}*]` : `[${i + 1}]`;
    out.push(...para(`${i === 0 ? 'A.' : '  '} ${s.text} ${mark}`, cols, '  '));
    if (s.editorNote) out.push(...para(`${t(lang, "* Editor's note: ", '* 편집자 주: ')}${s.editorNote}`, cols, '     ', A.hi));
  });
  out.push('');
  ans.sentences.forEach((s, i) => {
    out.push(...para(`[${i + 1}] ${s.source.publishedAt} · ${s.source.title} · ${publisherLabel(s.source, lang)}   READ ${s.eventNo}`, cols, '  ', A.d));
    out.push(`      ${A.link(s.source.url)}`);
    if (s.dateBasis.length) {
      out.push(...para(t(lang, `Date basis for [${i + 1}*] (cross-checks, not Seoul Economic Daily sources):`, `[${i + 1}*] 날짜 근거 (교차 확인 기록, 서울경제 기사 아님):`), cols, '      ', A.hi));
      for (const c of s.dateBasis) {
        out.push(...para(`${c.publisher} · ${c.date} · ${c.title}`, cols, '        '));
        out.push(`        ${A.link(c.url)}`);
      }
    }
  });
  return out;
}

function gaps(lang: Lang, cols: number): string[] {
  const out = [...header(t(lang, `ARCHIVE GAPS :: ${daewoo.gaps.length} ITEMS BEING VERIFIED`, `미확인 항목 :: ${daewoo.gaps.length}건 확인 중`), cols)];
  daewoo.gaps.forEach((g, i) => {
    out.push(`  ${A.b(String(i + 1).padStart(2, '0'))} ${L(g.subject, lang)}`);
    out.push(...para(L(g.why, lang), cols, '     ', A.d));
  });
  return out;
}


export function runCommand(line: string, ctx: EngineContext): EngineOutput {
  const effects: Effect[] = [];
  const { lang, cols } = ctx;
  const repo = ctx.repo ?? PublicRepo;
  const out = (lines: string[]): EngineOutput => ({ lines, effects });
  try {
    const c = parse(line);
    switch (c.kind) {
      case 'EMPTY':
        return out([]);
      case 'HELP':
        return out(mainHelp(lang, cols));
      case 'TRACE':
        if (c.target === 'group') return out(traceGroup(lang, cols));
        if (c.target === 'count') return out(traceCount(c.n, c.raw, repo, lang, cols));
        return out(traceCount(null, c.raw, repo, lang, cols));
      case 'WHOIS':
        return out(whois(c.q, repo, lang, cols));
      case 'LINEAGE':
        return out(lineage(c.q, repo, lang, cols));
      case 'SOURCE':
        return out(sourcePanel(c.docId, repo, lang, cols));
      case 'TO': {
        const r = toYear(c.year, c.raw, lang, cols);
        if (r.go) effects.push({ type: 'mode', mode: 'modern', year: 2026, requestedAt: (ctx.now ?? Date.now)() });
        return out(r.lines);
      }
      case 'LIST':
        return out(list(lang, cols));
      case 'EVENT':
        if (c.year === null) return out(para(t(lang, 'Usage: EVENT <year>, e.g. EVENT 1999', '사용법: EVENT <연도>, 예: EVENT 1999'), cols, ' '));
        return out(eventLines(c.year, lang, cols));
      case 'READ':
        return out(read(c.arg, lang, cols, effects));
      case 'ASK':
        return out(askLines(c.q, lang, cols));
      case 'GAPS':
        return out(gaps(lang, cols));
      case 'LANG':
        effects.push({ type: 'lang', lang: c.lang });
        return out([c.lang === 'ko' ? ' 언어: 한국어' : ' LANGUAGE: ENGLISH']);
      case 'COLOR':
        effects.push({ type: 'color', theme: c.theme });
        return out([` PHOSPHOR: ${c.theme.toUpperCase()}`]);
      case 'CRT':
        effects.push({ type: 'crt', on: c.on });
        return out([` CRT ${c.on ? 'ON' : 'OFF'}`]);
      case 'CLS':
        effects.push({ type: 'clear' });
        return out([]);
      case 'MODERN':
        effects.push({ type: 'mode', mode: 'modern' });
        return out([t(lang, ' Switching to the 2026 view.', ' 2026 화면으로 전환합니다.')]);
      case 'BYE':
        effects.push({ type: 'bye' });
        return out(['', t(lang, ' NO CARRIER', ' 접속을 종료합니다 · NO CARRIER'), '']);
      case 'UNKNOWN':
        return out(
          para(
            `?${L(T.unknown, lang)}: ${truncateToWidth(c.raw, 20)}${c.suggest ? t(lang, `  Did you mean ${c.suggest}?`, `  ${c.suggest}을(를) 찾으셨나요?`) : ''}  HELP`,
            cols,
            ' ',
          ),
        );
    }
  } catch (err) {
    return out([` ?SYSTEM ERROR ${String((err as Error)?.message ?? err).slice(0, 40)}`]);
  }
}
