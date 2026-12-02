/**
 * 2026 화면 오른쪽 인스펙터 내용(순수 함수). 회사 하나를 고르면 요약·사건·사료 카드를 만든다.
 * 터미널 WHOIS/LINEAGE와 같은 요약 함수(companySummary)를 써서 두 화면의 숫자가 늘 같다.
 */
import { US_SECTION, usCaseTag } from '@/lib/archive/us-case';
import { usGap } from '@/lib/archive/global';
import type { Lang, Localized } from '@/lib/types';
import type { SourceDoc } from '@/lib/archive/archive-types';
import type { ArchiveRepo } from '@/lib/archive/repo';
import { FATE_LABEL, LAYER_LABEL, TRANSITION_LAYER, headcountSummary, researchLayer, revenueSummary, type RecordedSummary, type Layer } from '@/lib/archive/summary';
import { TRANSITION_LABEL } from '@/lib/lineage/state';
import { companySummary } from '@/lib/terminal/commands';

export interface InspectorEvent {
  id: string;
  date: string;
  layer: Layer;
  type: Localized;
  title: Localized;
  docs: string[];
  verified: boolean;
  ownerChange: boolean;
  note: string | null;
  origin: 'public' | 'private' | 'sec';
  /** 대우 공개 사건이면 마이크로필름으로 열 수 있다 */
  publicEventId: string | null;
  /** 사람 검수 결과(있을 때) */
  review: 'approve' | 'fix' | 'reject' | null;
}

export interface Inspection {
  key: string;
  name: Localized;
  country: 'KR' | 'US';
  tag: Localized;
  summary: RecordedSummary;
  fate: Localized;
  now: Localized;
  events: InspectorEvent[];
  sources: SourceDoc[];
  /** Plain text (U.S. corpus) or a localized subject (Korean records). */
  gaps: (string | Localized)[];
  /** 회사 정보 한 줄씩(직원 수 등). 터미널 WHOIS와 같은 글 */
  facts: { label: Localized; value: Localized; docs: string[] }[];
  links: { label: string; url: string }[];
}

const US_TYPE: Record<string, Localized> = {
  baseline: { en: '1998 baseline', ko: '1998 기준' },
  rename: { en: 'renamed', ko: '사명 변경' },
  current_state: { en: 'latest state', ko: '최근 상태' },
  merger: { en: 'merger', ko: '합병' },
  chapter11: { en: 'Chapter 11 petition', ko: 'Chapter 11 신청' },
  emergence: { en: 'emerged from Ch.11', ko: 'Chapter 11 졸업' },
  asset_sale: { en: 'asset sale', ko: '자산 매각' },
  plan_effective: { en: 'plan effective', ko: '계획 발효' },
  split_off: { en: 'split-off', ko: '분리 독립' },
  liquidation: { en: 'winding up', ko: '청산 진행' },
  acquisition: { en: 'acquired', ko: '인수' },
};

