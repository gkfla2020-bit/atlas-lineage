/**
 * 2026 지식 그래프 데이터(순수 함수, 화면 없음). 같은 데이터면 늘 같은 그래프·배치가 나온다.
 *
 * 모양: 회사마다 한 줄(lane). 가로는 연도(1998 → 2026).
 * - 노드: 묶음(대우그룹·미국 사례: Chapter 11 신청 기록 있음/없음) → 1998 회사 → 사건 뒤의 상태 … → 2026 상태.
 *   사업(알맹이)이 다른 회사로 간 사건은 줄을 벗어나 '갈래' 노드(분할 회사·인수자)로 뻗는다.
 * - 엣지: 사건 하나 = 엣지 하나. 유형·법인/사업·근거 문서 ID·확인 여부를 가진다.
 * - 원천: 대우 공개 데이터 + 미국 SEC 코퍼스. 비공개 리서치는 그래프에 넣지 않고 인스펙터에만 보인다.
 */
import { hasChapter11, usGroupLabel } from '@/lib/archive/us-case';
import type { Localized, Transition } from '@/lib/types';
import { OWNERSHIP_TRANSITIONS } from '@/lib/types';
import type { ArchiveRepo, Company } from '@/lib/archive/repo';
import { FATE_LABEL, INBOUND_TYPES, TRANSITION_LAYER, type Fate, type Layer } from '@/lib/archive/summary';
import type { GlobalEvent } from '@/lib/archive/global';
import { TRANSITION_LABEL } from '@/lib/lineage/state';
import { yearOf } from '@/lib/lineage/dates';
import { companySummary } from '@/lib/terminal/commands';

export const YEAR0 = 1998;
export const YEAR_END = 2026;
export const PX_YEAR = 36;
export const LANE_H = 46;
export const X0 = 220;

export type NodeKind = 'group' | 'company' | 'state' | 'branch' | 'outcome';
export type Country = 'KR' | 'US';

export interface GNode {
  id: string;
  kind: NodeKind;
  label: Localized;
  country: Country;
  /** 이 노드를 누르면 인스펙터에 보일 회사 */
  companyKey: string | null;
  lane: number;
  x: number;
  y: number;
  /** 이 노드가 생기는 해(연도 필터) */
  year: number;
  fate?: Fate;
  cohort?: 'thrived' | 'failed';
}

export interface GEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  layer: Layer;
  date: string;
  year: number;
  docs: string[];
  verified: boolean;
  ownerChange: boolean;
  label: Localized;
  companyKey: string;
  /** The inspector event this edge draws (a Korean transition id or a U.S. event id), so the graph and
   *  the evidence panel can point at the same event. Absent on structural edges (membership, now). */
  eventId?: string;
}

export interface Graph {
  nodes: GNode[];
  edges: GEdge[];
  lanes: { companyKey: string; lane: number; country: Country }[];
}

export interface GraphOptions {
  year?: number;
  country?: Country | 'ALL';
  cohort?: 'thrived' | 'failed' | 'all';
}

const xOf = (date: string, bump = 0) => {
  const y = yearOf(date) ?? YEAR0;
  const m = Number(date.slice(5, 7)) || 6;
  return X0 + (y - YEAR0 + (m - 1) / 12) * PX_YEAR + bump;
};

const US_TYPE: Record<string, Localized> = {
  baseline: { en: '1998 filing', ko: '1998 공시' },
  rename: { en: 'renamed', ko: '사명 변경' },
  current_state: { en: 'latest filing', ko: '최근 공시' },
  merger: { en: 'merger', ko: '합병' },
  chapter11: { en: 'Chapter 11', ko: 'Chapter 11' },
  emergence: { en: 'emerged', ko: '졸업' },
  asset_sale: { en: 'asset sale', ko: '자산 매각' },
  plan_effective: { en: 'plan effective', ko: '계획 발효' },
  split_off: { en: 'split-off', ko: '분리 독립' },
  liquidation: { en: 'winding up', ko: '청산 진행' },
  acquisition: { en: 'acquired', ko: '인수' },
};

