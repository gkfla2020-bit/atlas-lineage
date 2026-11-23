/**
 * Mockup command engine. Input: one command line. Output: ANSI lines + UI effects.
 * Isomorphic (no DOM), so the later SSH/telnet adapters can reuse it (spec 01, D1).
 * Mockup scope: HELP, LIST, TRACE, EVENT, READ, ASK, GAPS, LANG, COLOR, CRT, CLS, MODERN, BYE.
 */
import type { Affiliate, Lang } from '@/lib/types';
import { daewoo, events, eventById, eventNo, L, publisherLabel, bylineLabel, shortSource } from '@/lib/archive/load';
import { padEndToWidth, truncateToWidth, wrapToWidth, displayWidth } from '@/lib/text/width';
import { children, stateAt, TRANSITION_LABEL, YEAR_MAX } from '@/lib/mock/lineage-state';
import { ask, PREPARED } from '@/lib/mock/archivist';
import { yearOf } from '@/lib/lineage/dates';

export type Effect =
  | { type: 'clear' }
  | { type: 'mode'; mode: 'modern' }
  | { type: 'lang'; lang: Lang }
  | { type: 'color'; theme: 'amber' | 'green' }
  | { type: 'crt'; on: boolean }
  | { type: 'microfilm'; eventId: string }
  | { type: 'bye' };

export interface EngineContext {
  lang: Lang;
  cols: number;
}

export interface EngineOutput {
  lines: string[];
  effects: Effect[];
}

const ESC = '\x1b[';
export const A = {
  b: (s: string) => `${ESC}1m${s}${ESC}22m`,
  d: (s: string) => `${ESC}2m${s}${ESC}22m`,
  r: (s: string) => `${ESC}7m${s}${ESC}27m`,
  u: (s: string) => `${ESC}4m${s}${ESC}24m`,
  hi: (s: string) => `${ESC}93m${s}${ESC}39m`,
  link: (url: string, text = url) => `\x1b]8;;${url}\x07${ESC}4m${text}${ESC}24m\x1b]8;;\x07`,
};

const T = {
  unknown: { en: 'unknown command', ko: '알 수 없는 명령' },
};

function t(lang: Lang, en: string, ko: string) {
  return lang === 'ko' ? ko : en;
}

/** Wrap plain text and apply a style to each wrapped line. */
function para(text: string, cols: number, indent = '', style?: (s: string) => string): string[] {
  const w = Math.max(12, cols - 1 - displayWidth(indent));
  return wrapToWidth(text, w).map((l) => indent + (style ? style(l) : l));
}

function rule(cols: number, ch = '-') {
  return A.d(ch.repeat(Math.max(10, Math.min(cols - 1, 78))));
}

function header(title: string, cols: number): string[] {
  const w = Math.min(cols - 1, 78);
  const inner = ` ${title} `;
  const pad = Math.max(0, w - displayWidth(inner));
  return [A.r(A.b(inner + ' '.repeat(pad)))];
}

export function banner(lang: Lang, cols: number, today: string): string[] {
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
    rule(cols, '='),
    '',
    ...para(
      t(lang, 'Type HELP and press Enter.  Try:  LIST   TRACE daewoo   EVENT 1999   ASK what happened to daewoo shipbuilding',
        'HELP 입력 후 Enter.  예:  LIST   TRACE daewoo   EVENT 1999   ASK 대우조선해양은 어떻게 됐나요'),
      cols,
      ' ',
    ),
    '',
  ];
}

