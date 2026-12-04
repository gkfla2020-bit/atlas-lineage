/**
 * 메인 명령 6개: HELP, TRACE <수>, WHOIS, LINEAGE, SOURCE, TO 2026.
 * 데이터는 모두 ArchiveRepo에서 온다. 없는 값은 지어내지 않고 `미확인`/`미수록`으로 보인다.
 */
import { US_SECTION, hasChapter11, usCaseTag, usGroupLabel } from '@/lib/archive/us-case';
import { secLabel } from '@/lib/archive/sec-label';
import type { Lang, Localized } from '@/lib/types';
import type { ArchiveEvent, SourceDoc } from '@/lib/archive/archive-types';
import type { ArchiveRepo, Company } from '@/lib/archive/repo';
import { TRANSITION_LABEL } from '@/lib/lineage/state';
import {
  FATE_LABEL,
  LAYER_LABEL,
  TRANSITION_LAYER,
  affiliateSteps,
  headcountSummary,
  isResearchOwnerChange,
  revenueSummary,
  researchLayer,
  summarizeAffiliate,
  summarizeGlobal,
  summarizeResearch,
  publicRecord,
  type CompanySummary,
  type RecordedSummary,
  type Layer,
} from '@/lib/archive/summary';
import { usGap, type GlobalCompany, type GlobalEvent } from '@/lib/archive/global';
import { daewoo } from '@/lib/archive/load';
import { A, displayWidth, field, header, padEndToWidth, para, t, truncateToWidth, wrapToWidth } from './format';

const L = (x: Localized | null | undefined, lang: Lang) => (x ? (lang === 'ko' ? x.ko : x.en) : '');

export const LABEL = {
  opened: { en: 'source opened', ko: '열람 확인' },
  openedShort: { en: 'opened', ko: '열람' },
  unverified: { en: 'UNVERIFIED', ko: '미확인' },
  notListed: { en: 'NOT IN ARCHIVE', ko: '미수록' },
  pendingHash: { en: 'pending collection approval', ko: '수집 승인 대기' },
  noQuote: { en: 'no excerpt', ko: '발췌 없음' },
  approve: { en: 'reviewed', ko: '검수 완료' },
  fix: { en: 'review: needs fix', ko: '검수: 수정 필요' },
  reject: { en: 'review: rejected', ko: '검수: 기각' },
};
/** 항목 라벨 폭 */
const LW = 12;
const lb = (k: keyof typeof LABEL, lang: Lang) => LABEL[k][lang === 'ko' ? 'ko' : 'en'];

const STATUS_LABEL: Record<string, Localized> = {
  split: { en: 'split', ko: '분할' },
  acquired: { en: 'sold/acquired', ko: '매각·인수' },
  merged: { en: 'merged', ko: '합병' },
  renamed: { en: 'renamed', ko: '사명 변경' },
  liquidated: { en: 'liquidated', ko: '청산' },
  separated: { en: 'left the group', ko: '계열 분리' },
};

const RESEARCH_TYPE: Record<string, Localized> = {
  group_designation: { en: 'designated', ko: '집단 지정' },
  group_exit: { en: 'dropped from list', ko: '지정 제외' },
  workout: { en: 'workout', ko: '워크아웃' },
  bankruptcy: { en: 'default/bankruptcy', ko: '부도·파산' },
  founding: { en: 'founded', ko: '설립' },
  acquisition: { en: 'acquired', ko: '인수' },
  sale: { en: 'sold', ko: '매각' },
  split: { en: 'split', ko: '분할' },
  merger: { en: 'merged', ko: '합병' },
  baseline: { en: '1998 baseline', ko: '1998 기준' },
  current_state: { en: 'latest state', ko: '최근 상태' },
  chapter11: { en: 'Chapter 11', ko: 'Chapter 11 신청' },
  emergence: { en: 'emerged', ko: 'Chapter 11 졸업' },
  asset_sale: { en: 'asset sale', ko: '자산 매각' },
  plan_effective: { en: 'plan effective', ko: '계획 발효' },
  split_off: { en: 'split-off', ko: '분리 독립' },
  rename: { en: 'renamed', ko: '사명 변경' },
  liquidation: { en: 'liquidation', ko: '청산' },
  court_receivership: { en: 'court receivership', ko: '법정관리' },
  delisting: { en: 'delisted', ko: '상장폐지' },
  listing: { en: 'listed', ko: '상장' },
  trademark: { en: 'trademark', ko: '상표' },
  other: { en: 'other', ko: '기타' },
};

const STATUS_2026: Record<string, Localized> = {
  active: { en: 'active', ko: '존속' },
  merged_away: { en: 'merged away', ko: '합병 소멸' },
  bankrupt: { en: 'bankrupt', ko: '파산' },
  liquidated: { en: 'liquidated', ko: '청산' },
};

function verifiedLabel(v: boolean, lang: Lang, short = false) {
  return v ? lb(short ? 'openedShort' : 'opened', lang) : lb('unverified', lang);
}

/** 사건 표시: 사람 검수가 있으면 그 결과, 없으면 열람 여부. */
export function eventLabel(e: Pick<ArchiveEvent, 'verified' | 'review'>, lang: Lang, short = false) {
  if (e.review) return lb(e.review.verdict, lang);
  return verifiedLabel(e.verified, lang, short);
}
const eventOk = (e: Pick<ArchiveEvent, 'verified' | 'review'>) => (e.review ? e.review.verdict === 'approve' : e.verified);

function companyName(c: Company, lang: Lang) {
  return lang === 'en' && c.name_en ? c.name_en : c.name_ko;
}

// ---------------------------------------------------------------- TRACE <수>

/** TRACE 37 without the private roster: the Korean companies the public archive traces (the same list as GO WHOIS). */
export const publicTraceList = (repo: ArchiveRepo) => repo.companiesIn('KR');