class Builder {
  nodes = new Map<string, GNode>();
  edges: GEdge[] = [];
  /** 같은 x에 겹치지 않게 줄마다 마지막 x를 기억 */
  private laneX = new Map<number, number>();

  node(n: GNode): GNode {
    const old = this.nodes.get(n.id);
    if (old) return old;
    this.nodes.set(n.id, n);
    return n;
  }

  /** 줄 안에서 앞 노드와 겹치지 않는 x */
  place(lane: number, x: number): number {
    const last = this.laneX.get(lane) ?? -Infinity;
    const nx = Math.max(x, last + 112);
    this.laneX.set(lane, nx);
    return nx;
  }

  edge(e: GEdge) {
    this.edges.push(e);
  }
}

function edgeId(...p: string[]) {
  return p.join('>');
}

function buildKorea(repo: ArchiveRepo, b: Builder, laneStart: number): { companyKey: string; lane: number; country: Country }[] {
  const group = b.node({
    id: 'g:daewoo',
    kind: 'group',
    label: { en: 'Daewoo Group (1998)', ko: '대우그룹 (1998)' },
    country: 'KR',
    companyKey: null,
    lane: laneStart,
    x: -110,
    y: 0,
    year: YEAR0,
  });
  const lanes: { companyKey: string; lane: number; country: Country }[] = [];
  // 부모 다음에 자식이 오도록 정렬
  const all = repo.companiesIn('KR').filter((c) => c.affiliate);
  const ordered: Company[] = [];
  const visit = (c: Company) => {
    ordered.push(c);
    for (const k of repo.children(c)) visit(k);
  };
  for (const c of all.filter((x) => !x.affiliate!.parentId)) visit(c);
  ordered.forEach((c, i) => lanes.push({ companyKey: c.key, lane: laneStart + i, country: 'KR' }));
  const laneOf = new Map(lanes.map((l) => [l.companyKey, l.lane]));
  const ys: number[] = [];

  for (const c of ordered) {
    const a = c.affiliate!;
    const lane = laneOf.get(c.key)!;
    const y = lane * LANE_H;
    ys.push(y);
    const split = a.transitions.find((t) => t.type === 'split' || t.type === 'separated');
    const startYear = a.parentId && split ? yearOf(split.date) ?? YEAR0 : YEAR0;
    const start = b.node({
      id: `c:${c.key}`,
      kind: a.parentId ? 'branch' : 'company',
      label: a.name,
      country: 'KR',
      companyKey: c.key,
      lane,
      x: a.parentId && split ? b.place(lane, xOf(split.date)) : b.place(lane, X0 - 40),
      y,
      year: startYear,
      fate: companySummary(c, repo).fate,
    });
    if (!a.parentId) {
      const docs = a.membershipEvidence.map((s) => s.id);
      b.edge({
        id: edgeId(group.id, start.id),
        source: group.id,
        target: start.id,
        type: 'member',
        layer: 'entity',
        date: '1998',
        year: YEAR0,
        docs,
        verified: docs.length > 0,
        ownerChange: false,
        label: { en: 'affiliate', ko: '계열사' },
        companyKey: c.key,
      });
    }
    let cur = start;
    const trs = [...a.transitions].sort((x, y2) => x.date.localeCompare(y2.date));
    trs.forEach((t: Transition, i) => {
      const ev = repo.publicEvent(t.eventId);
      const docs = ev ? [...new Set(ev.sources.map((s) => s.doc_id))] : [];
      const layer = TRANSITION_LAYER[t.type];
      const yr = yearOf(t.date) ?? YEAR0;
      const label = TRANSITION_LABEL[t.type] ?? { en: t.type, ko: t.type };
      if ((t.type === 'split' || t.type === 'separated') && a.parentId) return; // 갈래 시작은 부모 쪽 엣지가 그린다
      if (layer === 'business') {
        // 분할: 자식 회사 갈래로. 자식이 없으면(빅딜 등) 상대 회사 노드로.
        const kids = repo.children(c).filter((k) => k.affiliate!.transitions.some((x) => (x.type === 'split' || x.type === 'separated') && x.date === t.date));
        const targets = kids.length
          ? kids.map((k) => `c:${k.key}`)
          : [
              b.node({
                id: `b:${c.key}:${i}`,
                kind: 'branch',
                label: t.to?.name ?? t.newName ?? label,
                country: 'KR',
                companyKey: c.key,
                lane,
                x: b.place(lane, xOf(t.date)),
                y: y + LANE_H * 0.42,
                year: yr,
              }).id,
            ];
        for (const target of targets) {
          b.edge({ id: edgeId(cur.id, target, t.id), source: cur.id, target, type: t.type, layer, date: t.date, year: yr, docs, verified: docs.length > 0, ownerChange: false, label, companyKey: c.key, eventId: t.id });
        }
        return;
      }
      const owner = OWNERSHIP_TRANSITIONS.has(t.type) && t.to ? t.to.name : null;
      const next = b.node({
        id: `s:${c.key}:${i}`,
        kind: 'state',
        label: owner ?? t.newName ?? label,
        country: 'KR',
        companyKey: c.key,
        lane,
        x: b.place(lane, xOf(t.date)),
        y,
        year: yr,
      });
      b.edge({ id: edgeId(cur.id, next.id), source: cur.id, target: next.id, type: t.type, layer, date: t.date, year: yr, docs, verified: docs.length > 0, ownerChange: !!owner, label, companyKey: c.key, eventId: t.id });
      cur = next;
    });
    // 분할 기록 없이 사업부로 시작한 자식(예: 항공부문)은 부모의 1998 노드에서 갈래로 잇는다.
    for (const k of repo.children(c)) {
      const target = `c:${k.key}`;
      if (b.edges.some((e) => e.target === target)) continue;
      const first = k.affiliate!.transitions[0];
      const ev = first ? repo.publicEvent(first.eventId) : null;
      const docs = [...new Set([...(k.affiliate!.membershipEvidence.map((m) => m.id) ?? []), ...(ev ? ev.sources.map((x) => x.doc_id) : [])])];
      b.edge({
        id: edgeId(start.id, target, 'division'),
        source: start.id,
        target,
        type: 'division',
        layer: 'business',
        date: '1998',
        year: YEAR0,
        docs,
        verified: docs.length > 0,
        ownerChange: false,
        label: { en: 'division', ko: '사업부' },
        companyKey: k.key,
      });
    }
    const s = a.successor;
    if (s) {
      const out = b.node({
        id: `o:${c.key}`,
        kind: 'outcome',
        label: { en: `2026 ${s.name.en}`, ko: `2026 ${s.name.ko}` },
        country: 'KR',
        companyKey: c.key,
        lane,
        x: b.place(lane, X0 + (YEAR_END - YEAR0) * PX_YEAR + 40),
        y,
        year: yearOf(s.asOf) ?? YEAR_END,
        fate: companySummary(c, repo).fate,
      });
      const docs = s.evidence.map((e) => e.id);
      b.edge({
        id: edgeId(cur.id, out.id),
        source: cur.id,
        target: out.id,
        type: 'current',
        layer: 'entity',
        date: s.asOf,
        year: yearOf(s.asOf) ?? YEAR_END,
        docs,
        verified: docs.length > 0,
        ownerChange: false,
        label: s.current ? { en: 'now', ko: '현재' } : { en: `last verified ${s.asOf}`, ko: `마지막 확인 ${s.asOf}` },
        companyKey: c.key,
      });
    }
  }
  group.y = ys.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : 0;
  return lanes;
}

