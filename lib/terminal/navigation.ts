/**
 * PC통신식 탐색: 주메뉴, GO <코드>, 번호 선택 목록, 한국-미국 비교 화면.
 * 목록을 낸 명령은 menu(번호 → 실행할 명령)를 함께 돌려준다. 번호만 입력하면 세션이 그 명령을 실행한다.
 */
import { hasChapter11, usGroupLabel } from '@/lib/archive/us-case';
import type { Lang } from '@/lib/types';
import type { ArchiveRepo, Company } from '@/lib/archive/repo';
import { FATE_LABEL, type Fate } from '@/lib/archive/summary';
import { A, header, padEndToWidth, para, t, truncateToWidth } from './format';
import { companySummary } from './commands';
import { displayWidth } from '@/lib/text/width';

export interface NavOut {
  lines: string[];
  menu?: string[];
}

const L2 = (x: { en: string; ko: string }, lang: Lang) => (lang === 'ko' ? x.ko : x.en);

interface MenuItem {
  code: string;
  cmd: string;
  en: string;
  ko: string;
  /** 상자 메뉴에 들어가는 짧은 이름(화면 문구, 새 사실 없음). */
  short: { en: string; ko: string };
}

/**
 * 2026-12-01: 1번은 오늘 이름으로 찾기(미션: 사람들은 오늘의 회사 이름에서 출발한다), 2번은 이야기(STORY:
 * 1999-08-26 회선이 끊기는 장면). 전에는 1번이 1998년 목록이고 STORY는 메뉴·도움말 어디에도 없었다.
 * 명령어 전체(HELP)는 F1과 아래 안내 줄에 남아 있어 메뉴에서 뺐다(8칸 유지: 휴대폰 키 막대 한 줄).
 */
export const MAIN_MENU: MenuItem[] = [
  { code: 'WHOIS', cmd: 'GO WHOIS', en: "Find by today's name (e.g. Hanwha Ocean)", ko: '오늘 이름으로 찾기 (예: 한화오션)', short: { en: "Find by today's name", ko: '오늘 이름으로 찾기' } },
  { code: 'STORY', cmd: 'STORY 1998', en: 'The story, 1998 -> 2000', ko: '이야기 1998 -> 2000', short: { en: 'The story 1998 -> 2000', ko: '이야기 1998 -> 2000' } },
  { code: 'DAEWOO', cmd: 'TRACE 37', en: 'Daewoo Group 1998: 37 on the KFTC list', ko: '대우그룹 1998: 공정위 지정 37곳', short: { en: 'Daewoo Group 1998 (KFTC 37)', ko: '대우그룹 1998 (공정위 37곳)' } },
  { code: 'LINEAGE', cmd: 'GO LINEAGE', en: 'Lineage tree 1998 -> 2026', ko: '계보 나무 1998 -> 2026', short: { en: 'Lineage tree 1998 -> 2026', ko: '계보 나무 1998 -> 2026' } },
  { code: 'SOURCE', cmd: 'GO SOURCE', en: 'Primary sources', ko: '근거 사료', short: { en: 'Primary sources', ko: '근거 사료' } },
  { code: 'US', cmd: 'GO US', en: 'Korea vs 10 selected U.S. case studies', ko: '한국 vs 미국 사례 10곳', short: { en: 'Korea vs 10 U.S. cases', ko: '한국 vs 미국 사례 10곳' } },
  { code: '2026', cmd: 'TO 2026', en: 'Open the 2026 knowledge graph', ko: '2026 지식 그래프 열기', short: { en: 'Open the 2026 graph', ko: '2026 지식 그래프 열기' } },
  { code: 'ARTICLES', cmd: 'ARTICLES DAEWOO', en: 'Daewoo in Seoul Economic Daily articles', ko: '서울경제 기사로 읽는 대우', short: { en: 'Seoul Economic Daily news', ko: '서울경제 기사로 읽는 대우' } },
];

/**
 * 주메뉴의 상자 묶음(1990년대 PC통신식, spec 07). 번호는 MAIN_MENU의 순서 그대로다
 * (번호 → 명령이 바뀌지 않는다). 상자 이름은 화면 문구다.
 */
const MENU_BOXES: { title: { en: string; ko: string }; items: number[] }[][] = [
  [
    { title: { en: 'START HERE', ko: '여기서 시작' }, items: [1, 2, 3] },
    { title: { en: 'LINEAGE · SOURCES', ko: '계보 · 사료실' }, items: [4, 5] },
  ],
  [
    { title: { en: 'COMPARE · 2026', ko: '비교 · 2026' }, items: [6, 7] },
    { title: { en: 'NEWS', ko: '기사' }, items: [8] },
  ],
];

