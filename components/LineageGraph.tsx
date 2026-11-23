'use client';

import { memo, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import type { Lang, Localized } from '@/lib/types';
import { daewoo, L } from '@/lib/archive/load';
import { stateAt, groupExists, TRANSITION_LABEL, type AffiliateState, type OwnerKind } from '@/lib/mock/lineage-state';
import { yearOf } from '@/lib/lineage/dates';

const ROW = 50;
const X = { hub: 0, root: 250, child: 560, owner: 900 };
const ROWS: Record<string, number> = {
  'daewoo-international': 0,
  'daewoo-corp': 0.5,
  'daewoo-enc': 1,
  'daewoo-heavy-aerospace': 2,
  'daewoo-heavy': 3,
  'daewoo-shipbuilding': 3,
  'daewoo-machinery': 4,
  'daewoo-motor': 5,
  'ssangyong-motor': 6,
  'daewoo-electronics': 7,
  'daewoo-securities': 8,
  'diners-club-korea': 9,
  'orion-electric': 10,
  'daewoo-telecom': 11,
  'daewoo-motor-sales': 12,
  'daewoo-capital': 13,
  'kyungnam-enterprises': 14,
  'daewoo-electronic-components': 15,
};

const PALETTE = ['#e8590c', '#1c7ed6', '#2f9e44', '#7048e8', '#c2255c', '#0c8599', '#e67700', '#5c940d', '#862e9c', '#364fc7', '#d6336c', '#087f5b'];
const FIXED: Record<string, string> = {
  daewoo: '#d97706',
  'Creditor banks (bank management)': '#64748b',
  'Korea Development Bank (KDB)': '#0b7285',
  'Korea Development Bank (KDB PEF)': '#0b7285',
  unknown: '#9aa4b2',
};
const ownerKeys: string[] = [];
for (const a of daewoo.affiliates)
  for (const t of a.transitions) {
    const k = t.to ? (t.to.atlasGroupId ?? t.to.name.en) : null;
    if (k && !FIXED[k] && k !== 'Daewoo Group' && !ownerKeys.includes(k)) ownerKeys.push(k);
  }
export function ownerColor(key: string) {
  return FIXED[key] ?? PALETTE[ownerKeys.indexOf(key) % PALETTE.length] ?? '#475569';
}

type AffData = { kind: 'aff'; lang: Lang; year: number; st: AffiliateState; base: Localized; parentName: Localized | null; selected: boolean; fresh: boolean };
type OwnData = { kind: 'own'; lang: Lang; name: Localized; color: string; count: number; ownerKind: OwnerKind; atlas: boolean; selected: boolean };
type HubData = { kind: 'hub'; lang: Lang; year: number };

/** Status badge for a company at a given year (shared by the graph and the narrow-screen list). */
export function affChip(st: AffiliateState, lang: Lang, parentName: Localized | null): { chip: string; chipCls: string } {
  const ko = lang === 'ko';
  let chip = '';
  let chipCls = 'chip-neutral';
  if (!st.formed) {
    chip = ko ? `${L(parentName, lang)} 소속` : `Part of ${L(parentName, lang)}`;
    chipCls = 'chip-ghost';
  } else if (st.staleSince) {
    chip = ko ? `${st.staleSince} 마지막 확인` : `Last verified ${st.staleSince}`;
    chipCls = 'chip-stale';
  } else if (st.last) {
    chip = `${L(TRANSITION_LABEL[st.last.type], lang)} · ${st.last.dateQualifier === 'by' ? '≤' : ''}${st.last.date}`;
    chipCls = `chip-${st.last.type}`;
  } else {
    chip = ko ? '대우그룹 계열' : 'Daewoo affiliate';
    chipCls = 'chip-member';
  }
  return { chip, chipCls };
}

/** Display order of the 18 records (roots, each followed by its spin-offs). */
const byRow = (a: { id: string }, b: { id: string }) => (ROWS[a.id] ?? 99) - (ROWS[b.id] ?? 99);
export const DISPLAY_ORDER: string[] = daewoo.affiliates
  .filter((a) => !a.parentId)
  .sort(byRow)
  .flatMap((r) => [r.id, ...daewoo.affiliates.filter((c) => c.parentId === r.id).sort(byRow).map((c) => c.id)]);

const AffNode = memo(function AffNode({ data }: NodeProps<Node<AffData>>) {
  const { st, lang, base, parentName, selected, fresh } = data;
  const ko = lang === 'ko';
  const renamed = L(st.name, lang) !== L(base, lang);
  const { chip, chipCls } = affChip(st, lang, parentName);
  return (
    <div className={`gnode aff ${st.formed ? '' : 'ghost'} ${st.ended ? 'ended' : ''} ${selected ? 'sel' : ''} ${fresh ? 'fresh' : ''}`}>
      <Handle type="target" position={Position.Left} />
      <div className="aff-name">{L(st.name, lang)}</div>
      <div className="aff-sub">
        <span className={`gchip ${chipCls}`}>{chip}</span>
        {renamed && st.formed && <span className="aff-was">{ko ? `옛 ${L(base, lang)}` : `was ${L(base, lang)}`}</span>}
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
});

const OwnNode = memo(function OwnNode({ data }: NodeProps<Node<OwnData>>) {
  const ko = data.lang === 'ko';
  return (
    <div className={`gnode own own-${data.ownerKind} ${data.selected ? 'sel' : ''}`} style={{ ['--oc' as string]: data.color }}>
      <Handle type="target" position={Position.Left} />
      <div className="own-name">{L(data.name, data.lang)}</div>
      <div className="own-sub">
        {data.count} {ko ? '곳' : data.count === 1 ? 'company' : 'companies'}
        {data.atlas && <span className="atlas-tag">ATLAS</span>}
      </div>
    </div>
  );
});

const HubNode = memo(function HubNode({ data }: NodeProps<Node<HubData>>) {
  const ko = data.lang === 'ko';
  const alive = groupExists(data.year);
  return (
    <div className={`gnode hub ${alive ? '' : 'dead'}`}>
      <div className="hub-k">{ko ? '대우그룹' : 'DAEWOO GROUP'}</div>
      <div className="hub-y">1967 – 2000</div>
      <div className="hub-s">
        {alive ? (ko ? '재계 2위 · 계열사 41개 (1998)' : 'No. 2 group · 41 affiliates (1998)') : ko ? '2000년 4월 해체' : 'Dissolved April 2000'}
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
});

const LabelNode = memo(function LabelNode({ data }: NodeProps<Node<{ text: string }>>) {
  return <div className="col-label">{data.text}</div>;
});

const nodeTypes = { aff: AffNode, own: OwnNode, hub: HubNode, label: LabelNode };

interface Props {
  year: number;
  lang: Lang;
  selected: string | null;
  onSelect: (id: string) => void;
  onEdgeFilm: (eventId: string) => void;
}

export default function LineageGraph({ year, lang, selected, onSelect, onEdgeFilm }: Props) {
  const { nodes, edges } = useMemo(() => {
    const nodes: Node[] = [];
    const edges: Edge[] = [];
    const states = new Map(daewoo.affiliates.map((a) => [a.id, stateAt(a, year)]));
    const byId = new Map(daewoo.affiliates.map((a) => [a.id, a]));
    const alive = groupExists(year);

    const ko = lang === 'ko';
    const labels: [string, number, string][] = [
      ['l-hub', X.hub, ko ? '그룹' : 'GROUP'],
      ['l-root', X.root, ko ? '1998년 계열사' : '1998 AFFILIATES'],
      ['l-child', X.child, ko ? '분할·분리 법인' : 'SPIN-OFFS'],
      ['l-own', X.owner, ko ? `${year}년 소유·관리 주체` : `${year} OWNER / CONTROLLER`],
    ];
    for (const [id, x, text] of labels)
      nodes.push({ id, type: 'label', position: { x, y: -58 }, draggable: false, selectable: false, data: { text } });
    nodes.push({ id: 'hub', type: 'hub', position: { x: X.hub, y: ROW * 7 }, data: { kind: 'hub', lang, year }, draggable: false });

    const owners = new Map<string, { name: Localized; kind: OwnerKind; ys: number[]; atlas: boolean }>();
    for (const a of daewoo.affiliates) {
      const st = states.get(a.id)!;
      const y = (ROWS[a.id] ?? 0) * ROW;
      const x = a.parentId ? X.child : X.root;
      const fresh = st.last ? yearOf(st.last.date) === year : false;
      nodes.push({
        id: a.id,
        type: 'aff',
        position: { x, y },
        draggable: false,
        data: {
          kind: 'aff',
          lang,
          year,
          st,
          base: a.name,
          parentName: a.parentId ? byId.get(a.parentId)!.name : null,
          selected: selected === a.id,
          fresh,
        },
      });
      if (!a.parentId && alive) {
        const member = st.owner?.key === 'daewoo';
        edges.push({
          id: `m-${a.id}`,
          source: 'hub',
          target: a.id,
          type: 'smoothstep',
          style: { stroke: '#d97706', strokeWidth: member ? 1.8 : 1, strokeDasharray: member ? undefined : '3 4', opacity: member ? 0.9 : 0.45 },
        });
      }
      if (a.parentId) {
        edges.push({
          id: `s-${a.id}`,
          source: a.parentId,
          target: a.id,
          type: 'smoothstep',
          style: { stroke: '#94a3b8', strokeWidth: st.formed ? 1.4 : 1, strokeDasharray: st.formed ? '6 3' : '2 4', opacity: st.formed ? 0.9 : 0.35 },
        });
      }
      if (st.owner && st.owner.key !== 'daewoo') {
        const o = owners.get(st.owner.key) ?? { name: st.owner.name, kind: st.owner.kind, ys: [], atlas: !!st.owner.atlasGroupId };
        o.ys.push(y);
        owners.set(st.owner.key, o);
        const color = ownerColor(st.owner.key);
        const dashed = st.owner.kind === 'unknown' || !!st.staleSince;
        const isNew = st.owner.since ? yearOf(st.owner.since) === year : false;
        edges.push({
          id: `o-${a.id}`,
          source: a.id,
          target: `own:${st.owner.key}`,
          type: 'default',
          className: isNew ? 'edge-new' : undefined,
          data: { eventId: st.owner.eventId },
          style: { stroke: color, strokeWidth: isNew ? 3 : 2, strokeDasharray: dashed ? '5 5' : undefined, opacity: st.owner.kind === 'unknown' ? 0.6 : 0.95 },
        });
      }
    }

    // Owner nodes: placed at the mean row of their companies, then spread apart.
    const list = [...owners.entries()].map(([key, o]) => ({ key, ...o, y: o.ys.reduce((s, v) => s + v, 0) / o.ys.length }));
    list.sort((p, q) => p.y - q.y);
    const GAP = 60;
    for (let i = 1; i < list.length; i++) if (list[i]!.y - list[i - 1]!.y < GAP) list[i]!.y = list[i - 1]!.y + GAP;
    const overflow = list.length ? list[list.length - 1]!.y - ROW * 15 : 0;
    if (overflow > 0) {
      const shift = Math.min(overflow, Math.max(0, list[0]!.y + ROW * 0.5));
      for (const o of list) o.y -= shift;
    }
    for (const o of list) {
      nodes.push({
        id: `own:${o.key}`,
        type: 'own',
        position: { x: X.owner, y: o.y },
        draggable: false,
        data: { kind: 'own', lang, name: o.name, color: ownerColor(o.key), count: o.ys.length, ownerKind: o.kind, atlas: o.atlas, selected: selected === `own:${o.key}` },
      });
    }
    return { nodes, edges };
  }, [year, lang, selected]);

  return (
    <div className="graph">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.03 }}
        minZoom={0.3}
        maxZoom={1.8}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        proOptions={{ hideAttribution: true }}
        onNodeClick={(_, n) => onSelect(n.id)}
        onEdgeClick={(_, e) => {
          const id = (e.data as { eventId?: string } | undefined)?.eventId;
          if (id) onEdgeFilm(id);
        }}
      >
        <Background gap={28} size={1} color="#d9dee7" />
        <Controls showInteractive={false} position="bottom-left" />
      </ReactFlow>
    </div>
  );
}