export function traceCount(n: number | null, raw: string, repo: ArchiveRepo, lang: Lang, cols: number): string[] {
  const roster = repo.roster();
  const basisKo = '기준: 공정위 1998-04-15 대규모기업집단 지정(04-16 게시), 대우 37개사';
  const basisEn = 'Basis: KFTC large business group designation of 1998-04-15 (posted 04-16), Daewoo 37 affiliates';
  if (n === 37 || n === 41) {
    const out = [...header(t(lang, `TRACE ${n} :: DAEWOO GROUP, 37 AFFILIATES (1998)`, `TRACE ${n} :: 대우그룹 계열사 37곳 (1998)`), cols)];
    out.push(...para(t(lang, basisEn, basisKo), cols, '  ', A.hi));
    if (n === 41) {
      out.push(
        ...para(
          roster
            ? L({ en: roster.note41.text_en, ko: roster.note41.text_ko }, lang)
            : t(
                lang,
                '"41 affiliates" is the figure in December 1998 restructuring reports; no company-by-company list has been verified. Showing the 37-company list.',
                "'41개사'는 1998-12 구조조정 계획 보도 수치이며 회사별 명단은 미확인입니다. 37곳 목록을 보여 줍니다.",
              ),
          cols,
          '  ',
          A.hi,
        ),
      );
    }
    if (!roster) {
      // Public edition: the 37-company roster is research data and is not shipped. List what the archive does trace.
      const list = publicTraceList(repo);
      const nameW = 38;
      out.push('');
      out.push(
        ...para(
          t(
            lang,
            `Counts: ${37} affiliates on the KFTC list of 1998-04 · 41 in the Dec 1998 restructuring reports · ${list.length} traced in this edition.`,
            `계열사 수: 공정위 1998-04 지정 37곳 · 1998-12 구조조정 보도 41곳 · 이 판에서 추적한 곳 ${list.length}곳.`,
          ),
          cols,
          '  ',
          A.hi,
        ),
      );
      out.push('');
      out.push(
        ...para(
          t(
            lang,
            `The list of all 37 companies is not in this public edition. This archive traces ${list.length} of them through cited articles and filings:`,
            `37곳 전체 명단은 이 공개판에 넣지 않았습니다. 이 아카이브가 기사·공시로 추적하는 ${list.length}곳:`,
          ),
          cols,
          '  ',
        ),
      );
      out.push(A.u(`  ${padEndToWidth(t(lang, 'NO', '번호'), 5)}${padEndToWidth('1998', nameW)}${t(lang, 'NOW', '지금')}`));
      list.forEach((c, i) => {
        const s = companySummary(c, repo);
        const nowName = s.now.name ? L(s.now.name, lang) : null;
        const now =
          s.now.state === 'exists'
            ? (nowName ?? t(lang, 'Still here', '아직 여기에'))
            : s.now.state === 'gone'
              ? t(lang, 'No entity', '법인 없음')
              : nowName
                ? t(lang, `Last known: ${nowName}`, `마지막 확인: ${nowName}`)
                : t(lang, 'Record gap', '기록 끊김');
        const name = truncateToWidth(lang === 'en' && c.name_en ? c.name_en : c.name_ko, nameW - 1);
        out.push(`  ${A.b(padEndToWidth(String(i + 1).padStart(2, '0'), 5))}${padEndToWidth(name, nameW)}${truncateToWidth(now, Math.max(12, cols - nameW - 8))}`);
      });
      out.push('');
      out.push(...para(t(lang, 'Sources checked for the count of 37:', '계열사 수 37을 확인할 때 본 출처:'), cols, '  '));
      out.push(...sourceList(repo.countClaimSources(), lang, cols));
      return out;
    }
    out.push(...para(L({ en: roster.basis.order_note_en, ko: roster.basis.order_note_ko }, lang), cols, '  '));
    out.push('');
    // 영어 'UNVERIFIED'(10자)와 'sold/acquired'(13자)가 칸을 넘지 않게: 2+5+22+12+15+상태(≤19) = 75칸
    const nameW = 22;
    const indW = 12;
    const disW = 15;
    out.push(
      A.u(
        `  ${padEndToWidth(t(lang, 'NO', '순번'), 5)}${padEndToWidth(t(lang, 'COMPANY', '회사'), nameW)}${padEndToWidth(t(lang, 'INDUSTRY', '업종'), indW)}${padEndToWidth(t(lang, 'BREAKUP', '해체 방식'), disW)}${t(lang, 'STATUS', '상태')}`,
      ),
    );
    let noInd = 0;
    let noDis = 0;
    let unv = 0;
    for (const r of roster.rows) {
      const c = repo.findCompany(r.affiliate_id ?? r.id).match;
      const dis =
        r.dissolution ??
        (c?.affiliate && STATUS_LABEL[c.affiliate.status] ? L(STATUS_LABEL[c.affiliate.status], lang) : null);
      if (!r.industry) noInd++;
      if (!dis) noDis++;
      if (!r.verified) unv++;
      const name = truncateToWidth(lang === 'en' && r.name_en ? r.name_en : r.name_ko, nameW - 1);
      const ind = r.industry ? truncateToWidth(r.industry, indW - 1) : lb('unverified', lang);
      const status = verifiedLabel(r.verified, lang, true);
      out.push(
        `  ${A.b(padEndToWidth(String(r.order).padStart(2, '0'), 5))}${padEndToWidth(name, nameW)}${padEndToWidth(ind, indW)}${padEndToWidth(dis ? truncateToWidth(dis, disW - 1) : lb('unverified', lang), disW)}${r.verified ? status : A.hi(status)}`,
      );
    }
    out.push('');
    out.push(
      ...para(
        t(
          lang,
          `${roster.rows.length} rows · industry unverified ${noInd} · breakup unverified ${noDis} · membership source unverified ${unv} · editor review not started`,
          `${roster.rows.length}행 · 업종 미확인 ${noInd} · 해체 방식 미확인 ${noDis} · 명단 근거 미확인 ${unv} · 편집자 검수 전`,
        ),
        cols,
        '  ',
      ),
    );
    out.push(...para(t(lang, `Basis documents: ${roster.basis.doc_ids.join(', ')}  (SOURCE <id>)`, `근거 문서: ${roster.basis.doc_ids.join(', ')}  (SOURCE <id>)`), cols, '  '));
    out.push(...para(t(lang, 'WHOIS <company> · LINEAGE <company> for one company.', '한 회사 보기: WHOIS <회사명> · LINEAGE <회사명>'), cols, '  '));
    return out;
  }
  const shown = truncateToWidth(raw, 24);
  const out = [...header(t(lang, `TRACE ${shown} :: NOT IN ARCHIVE`, `TRACE ${shown} :: 미수록`), cols)];
  out.push(
    ...para(
      t(
        lang,
        `${lb('notListed', lang)} :: no record of the Daewoo Group having ${shown} affiliates.`,
        `미수록 :: 대우그룹 계열사 수 ${shown}에 해당하는 기록이 없습니다.`,
      ),
      cols,
      '  ',
      A.hi,
    ),
  );
  out.push(
    ...para(
      t(
        lang,
        'Recorded count: 37 (KFTC designation of 1998-04-15). TRACE 41 answers with the same 37-company list and a note.',
        '수록된 계열사 수: 37 (공정위 1998-04-15 지정). TRACE 41은 같은 37곳 목록과 안내로 답합니다.',
      ),
      cols,
      '  ',
    ),
  );
  if (n !== null && n >= 1 && n <= repo.companies().filter((c) => c.no !== null).length) {
    out.push(...para(t(lang, `To open company no. ${n}, type LINEAGE #${n}.`, `회사 번호 ${n}을(를) 보려면 LINEAGE #${n}`), cols, '  '));
  }
  out.push('');
  out.push(...para(t(lang, 'Sources checked:', '확인한 출처:'), cols, '  ', A.b));
  out.push(...sourceList(repo.countClaimSources(), lang, cols));
  return out;
}

function sourceList(list: SourceDoc[], lang: Lang, cols: number): string[] {
  if (list.length === 0) return para(t(lang, '(none)', '(없음)'), cols, '    ');
  const out: string[] = [];
  for (const s of list) {
    const secDoc = s as SourceDoc & { form?: string; period?: string; filed?: string };
    out.push(...para(`- ${s.doc_id}  ${secDoc.form ? secLabel(secDoc, lang) : s.published_at}  ${s.publisher}`, cols, '    '));
    out.push(...para(s.title, cols, '      '));
  }
  return out;
}

