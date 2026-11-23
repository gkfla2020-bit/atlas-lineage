/**
 * PC통신식 탐색: 주메뉴, GO <코드>, 번호 선택 목록, 한국-미국 비교 화면.
 * 목록을 낸 명령은 menu(번호 → 실행할 명령)를 함께 돌려준다. 번호만 입력하면 세션이 그 명령을 실행한다.
 */
import type { Lang } from '@/lib/types';
import type { ArchiveRepo, Company } from '@/lib/archive/repo';
import { usCorpus } from '@/lib/archive/global';
import { FATE_LABEL, type Fate } from '@/lib/archive/summary';
import { A, header, padEndToWidth, para, t, truncateToWidth } from './format';
import { companySummary } from './commands';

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
}

export const MAIN_MENU: MenuItem[] = [
  { code: 'DAEWOO', cmd: 'TRACE 37', en: 'Daewoo Group 1998: the 37 affiliates', ko: '대우그룹 1998: 계열사 37곳' },
  { code: 'WHOIS', cmd: 'GO WHOIS', en: 'Where is it now? (pick a company)', ko: '지금 어디에? (회사 고르기)' },
  { code: 'LINEAGE', cmd: 'GO LINEAGE', en: 'Lineage tree 1998 -> 2026', ko: '계보 나무 1998 -> 2026' },
  { code: 'SOURCE', cmd: 'GO SOURCE', en: 'Primary sources', ko: '근거 사료' },
  { code: 'US', cmd: 'GO US', en: 'Korea vs US: restructuring and survival', ko: '한국-미국 구조조정·생존 비교' },
  { code: '2026', cmd: 'TO 2026', en: 'Open the 2026 knowledge graph', ko: '2026 지식 그래프 열기' },
  { code: 'HELP', cmd: 'HELP', en: 'All commands', ko: '명령어 전체' },
];

const footer = (lang: Lang, cols: number) =>
  para(t(lang, 'Type a number, or GO <code>.  GO MAIN = this menu.', '번호를 누르거나 GO <코드>.  GO MAIN = 이 메뉴'), cols, '  ', A.hi);

export function mainMenu(lang: Lang, cols: number): NavOut {
  const lines = [...header(t(lang, 'ATLAS LINEAGE :: MAIN MENU', 'ATLAS LINEAGE :: 주메뉴'), cols)];
  MAIN_MENU.forEach((m, i) => {
    lines.push(`  ${A.b(String(i + 1).padStart(2, ' '))}. ${padEndToWidth(truncateToWidth(L2(m, lang), 44), 46)}${A.d(`GO ${m.code}`)}`);
  });
  lines.push(...footer(lang, cols));
  return { lines, menu: MAIN_MENU.map((m) => m.cmd) };
}

/** 회사를 가리키는 가장 짧은 명령 인자(#번호가 있으면 #번호). */
export const companyRef = (c: Company) => (c.no !== null ? `#${c.no}` : c.name_ko);

export function companyMenu(cmd: 'WHOIS' | 'LINEAGE', repo: ArchiveRepo, lang: Lang, cols: number): NavOut {
  const list = repo.companies();
  const lines = [...header(t(lang, `${cmd} :: PICK A COMPANY (${list.length})`, `${cmd} :: 회사 고르기 (${list.length}곳)`), cols)];
  list.forEach((c, i) => {
    const name = truncateToWidth(lang === 'en' && c.name_en ? c.name_en : c.name_ko, 32);
    const src = c.affiliate ? t(lang, 'lineage', '계보') : t(lang, '1998 list', '1998 명단');
    lines.push(`  ${A.b(String(i + 1).padStart(2, '0'))}. ${padEndToWidth(name, 34)}${A.d(src)}`);
  });
  lines.push(...para(t(lang, `Type a number to run ${cmd}.`, `번호를 누르면 ${cmd}`), cols, '  ', A.hi));
  return { lines, menu: list.map((c) => `${cmd} ${companyRef(c)}`) };
}

export function sourceMenu(repo: ArchiveRepo, lang: Lang, cols: number): NavOut {
  const docs = repo.group.sources;
  const lines = [...header(t(lang, `SOURCES :: ${docs.length} PUBLIC DOCUMENTS`, `근거 사료 :: 공개 문서 ${docs.length}건`), cols)];
  docs.forEach((s, i) => {
    lines.push(`  ${A.b(String(i + 1).padStart(2, '0'))}. ${s.publishedAt} ${truncateToWidth(s.title, 52)}`);
  });
  lines.push(...para(t(lang, 'Type a number to open the source panel.', '번호를 누르면 출처 패널'), cols, '  ', A.hi));
  return { lines, menu: docs.map((s) => `SOURCE ${s.id}`) };
}

/** 한국(대우) 쪽 결과 분포. 기록으로 계산한다. */
export function daewooFates(repo: ArchiveRepo): Record<Fate, number> {
  const out: Record<Fate, number> = { alive: 0, merged: 0, sold: 0, liquidated: 0, unknown: 0 };
  for (const c of repo.companies()) out[companySummary(c, repo).fate]++;
  return out;
}

export function usCompare(repo: ArchiveRepo, lang: Lang, cols: number): NavOut {
  const lines = [...header(t(lang, 'KOREA vs US :: RESTRUCTURING AND SURVIVAL', '한국 vs 미국 :: 구조조정과 생존'), cols)];
  const f = daewooFates(repo);
  const total = repo.companies().length;
  const order: Fate[] = ['alive', 'merged', 'sold', 'liquidated', 'unknown'];
  lines.push(...para(t(lang, `KOREA · Daewoo Group (${total} companies on record)`, `한국 · 대우그룹 (기록된 회사 ${total}곳)`), cols, '  ', A.b));
  lines.push(...para(order.map((k) => `${L2(FATE_LABEL[k], lang)} ${f[k]}`).join('  ·  '), cols, '    '));
  lines.push('');
  const us = usCorpus;
  lines.push(...para(t(lang, `US · comparison corpus (${us.companies.length}/${us.target.thrived + us.target.failed})`, `미국 · 비교 코퍼스 (${us.companies.length}/${us.target.thrived + us.target.failed}곳)`), cols, '  ', A.b));
  if (us.companies.length === 0) {
    lines.push(...para(t(lang, 'PENDING APPROVAL', '수집 승인 대기'), cols, '    ', A.hi));
    lines.push(...para(L2(us.status_note, lang), cols, '    '));
    return { lines };
  }
  const menu: string[] = [];
  for (const cohort of ['thrived', 'failed'] as const) {
    const list = us.companies.filter((c) => c.cohort === cohort);
    lines.push(...para(cohort === 'thrived' ? t(lang, 'Thrived', '흥한 기업') : t(lang, 'Failed / dissolved', '망한·해체 기업'), cols, '    ', A.u));
    for (const c of list) {
      menu.push(`WHOIS ${c.name}`);
      const span = c.first_year !== null && c.last_change_year !== null ? `${c.last_change_year - c.first_year}y` : L2(FATE_LABEL.unknown, lang);
      lines.push(
        `    ${A.b(String(menu.length).padStart(2, '0'))}. ${padEndToWidth(truncateToWidth(c.name, 26), 28)}${padEndToWidth(L2(FATE_LABEL[c.fate], lang), 10)}${padEndToWidth(c.owner_changes === null ? '-' : String(c.owner_changes), 4)}${padEndToWidth(span, 8)}${c.events.reduce((n, e) => n + e.sources.length, 0)}`,
      );
    }
  }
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
