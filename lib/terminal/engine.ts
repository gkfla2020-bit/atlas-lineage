/**
 * Command engine. Input: one command line. Output: ANSI lines, UI effects and, for lists,
 * a numbered menu (number -> command). Isomorphic (no DOM), so web, tests and the later
 * SSH/telnet adapters share it (spec 01, D1).
 */
import { chronicleFor, GROUP_KEYS } from '@/lib/archive/chronicle';
import { EN_INDEX, EN_PLANNED, articleLabel, articlesFor, countFor, enArticleKey, inSitemapIndex } from '@/lib/archive/en-articles';
import { TRACE_AFFILIATE, tracePath } from '@/lib/archive/trace-path';
import type { Affiliate, Lang } from '@/lib/types';
import { daewoo, events, eventById, eventNo, L, publisherLabel, bylineLabel, shortSource } from '@/lib/archive/load';
import { displayWidth, padEndToWidth, truncateToWidth, wrapToWidth } from '@/lib/text/width';
import { children, stateAt, TRANSITION_LABEL, YEAR_MAX } from '@/lib/lineage/state';
import { ask, PREPARED } from '@/lib/archivist/compose';
import { yearOf } from '@/lib/lineage/dates';
import { todayKst } from '@/lib/lineage/dates';
import { PublicRepo, type ArchiveRepo } from '@/lib/archive/repo';
import { A, header, para, rule, t } from './format';
import { parse } from './parser';
import { usGap } from '@/lib/archive/global';
import { companySummary, about, help as mainHelp, lineage, publicTraceList, sourcePanel, toYear, traceCount, whois } from './commands';
import { companyRef, goTarget, mainMenu } from './navigation';
import type { Effect } from './effects';
import type { Hotspot, TmState } from '@/lib/timemachine/screen';
import { tmApply, tmEnter, type TmRunCtx } from '@/lib/timemachine/tui';
import type { TmYear } from '@/lib/timemachine/model';
import { isLineDrop, storyPage } from './story';
import { compareLines } from './compare';

export { A };

export type { Effect };

export interface EngineContext {
  lang: Lang;
  cols: number;
  /** 조회 데이터. 없으면 공개 데이터만 쓴다. */
  repo?: ArchiveRepo;
  /** 시각 함수(테스트에서 고정). */
  now?: () => number;
  /** 접속 로그에 남는 시스템 날짜(YYYY-MM-DD). */
  today?: string;
  /** 열려 있는 1998 타임머신 TUI 상태(없으면 꺼짐). */
  tm?: TmState | null;
  /** 타임머신 사운드 설정(화면을 오갔다 돌아와도 유지). */
  tmSound?: boolean;
}

export interface EngineOutput {
  lines: string[];
  effects: Effect[];
  /** 번호 선택: menu[i]는 번호 i+1을 눌렀을 때 실행할 명령 */
  menu?: string[];
  /** 타임머신 화면의 클릭 영역(화면 기준 행·열). */
  hotspots?: Hotspot[];
  /** 타임머신 상태. `null`이면 타임머신을 나간다(없으면 그대로). */
  tm?: TmState | null;
}

const T = {
  unknown: { en: 'unknown command', ko: '알 수 없는 명령' },
};