export function companySummary(c: Company, repo: ArchiveRepo): RecordedSummary {
  const r = c.roster;
  const base = c.global
    ? summarizeGlobal(c.global)
    : c.affiliate
      ? summarizeAffiliate(c.affiliate, repo.eventsFor(c), repo.children(c).length)
      : summarizeResearch(repo.eventsFor(c), r?.status_2026 ?? null, r?.status_sources ?? [], r?.membership_sources ?? []);
  // Korean affiliates: the public timeline (what the 3D world draws). Others: their own events and documents.
  const record = c.affiliate ? publicRecord(repo.allEvents(), c.affiliate.id, new Set(c.affiliate.transitions.map((x) => x.eventId))) : { events: base.layers.entity + base.layers.business, sources: base.evidenceDocs.length, sourceIds: base.evidenceDocs, context: 0 };
  return { ...base, record };
}

export const layerTag = (l: Layer, lang: Lang) => `[${L(LAYER_LABEL[l], lang)}]`;

/** WHOIS·LINEAGE 맨 위 요약 두 줄. 기록에 없는 값은 '미확인'. */
export function summaryBlock(c: Company, repo: ArchiveRepo, lang: Lang, cols: number): string[] {
  const s = companySummary(c, repo);
  const un = lb('unverified', lang);
  const span = s.years === null ? un : t(lang, `1998–${s.lastChangeYear} (${s.years} ${s.years === 1 ? 'yr' : 'yrs'})`, `${s.years}년 (1998-${s.lastChangeYear})`);
  const nowName = s.now.name ? L(s.now.name, lang) : null;
  const now =
    s.now.state === 'exists'
      ? t(lang, `Still here${nowName ? ` (${nowName})` : ''}`, `아직 여기에${nowName ? `: ${nowName}` : ''}`)
      : s.now.state === 'gone'
        ? t(lang, `No entity${nowName ? ` (now ${nowName})` : ''}`, `법인 없음${nowName ? ` · 지금: ${nowName}` : ''}`)
        : t(lang, `Entity ${un}`, `법인 ${un}`);
  const kids = repo.children(c).length;
  const line1 = t(
    lang,
    // "1998 entity: sold" beside "2026: Still here": the outcome belongs to the 1998 legal entity, the second
    // line to today's company. A bare "Fate: sold" next to "Still here" read as a contradiction (2026-12-01).
    `Owner changes: ${s.ownerChanges} · ${span} · 1998 entity: ${L(FATE_LABEL[s.fate], lang)} · ${s.record.sources} sources`,
    `손바뀜 ${s.ownerChanges}회 | ${span} | 1998 법인: ${L(FATE_LABEL[s.fate], lang)} | 근거 사료 ${s.record.sources}건`,
  );
  const line2 = t(
    lang,
    `2026: ${now} · ${s.record.events} events (changes: ${s.layers.entity} entity + ${s.layers.business} business${s.record.context ? `; ${s.record.context} of the ${s.record.events} ${s.record.context === 1 ? 'is' : 'are'} not a change` : ''})${kids ? ` · business carried on in ${kids} ${kids === 1 ? 'branch' : 'branches'}` : ''}`,
    `2026 ${now} | 사건 ${s.record.events}건(변화: 법인 ${s.layers.entity} · 사업 ${s.layers.business}${s.record.context ? ` · 변화 아님 ${s.record.context}건` : ''})${kids ? ` | 사업 ${kids}갈래로 승계` : ''}`,
  );
  // 머리표는 첫 줄에만. 둘째 줄부터와 2026 줄은 머리표 폭만큼 들여 쓴다(영어 'SUMMARY'가 길어도 맞게).
  const tag = t(lang, ' SUMMARY ', ' 요약 ');
  const indent = ' '.repeat(2 + displayWidth(tag) + 1);
  const w = Math.max(12, cols - 1 - indent.length);
  const l1 = wrapToWidth(line1, w).map((l, i) => (i === 0 ? `  ${A.r(tag)} ` : indent) + l);
  const l2 = wrapToWidth(line2, w).map((l) => indent + A.d(l));
  return [...l1, ...l2];
}

// ---------------------------------------------------------------- WHOIS