/** 상자 하나의 폭(괘선 글자는 CP949에서 두 칸이라 짝수). 두 상자 + 간격이 80칸 안에 든다. */
const BOX_W = 38;
const H = '─';

/** 상자의 윗줄: ┌─ 이름 ──────┐ (정확히 BOX_W칸). */
function boxTop(title: string): string {
  const name = ` ${title} `;
  let rest = BOX_W - 2 - 2 - 2 - displayWidth(name); // ┌, ┐, 앞의 ─
  const pad = rest % 2 === 1 ? ' ' : '';
  if (pad) rest -= 1;
  return A.cy('┌' + H) + A.hi(A.b(name)) + pad + A.cy(H.repeat(Math.max(0, rest / 2)) + '┐');
}
const boxBottom = () => A.cy('└' + H.repeat((BOX_W - 4) / 2) + '┘');
/** 상자의 한 줄: │ 내용 │. 내용은 BOX_W - 4칸에 맞춘다. */
const boxRow = (content: string, plainWidth: number) => A.cy('│') + content + ' '.repeat(Math.max(0, BOX_W - 4 - plainWidth)) + A.cy('│');

const footer = (lang: Lang, cols: number) =>
  para(t(lang, 'Start with 1. Type a number, or GO <code>.  GO MAIN = this menu.', '1번부터 시작하세요. 번호를 누르거나 GO <코드>.  GO MAIN = 이 메뉴'), cols, '  ', A.hi);

export function mainMenu(lang: Lang, cols: number): NavOut {
  const lines = [...header(t(lang, 'ATLAS LINEAGE :: MAIN MENU', 'ATLAS LINEAGE :: 주메뉴'), cols)];
  // 좁은 화면(80칸 미만)은 예전처럼 한 줄 목록.
  if (cols < 2 * BOX_W + 3) {
    MAIN_MENU.forEach((m, i) => {
      const mark = i === 0 ? A.hi('>') : ' ';
      const label = padEndToWidth(truncateToWidth(L2(m, lang), 44), 46);
      lines.push(` ${mark}${A.b(String(i + 1).padStart(2, ' '))}. ${i === 0 ? A.b(label) : label}${A.d(`GO ${m.code}`)}`);
    });
    lines.push(...footer(lang, cols));
    return { lines, menu: MAIN_MENU.map((m) => m.cmd) };
  }
  for (const row of MENU_BOXES) {
    const height = Math.max(...row.map((b) => b.items.length));
    const cells = row.map((b) => {
      const out = [boxTop(L2(b.title, lang))];
      for (let k = 0; k < height; k++) {
        const n = b.items[k];
        if (n === undefined) {
          out.push(boxRow('', 0));
          continue;
        }
        const name = truncateToWidth(L2(MAIN_MENU[n - 1]!.short, lang), BOX_W - 4 - 5);
        const text = ` ${String(n).padStart(2, ' ')}. ${name}`;
        out.push(boxRow(` ${A.hi(A.b(String(n).padStart(2, ' ')))}. ${n === 1 ? A.b(name) : name}`, displayWidth(text)));
      }
      out.push(boxBottom());
      return out;
    });
    for (let k = 0; k < cells[0]!.length; k++) lines.push(` ${cells.map((c) => c[k]).join('  ')}`);
  }
  lines.push(
    A.hi(
      t(
        lang,
        ' Number(1-8)  GO <code>  GO MAIN = this menu  HELP  BYE = hang up',
        ' 번호(1-8)  이동(GO 코드)  처음(GO MAIN)  도움말(HELP)  끝(BYE)',
      ),
    ),
  );
  lines.push(A.d(` ${t(lang, 'Codes', '코드')}: ${MAIN_MENU.map((m) => m.code).join(' ')}`));
  return { lines, menu: MAIN_MENU.map((m) => m.cmd) };
}

/** 회사를 가리키는 가장 짧은 명령 인자(#번호가 있으면 #번호). */
export const companyRef = (c: Company) => (c.no !== null ? `#${c.no}` : c.name_ko);