function buildUS(repo: ArchiveRepo, b: Builder, laneStart: number, cohortFilter: GraphOptions['cohort']): { companyKey: string; lane: number; country: Country }[] {
  const lanes: { companyKey: string; lane: number; country: Country }[] = [];
  let lane = laneStart;
  // v4: 묶음은 사건으로 나눈다(Chapter 11 신청 기록 유무). 필터 값 'failed' = 기록 있음, 'thrived' = 없음(내부 값).
  for (const cohort of ['thrived', 'failed'] as const) {
    if (cohortFilter && cohortFilter !== 'all' && cohortFilter !== cohort) continue;
    const list = repo.companiesIn('US').filter((c) => hasChapter11(c.global?.events ?? []) === (cohort === 'failed'));
    if (!list.length) continue;
    const g = b.node({
      id: `g:us-${cohort}`,
      kind: 'group',
      label: usGroupLabel(cohort === 'failed'),
      country: 'US',
      companyKey: null,
      lane,
      x: 0,
      y: (lane + (list.length - 1) / 2) * LANE_H,
      year: YEAR0,
      cohort,
    });
    for (const c of list) {
      const gc = c.global!;
      const y = lane * LANE_H;
      lanes.push({ companyKey: c.key, lane, country: 'US' });
      const fate = companySummary(c, repo).fate;
      const start = b.node({ id: `c:${c.key}`, kind: 'company', label: { en: gc.name, ko: gc.name }, country: 'US', companyKey: c.key, lane, x: b.place(lane, X0 - 40), y, year: YEAR0, fate, cohort });
      const evs: GlobalEvent[] = [...gc.events].sort((x, y2) => x.date.localeCompare(y2.date));
      const entityEvs = evs.filter((e) => e.layer === 'entity' && e.type !== 'baseline');
      const lastEntity = entityEvs[entityEvs.length - 1];
      let cur = start;
      for (const e of evs) {
        const docs = [...new Set(e.sources.map((s) => s.doc_id))];
        const yr = yearOf(e.date) ?? YEAR0;
        const label = US_TYPE[e.type] ?? { en: e.type, ko: e.type };
        if (e.type === 'baseline') {
          b.edge({
            id: edgeId(g.id, start.id),
            source: g.id,
            target: start.id,
            type: 'baseline',
            layer: 'entity',
            date: e.date,
            year: yr,
            docs,
            verified: e.verified,
            ownerChange: e.owner_change,
            label: e.counterparty ? { en: `owned by ${e.counterparty}`, ko: `${e.counterparty} 소유` } : label,
            companyKey: c.key,
          });
          continue;
        }
        if (e.layer === 'business') {
          const t = b.node({
            id: `b:${c.key}:${e.id}`,
            kind: 'branch',
            // 옮겨 간 사업 이름이 있으면 그것, 없으면 상대 회사(매각·인수 상대)
            label: { en: e.subject ?? e.counterparty ?? label.en, ko: e.subject ?? e.counterparty ?? label.ko },
            country: 'US',
            companyKey: c.key,
            lane,
            x: b.place(lane, xOf(e.date)),
            y: y + LANE_H * 0.42,
            year: yr,
          });
          // 매각·분할은 회사 -> 갈래(사업이 나감), 이 회사가 한 인수는 갈래 -> 회사(사업이 들어옴)
          const inbound = INBOUND_TYPES.has(e.type);
          const [from, to] = inbound ? [t.id, cur.id] : [cur.id, t.id];
          b.edge({ id: edgeId(from, to), source: from, target: to, type: e.type, layer: 'business', date: e.date, year: yr, docs, verified: e.verified, ownerChange: e.owner_change, label, companyKey: c.key, eventId: e.id });
          continue;
        }
        const isLast = e === lastEntity;
        const fateLabel = FATE_LABEL[fate];
        const tail = gc.current_name && gc.current_name !== gc.name ? `: ${gc.current_name}` : '';
        const next = b.node({
          id: isLast ? `o:${c.key}` : `s:${c.key}:${e.id}`,
          kind: isLast ? 'outcome' : 'state',
          label: isLast
            ? { en: `${e.type === 'current_state' ? '2026 ' : ''}${fateLabel.en}${tail}`, ko: `${e.type === 'current_state' ? '2026 ' : ''}${fateLabel.ko}${tail}` }
            : e.counterparty
              ? { en: `${label.en} · ${e.counterparty}`, ko: `${label.ko} · ${e.counterparty}` }
              : label,
          country: 'US',
          companyKey: c.key,
          lane,
          x: b.place(lane, isLast && e.type === 'current_state' ? X0 + (YEAR_END - YEAR0) * PX_YEAR + 40 : xOf(e.date)),
          y,
          year: yr,
          fate: isLast ? fate : undefined,
          cohort,
        });
        b.edge({ id: edgeId(cur.id, next.id), source: cur.id, target: next.id, type: e.type, layer: 'entity', date: e.date, year: yr, docs, verified: e.verified, ownerChange: e.owner_change, label, companyKey: c.key, eventId: e.id });
        cur = next;
      }
      lane++;
    }
    lane++; // 묶음 사이 빈 줄
  }
  return lanes;
}