function candidatesOut(list: Company[], cmd: string, lang: Lang, cols: number): string[] {
  const out = para(t(lang, `${list.length} companies match. Be more specific:`, `여러 회사가 해당합니다 (${list.length}). 하나를 골라 주세요:`), cols, '  ');
  list.forEach((c, i) => {
    out.push(`    ${String(i + 1).padStart(2, ' ')}. ${cmd} ${c.no !== null ? `#${c.no}` : c.name_ko}   ${A.d(companyName(c, lang))}`);
  });
  return out;
}

function notFound(q: string, repo: ArchiveRepo, cmd: string, lang: Lang, cols: number): string[] {
  const shown = truncateToWidth(q, 30);
  const out = [...header(`${cmd} :: ${lb('notListed', lang)}`, cols)];
  out.push(...para(t(lang, `NOT IN ARCHIVE :: no company matches "${shown}".`, `미수록 :: '${shown}'에 해당하는 회사가 없습니다.`), cols, '  ', A.hi));
  const sim = repo.similarCompanies(q);
  if (sim.length) out.push(...para(t(lang, `Similar: ${sim.map((c) => c.name_ko).join(', ')}`, `비슷한 이름: ${sim.map((c) => c.name_ko).join(', ')}`), cols, '  '));
  out.push(...para(t(lang, 'TRACE 37 lists every 1998 affiliate. LIST shows numbered records.', 'TRACE 37: 1998년 계열사 전체 · LIST: 번호가 붙은 기록'), cols, '  '));
  return out;
}

/** v4: 이분법 대신 사건 단위 표기(lib/archive/us-case.ts). */
const usTag = (g: { events: { type: string; date: string }[] }, lang: Lang) => [L(US_SECTION, lang), usCaseTag(g.events, lang)].filter(Boolean).join(' · ');

function edgarUrl(cik: string) {
  return `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${cik}`;
}

// ------------------------------------------------- WHOIS 연도별 흐름
// 한 줄에 사건 하나, 날짜순. 줄마다 근거 문서 ID는 LINEAGE가 보여 준다.
// 손바뀜 표시는 요약의 손바뀜 횟수와 같은 규칙(lib/archive/summary.ts)에서 나온다.

type FlowItem = { date: string; shown: string; text: string; style?: (s: string) => string };

const ownMark = (lang: Lang) => t(lang, ' *owner change', ' *손바뀜');

/** 열람 확인·검수 전(기본)은 표시하지 않고, 미확인과 사람 검수 결과만 붙인다. */
function flowTag(e: Pick<ArchiveEvent, 'verified' | 'review'> | null, lang: Lang): string {
  if (!e) return ` · ${lb('unverified', lang)}`;
  if (e.review) return ` · ${lb(e.review.verdict, lang)}`;
  return e.verified ? '' : ` · ${lb('unverified', lang)}`;
}
const flowStyle = (e: Pick<ArchiveEvent, 'verified' | 'review'> | null) => (e && eventOk(e) ? undefined : A.hi);

/** 갈래 회사의 지금 상태. 현재로 확인되지 않은 이름은 확인한 날짜와 함께만 쓴다. */
function nowText(s: CompanySummary, lang: Lang): string {
  const name = s.now.name ? L(s.now.name, lang) : null;
  if (s.now.state === 'exists') return `2026 ${name ?? t(lang, 'still here', '아직 여기에')}`;
  if (s.now.state === 'gone') return `2026 ${t(lang, 'no entity', '법인 없음')}`;
  if (name && s.now.asOf) return t(lang, `${s.now.asOf} ${name} (later unverified)`, `${s.now.asOf} ${name} (이후 미확인)`);
  return `2026 ${lb('unverified', lang)}`;
}

function companyFlow(c: Company, repo: ArchiveRepo, lang: Lang): FlowItem[] {
  const items: FlowItem[] = [];
  const g = c.global;
  if (g) {
    for (const e of g.events) {
      const title = lang === 'en' && e.title.en ? e.title.en : e.title.ko;
      items.push({ date: e.date, shown: e.date, text: `${layerTag(e.layer, lang)} ${title}${e.owner_change ? ownMark(lang) : ''}${flowTag(e, lang)}`, style: flowStyle(e) });
    }
  }
  const a = c.affiliate;
  if (a) {
    for (const { tr, ownerChange } of affiliateSteps(a)) {
      const ev = repo.publicEvent(tr.eventId);
      const to = tr.to ? ` -> ${L(tr.to.name, lang)}` : tr.newName ? ` -> ${L(tr.newName, lang)}` : '';
      items.push({
        date: tr.date,
        shown: (tr.dateQualifier === 'by' ? '<=' : '') + tr.date,
        text: `${layerTag(TRANSITION_LAYER[tr.type], lang)} ${L(TRANSITION_LABEL[tr.type], lang)}${to}${ownerChange ? ownMark(lang) : ''}${flowTag(ev, lang)}`,
        style: flowStyle(ev),
      });
    }
    // Public events that are not a change of this company (a contract signing, a status report, an approval). They are in the
    // summary's "N events", so they are listed here too, untagged by layer, instead of leaving the list one short.
    const changeIds = new Set(a.transitions.map((x) => x.eventId));
    for (const e of repo.allEvents()) {
      if (e.origin !== 'public' || !e.company_ids.includes(a.id) || changeIds.has(e.id) || e.date < '1998') continue; // the list runs 1998 -> 2026
      const title = lang === 'en' && e.title.en ? e.title.en : e.title.ko;
      items.push({ date: e.date, shown: e.date, text: `${t(lang, '[CONTEXT]', '[참고]')} ${title}${flowTag(e, lang)}`, style: flowStyle(e) });
    }
    for (const k of repo.children(c)) {
      const split = k.affiliate?.transitions.find((x) => x.type === 'split' || x.type === 'separated');
      items.push({
        date: split?.date ?? '9999',
        shown: split ? (split.dateQualifier === 'by' ? '<=' : '') + split.date : t(lang, 'no date', '날짜 미확인'),
        text: `${layerTag('business', lang)} ${t(lang, 'branch', '갈래')} -> ${companyName(k, lang)} · ${nowText(companySummary(k, repo), lang)}`,
      });
    }
  }
  if (!g) {
    for (const e of repo.eventsFor(c)) {
      const label = RESEARCH_TYPE[e.type] ? L(RESEARCH_TYPE[e.type], lang) : e.type;
      const kind = e.date_kind && e.date_kind !== 'unknown' ? `(${e.date_kind})` : '';
      const title = lang === 'en' && e.title.en ? e.title.en : e.title.ko;
      // 공개 계보가 있는 회사는 요약이 리서치 사건을 손바뀜으로 세지 않으므로 표시도 하지 않는다.
      const own = !a && isResearchOwnerChange(e.type) ? ownMark(lang) : '';
      const from = a ? t(lang, ' · research', ' · 리서치') : '';
      items.push({ date: e.date, shown: e.date, text: `${layerTag(researchLayer(e.type), lang)} ${label}${kind} ${title}${own}${flowTag(e, lang)}${from}`, style: flowStyle(e) });
    }
  }
  return items.sort((x, y) => x.date.localeCompare(y.date));
}

/** WHOIS 아래쪽: 연도별 흐름. end = 2026년 줄(미국 회사는 마지막 공시 사건이 그 역할을 해서 없음). */
function flowBlock(c: Company, repo: ArchiveRepo, end: { text: string; style?: (s: string) => string } | null, lang: Lang, cols: number): string[] {
  const items = companyFlow(c, repo, lang);
  const out = ['', ...para(t(lang, 'YEAR BY YEAR  1998 -> 2026', '연도별 흐름  1998 -> 2026'), cols, '  ', A.b)];
  if (!items.length) {
    out.push(...para(t(lang, `${lb('unverified', lang)} :: no verified change between 1998 and 2026.`, '미확인 :: 1998~2026 사이 확인된 변화 기록이 없습니다.'), cols, '  ', A.hi));
  }
  // '<=2005-06-13'(12칸)도 한 칸 띄우도록 날짜 칸은 정보 칸보다 한 칸 넓다.
  let prev = '';
  for (const it of items) {
    out.push(...field(it.shown === prev ? '' : it.shown, it.text, cols, FLOW_W, it.style));
    prev = it.shown;
  }
  if (end) out.push(...field('2026', end.text, cols, FLOW_W, end.style));
  return out;
}
const FLOW_W = LW + 1;

function flowLegend(lang: Lang, cols: number): string[] {
  return para(
    t(
      lang,
      '[ENTITY] company changed · [BUSINESS] business moved between companies · [CONTEXT] recorded event that is not itself a change · *owner change: control moved · no tag after a line: its source page was opened (an editor has not read it yet) · UNVERIFIED: no source page opened yet, not a finding that it is wrong · sources per step: LINEAGE',
      '[법인] 회사 자체 변화 · [사업] 사업이 회사 사이를 옮겨 감 · [참고] 변화 자체는 아닌 기록된 사건 · *손바뀜: 지배 주체 변경 · 줄 끝에 표시 없음: 출처 페이지를 열어 봄(편집자 내용 검수는 아직) · 미확인: 열어 본 출처가 아직 없음(틀렸다는 뜻 아님) · 줄별 근거: LINEAGE',
    ),
    cols,
    '  ',
    A.d,
  );
}

function whoisGlobal(c: Company, g: GlobalCompany, repo: ArchiveRepo, lang: Lang, cols: number): string[] {
  const out = [...header(`WHOIS :: ${g.name}${g.ticker ? ` (${g.ticker})` : ''}`, cols), ...summaryBlock(c, repo, lang, cols)];
  const base = g.events[0];
  // 1998년 이름 = 1998 기준 공시를 낸 회사 이름. 모회사 공시면 '모회사 소유'로 적는다(Blockbuster → Viacom).
  const baseDoc = base ? (repo.source(base.sources[0]?.doc_id ?? '') as (SourceDoc & { cik?: string }) | null) : null;
  const name1998 = !baseDoc ? g.name : baseDoc.cik === g.cik ? baseDoc.publisher : t(lang, `${g.name} (owned by ${baseDoc.publisher})`, `${g.name} (${baseDoc.publisher} 소유)`);
  out.push(...field('1998', `${name1998} · ${usTag(g, lang)}`, cols));
  if (base) out.push(...field('', lang === 'en' && base.title.en ? base.title.en : base.title.ko, cols, LW, A.d));
  const fate = L(FATE_LABEL[g.fate], lang);
  out.push(...field('2026', g.current_name ? `${g.current_name} (${fate})` : `${fate}`, cols, LW, A.b));
  // 회사 정보: 직원 수·매출(공시 그대로). 2026 인스펙터와 같은 글(lib/archive/summary.ts).
  for (const [label, pl] of [
    [t(lang, 'EMPLOYEES', '직원 수'), headcountSummary(g)],
    [t(lang, 'REVENUE', '매출'), revenueSummary(g)],
  ] as const) {
    if (!pl) continue;
    out.push(...field(label, L(pl.text, lang), cols, LW, pl.docs.length ? undefined : A.hi));
    if (pl.docs.length) out.push(...field('', `[${pl.docs.join(', ')}]`, cols, LW, A.d));
    for (const gp of pl.gaps) out.push(...field(t(lang, 'GAP', '빈칸'), L(gp, lang), cols, LW, A.hi));
  }
  // 근거 줄은 요약의 '근거 사료 N건'과 같은 목록(사건 근거 + 회사 정보 근거)
  const docs = companySummary(c, repo).evidenceDocs;
  out.push(...field(t(lang, 'STATUS', '상태'), verifiedLabel(g.events.every((e) => e.verified), lang), cols));
  out.push(...field('SEC CIK', g.cik, cols));
  out.push(...field('EDGAR', edgarUrl(g.cik), cols));
  out.push(...field(t(lang, 'EVIDENCE', '근거'), docs.slice(0, 3).join(', ') + (docs.length > 3 ? t(lang, ` +${docs.length - 3} more`, ` 외 ${docs.length - 3}건`) : '') + ` · ${t(lang, 'open one: SOURCE <id>', '열기: SOURCE <번호>')}`, cols));
  g.gaps.forEach((_, i) => out.push(...field(t(lang, 'GAP', '빈칸'), L(usGap(g, i), lang), cols, LW, A.hi)));
  out.push(...flowBlock(c, repo, null, lang, cols));
  out.push(...flowLegend(lang, cols));
  out.push(...para(t(lang, 'Quotes were matched to the SEC originals.', '발췌는 SEC 원문과 대조함'), cols, '  ', A.d));
  return out;
}

function lineageGlobal(c: Company, g: GlobalCompany, repo: ArchiveRepo, lang: Lang, cols: number): string[] {
  const out = [...header(`LINEAGE :: ${g.name}  1998 -> 2026`, cols), ...summaryBlock(c, repo, lang, cols)];
  out.push(`  ${A.b(g.name)}`);
  out.push(...para(`(${usTag(g, lang)})`, cols, '  ', A.d));
  const evs: GlobalEvent[] = [...g.events].sort((x, y) => x.date.localeCompare(y.date));
  evs.forEach((e, i) => {
    const last = i === evs.length - 1;
    const pre = `  ${last ? '`-- ' : '+-- '}`;
    const cont = `  ${last ? '    ' : '|   '}`;
    const label = RESEARCH_TYPE[e.type] ? L(RESEARCH_TYPE[e.type], lang) : e.type;
    const own = e.owner_change ? t(lang, ' *owner change', ' *손바뀜') : '';
    out.push(...wrapTree(pre, cont, `${padEndToWidth(e.date, 10)} ${layerTag(e.layer, lang)} ${label}${own}`, cols));
    out.push(...wrapTree(cont + '  ', cont + '  ', lang === 'en' && e.title.en ? e.title.en : e.title.ko, cols));
    const ids = [...new Set(e.sources.map((s) => s.doc_id))].join(', ');
    out.push(...wrapTree(cont + '  ', cont + '  ', `[${ids}] ${eventLabel(e, lang, true)}`, cols, eventOk(e) ? A.d : A.hi));
    if (e.note) out.push(...wrapTree(cont + '  ', cont + '  ', e.note, cols, A.hi));
  });
  g.gaps.forEach((_, i) => out.push(...para(`${t(lang, 'GAP', '빈칸')}: ${L(usGap(g, i), lang)}`, cols, '  ', A.hi)));
  out.push('');
  out.push(...para(t(lang, '[ENTITY] the 1998 company itself changed. [BUSINESS] a business moved between companies (sold, or acquired by this company). *owner change = a quoted filing states control moved.', '[법인] 1998년 회사 자체가 바뀜  [사업] 사업이 회사 사이를 옮겨 감(매각, 또는 이 회사가 인수)  *손바뀜 = 인용한 공시가 지배권 이동을 밝힘'), cols, '  '));
  return out;
}

export function whois(q: string, repo: ArchiveRepo, lang: Lang, cols: number): string[] {
  if (!q.trim()) return para(t(lang, 'Usage: WHOIS <company>   e.g. WHOIS 대우조선해양 · WHOIS #6', '사용법: WHOIS <회사명>   예: WHOIS 대우조선해양 · WHOIS #6'), cols, ' ');
  const f = repo.findCompany(q);
  if (!f.match && f.candidates.length > 1) return [...header(`WHOIS :: ${truncateToWidth(q, 30)}`, cols), ...candidatesOut(f.candidates, 'WHOIS', lang, cols)];
  if (!f.match) return notFound(q, repo, 'WHOIS', lang, cols);
  const c = f.match;
  if (c.global) return whoisGlobal(c, c.global, repo, lang, cols);
  const out = [...header(`WHOIS :: ${companyName(c, lang)}`, cols), ...summaryBlock(c, repo, lang, cols)];
  const names = [c.name_ko, c.name_en].filter(Boolean).join(' / ');
  out.push(...field('1998', names, cols));
  const docs: string[] = [];
  const a = c.affiliate;
  // 2026년 줄: 위 회사 정보와 아래 연도별 흐름의 마지막 줄이 같은 값을 쓴다.
  let end: { text: string; style?: (s: string) => string };
  if (a?.successor) {
    const s = a.successor;
    const grp = s.group ? ` / ${L(s.group, lang)}` : '';
    const asOf = s.current ? t(lang, `current (${s.asOf})`, `현재 (${s.asOf} 기준)`) : t(lang, `last verified ${s.asOf}; later status unverified`, `마지막 확인 ${s.asOf} · 이후 미확인`);
    out.push(...field('2026', `${L(s.name, lang)}${grp}`, cols, LW, A.b));
    out.push(...field(t(lang, 'AS OF', '기준'), asOf, cols));
    end = { text: `${L(s.name, lang)}${grp} · ${asOf}`, style: s.current ? A.b : A.hi };
    docs.push(...s.evidence.map((e) => e.id));
    out.push(...field(t(lang, 'STATUS', '상태'), verifiedLabel(docs.length > 0, lang), cols));
    if (s.atlasUrl) out.push(...field('ATLAS', s.atlasUrl, cols));
  } else if (a && a.status !== 'unknown' && STATUS_LABEL[a.status]) {
    const last = a.transitions[a.transitions.length - 1];
    const v = t(lang, `no single successor: ${L(STATUS_LABEL[a.status], lang)}`, `단일 승계 법인 없음: ${L(STATUS_LABEL[a.status], lang)}`);
    out.push(...field('2026', v, cols, LW, A.b));
    end = { text: v, style: A.b };
    if (last) {
      const ev = repo.publicEvent(last.eventId);
      out.push(...field(t(lang, 'LAST EVENT', '마지막 사건'), `${last.date} ${L(TRANSITION_LABEL[last.type], lang)}`, cols));
      if (ev) docs.push(...ev.sources.map((s) => s.doc_id));
    }
    out.push(...field(t(lang, 'STATUS', '상태'), verifiedLabel(docs.length > 0, lang), cols));
    out.push(...field(t(lang, 'NEXT', '이어서'), `LINEAGE ${c.no !== null ? `#${c.no}` : c.name_ko}`, cols));
  } else if (c.roster && c.roster.status_2026 && c.roster.status_2026 !== 'unknown') {
    const st = STATUS_2026[c.roster.status_2026];
    const grp = c.roster.current_group_ko ? ` / ${c.roster.current_group_ko}` : '';
    const now = `${st ? L(st, lang) : c.roster.status_2026}${grp}`;
    out.push(...field('2026', now, cols, LW, A.b));
    docs.push(...c.roster.status_sources);
    const v = docs.some((d) => repo.source(d)?.verified);
    out.push(...field(t(lang, 'STATUS', '상태'), verifiedLabel(v, lang), cols, LW, v ? undefined : A.hi));
    end = { text: v ? now : `${now} · ${lb('unverified', lang)}`, style: v ? A.b : A.hi };
  } else {
    out.push(...field('2026', lb('unverified', lang), cols, LW, A.hi));
    end = { text: lb('unverified', lang), style: A.hi };
    const gaps = a ? repo.gapsFor(a.id) : [];
    if (gaps.length) out.push(...field(t(lang, 'GAP', '빈칸'), gaps.map((g) => `${g.id}: ${L(g.subject, lang)}`).join(' · '), cols));
    else out.push(...field(t(lang, 'GAP', '빈칸'), t(lang, 'no verified source for the 2026 state', '2026년 상태를 뒷받침하는 확인된 출처 없음'), cols));
  }
  // The sources line lists exactly the sources the summary counts ("7 sources" = those the company's events cite), and says how
  // to open one. The pages that prove today's name (and a 1998 membership) are listed on their own line, not mixed into the count.
  const sum = companySummary(c, repo);
  const counted = sum.record.sourceIds;
  const evidence = counted.length ? counted : [...new Set(docs)];
  if (evidence.length) out.push(...field(t(lang, 'SOURCES', '출처'), `${evidence.join(', ')} · ${t(lang, 'open one: SOURCE <id>', '열기: SOURCE <번호>')}`, cols));
  const nameProof = sum.evidenceDocs.filter((d) => !counted.includes(d));
  if (nameProof.length) out.push(...field(t(lang, 'NAME PROOF', '이름 근거'), `${nameProof.join(', ')} · ${t(lang, 'today\'s name and 1998 membership', '지금 이름과 1998 소속의 근거')}`, cols));
  if (c.roster) {
    out.push(
      ...field(
        t(lang, '1998 LIST', '1998 명단'),
        t(lang, `KFTC 1998-04-15 designation, row ${c.roster.order} · ${verifiedLabel(c.roster.verified, lang)}`, `공정위 1998-04-15 지정 37곳 중 ${c.roster.order}번 · ${verifiedLabel(c.roster.verified, lang)}`),
        cols,
      ),
    );
  }
  out.push(...flowBlock(c, repo, end, lang, cols));
  out.push(...flowLegend(lang, cols));
  return out;
}

// ---------------------------------------------------------------- LINEAGE

function wrapTree(prefix: string, cont: string, text: string, cols: number, style?: (s: string) => string): string[] {
  const w = Math.max(12, cols - 1 - Math.max(prefix.length, cont.length));
  return wrapToWidth(text, w).map((l, i) => (i === 0 ? prefix : cont) + (style ? style(l) : l));
}

function researchLines(evs: ArchiveEvent[], pre: string, lang: Lang, cols: number): string[] {
  const out: string[] = [];
  const sorted = [...evs].sort((x, y) => x.date.localeCompare(y.date));
  sorted.forEach((e, i) => {
    const last = i === sorted.length - 1;
    const label = RESEARCH_TYPE[e.type] ? L(RESEARCH_TYPE[e.type], lang) : e.type;
    const kind = e.date_kind && e.date_kind !== 'unknown' ? `(${e.date_kind})` : '';
    out.push(...wrapTree(`${pre}${last ? '`-- ' : '+-- '}`, `${pre}${last ? '    ' : '|   '}`, `${padEndToWidth(e.date, 10)} ${layerTag(researchLayer(e.type), lang)} ${label}${kind} ${lang === 'en' && e.title.en ? e.title.en : e.title.ko}`, cols));
    const ids = [...new Set(e.sources.map((s) => s.doc_id))].join(', ');
    const tag = eventLabel(e, lang, true);
    out.push(...wrapTree(`${pre}${last ? '    ' : '|   '}  `, `${pre}${last ? '    ' : '|   '}  `, `[${ids}] ${tag}`, cols, eventOk(e) ? A.d : A.hi));
  });
  return out;
}

function companyTree(c: Company, repo: ArchiveRepo, pre: string, lang: Lang, cols: number, depth: number): string[] {
  const out: string[] = [];
  const a = c.affiliate;
  type Item = { date: string; lines: (p: string, cont: string) => string[] };
  const items: Item[] = [];
  for (const tr of a?.transitions ?? []) {
    items.push({
      date: tr.date,
      lines: (p, cont) => {
        const ev = repo.publicEvent(tr.eventId);
        const to = tr.to ? ` -> ${L(tr.to.name, lang)}` : tr.newName ? ` -> ${L(tr.newName, lang)}` : '';
        const date = (tr.dateQualifier === 'by' ? '<=' : '') + tr.date;
        const ls = wrapTree(p, cont, `${padEndToWidth(date, 10)} ${layerTag(TRANSITION_LAYER[tr.type], lang)} ${L(TRANSITION_LABEL[tr.type], lang)}${to}`, cols);
        const ids = ev ? [...new Set(ev.sources.map((s) => s.doc_id))].join(', ') : '';
        ls.push(...wrapTree(cont + '  ', cont + '  ', ev ? `[${ids}] ${eventLabel(ev, lang, true)}` : lb('unverified', lang), cols, ev && eventOk(ev) ? A.d : A.hi));
        return ls;
      },
    });
  }
  const kids = depth < 3 ? repo.children(c) : [];
  for (const k of kids) {
    const split = k.affiliate?.transitions.find((x) => x.type === 'split' || x.type === 'separated');
    items.push({
      date: split?.date ?? '9999',
      lines: (p, cont) => [
        ...wrapTree(p, cont, `${layerTag('business', lang)} ${t(lang, 'branch', '갈래')} :: ${companyName(k, lang)}`, cols, A.b),
        ...companyTree(k, repo, cont, lang, cols, depth + 1),
      ],
    });
  }
  items.sort((x, y) => x.date.localeCompare(y.date));
  items.forEach((it, i) => {
    const last = i === items.length - 1 && !a?.successor;
    out.push(...it.lines(`${pre}${last ? '`-- ' : '+-- '}`, `${pre}${last ? '    ' : '|   '}`));
  });
  if (a?.successor) {
    const s = a.successor;
    const when = s.current ? t(lang, `now (${s.asOf})`, `현재 (${s.asOf})`) : t(lang, `last verified ${s.asOf}`, `마지막 확인 ${s.asOf}`);
    out.push(...wrapTree(`${pre}\`-- `, `${pre}    `, `2026 ${L(s.name, lang)}${s.group ? ` / ${L(s.group, lang)}` : ''}  ${when}`, cols, A.hi));
    out.push(...wrapTree(`${pre}      `, `${pre}      `, `[${s.evidence.map((e) => e.id).join(', ')}]`, cols, A.d));
  }
  return out;
}

export function lineage(q: string, repo: ArchiveRepo, lang: Lang, cols: number): string[] {
  if (!q.trim()) return para(t(lang, 'Usage: LINEAGE <company>   e.g. LINEAGE 대우중공업 · LINEAGE #4', '사용법: LINEAGE <회사명>   예: LINEAGE 대우중공업 · LINEAGE #4'), cols, ' ');
  const f = repo.findCompany(q);
  if (!f.match && f.candidates.length > 1) return [...header(`LINEAGE :: ${truncateToWidth(q, 30)}`, cols), ...candidatesOut(f.candidates, 'LINEAGE', lang, cols)];
  if (!f.match) {
    if (/^#\d+$/.test(q.trim())) {
      const max = repo.companies().filter((c) => c.no !== null).length;
      return [
        ...header(`LINEAGE :: ${lb('notListed', lang)}`, cols),
        ...para(t(lang, `NOT IN ARCHIVE :: company number ${q.trim()} (numbers run #1-#${max}; see LIST).`, `미수록 :: 회사 번호 ${q.trim()} (번호는 #1-#${max}, LIST 참고)`), cols, '  ', A.hi),
      ];
    }
    return notFound(q, repo, 'LINEAGE', lang, cols);
  }
  const c = f.match;
  if (c.global) return lineageGlobal(c, c.global, repo, lang, cols);
  const out = [...header(`LINEAGE :: ${companyName(c, lang)}  1998 -> 2026`, cols), ...summaryBlock(c, repo, lang, cols)];
  out.push(`  ${A.b(companyName(c, lang))} ${A.d('(1998)')}`);
  const pub = companyTree(c, repo, '  ', lang, cols, 0);
  out.push(...pub);
  const research = repo.eventsFor(c);
  if (research.length) {
    out.push('');
    out.push(...para(t(lang, `Research records (${research.length}, local only):`, `리서치 기록 (${research.length}건, 로컬 전용):`), cols, '  ', A.b));
    out.push(...researchLines(research, '  ', lang, cols));
  }
  if (!pub.length && !research.length) {
    out.push(...para(t(lang, `${lb('unverified', lang)} :: no verified change between 1998 and 2026 for this company.`, '미확인 :: 1998~2026 사이 확인된 변화 기록이 없습니다.'), cols, '  ', A.hi));
    const gaps = c.affiliate ? repo.gapsFor(c.affiliate.id) : [];
    for (const g of gaps) out.push(...para(`${g.id}: ${L(g.subject, lang)}`, cols, '    '));
  }
  out.push('');
  out.push(...para(t(lang, '[ENTITY] the company itself changed (shares, merger, name, workout, liquidation). [BUSINESS] a business moved to another company (split, swap). <= date: state as of that date. SOURCE <id> for evidence.', '[법인] 회사 자체가 바뀜(지분·합병·사명·워크아웃·청산)  [사업] 사업부가 다른 회사로 옮겨 감(분할·맞교환)  <=날짜: 그 날짜 기준 상태  근거: SOURCE <문서ID>'), cols, '  '));
  return out;
}

// ---------------------------------------------------------------- SOURCE

export function sourcePanel(docId: string, repo: ArchiveRepo, lang: Lang, cols: number): string[] {
  const id = docId.trim();
  if (!id) return para(t(lang, 'Usage: SOURCE <doc id>   e.g. SOURCE sed-10099961', '사용법: SOURCE <문서ID>   예: SOURCE sed-10099961'), cols, ' ');
  const s = repo.source(id);
  if (!s) {
    const shown = truncateToWidth(id, 40);
    const out = [...header(`SOURCE :: ${lb('notListed', lang)}`, cols)];
    out.push(...para(t(lang, `NOT IN ARCHIVE :: document ID ${shown}`, `미수록 :: 문서 ID ${shown}`), cols, '  ', A.hi));
    const sim = repo.similarSources(id);
    if (sim.length) out.push(...para(t(lang, `Similar IDs: ${sim.join(', ')}`, `비슷한 ID: ${sim.join(', ')}`), cols, '  '));
    return out;
  }
  const out = [...header(`SOURCE :: ${s.doc_id}`, cols)];
  out.push(...field(t(lang, 'TITLE', '문서명'), s.title, cols, LW, A.b));
  out.push(...field(t(lang, 'PUBLISHER', '발행'), [s.publisher, s.byline].filter(Boolean).join(' · '), cols));
  out.push(...field(t(lang, 'PUBLISHED', '발행일'), s.published_at + (s.doc_id.startsWith('sed-') ? t(lang, ' (input, KST)', ' (입력, KST)') : ''), cols));
  out.push(...field('URL', s.url ?? t(lang, 'no URL', 'URL 없음'), cols));
  const basis =
    s.retrieved_basis === 'source-ledger'
      ? t(lang, 'basis: source ledger', '근거: 출처 대장')
      : s.retrieved_basis === 'open-check'
        ? t(lang, 'basis: open-check log', '근거: 열람 확인 기록')
        : s.retrieved_basis === 'sec-fetch'
          ? t(lang, 'basis: fetched from SEC, quote matched', '근거: SEC에서 받아 발췌 대조')
          : '';
  out.push(...field(t(lang, 'RETRIEVED', '열람일'), s.retrieved_at ? `${s.retrieved_at}  (${basis})` : lb('unverified', lang), cols));
  const sec = s as SourceDoc & { form?: string; accession?: string; cik?: string; period?: string; filed?: string };
  if (sec.form) out.push(...field('SEC', `${secLabel(sec, lang)} · CIK ${sec.cik} · ${sec.accession}`, cols));
  out.push(...field(t(lang, 'PAGE HASH', '원문 해시'), s.source_hash ? `sha256 ${s.source_hash.slice(0, 12)}…` : lb('pendingHash', lang), cols));
  if (s.source_hash) out.push(`  ${' '.repeat(LW)}${A.d(s.source_hash)}`);
  const st =
    s.access === 'opened'
      ? verifiedLabel(s.verified, lang)
      : s.access === 'no_url'
        ? `${lb('unverified', lang)} (${t(lang, 'no URL', 'URL 없음')})`
        : `${lb('unverified', lang)} (${t(lang, 'could not open', '열지 못함')}${s.access_note ? `: ${s.access_note}` : ''})`;
  out.push(...field(t(lang, 'STATUS', '상태'), st, cols, LW, s.access === 'opened' && s.verified ? undefined : A.hi));
  out.push(...field(t(lang, 'CITED BY', '인용'), t(lang, `${repo.citedBy(s.doc_id)} event(s)`, `사건 ${repo.citedBy(s.doc_id)}건`), cols));
  if (s.quote) {
    out.push(...field(t(lang, 'EXCERPT', '발췌'), `"${s.quote}"`, cols));
    out.push(...field(t(lang, 'QUOTE HASH', '발췌 해시'), `sha256 ${s.quote_hash?.slice(0, 12) ?? ''}…`, cols));
    if (s.quote_hash) out.push(`  ${' '.repeat(LW)}${A.d(s.quote_hash)}`);
  } else {
    const why = s.quote_rejected === 'over_200' ? t(lang, ' (over 200 characters, not stored)', ' (200자 초과로 넣지 않음)') : '';
    out.push(...field(t(lang, 'EXCERPT', '발췌'), lb('noQuote', lang) + why, cols));
  }
  return out;
}

// ---------------------------------------------------------------- TO / HELP

export function toYear(year: number | null, raw: string, lang: Lang, cols: number): { lines: string[]; go: boolean } {
  if (year === 2026) {
    return { lines: para(t(lang, 'Opening 2026: the same record, read today.', '2026을 엽니다. 같은 기록을 지금의 눈으로 읽습니다.'), cols, ' '), go: true };
  }
  const shown = truncateToWidth(raw || '', 20);
  return {
    lines: para(t(lang, `TO ${shown}: only TO 2026 is supported.`, `TO ${shown}: TO 2026만 지원합니다.`), cols, ' '),
    go: false,
  };
}

/**
 * ABOUT (2026-12-04): the visitor who types ABOUT gets the project on one 80×25 screen.
 * Counts come from the archive data, never typed; the links are the ones the submission uses.
 * Kept short enough to sit on one page at 80 columns.
 */
export function about(lang: Lang, cols: number): string[] {
  const out: string[] = [...header(t(lang, 'ABOUT :: ATLAS LINEAGE', '소개 :: ATLAS LINEAGE'), cols)];
  out.push(
    ...para(
      t(
        lang,
        `Where the ${daewoo.affiliates.length} companies of the Daewoo Group went after 1999, set beside 10 selected U.S. case studies from SEC filings. Read through a working 1998 Korean dial-up terminal and a 2026 lineage graph. Every fact links to the article or public record it came from.`,
        `1999년 이후 대우그룹 ${daewoo.affiliates.length}개 회사가 어디로 갔는지, 미국 SEC 공시로 만든 사례 10곳과 나란히 놓았습니다. 1998년 한국 PC통신 단말기와 2026년 계보 그래프로 읽고, 모든 사실에 기사나 공식 기록을 연결했습니다.`,
      ),
      cols,
      '  ',
    ),
  );
  out.push('');
  out.push(...para(t(lang, 'Seoul Economic Daily (1960) · Kiroween 2026, Resurrection · MIT', '서울경제신문(1960년 창간) · 키로윈 2026 Resurrection · MIT'), cols, '  ', A.d));
  out.push(...para('Live  https://al.sedaily.ai', cols, '  '));
  out.push(...para('Code  https://github.com/gkfla2020-bit/atlas-lineage', cols, '  '));
  out.push(...para('Demo  https://youtu.be/0P7mAbgvydE  (2:37)', cols, '  '));
  out.push('');
  out.push(
    ...para(
      t(
        lang,
        `${daewoo.affiliates.length} company records · ${daewoo.events.length} events · ${daewoo.sources.length} sources · ${daewoo.gaps.length} gaps shown as gaps, not filled in from general knowledge.`,
        `회사 기록 ${daewoo.affiliates.length}곳 · 사건 ${daewoo.events.length}건 · 사료 ${daewoo.sources.length}건 · 기록 공백 ${daewoo.gaps.length}건은 일반 지식으로 메우지 않고 공백으로 표시합니다.`,
      ),
      cols,
      '  ',
      A.d,
    ),
  );
  out.push('');
  out.push(
    ...para(
      t(
        lang,
        "No function keys needed: type a menu number 1-8, or click a key on the screen's last line. HELP lists every command.",
        'F키 없이도 됩니다: 메뉴 번호 1-8을 입력하거나, 화면 맨 아랫줄의 키를 클릭하세요. 전체 명령은 HELP에 있습니다.',
      ),
      cols,
      '  ',
      A.hi,
    ),
  );
  return out;
}

export function help(lang: Lang, cols: number): string[] {
  const main: [string, string, string][] = [
    ['HELP', 'this list', '명령 목록'],
    ['TRACE 37', 'the 37 Daewoo affiliates of 1998 (KFTC list)', '1998년 대우 계열사 37곳 (공정위 지정)'],
    ['TRACE 41', 'same list, with a note on the "41" figure', '같은 목록 + \'41개사\' 안내'],
    ['WHOIS <company>', 'company info, year-by-year flow, 2026 state', '회사 정보·연도별 흐름·2026년 상태'],
    ['LINEAGE <company>', 'merge/split tree 1998 -> 2026', '합병·분할 계보 1998 -> 2026'],
    ['SOURCE <doc id>', 'source panel: title, dates, URL, hashes, excerpt', '출처 패널: 문서명·날짜·URL·해시·발췌'],
    ['TO 2026', 'switch to the 2026 view', '2026 화면으로 전환'],
  ];
  const aux: [string, string, string][] = [
    ['LIST', 'numbered company records', '번호가 붙은 회사 기록'],
    ['TRACE daewoo', 'group tree', '그룹 전체 계보 나무'],
    ['EVENT <year>', 'turning points in a year', '그 해의 분기점'],
    ['READ <no>', 'open an article on microfilm', '기사를 마이크로필름으로'],
    ['ASK <question>', 'ask the archive (records only, cited)', '아카이브에 묻기 (기록만, 출처 표시)'],
    ['GAPS', 'what is not verified yet', '아직 확인하지 못한 항목'],
    ['ARTICLES <company>', 'Seoul Economic Daily articles · FULL <id> = full text', '서울경제 기사로 읽기 · FULL <번호> = 전문'],
    ['PATH|NEWS|TEXT|OPEN', 'path · English articles · read · open page', '경로 · 영문판 기사 · 본문 · 원문 열기'],
    ['TUI 1998', '1998 time machine (6 years, 3 layers)', '1998 타임머신 (6개 시점 · 3겹 이야기)'],
    ['LANG EN|KO  COLOR AMBER|GREEN  DIAL  CRT ON|OFF  CLS  BYE', '', ''],
  ];
  const w = 20;
  const rows = (list: [string, string, string][]) =>
    list.flatMap(([c, en, ko]) => {
      const desc = t(lang, en, ko);
      if (!desc) return [`  ${A.b(c)}`];
      const ls = wrapToWidth(desc, Math.max(20, cols - 1 - w - 2));
      return [`  ${A.b(padEndToWidth(c, w))}${ls[0]}`, ...ls.slice(1).map((l) => ' '.repeat(w + 2) + l)];
    });
  return [
    ...header(t(lang, 'COMMANDS', '명령어'), cols),
    ...rows(main),
    '',
    ...para(t(lang, 'Auxiliary commands', '보조 명령'), cols, '  ', A.u),
    ...rows(aux),
    '',
    ...para(
      t(
        lang,
        `Labels: "${LABEL.opened.en}" = the cited page was opened and checked to exist; an editor has not read the content yet (editor review: not started). "${LABEL.unverified.en}" = no source page opened yet. It marks a gap in the record, not a finding that the event is wrong.`,
        `표시: '${LABEL.opened.ko}' = 인용한 출처 페이지를 열어 확인함. 편집자가 내용을 읽는 검수는 아직 시작 전입니다. '${LABEL.unverified.ko}' = 열어 본 출처가 아직 없음. 기록의 빈칸이라는 뜻이지 사건이 틀렸다는 뜻은 아닙니다.`,
      ),
      cols,
      '  ',
    ),
  ];
}