export function inspect(repo: ArchiveRepo, key: string): Inspection | null {
  const c = repo.findCompany(key).match;
  if (!c) return null;
  const summary = companySummary(c, repo);
  const events: InspectorEvent[] = [];
  const gaps: (string | Localized)[] = [];
  const facts: Inspection['facts'] = [];
  const links: Inspection['links'] = [];
  let tag: Localized = { en: 'Korea · Daewoo Group 1998', ko: '한국 · 대우그룹 1998' };

  if (c.global) {
    const g = c.global;
    tag = { en: [US_SECTION.en, usCaseTag(g.events, 'en')].filter(Boolean).join(' · '), ko: [US_SECTION.ko, usCaseTag(g.events, 'ko')].filter(Boolean).join(' · ') };
    for (const e of g.events) {
      events.push({
        id: e.id,
        date: e.date,
        layer: e.layer,
        type: US_TYPE[e.type] ?? { en: e.type, ko: e.type },
        title: { en: e.title.en ?? e.title.ko, ko: e.title.ko },
        docs: [...new Set(e.sources.map((s) => s.doc_id))],
        verified: e.verified,
        ownerChange: e.owner_change,
        note: e.note ?? null,
        origin: 'sec',
        publicEventId: null,
        review: e.review?.verdict ?? null,
      });
    }
    gaps.push(...g.gaps.map((_, i) => usGap(g, i)));
    for (const [label, pl] of [
      [{ en: 'Employees', ko: '직원 수' }, headcountSummary(g)],
      [{ en: 'Revenue', ko: '매출' }, revenueSummary(g)],
    ] as const) {
      if (!pl) continue;
      facts.push({ label, value: pl.text, docs: pl.docs });
      gaps.push(...pl.gaps.map((x) => x.ko));
    }
    links.push({ label: `SEC EDGAR · CIK ${g.cik}`, url: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${g.cik}` });
  }
  if (c.affiliate) {
    const a = c.affiliate;
    for (const t of a.transitions) {
      const ev = repo.publicEvent(t.eventId);
      const to = t.to ? t.to.name : t.newName ?? null;
      const base = TRANSITION_LABEL[t.type] ?? { en: t.type, ko: t.type };
      events.push({
        id: t.id,
        date: (t.dateQualifier === 'by' ? '<=' : '') + t.date,
        layer: TRANSITION_LAYER[t.type],
        type: base,
        title: ev ? { en: ev.title.en ?? ev.title.ko, ko: ev.title.ko } : to ? { en: `${base.en} -> ${to.en}`, ko: `${base.ko} -> ${to.ko}` } : base,
        docs: ev ? [...new Set(ev.sources.map((s) => s.doc_id))] : [],
        verified: ev?.verified ?? false,
        ownerChange: !!t.to && ['acquired-by-group', 'creditor-support', 'creditor-control', 'big-deal', 'acquired', 'merged'].includes(t.type),
        note: null,
        origin: 'public',
        publicEventId: t.eventId,
        review: ev?.review?.verdict ?? null,
      });
    }
    // Events of the public timeline that are not a lineage step (for example a signed contract): listed too, so the
    // explorer shows the same events and sources as the terminal and the 3D world. They have no node in the graph.
    const stepEvents = new Set(a.transitions.map((t) => t.eventId));
    for (const ev of repo.allEvents()) {
      if (ev.origin !== 'public' || !ev.company_ids.includes(a.id) || stepEvents.has(ev.id)) continue;
      events.push({
        id: ev.id,
        date: ev.date,
        layer: researchLayer(ev.type),
        type: TRANSITION_LABEL[ev.type] ?? { en: ev.type, ko: ev.type },
        title: { en: ev.title.en ?? ev.title.ko, ko: ev.title.ko },
        docs: [...new Set(ev.sources.map((s) => s.doc_id))],
        verified: ev.verified,
        ownerChange: false,
        note: null,
        origin: 'public',
        publicEventId: ev.id,
        review: ev.review?.verdict ?? null,
      });
    }
    for (const g of repo.gapsFor(a.id)) gaps.push(g.subject);
    if (a.successor?.atlasUrl) links.push({ label: 'Sedaily ATLAS', url: a.successor.atlasUrl });
  }
  if (!c.global) {
    for (const e of repo.eventsFor(c)) {
      events.push({
        id: e.id,
        date: e.date,
        layer: researchLayer(e.type),
        type: { en: e.type, ko: e.type },
        title: { en: e.title.en ?? e.title.ko, ko: e.title.ko },
        docs: [...new Set(e.sources.map((s) => s.doc_id))],
        verified: e.verified,
        ownerChange: false,
        note: null,
        origin: 'private',
        publicEventId: null,
        review: e.review?.verdict ?? null,
      });
    }
  }
  events.sort((x, y) => x.date.replace('<=', '').localeCompare(y.date.replace('<=', '')));
  const docIds = [...new Set([...summary.evidenceDocs, ...events.flatMap((e) => e.docs), ...facts.flatMap((f) => f.docs)])];
  const sources = docIds.map((d) => repo.source(d)).filter((s): s is SourceDoc => !!s);
  const nowName = summary.now.name;
  const now: Localized =
    summary.now.state === 'exists'
      ? { en: `Still here${nowName ? `: ${nowName.en}` : ''}`, ko: `아직 여기에${nowName ? `: ${nowName.ko}` : ''}` }
      : summary.now.state === 'gone'
        ? { en: `no entity${nowName ? ` · now ${nowName.en}` : ''}`, ko: `법인 없음${nowName ? ` · 지금 ${nowName.ko}` : ''}` }
        : { en: 'unverified', ko: '미확인' };
  return {
    key: c.key,
    name: { en: c.name_en ?? c.name_ko, ko: c.name_ko },
    country: c.country,
    tag,
    summary,
    fate: FATE_LABEL[summary.fate],
    now,
    events,
    sources,
    gaps,
    facts,
    links,
  };
}

export const layerLabel = (l: Layer, lang: Lang) => (lang === 'ko' ? LAYER_LABEL[l].ko : LAYER_LABEL[l].en);