export function buildGraph(repo: ArchiveRepo, opts: GraphOptions = {}): Graph {
  const b = new Builder();
  const country = opts.country ?? 'ALL';
  let lanes: Graph['lanes'] = [];
  if (country !== 'US') lanes = lanes.concat(buildKorea(repo, b, 0));
  if (country !== 'KR') lanes = lanes.concat(buildUS(repo, b, lanes.length ? lanes.length + 1 : 0, opts.cohort));
  let nodes = [...b.nodes.values()];
  let edges = b.edges;
  if (opts.year !== undefined) {
    const y = opts.year;
    edges = edges.filter((e) => e.year <= y);
    const keep = new Set<string>(edges.flatMap((e) => [e.source, e.target]));
    nodes = nodes.filter((n) => n.year <= y && (keep.has(n.id) || n.kind === 'group' || n.kind === 'company'));
    const ids = new Set(nodes.map((n) => n.id));
    edges = edges.filter((e) => ids.has(e.source) && ids.has(e.target));
  }
  return { nodes, edges, lanes };
}

/** 노드의 조상과 후손(엣지 방향을 따라). 회사 줄과 갈래가 함께 켜진다. */
export function pathFor(g: Graph, nodeId: string): { nodes: Set<string>; edges: Set<string> } {
  const out = new Map<string, GEdge[]>();
  const inc = new Map<string, GEdge[]>();
  for (const e of g.edges) {
    out.set(e.source, [...(out.get(e.source) ?? []), e]);
    inc.set(e.target, [...(inc.get(e.target) ?? []), e]);
  }
  const nodes = new Set<string>([nodeId]);
  const edges = new Set<string>();
  const walk = (start: string, map: Map<string, GEdge[]>, next: (e: GEdge) => string, stopAtGroup: boolean) => {
    const stack = [start];
    while (stack.length) {
      const id = stack.pop()!;
      for (const e of map.get(id) ?? []) {
        if (edges.has(e.id)) continue;
        const n = next(e);
        edges.add(e.id);
        nodes.add(n);
        // 묶음 노드(대우그룹 등)에서 멈춘다: 다른 회사 줄까지 켜지지 않게
        if (stopAtGroup && n.startsWith('g:')) continue;
        stack.push(n);
      }
    }
  };
  walk(nodeId, inc, (e) => e.source, true);
  walk(nodeId, out, (e) => e.target, false);
  // 회사 줄로 들어오는 인수 갈래도 함께 켠다(엣지 방향이 반대라 위 두 걸음으로는 닿지 않는다).
  for (const n of [...nodes]) {
    for (const e of inc.get(n) ?? []) {
      if (e.layer !== 'business' || !INBOUND_TYPES.has(e.type) || edges.has(e.id)) continue;
      edges.add(e.id);
      nodes.add(e.source);
    }
  }
  return { nodes, edges };
}

/** 순환 검사(테스트용): 엣지를 따라가다 같은 노드로 돌아오면 true */
export function hasCycle(g: Graph): boolean {
  const out = new Map<string, string[]>();
  for (const e of g.edges) out.set(e.source, [...(out.get(e.source) ?? []), e.target]);
  const state = new Map<string, 1 | 2>();
  const visit = (n: string): boolean => {
    if (state.get(n) === 1) return true;
    if (state.get(n) === 2) return false;
    state.set(n, 1);
    for (const m of out.get(n) ?? []) if (visit(m)) return true;
    state.set(n, 2);
    return false;
  };
  return [...new Set(g.nodes.map((n) => n.id))].some((n) => visit(n));
}