export function companyMenu(cmd: 'WHOIS' | 'LINEAGE', repo: ArchiveRepo, lang: Lang, cols: number): NavOut {
  const list = repo.companiesIn('KR');
  const lines = [...header(t(lang, `${cmd} :: PICK A COMPANY (${list.length})`, `${cmd} :: 회사 고르기 (${list.length}곳)`), cols)];
  list.forEach((c, i) => {
    const name = truncateToWidth(lang === 'en' && c.name_en ? c.name_en : c.name_ko, 32);
    const src = c.affiliate ? t(lang, 'lineage', '계보') : t(lang, '1998 list', '1998 명단');
    lines.push(`  ${A.b(String(i + 1).padStart(2, '0'))}. ${padEndToWidth(name, 34)}${A.d(src)}`);
  });
  lines.push(...para(t(lang, `Type a number to run ${cmd}. US companies: GO US.`, `번호를 누르면 ${cmd}. 미국 회사는 GO US`), cols, '  ', A.hi));
  // the list shows 1998 names; today's name works too (menu item 1 says so)
  lines.push(...para(t(lang, `Today's name works too: ${cmd} Hanwha Ocean`, `오늘 이름으로도 됩니다: ${cmd} 한화오션`), cols, '  ', A.d));
  return { lines, menu: list.map((c) => `${cmd} ${companyRef(c)}`) };
}

export function sourceMenu(repo: ArchiveRepo, lang: Lang, cols: number): NavOut {
  const docs = repo.group.sources;
  const lines = [...header(t(lang, `SOURCES :: ${docs.length} PUBLIC DOCUMENTS`, `근거 사료 :: 공개 문서 ${docs.length}건`), cols)];
  lines.push(...para(t(lang, 'Every document the archive cites, listed by its own title. Korean articles keep their Korean titles; nothing here is machine-translated.', '아카이브가 인용한 문서 전체입니다. 제목은 문서 원래의 제목이며 기계 번역은 없습니다.'), cols, '  ', A.d));
  docs.forEach((s, i) => {
    lines.push(`  ${A.b(String(i + 1).padStart(2, '0'))}. ${s.publishedAt} ${truncateToWidth(s.title, 52)}`);
  });
  lines.push(...para(t(lang, 'Type a number to open the source panel.', '번호를 누르면 출처 패널'), cols, '  ', A.hi));
  return { lines, menu: docs.map((s) => `SOURCE ${s.id}`) };
}

export interface SideStats {
  total: number;
  fates: Record<Fate, number>;
  /** 손바뀜 평균(기록된 값만) */
  avgOwner: number | null;
  /** 1998부터 마지막 기록 사건까지 평균 햇수 */
  avgYears: number | null;
  /** 사건 층 합계 */
  entity: number;
  business: number;
  /** 사업 사건 중 나감(매각·분할) = business - 인수 */
  businessOut: number;
  /** 사업 사건 중 이 회사가 사 온 것. null = 수집하지 않음(대우) */
  acquisitionsIn: number | null;
}

/** 한 나라 회사들의 결과 분포·평균. 모두 기록(요약 함수)으로 계산한다. */
export function sideStats(repo: ArchiveRepo, country: 'KR' | 'US', filter?: (c: Company) => boolean): SideStats {
  const list = repo.companiesIn(country).filter((c) => (filter ? filter(c) : true));
  const fates: Record<Fate, number> = { alive: 0, merged: 0, sold: 0, liquidated: 0, unknown: 0 };
  let owner = 0;
  let years = 0;
  let yearsN = 0;
  let entity = 0;
  let business = 0;
  let inbound = 0;
  let inboundCollected = false;
  for (const c of list) {
    const s = companySummary(c, repo);
    fates[s.fate]++;
    owner += s.ownerChanges;
    if (s.years !== null) {
      years += s.years;
      yearsN++;
    }
    entity += s.layers.entity;
    business += s.layers.business;
    if (s.acquisitionsIn !== null) {
      inboundCollected = true;
      inbound += s.acquisitionsIn;
    }
  }
  const r1 = (x: number) => Math.round(x * 10) / 10;
  return {
    total: list.length,
    fates,
    avgOwner: list.length ? r1(owner / list.length) : null,
    avgYears: yearsN ? r1(years / yearsN) : null,
    entity,
    business,
    businessOut: business - inbound,
    acquisitionsIn: inboundCollected ? inbound : null,
  };
}

/** 대우 쪽 결과 분포(하위 호환). */
export function daewooFates(repo: ArchiveRepo): Record<Fate, number> {
  return sideStats(repo, 'KR').fates;
}