function help(lang: Lang, cols: number): string[] {
  const rows: [string, string, string][] = [
    ['HELP', 'this list', '명령 목록'],
    ['LIST', 'Daewoo affiliates and where they went', '대우 계열사와 지금의 행방'],
    ['TRACE daewoo', 'lineage tree of the whole group', '그룹 전체 계보 나무'],
    ['TRACE <no|id>', "one company's chain of events (e.g. TRACE 6)", '한 회사의 변천 (예: TRACE 6)'],
    ['EVENT <year>', 'turning points in a year (e.g. EVENT 1999)', '그 해의 분기점 (예: EVENT 1999)'],
    ['READ <#no>', 'open the source article on microfilm', '출처 기사를 마이크로필름으로 열기'],
    ['ASK <question>', 'ask the archivist (prepared demo answers)', '아키비스트에게 질문 (시연용 준비 답변)'],
    ['GAPS', 'what the archive has not verified yet', '아직 확인하지 못한 항목'],
    ['LANG EN|KO', 'switch language', '언어 전환'],
    ['COLOR AMBER|GREEN', 'phosphor colour', '화면 색'],
    ['CRT ON|OFF', 'scanline effect', '주사선 효과'],
    ['CLS', 'clear the screen', '화면 지우기'],
    ['MODERN', 'open the 2026 lineage view', '2026 계보 화면 열기'],
  ];
  const w = 20;
  const out = [...header(t(lang, 'COMMANDS', '명령어'), cols)];
  for (const [c, en, ko] of rows) {
    const desc = t(lang, en, ko);
    const lines = wrapToWidth(desc, Math.max(20, cols - 1 - w - 2));
    out.push(`  ${A.b(padEndToWidth(c, w))}${lines[0]}`);
    for (const l of lines.slice(1)) out.push(' '.repeat(w + 2) + l);
  }
  out.push('');
  out.push(...para(t(lang, 'Real SSH/telnet access (ssh -p 1998 guest@host) is planned for the full build. Arrow keys recall history.',
    '실제 SSH/telnet 접속(ssh -p 1998 guest@host)은 완성본에서 제공 예정입니다. 방향키로 이전 명령을 불러옵니다.'), cols, '  ', A.d));
  return out;
}

const affiliates = daewoo.affiliates;
function affByArg(arg: string): Affiliate | null {
  const n = Number(arg);
  if (Number.isInteger(n) && n >= 1 && n <= affiliates.length) return affiliates[n - 1]!;
  const q = arg.toLowerCase();
  return (
    affiliates.find((a) => a.id === q) ??
    affiliates.find((a) =>
      [a.name.en, a.name.ko, ...(a.aliases.en ?? []), ...(a.aliases.ko ?? [])].some((x) => x.toLowerCase().includes(q)),
    ) ??
    null
  );
}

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
  out.push(...para(t(lang, '* = one of the 12 affiliates placed under workout on 1999-08-26.  TRACE <no> for details.',
    '* = 1999-08-26 워크아웃 대상 12개사.  자세히: TRACE <번호>'), cols, '  ', A.d));
  return out;
}