export function banner(lang: Lang, cols: number, today: string, repo: ArchiveRepo = PublicRepo): string[] {
  const roster = repo.roster();
  const art = [
    '    _  _____ _        _    ____  ',
    '   / \\|_   _| |      / \\  / ___| ',
    '  / _ \\ | | | |     / _ \\ \\___ \\ ',
    ' / ___ \\| | | |___ / ___ \\ ___) |',
    '/_/   \\_\\_| |_____/_/   \\_\\____/   L I N E A G E',
  ];
  const counts = roster
    ? t(lang, `${roster.rows.length} AFFILIATES (KFTC 1998-04-15) · PRIVATE ARCHIVE CONNECTED (LOCAL ONLY)`, `계열사 ${roster.rows.length}곳(공정위 1998-04-15) · 비공개 아카이브 연결됨(로컬 전용)`)
    : t(lang, `${daewoo.affiliates.length} COMPANY RECORDS · ${daewoo.events.length} EVENTS · ${daewoo.sources.length} SOURCES (PUBLIC DATA)`, `회사 기록 ${daewoo.affiliates.length}곳 · 사건 ${daewoo.events.length}건 · 사료 ${daewoo.sources.length}건 (공개 데이터)`);
  return [
    ...art.map((l) => A.hi(A.b(l))),
    rule(cols, '='),
    ' ' + A.b(t(lang, 'SEOUL ECONOMIC DAILY ARCHIVE BBS', '서울경제 아카이브 BBS')),
    ' ' + A.d(t(lang, `DAEWOO GROUP 1967-2000 · GUEST · ${today}`, `대우그룹 1967-2000 · 손님 · ${today}`)),
    ...para(counts, cols, ' ', A.d),
    rule(cols, '='),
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
  // 회사 이름과 지금 상태가 한 줄(80칸)에 안 들어가면 상태를 다음 줄로 넘기고 나무 선은 이어 그린다.
  const treeLine = (head: string, cont: string, name: string, now: string, style: (s: string) => string) => {
    if (displayWidth(head) + displayWidth(`${name}  ${now}`) <= cols - 1) return void out.push(`${head}${name}  ${style(now)}`);
    out.push(head + name);
    for (const l of wrapToWidth(now, Math.max(12, cols - 1 - displayWidth(cont)))) out.push(cont + style(l));
  };
  roots.forEach((r, i) => {
    const lastRoot = i === roots.length - 1;
    const kids = children(r.id);
    const bar = lastRoot ? ' ' : '|';
    const style = kids.length || !r.successor ? A.d : A.b;
    treeLine(`  ${lastRoot ? '`--' : '+--'} `, `  ${bar}   `, L(r.name, lang), nowLine(r, lang), style);
    kids.forEach((k, j) => {
      const lastKid = j === kids.length - 1;
      const pre = `  ${lastRoot ? '    ' : '|   '} ${lastKid ? '`--' : '+--'} `;
      treeLine(pre, `  ${bar}    ${lastKid ? ' ' : '|'}   `, L(k.name, lang), nowLine(k, lang), k.successor ? A.b : A.d);
    });
  });
  out.push('');
  out.push(...para(t(lang, 'LINEAGE #<no> for one company.  EVENT 1999 for the year of the workout.', 'LINEAGE #<번호>로 한 회사 보기.  EVENT 1999로 워크아웃의 해 보기.'), cols, '  ', A.d));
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
    const tag = `[#${String(no).padStart(2, '0')}]`;
    const head = `  ${A.b(tag)} ${A.b(padEndToWidth(e.date, 10))} ${e.key ? A.hi('*') : ' '} `;
    // 제목이 80칸을 넘으면 제목 첫 글자 칸에 맞춰 다음 줄로 넘긴다.
    const cont = ' '.repeat(displayWidth(`  ${tag} ${padEndToWidth(e.date, 10)} * `));
    wrapToWidth(L(e.title, lang), Math.max(12, cols - 1 - cont.length)).forEach((l, i) => out.push((i === 0 ? head : cont) + l));
    out.push(...para(L(e.summary, lang), cols, '                  '));
    out.push(...para(`${shortSource(e.sourceArticle, lang)}   READ ${no}`, cols, '                  ', A.d));
  }
  return out;
}

function read(argIn: string, lang: Lang, cols: number, effects: Effect[]): string[] {
  // 'READ <no> TEXT': 출처 글을 터미널에만 보여 준다(마이크로필름 창을 열지 않는다, PATH의 번호가 쓴다).
  const textOnly = /\s+TEXT$/i.test(argIn);
  const arg = argIn.replace(/\s+TEXT$/i, '');
  const n = Number(arg.replace('#', ''));
  const e = Number.isInteger(n) ? events[n - 1] : events.find((x) => x.id === arg);
  if (!e) return para(t(lang, `No event #${arg}. Event numbers run 1-${events.length}.`, `#${arg} 사건이 없습니다. 번호는 1-${events.length}.`), cols, ' ');
  if (!textOnly) effects.push({ type: 'microfilm', eventId: e.id });
  // PATH 단계 번호: 서울경제 기사면 전문을 터미널에 이어서(웹 화면, 결재 2026-11-30). 통신사 전재는 우리 문장만.
  else {
    // 전문은 서울경제가 쓴 출처만. 대표 출처가 통신사 전재(연합)면 같은 단계의 서울경제 기사 전문을 제목과 함께 보여 준다.
    const sed = [e.sourceArticle, ...e.additionalSources].find((c) => !c.wire && /^https:\/\/(www|en)\.sedaily\.com\//.test(c.url));
    if (sed) effects.push(sed.id === e.sourceArticle.id ? { type: 'fulltext', sourceId: sed.id } : { type: 'fulltext', sourceId: sed.id, withTitle: true });
  }
  const s = e.sourceArticle;
  const out = [...header(t(lang, `MICROFILM READER :: REEL ${e.date.slice(0, 7)}  FRAME #${eventNo.get(e.id)}`, `마이크로필름 판독기 :: ${e.date.slice(0, 7)} 릴  #${eventNo.get(e.id)}`), cols)];
  out.push(...para(s.title, cols, '  ', A.b));
  out.push(...para(`${publisherLabel(s, lang)} · ${bylineLabel(s, lang)} · ${t(lang, 'input', '입력')} ${s.publishedAt}`, cols, '  ', A.d));
  out.push('');
  if (s.excerpt) out.push(...para(`"${s.excerpt}"`, cols, '    '));
  else if (s.wireSummary) out.push(...para(t(lang, 'Archive summary (our sentence, not article text): ', '아카이브 요약(우리가 쓴 문장, 기사 원문 아님): ') + L(s.wireSummary, lang), cols, '    ', A.d));
  if (s.editorNote) out.push(...para(L(s.editorNote, lang), cols, '    ', A.hi));
  if (textOnly && !s.wire) {
    // Above the full text: our own summary of the event, and which language the text below is in (no machine translation).
    out.push('');
    out.push(...para(`${t(lang, 'Summary', '요약')}: ${L(e.summary, lang)}`, cols, '    '));
    if (s.lang === 'ko') out.push(...para(t(lang, 'Full text below: Korean original. The summary above is ours, not a translation.', '아래 전문은 한국어 원문입니다. 위 요약은 우리가 쓴 것이며 번역이 아닙니다.'), cols, '    ', A.d));
  }
  out.push('');
  out.push(`  ${A.link(s.url)}`);
  if (textOnly) out.push(...para(t(lang, `${s.wire ? '' : `FULL ${s.id} = full text here. `}OPEN ${s.id} = original page. READ ${eventNo.get(e.id)} = microfilm reader.`, `${s.wire ? '' : `FULL ${s.id} = 전문을 여기에. `}OPEN ${s.id} = 원문 페이지. READ ${eventNo.get(e.id)} = 마이크로필름.`), cols, '  ', A.hi));
  else out.push(...para(t(lang, '(Microfilm viewer opened. Esc closes it.)', '(마이크로필름 뷰어가 열렸습니다. Esc로 닫기)'), cols, '  ', A.d));
  return out;
}

function askLines(q: string, lang: Lang, cols: number): string[] {
  const out = [...header(t(lang, 'ASK THE ARCHIVE :: records only (no language model)', '아카이브에 묻기 :: 기록만 사용 (언어 모델 없음)'), cols)];
  if (!q) {
    out.push(...para(t(lang, 'Usage: ASK <question>. Name a company or a year. Examples:', '사용법: ASK <질문>. 회사 이름이나 연도를 넣으세요. 예:'), cols, '  '));
    for (const p of PREPARED) out.push(...para(`ASK ${L(p.question, lang)}`, cols, '    ', A.b));
    out.push(...para('ASK ' + t(lang, 'Where is Daewoo Shipbuilding now?', '대우조선해양은 지금 어디에?'), cols, '    ', A.b));
    return out;
  }
  out.push(...para(`Q. ${q}`, cols, '  ', A.b));
  const ans = ask(q, lang);
  if (!ans.matched) {
    out.push(...para(`A. ${ans.text}`, cols, '  ', A.hi));
    for (const n of ans.notes ?? []) out.push(...para(n, cols, '     ', A.d));
    return out;
  }
  ans.sentences.forEach((s, i) => {
    const mark = s.dateBasis.length ? `[${i + 1}*]` : `[${i + 1}]`;
    out.push(...para(`${i === 0 ? 'A.' : '  '} ${s.text} ${mark}`, cols, '  '));
    if (s.editorNote) out.push(...para(`${t(lang, "* Editor's note: ", '* 편집자 주: ')}${s.editorNote}`, cols, '     ', A.hi));
  });
  for (const n of ans.notes ?? []) out.push(...para(n, cols, '     ', A.d));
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

function gaps(lang: Lang, cols: number, repo: ArchiveRepo): string[] {
  // Korea's gaps and the U.S. cases' gaps: the same total the explorer's Gaps tab shows.
  const us = repo.corpus.companies.flatMap((c) => c.gaps.map((_, i) => ({ name: c.name, text: usGap(c, i) })));
  const total = daewoo.gaps.length + us.length;
  const out = [
    ...header(t(lang, `ARCHIVE GAPS :: ${total} ITEMS BEING VERIFIED`, `미확인 항목 :: ${total}건 확인 중`), cols),
    ...para(t(lang, `Korea ${daewoo.gaps.length} + U.S. ${us.length}`, `한국 ${daewoo.gaps.length} + 미국 ${us.length}`), cols, '  ', A.d),
  ];
  daewoo.gaps.forEach((g, i) => {
    out.push(`  ${A.b(String(i + 1).padStart(2, '0'))} ${L(g.subject, lang)}`);
    out.push(...para(L(g.why, lang), cols, '     ', A.d));
  });
  us.forEach((g, i) => {
    out.push(`  ${A.b(String(daewoo.gaps.length + i + 1).padStart(2, '0'))} ${g.name} (${t(lang, 'U.S.', '미국')})`);
    out.push(...para(L(g.text, lang), cols, '     ', A.d));
  });
  return out;
}


function sourceCompanyContext(repo: ArchiveRepo, docId: string): string | null {
  const source = repo.source(docId);
  if (!source) return null;
  const keys = new Set<string>();
  for (const event of repo.allEvents()) {
    if (!event.sources.some((ref) => ref.doc_id === source.doc_id)) continue;
    for (const id of event.company_ids) {
      const company = repo.findCompany(id).match;
      if (company) keys.add(company.key);
    }
  }
  return keys.size === 1 ? [...keys][0]! : null;
}

export function runCommand(line: string, ctx: EngineContext, depth = 0): EngineOutput {
  const effects: Effect[] = [];
  const { lang, cols } = ctx;
  const repo = ctx.repo ?? PublicRepo;
  const out = (lines: string[], menu?: string[]): EngineOutput => (menu ? { lines, effects, menu } : { lines, effects });
  try {
    const c = parse(line);
    switch (c.kind) {
      case 'EMPTY':
        return out([]);
      case 'HELP':
        return out(mainHelp(lang, cols));
      case 'TRACE': {
        if (c.target === 'group') return out(traceGroup(lang, cols));
        const n = c.target === 'count' ? c.n : null;
        const lines = traceCount(n, c.raw, repo, lang, cols);
        const roster = repo.roster();
        const rowRef = (id: string, name: string) => {
          const m = repo.findCompany(id).match;
          return m ? companyRef(m) : name;
        };
        const menu =
          n === 37 || n === 41
            ? roster
              ? roster.rows.map((r) => `WHOIS ${rowRef(r.affiliate_id ?? r.id, r.name_ko)}`)
              : publicTraceList(repo).map((x) => `WHOIS ${companyRef(x)}`)
            : undefined;
        if (menu) lines.push(...para(t(lang, 'Type a row number to open WHOIS for that company.', '순번을 누르면 그 회사 WHOIS'), cols, '  ', A.hi));
        return out(lines, menu);
      }
      case 'WHOIS':
      case 'LINEAGE': {
        const lines = c.kind === 'WHOIS' ? whois(c.q, repo, lang, cols) : lineage(c.q, repo, lang, cols);
        const f = c.q.trim() ? repo.findCompany(c.q) : { match: null, candidates: [] };
        if (!f.match && f.candidates.length > 1) return out(lines, f.candidates.map((x) => `${c.kind} ${companyRef(x)}`));
        if (!f.match) return out(lines);
        effects.push({ type: 'company-context', companyKey: f.match.key });
        const other = c.kind === 'WHOIS' ? 'LINEAGE' : 'WHOIS';
        const firstDoc = c.kind === 'WHOIS' ? companySummary(f.match, repo).evidenceDocs[0] : undefined;
        // 계보에서는 가장 최근 사건의 원문 기사를 마이크로필름 판독기로 바로 열 수 있다(READ).
        const affId = f.match.affiliate?.id;
        const latest = c.kind === 'LINEAGE' && affId ? events.filter((e) => e.affiliateIds.includes(affId)).sort((x, y) => y.date.localeCompare(x.date))[0] : undefined;
        const menu = [`${other} ${companyRef(f.match)}`, ...(firstDoc ? [`SOURCE ${firstDoc}`] : []), ...(latest ? [`READ ${latest.id}`] : []), `ARTICLES ${companyRef(f.match)}`, 'GO MAIN'];
        const labels = [other === 'LINEAGE' ? t(lang, 'Lineage', '계보 보기') : t(lang, 'Where now', '지금 어디에'), ...(firstDoc ? [t(lang, 'First source', '첫 근거 사료')] : []), ...(latest ? [t(lang, 'Original article', '원문 기사')] : []), t(lang, 'Articles', '기사로 읽기'), t(lang, 'Main menu', '주메뉴')];
        lines.push(...para(labels.map((l, i) => `${i + 1}. ${l}`).join(' · '), cols, '  ', A.hi));
        return out(lines, menu);
      }
      case 'SOURCE': {
        const companyKey = sourceCompanyContext(repo, c.docId);
        if (companyKey) effects.push({ type: 'company-context', companyKey });
        return out(sourcePanel(c.docId, repo, lang, cols));
      }
      case 'TO': {
        const r = toYear(c.year, c.raw, lang, cols);
        if (r.go) effects.push({ type: 'mode', mode: 'modern', year: 2026, requestedAt: (ctx.now ?? Date.now)() });
        return out(r.lines);
      }
      case 'GO': {
        const g = goTarget(c.target, repo, lang, cols);
        if ('run' in g) return depth < 2 ? runCommand(g.run, ctx, depth + 1) : out([]);
        return out(g.lines, g.menu);
      }
      case 'NUMBER':
        return out(para(t(lang, `${c.n}: no numbered list on screen. GO MAIN opens the menu.`, `${c.n}: 고를 목록이 없습니다. GO MAIN으로 주메뉴를 여세요.`), cols, ' '));
      case 'PAGE':
        return out(para(t(lang, 'No more pages.', '넘길 쪽이 없습니다.'), cols, ' '));
      case 'TUI': {
        // 1998 타임머신 TUI. 상태는 세션이 들고 다니고(ctx.tm), 엔진은 한 줄을 처리해 돌려준다.
        const today = ctx.today ?? todayKst();
        const tctx: TmRunCtx = {
          lang,
          repo,
          today,
          now: () => new Date((ctx.now ?? Date.now)()),
          run: (line2) => runCommand(line2, { ...ctx, tm: null }, depth + 1).lines,
        };
        const state = ctx.tm ?? null;
        let res;
        if (state) {
          res = tmApply(state, c.arg, tctx);
        } else {
          const y = Number(c.arg.trim());
          const year = ([1998, 1999, 2000, 2005, 2023, 2026] as readonly number[]).includes(y) ? (y as TmYear) : 1998;
          res = tmEnter(year, ctx.tmSound ?? false, tctx);
        }
        if (!res.state) {
          // 타임머신에서 나간다: 주메뉴로 돌아간다.
          const m = mainMenu(lang, cols);
          return { lines: m.lines, effects: [...effects, ...res.effects], menu: m.menu, hotspots: [], tm: null };
        }
        effects.push(...res.effects);
        return { lines: res.lines, effects, hotspots: res.hotspots, tm: res.state };
      }
      case 'SPEED':
        effects.push({ type: 'speed', fast: c.fast });
        return out([c.fast === null ? t(lang, ' SPEED: toggled', ' 속도: 전환') : c.fast ? t(lang, ' SPEED: FAST', ' 속도: 빠르게(FAST)') : ' SPEED: 2400 BPS']);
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
        return out(gaps(lang, cols, repo));
      case 'NEWS': {
        // 서울경제 영문판 공개 사이트맵에서 그 회사 이름이 나온 기사(제목은 사이트맵에 있을 때만).
        const f = c.q.trim() ? repo.findCompany(c.q) : { match: null, candidates: [] };
        if (!f.match) return out(para(t(lang, 'Usage: NEWS <company>  e.g. NEWS POSCO International · NEWS Hanwha Ocean', '사용법: NEWS <회사>  예) NEWS 포스코인터내셔널 · NEWS 한화오션'), cols, ' '));
        effects.push({ type: 'company-context', companyKey: f.match.key });
        const list = articlesFor(f.match.key, 8);
        const lines = [...header(t(lang, `NEWS :: ${f.match.name_en ?? f.match.name_ko} :: en.sedaily.com sitemap`, `기사 :: ${f.match.name_ko} :: 서울경제 영문판 사이트맵`), cols)];
        if (!list.length) lines.push(...para(t(lang, 'No headline or address in the sitemap names this company.', '사이트맵 제목·주소에 이 회사 이름이 없습니다.'), cols, '  '));
        const menu: string[] = [];
        for (const a of list) {
          menu.push(`TEXT ${a.url}`);
          const no = A.b(`${String(menu.length).padStart(2, ' ')}.`);
          const path = a.url.replace(/^https:\/\/en\.sedaily\.com/, '');
          const short = path.length > cols - 20 ? path.slice(0, cols - 21) + '…' : path;
          // 제목만 보여 준다(주소 줄 없음). 번호를 치면 본문이 터미널에 나온다.
          lines.push(...para(`${no} ${a.publishedAt ?? ''}  ${a.title ?? short}`, cols, '  '));
        }
        if (menu.length) lines.push(...para(t(lang, 'Type a number to read the article here. OPEN <address> opens it on en.sedaily.com.', '번호를 누르면 기사를 여기서 읽습니다. 사이트로 열려면 OPEN <주소>.'), cols, '  ', A.hi));
        lines.push(...para(t(lang, `${countFor(f.match.key)} entries · sitemap checked ${EN_INDEX.checkedAt} · headline only when the sitemap has it · ${EN_PLANNED.en}`, `${countFor(f.match.key)}건 · 사이트맵 확인 ${EN_INDEX.checkedAt} · 제목은 사이트맵에 있을 때만 · ${EN_PLANNED.ko}`), cols, '  ', A.d));
        return out(lines, menu.length ? menu : undefined);
      }
      case 'PATH': {
        // 한 회사가 1998년 뒤 어디로 갔는지, 단계마다 번호. 번호 = 그 단계의 원문 발췌를 터미널에 글자로(READ).
        const f = c.q.trim() ? repo.findCompany(c.q) : { match: repo.findCompany(TRACE_AFFILIATE).match, candidates: [] };
        const p = f.match?.affiliate ? tracePath(lang, f.match.affiliate.id) : null;
        if (!f.match || !p) return out(para(t(lang, 'Usage: PATH <Daewoo company>  e.g. PATH Daewoo International', '사용법: PATH <대우 계열사>  예) PATH 대우인터내셔널'), cols, ' '));
        effects.push({ type: 'company-context', companyKey: f.match.key });
        const lines = [...header(t(lang, `PATH :: ${L(p.headline, lang)}`, `경로 :: ${L(p.headline, lang)}`), cols)];
        const menu: string[] = [];
        for (const st of p.steps) {
          menu.push(`READ ${st.eventId} TEXT`);
          lines.push(...para(`${A.b(`${menu.length}.`)} ${st.date}  ${L(st.title, lang)}`, cols, '  '));
          lines.push(...para(st.sources.map((x) => `${x.id} · ${x.publisher} ${x.publishedAt}`).join('  |  '), cols, '      ', A.d));
        }
        const news = articlesFor(f.match.key, 3);
        if (news.length) lines.push('', ...para(t(lang, `NEWS · Seoul Economic Daily English (${p.steps.length + 1}-${p.steps.length + news.length}: read the article here)`, `뉴스 · 서울경제 영문판 (${p.steps.length + 1}-${p.steps.length + news.length}번: 기사 본문을 여기서)`), cols, '  ', A.b));
        for (const a of news) {
          menu.push(`TEXT ${a.url}`);
          lines.push(...para(`${A.b(`${menu.length}.`)} ${a.publishedAt ?? ''}  ${articleLabel(a)}`, cols, '  '));
        }
        lines.push(...para(t(lang, `1-${p.steps.length} = the source of each step · ${news.length ? `${p.steps.length + 1}-${p.steps.length + news.length} = news · ` : ''}type a number to read it here.`, `1-${p.steps.length}번 = 단계별 출처 기사 · ${news.length ? `${p.steps.length + 1}-${p.steps.length + news.length}번 = 뉴스 · ` : ''}번호를 치면 본문이 여기 나옵니다.`), cols, '  ', A.hi));
        return out(lines, menu);
      }
      case 'ARTICLES': {
        // 서울경제 기사로 읽는 연대기(2026-11-30). 사건 날짜 순, 번호 = 기사 전문을 터미널에.
        const group = !c.q || GROUP_KEYS.test(c.q);
        const f = group ? null : repo.findCompany(c.q);
        const m = f?.match ?? null;
        if (!group && !m) return out(para(t(lang, 'Usage: ARTICLES <company>  e.g. ARTICLES Daewoo Shipbuilding · ARTICLES DAEWOO (the whole group)', '사용법: ARTICLES <회사>  예) ARTICLES 대우조선해양 · ARTICLES 대우 (그룹 전체)'), cols, ' '));
        if (m) effects.push({ type: 'company-context', companyKey: m.key });
        const lines: string[] = [];
        const menu: string[] = [];
        if (m?.global) {
          // 미국 사례: 근거는 SEC 공시. 서울경제 영문판에 이름이 나온 기사가 있으면 그 기사를 읽는다.
          const news = articlesFor(m.key, 8);
          lines.push(...header(t(lang, `ARTICLES :: ${m.name_en ?? m.name_ko} :: Seoul Economic Daily English`, `기사 :: ${m.name_ko} :: 서울경제 영문판`), cols));
          lines.push(...para(t(lang, 'This U.S. case is traced from SEC filings (LINEAGE, SOURCE).', '이 미국 사례의 근거는 SEC 공시입니다(LINEAGE, SOURCE).'), cols, '  ', A.d));
          if (!news.length) lines.push(...para(t(lang, 'No Seoul Economic Daily English article in the 2026 sitemap names this company.', '2026년 서울경제 영문판에 이 회사 이름이 나온 기사가 없습니다.'), cols, '  '));
          for (const a of news) {
            menu.push(`TEXT ${a.url}`);
            lines.push(...para(`${A.b(`${menu.length}.`)} ${a.publishedAt ?? ''}  ${articleLabel(a)}`, cols, '  '));
          }
        } else {
          const ch = chronicleFor(m?.affiliate?.id ?? null, lang);
          if (!ch) return out(para(t(lang, 'No Daewoo record for this company. ARTICLES DAEWOO lists the whole group.', '이 회사의 대우 기록이 없습니다. ARTICLES 대우 = 그룹 전체.'), cols, ' '));
          lines.push(...header(t(lang, `ARTICLES :: ${L(ch.headline, lang)}`, `기사 :: ${L(ch.headline, lang)}`), cols));
          if (m?.affiliate?.id === TRACE_AFFILIATE) {
            const tp = tracePath(lang);
            if (tp) lines.push(...para(L(tp.headline, lang), cols, '  ', A.hi));
          }
          const kindLabel = (k: string, wire: boolean) =>
            wire ? t(lang, 'Yonhap', '연합') : k === 'contemporary' ? t(lang, 'then', '당시') : k === 'status' ? t(lang, '2026', '현황') : t(lang, 'later', '회고');
          // PC통신 게시판처럼(spec 07): 머리줄 + 한 건에 두 줄. 1줄 = 번호·사건일·사건·기사 입력일·구분,
          // 2줄 = 그 사건을 전한 기사 제목과 매체·기자. 구분 "연합"은 요약만 보이는 통신 기사다.
          const W = { no: 5, date: 11, kind: 6, pub: 11 };
          const titleW = Math.max(16, cols - 2 - W.no - W.date - W.pub - W.kind);
          if (cols >= 64) {
            lines.push(
              A.hi(
                ` ${padEndToWidth(t(lang, 'No.', '번호'), W.no)}${padEndToWidth(t(lang, 'Event', '사건일'), W.date)}${padEndToWidth(t(lang, 'What happened', '사건'), titleW)}${padEndToWidth(t(lang, 'Article', '기사일'), W.pub)}${t(lang, 'Kind', '구분')}`,
              ),
            );
            lines.push(A.cy(` ${'─'.repeat(Math.floor(Math.min(cols - 2, 78) / 2))}`));
          }
          for (const e of ch.entries) {
            menu.push(e.fullText ? `FULL ${e.sourceId}` : `READ ${e.eventId} TEXT`);
            if (cols >= 64) {
              const no = padEndToWidth(String(menu.length).padStart(2, ' '), W.no);
              const date = padEndToWidth(e.eventDate, W.date);
              const what = padEndToWidth(truncateToWidth(L(e.eventTitle, lang), titleW - 1), titleW);
              const pub = padEndToWidth(e.publishedAt, W.pub);
              lines.push(` ${A.hi(A.b(no))}${date}${what}${A.d(pub)}${A.cy(kindLabel(e.kind, e.wire))}`);
              const by = [e.publisher, e.byline].filter(Boolean).join(' · ');
              lines.push(A.d(truncateToWidth(`      ${by}  「${e.title}」`, cols - 1)));
            } else {
              lines.push(...para(`${A.b(`${String(menu.length).padStart(2, ' ')}.`)} ${e.eventDate}  ${L(e.eventTitle, lang)}`, cols, '  '));
              lines.push(...para(`「${e.title}」`, cols, '      ', A.b));
              lines.push(...para([e.publisher, e.byline, e.publishedAt, kindLabel(e.kind, e.wire)].filter(Boolean).join(' · '), cols, '      ', A.d));
            }
          }
          if (ch.entries.some((e) => e.wire))
            lines.push(...para(t(lang, 'Yonhap = a Yonhap story carried by Seoul Economic Daily; only our summary is shown.', '연합 = 서울경제에 실린 연합뉴스 기사. 우리 요약만 보입니다.'), cols, '  ', A.d));
          if (!m?.affiliate) {
            // Whole group: say what the numbers count (one source can serve several events, so there are fewer sources than rows).
            const wire = daewoo.sources.filter((x) => x.wire).length;
            const en = daewoo.sources.filter((x) => !x.wire && x.lang === 'en').length;
            const ko = daewoo.sources.length - wire - en;
            lines.push(
              ...para(
                t(
                  lang,
                  `${ch.entries.length} articles cited by the ${events.length} events. The archive lists ${daewoo.sources.length} source documents (${ko} Seoul Economic Daily · ${en} SED English edition · ${wire} Yonhap via SED); ${daewoo.sources.length - ch.entries.length} of them document today's names and 1998 membership.`,
                  `사건 ${events.length}건이 인용한 기사 ${ch.entries.length}건. 아카이브에 등록된 출처 문서는 ${daewoo.sources.length}건(서울경제 ${ko} · 서울경제 영문판 ${en} · 연합(서울경제 게재) ${wire})이고, 그중 ${daewoo.sources.length - ch.entries.length}건은 지금 이름과 1998 소속의 근거입니다.`,
                ),
                cols,
                '  ',
                A.d,
              ),
            );
          }
        }
        lines.push(...para(t(lang, 'Type a number to read the article here.', '번호를 치면 기사 본문이 여기 나옵니다.'), cols, '  ', A.hi));
        return out(lines, menu.length ? menu : undefined);
      }
      case 'TEXT': {
        // 영문판 기사를 터미널에 글자로(결재: 앱에서만). 사이트맵 색인에 있는 주소만. 글은 웹 터미널이 파일에서 읽어 찍는다.
        if (!inSitemapIndex(c.url)) return out(para(t(lang, 'TEXT <address>: an en.sedaily.com article from NEWS or PATH.', 'TEXT <주소>: NEWS·PATH에 나온 en.sedaily.com 기사.'), cols, ' '));
        const a = EN_INDEX.items.find((x) => x.url === c.url)!;
        // 아카이브가 출처로 인용한 기사는 그 출처 번호로 전문이 저장돼 있다(tools/fetch-fulltext.ts).
        const cited = daewoo.sources.find((x) => x.url === c.url && !x.wire);
        effects.push({ type: 'fulltext', sourceId: cited ? cited.id : enArticleKey(c.url), withTitle: true });
        return out([...header(t(lang, `ARTICLE :: Seoul Economic Daily English · ${a.publishedAt ?? ''}`, `기사 :: 서울경제 영문판 · ${a.publishedAt ?? ''}`), cols), ...para(a.url, cols, '  ', A.d)]);
      }
      case 'FULL': {
        // 기사 전문(결재: 앱에서만). 서울경제가 쓴 출처만, 통신사 전재는 빼고. 글자는 웹 터미널이 파일에서 읽어 찍는다.
        const doc = repo.allSources().find((s) => s.doc_id.toLowerCase() === c.target.toLowerCase());
        const raw = doc ? daewoo.sources.find((x) => x.id === doc.doc_id) : undefined;
        if (!doc || !raw || raw.wire || !/^https:\/\/(www|en)\.sedaily\.com\//.test(raw.url)) {
          return out(para(t(lang, 'FULL <source id>: Seoul Economic Daily articles only (not wire stories). e.g. FULL sed-10827577', 'FULL <출처 번호>: 서울경제 기사만(통신사 전재 제외). 예) FULL sed-10827577'), cols, ' '));
        }
        effects.push({ type: 'fulltext', sourceId: doc.doc_id });
        const note = raw.lang === 'ko' ? para(t(lang, 'Full text below: Korean original (not translated).', '아래 전문은 한국어 원문입니다(번역 아님).'), cols, '  ', A.d) : [];
        return out([...header(t(lang, `FULL TEXT :: ${doc.doc_id}`, `기사 전문 :: ${doc.doc_id}`), cols), ...para(raw.title, cols, '  ', A.b), ...para(`${publisherLabel(raw, lang)} · ${bylineLabel(raw, lang)} · ${raw.publishedAt}`, cols, '  ', A.d), ...note]);
      }
      case 'OPEN': {
        // 확인된 주소만 연다: 아카이브 출처의 주소, 또는 사이트맵 색인의 기사 주소. 출처 번호(doc id)도 받는다.
        const doc = repo.allSources().find((s) => s.doc_id === c.target || s.doc_id.toLowerCase() === c.target.toLowerCase());
        const url = doc?.url ?? (inSitemapIndex(c.target) ? c.target : null);
        if (!url) return out(para(t(lang, `No checked address for "${c.target}". OPEN <source id> or a number from NEWS / PATH.`, `"${c.target}"는 확인된 주소가 아닙니다. OPEN <출처 번호> 또는 NEWS·PATH의 번호.`), cols, ' '));
        effects.push({ type: 'open', url });
        return out([...para(t(lang, `Opening ${url}`, `여는 중: ${url}`), cols, ' ', A.d), `  ${A.link(url)}`]);
      }
      case 'LANG':
        effects.push({ type: 'lang', lang: c.lang });
        return out([c.lang === 'ko' ? ' 언어: 한국어' : ' LANGUAGE: ENGLISH']);
      case 'COLOR':
        effects.push({ type: 'color', theme: c.theme });
        return out([` PHOSPHOR: ${c.theme.toUpperCase()}`]);
      case 'DIAL':
        effects.push({ type: 'dial' });
        return out([' ATZ', ' OK', ' ATDT 1998']);
      case 'CRT':
        effects.push({ type: 'crt', on: c.on });
        return out([` CRT ${c.on ? 'ON' : 'OFF'}`]);
      case 'CLS':
        effects.push({ type: 'clear' });
        return out([]);
      case 'COMPARE':
        return out(compareLines(lang, cols));
      case 'ABOUT':
        return out(about(lang, cols));
      case 'STORY': {
        const page = storyPage(c.year, lang, cols, repo);
        if (page.menu) effects.push({ type: 'clear' }, { type: 'color', theme: 'pc' });
        if (page.menu && isLineDrop(c.year)) effects.push({ type: 'line-drop' });
        return out(page.lines, page.menu);
      }
      case 'MODERN':
        effects.push({ type: 'mode', mode: 'modern', year: 2026, requestedAt: (ctx.now ?? Date.now)() });
        return out([t(lang, ' Switching to the 2026 view.', ' 2026 화면으로 전환합니다.')]);
      case 'BYE':
        effects.push({ type: 'bye' });
        return out(['', t(lang, ' NO CARRIER', ' 접속을 종료합니다 · NO CARRIER'), '']);
      case 'UNKNOWN':
        return out(
          para(
            `?${L(T.unknown, lang)}: ${truncateToWidth(c.raw, 20)}${c.suggest ? t(lang, `  Did you mean ${c.suggest}?`, `  ${c.suggest}을(를) 찾으셨나요?`) : ''}  HELP · GO MAIN`,
            cols,
            ' ',
          ),
        );
    }
  } catch (err) {
    return out([` ?SYSTEM ERROR ${String((err as Error)?.message ?? err).slice(0, 40)}`]);
  }
}

/** 접속 직후 보여 줄 화면: 배너 + 주메뉴. */
export function welcome(lang: Lang, cols: number, today: string, repo: ArchiveRepo = PublicRepo): EngineOutput {
  const m = mainMenu(lang, cols);
  return { lines: [...banner(lang, cols, today, repo), ...m.lines], effects: [], menu: m.menu };
}