export function usCompare(repo: ArchiveRepo, lang: Lang, cols: number): NavOut {
  const lines = [...header(t(lang, 'KOREA vs 10 SELECTED U.S. CASE STUDIES', '한국 vs 미국 사례 10곳(선정)'), cols)];
  const order: Fate[] = ['alive', 'merged', 'sold', 'liquidated', 'unknown'];
  const kr = sideStats(repo, 'KR', (c) => c.affiliate !== null);
  const us = sideStats(repo, 'US');
  /**
   * 2026-12-04: "survives 0" beside the 2026 screens' "Still here 12" read as a contradiction to reviewers.
   * The two count different things: a fate is what happened to the 1998 legal entity; "Still here" only says a
   * 2026 record carries the old name or business on. Say which is which above the numbers and tie the two counts
   * in one line, so a reader does not have to reconcile them from memory. Both numbers come from the archive.
   */
  const stillHere = repo.companiesIn('KR').filter((c) => c.affiliate !== null && companySummary(c, repo).now.state === 'exists').length;
  lines.push(
    ...para(
      t(
        lang,
        'A fate below is what happened to the 1998 legal entity, not whether its name or business is still here in 2026.',
        "아래 '결과'는 1998년 법인에 일어난 일입니다. 그 이름이나 사업이 2026년에도 이어지는지와는 다른 질문입니다.",
      ),
      cols,
      '  ',
      A.d,
    ),
  );
  const row = (label: string, s: SideStats) => [
    ...para(label, cols, '  ', A.b),
    ...para(order.map((k) => `${k === 'unknown' ? t(lang, 'not determined', '판단 못 함') : L2(FATE_LABEL[k], lang)} ${s.fates[k]}`).join(' · '), cols, '    '),
    ...para(
      t(
        lang,
        `avg owner changes ${s.avgOwner ?? '-'} · avg years to last record ${s.avgYears ?? '-'}`,
        `평균 손바뀜 ${s.avgOwner ?? '-'}회 · 마지막 기록까지 평균 ${s.avgYears ?? '-'}년`,
      ),
      cols,
      '    ',
      A.d,
    ),
    // 사업 사건은 나감(매각·분할)과 인수(들어옴)를 나눠 센다. 대우 쪽 인수는 모으지 않아 0이 아니라 '수집 안 함'.
    ...para(
      t(
        lang,
        `events: entity ${s.entity} / business out ${s.businessOut} / acquired ${s.acquisitionsIn ?? '0 (not collected)'}`,
        `사건 법인 ${s.entity} / 사업 나감 ${s.businessOut} / 인수 ${s.acquisitionsIn ?? '0 (수집 안 함)'}`,
      ),
      cols,
      '    ',
      A.d,
    ),
  ];
  lines.push(...row(t(lang, `KOREA · Daewoo Group, ${kr.total} companies with a lineage record`, `한국 · 대우그룹 계보 기록 ${kr.total}곳`), kr));
  lines.push(...row(t(lang, `US · ${us.total} selected case studies, SEC EDGAR`, `미국 · 선정 사례 ${us.total}곳, SEC EDGAR`), us));
  // The Korea line counts one change per company (an event that changed two companies counts twice). Show how it ties to the event
  // total the home screen prints, so the two numbers can be checked against each other.
  const krIds = new Set(repo.group.events.map((e) => e.id));
  const pub = repo.allEvents().filter((e) => krIds.has(e.id));
  const changeIds = new Set(repo.companiesIn('KR').flatMap((c) => (c.affiliate ? c.affiliate.transitions.map((x) => x.eventId) : [])));
  const links = kr.entity + kr.businessOut + (kr.acquisitionsIn ?? 0);
  lines.push(
    ...para(
      t(
        lang,
        `Korea sums to ${links} company changes (${kr.entity} + ${kr.businessOut} + ${kr.acquisitionsIn ?? 0}). The Korea archive's ${pub.length} events (the home screen's count) = ${changeIds.size} change events (${links} company links; some events changed 2+ companies) + ${pub.length - changeIds.size} context events (status reports, approvals, signings).`,
        `한국 합계 = 회사별 변화 ${links}건(${kr.entity} + ${kr.businessOut} + ${kr.acquisitionsIn ?? 0}). 홈 화면의 한국 사건 ${pub.length}건 = 변화 사건 ${changeIds.size}건(회사별로 ${links}건, 한 사건이 두 회사 이상을 바꾼 경우 포함) + 변화가 아닌 참고 사건 ${pub.length - changeIds.size}건(현황 보고·승인·계약 체결 등).`,
      ),
      cols,
      '  ',
      A.d,
    ),
  );
  lines.push(
    ...para(
      t(
        lang,
        `2026: ${stillHere} of the ${kr.total} names or businesses carry on ('Still here' on the 2026 screens). 'Sold' means the 1998 legal entity changed owner, so its name or business can still be here; 'survives' is the stricter test (the same legal entity), which is what the fate column counts.`,
        `2026년: ${kr.total}곳 중 ${stillHere}곳의 옛 이름이나 사업이 이어집니다(2026 화면의 '아직 여기에'). '매각'은 1998년 법인이 주인을 바꾼 것이라, 이름이나 사업은 지금도 남아 있을 수 있습니다. '결과'가 세는 '존속'은 더 엄격한 기준(같은 법인)입니다.`,
      ),
      cols,
      '  ',
      A.d,
    ),
  );
  if (us.total === 0) {
    lines.push(...para(L2(repo.corpus.status_note, lang), cols, '    ', A.hi));
    return { lines };
  }
  const menu: string[] = [];
  lines.push(A.u(`    ${padEndToWidth(t(lang, 'NO COMPANY', '번호 회사'), 32)}${padEndToWidth(t(lang, 'FATE', '결과'), 12)}${padEndToWidth(t(lang, 'OWNER', '손바뀜'), 8)}${padEndToWidth(t(lang, 'YEARS', '햇수'), 7)}${t(lang, 'SRC', '사료')}`));
  for (const ch11 of [false, true]) {
    lines.push(...para(L2(usGroupLabel(ch11), lang), cols, '  ', A.hi));
    for (const c of repo.companiesIn('US').filter((x) => hasChapter11(x.global?.events ?? []) === ch11)) {
      const s = companySummary(c, repo);
      menu.push(`WHOIS ${c.global!.ticker ?? c.name_ko}`);
      lines.push(
        `    ${A.b(String(menu.length).padStart(2, '0'))} ${padEndToWidth(truncateToWidth(c.name_ko, 28), 29)}${padEndToWidth(L2(FATE_LABEL[s.fate], lang), 12)}${padEndToWidth(String(s.ownerChanges), 8)}${padEndToWidth(s.years === null ? '-' : String(s.years), 7)}${s.evidenceDocs.length}`,
      );
    }
  }
  lines.push(...para(t(lang, 'Type a number for WHOIS. Fate = what happened to the 1998 legal entity.', '번호를 누르면 WHOIS. 결과 = 1998년 법인에 일어난 일'), cols, '  ', A.hi));
  return { lines, menu };
}