function trace(arg: string, lang: Lang, cols: number): string[] {
  if (!arg || /^daewoo|^대우그룹$|^group$/i.test(arg)) return traceGroup(lang, cols);
  const a = affByArg(arg);
  if (!a) return para(t(lang, `No company matches "${arg}". Type LIST for numbers.`, `"${arg}"에 해당하는 회사가 없습니다. LIST로 번호를 확인하세요.`), cols, ' ');
  const out = [...header(`TRACE :: ${L(a.name, lang)}`, cols)];
  if (a.parentId) {
    const p = affiliates.find((x) => x.id === a.parentId)!;
    out.push(...para(t(lang, `part of ${p.name.en} until it was separated`, `${p.name.ko}에서 분리`), cols, '  ', A.d));
  }
  for (const tr of a.transitions) {
    const e = eventById.get(tr.eventId);
    const no = eventNo.get(tr.eventId);
    const date = padEndToWidth((tr.dateQualifier === 'by' ? '<=' : '') + tr.date, 12);
    const label = L(TRANSITION_LABEL[tr.type], lang);
    const to = tr.to ? ` -> ${L(tr.to.name, lang)}` : tr.newName ? ` -> ${L(tr.newName, lang)}` : '';
    out.push(`  ${A.b(date)} ${A.r(` ${label} `)}${to}`);
    if (e) {
      out.push(...para(L(e.title, lang), cols, '               '));
      out.push(...para(`[#${no}] ${shortSource(e.sourceArticle, lang)}   READ ${no}`, cols, '               ', A.d));
    }
  }
  out.push('');
  if (a.successor) {
    const s = a.successor;
    out.push(`  ${A.hi(A.b('NOW'))}  ${A.b(L(s.name, lang))}${s.group ? ` / ${L(s.group, lang)}` : ''}`);
    out.push(...para(s.current ? t(lang, `current as of ${s.asOf}`, `${s.asOf} 기준 현재`) : t(lang, `last verified ${s.asOf}; later status being verified`, `${s.asOf} 마지막 확인, 이후는 확인 중`), cols, '       ', A.d));
    for (const ev of s.evidence) out.push(...para(`${ev.publishedAt} ${ev.title}`, cols, '       ', A.d));
    if (s.atlasUrl) out.push(`       ${t(lang, 'View on Sedaily ATLAS:', '서울경제 ATLAS에서 보기:')} ${A.link(s.atlasUrl)}`);
  } else {
    out.push(`  ${A.hi(A.b('NOW'))}  ${t(lang, 'Successor being verified (확인 중). See GAPS.', '승계 법인 확인 중. GAPS 참고.')}`);
  }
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
  out.push(...para(t(lang, 'TRACE <no> for one company.  EVENT 1999 for the year of the collapse.', 'TRACE <번호>로 한 회사 보기.  EVENT 1999로 붕괴의 해 보기.'), cols, '  ', A.d));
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
  else if (s.wireSummary) out.push(...para(t(lang, 'Archive summary (our sentence, not article text): ', '아카이브 요약(우리가 쓴 문장, 기사 원문 아님): ') + L(s.wireSummary, lang), cols, '    ', A.d));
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
  const raw = line.slice(0, 500).trim();
  const { lang, cols } = ctx;
  if (!raw) return { lines: [], effects };
  const [cmdRaw, ...rest] = raw.split(/\s+/);
  const cmd = (cmdRaw ?? '').toUpperCase();
  const arg = rest.join(' ');
  try {
    switch (cmd) {
      case 'HELP':
      case '?':
      case '도움말':
        return { lines: help(lang, cols), effects };
      case 'LIST':
      case 'LS':
        return { lines: list(lang, cols), effects };
      case 'TRACE':
        return { lines: trace(arg, lang, cols), effects };
      case 'EVENT':
      case 'EVENTS': {
        const y = Number(arg);
        if (!Number.isInteger(y)) return { lines: para(t(lang, 'Usage: EVENT <year>, e.g. EVENT 1999', '사용법: EVENT <연도>, 예: EVENT 1999'), cols, ' '), effects };
        return { lines: eventLines(y, lang, cols), effects };
      }
      case 'READ':
        return { lines: read(arg, lang, cols, effects), effects };
      case 'ASK':
        return { lines: askLines(arg, lang, cols), effects };
      case 'GAPS':
        return { lines: gaps(lang, cols), effects };
      case 'LANG': {
        const l = arg.toLowerCase().startsWith('k') ? 'ko' : 'en';
        effects.push({ type: 'lang', lang: l });
        return { lines: [l === 'ko' ? ' 언어: 한국어' : ' LANGUAGE: ENGLISH'], effects };
      }
      case 'COLOR':
      case 'COLOUR': {
        const th = arg.toLowerCase().startsWith('g') ? 'green' : 'amber';
        effects.push({ type: 'color', theme: th });
        return { lines: [` PHOSPHOR: ${th.toUpperCase()}`], effects };
      }
      case 'CRT': {
        const on = !/^off/i.test(arg);
        effects.push({ type: 'crt', on });
        return { lines: [` CRT ${on ? 'ON' : 'OFF'}`], effects };
      }
      case 'CLS':
      case 'CLEAR':
        effects.push({ type: 'clear' });
        return { lines: [], effects };
      case 'MODERN':
      case 'EXIT':
        effects.push({ type: 'mode', mode: 'modern' });
        return { lines: [t(lang, ' Switching to the 2026 view...', ' 2026 화면으로 전환합니다...')], effects };
      case 'BYE':
      case 'QUIT':
        effects.push({ type: 'bye' });
        return { lines: ['', t(lang, ' NO CARRIER', ' 접속을 종료합니다 · NO CARRIER'), ''], effects };
      default: {
        const known = ['HELP', 'LIST', 'TRACE', 'EVENT', 'READ', 'ASK', 'GAPS', 'LANG', 'COLOR', 'CRT', 'CLS', 'MODERN', 'BYE'];
        const sug = known.find((k) => k.startsWith(cmd.slice(0, 2)));
        return {
          lines: para(`?${L(T.unknown, lang)}: ${truncateToWidth(cmdRaw ?? '', 20)}${sug ? t(lang, `  Did you mean ${sug}?`, `  ${sug}을(를) 찾으셨나요?`) : ''}  HELP`, cols, ' '),
          effects,
        };
      }
    }
  } catch (err) {
    return { lines: [` ?SYSTEM ERROR ${(err as Error).message.slice(0, 40)}`], effects };
  }
}