export function goTarget(target: string, repo: ArchiveRepo, lang: Lang, cols: number): NavOut | { run: string } {
  const tg = target.trim().toUpperCase();
  if (['MAIN', 'TOP', '0', '메인', '처음'].includes(tg)) return mainMenu(lang, cols);
  const map: Record<string, string> = {
    DAEWOO: 'TRACE 37',
    대우: 'TRACE 37',
    '37': 'TRACE 37',
    TRACE: 'TRACE 37',
    '2026': 'TO 2026',
    HELP: 'HELP',
    STORY: 'STORY 1998',
    이야기: 'STORY 1998',
    ARTICLES: 'ARTICLES DAEWOO',
    기사: 'ARTICLES DAEWOO',
  };
  if (map[tg]) return { run: map[tg]! };
  if (/^\d+$/.test(tg)) {
    const m = MAIN_MENU[Number(tg) - 1];
    return m ? { run: m.cmd } : notFoundGo(target, lang, cols);
  }
  if (tg === 'WHOIS') return companyMenu('WHOIS', repo, lang, cols);
  if (tg === 'LINEAGE') return companyMenu('LINEAGE', repo, lang, cols);
  if (tg === 'SOURCE' || tg === 'SOURCES') return sourceMenu(repo, lang, cols);
  if (['US', 'USA', '미국', 'GLOBAL'].includes(tg)) return usCompare(repo, lang, cols);
  return notFoundGo(target, lang, cols);
}

function notFoundGo(target: string, lang: Lang, cols: number): NavOut {
  return {
    lines: [
      ...para(t(lang, `GO ${truncateToWidth(target, 16)}: no such code. Codes: ${MAIN_MENU.map((m) => m.code).join(' ')} MAIN`, `GO ${truncateToWidth(target, 16)}: 없는 코드입니다. 코드: ${MAIN_MENU.map((m) => m.code).join(' ')} MAIN`), cols, ' ', A.hi),
    ],
  };
}
