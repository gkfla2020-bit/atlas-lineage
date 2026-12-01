'use client';
/**
 * 2026 지식 그래프(React Flow). 배치·경로는 lib/graph/build.ts가 정하고, 여기서는 그리기만 한다.
 * - 확대·이동·미니맵·컨트롤. 노드를 누르면 그 회사의 계보 경로만 밝게, 나머지는 회색으로(글자는 흐리게 하지 않음).
 * - 실선 = [법인] 사건, 점선 = [사업] 사건, 노란 점선 = 근거 미확인.
 */
import { memo, useEffect, useMemo } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  Position,
  ReactFlow,
  ViewportPortal,
  useReactFlow,
  useStore,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import type { Lang } from '@/lib/types';
import { PX_YEAR, X0, YEAR0, YEAR_END, pathFor, type GNode, type Graph } from '@/lib/graph/build';

export interface LinData extends Record<string, unknown> {
  label: string;
  kind: GNode['kind'];
  country: GNode['country'];
  fate?: string;
  /** 이야기 화면과 같은 분류(오늘도 이어짐, 마지막 확인만, 청산, 후계 기록 없음). 없으면 미국 비교군 */
  state?: 'live' | 'last' | 'ended' | 'gap';
  dim: boolean;
  sel: boolean;
  onPath: boolean;
}

const LinNode = memo(function LinNode({ data }: NodeProps<Node<LinData>>) {
  const cls = ['ln', `ln-${data.kind}`, `ln-${data.country}`, data.fate ? `fate-${data.fate}` : '', data.state ? `st-${data.state}` : '', data.dim ? 'dim' : '', data.sel ? 'sel' : '', data.onPath ? 'on' : ''].join(' ');
  return (
    <div className={cls} title={data.label}>
      <Handle type="target" position={Position.Left} className="ln-h" isConnectable={false} />
      {(data.kind === 'company' || data.kind === 'outcome' || data.kind === 'branch') && <span className="ln-dot" aria-hidden />}
      <span className="ln-label">{data.label}</span>
      <Handle type="source" position={Position.Right} className="ln-h" isConnectable={false} />
    </div>
  );
});

const nodeTypes = { lin: LinNode };

interface Props {
  graph: Graph;
  lang: Lang;
  selected: string | null;
  onSelect: (nodeId: string | null) => void;
  year: number;
  fitKey: string;
  /** 회사 키 → 신호 상태(한국 대우 계열사) */
  stateByKey?: Record<string, 'live' | 'last' | 'ended' | 'gap'>;
  /** When set, lines of the other states are dimmed (arrival state bar). */
  stateFilter?: 'live' | 'last' | 'ended' | 'gap' | null;
  /** The picked company. The camera moves when it changes, not when the year or the picked step does. */
  focusCompany?: string | null;
}

/** Space kept clear above the content for the year ticks (they sit 44 px above the first lane). */
const TOP_PAD = 72;
const SIDE_PAD = 24;

/**
 * One camera move per change of company (or layout), never per year (2026-12-01 fix).
 * Before, a pick zoomed in to the path and a second "tidy" pass zoomed out again to fit every node,
 * and the year bar re-ran both on every step: the graph kept zooming in and out, and never stayed on
 * the picked company. Now the picked lineage fills the width (the time axis sets it) and its lanes
 * sit near the top; with nothing picked the whole graph is fitted and top-aligned.
 */
function FitOnChange({ fitKey, focusCompany, focusIds }: { fitKey: string; focusCompany: string | null; focusIds: () => string[] | null }) {
  const rf = useReactFlow();
  useEffect(() => {
    const id = window.setTimeout(() => {
      const el = document.querySelector('.dash-graph .react-flow') as HTMLElement | null;
      if (!el) return;
      const ids = focusIds();
      const all = rf.getNodes();
      const set = ids && ids.length ? new Set(ids) : null;
      const nodes = set ? all.filter((n) => set.has(n.id)) : all;
      if (!nodes.length) return;
      const b = rf.getNodesBounds(nodes);
      const W = el.clientWidth;
      const H = el.clientHeight;
      const fitW = (W - 2 * SIDE_PAD) / Math.max(1, b.width);
      const fitH = (H - TOP_PAD - SIDE_PAD) / Math.max(1, b.height);
      // a picked lineage is a few lanes: width decides; the whole graph must fit both ways
      // At 0.9 and above the step names show at full size and collide (steps are 112 px apart, names up
      // to 150 px), so a picked lineage stops at 0.85: steps as dots, names in the evidence panel.
      const zoom = set ? Math.min(0.85, Math.max(0.45, Math.min(fitW, fitH))) : Math.min(1, Math.max(0.15, Math.min(fitW, fitH)));
      const x = Math.round((W - b.width * zoom) / 2 - b.x * zoom);
      // A picked lineage sits in the middle, its neighbours (dimmed) above and below; the whole graph
      // starts just under the year ticks instead of floating in the middle with empty space above it.
      // Never past the graph's own edges: a lineage near the first lane does not leave empty space above,
      // one near the last lane does not leave empty space below.
      const g = rf.getNodesBounds(all);
      const yTop = TOP_PAD - g.y * zoom;
      const yBottom = H - SIDE_PAD - (g.y + g.height) * zoom;
      const centred = (H + TOP_PAD / 2) / 2 - (b.y + b.height / 2) * zoom;
      const y = Math.round(!set || yBottom > yTop ? yTop : Math.min(yTop, Math.max(yBottom, centred)));
      void rf.setViewport({ x, y, zoom }, { duration: 350 });
    }, 40);
    return () => window.clearTimeout(id);
    // focusIds is read at move time; only the company and the layout decide when to move
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, focusCompany, rf]);
  return null;
}

/** 멀리서 볼 때(축소) 글자를 화면 기준 약 12px로 유지하는 배율과, 작은 단계 이름을 숨길지 여부 */
export function semanticZoom(zoom: number): { far: boolean; kz: number } {
  const z = zoom > 0 ? zoom : 1;
  return { far: z < 0.9, kz: Math.max(1, Math.min(3, 12 / (11.5 * z))) };
}

export default function LineageFlow({ graph, lang, selected, onSelect, year, fitKey, stateByKey, stateFilter, focusCompany = null }: Props) {
  const ko = lang === 'ko';
  const zoom = useStore((st) => st.transform[2]);
  const sz = semanticZoom(zoom);
  const path = useMemo(() => (selected ? pathFor(graph, selected) : null), [graph, selected]);

  const nodes: Node<LinData>[] = useMemo(
    () =>
      graph.nodes.map((n) => ({
        id: n.id,
        type: 'lin',
        position: { x: n.x, y: n.y },
        draggable: false,
        connectable: false,
        // 회사·묶음·결과 이름은 중간 단계 점보다 위에 그린다(축소했을 때 이름이 가려지지 않게)
        zIndex: n.kind === 'state' || n.kind === 'branch' ? 0 : 1,
        ariaLabel: ko ? n.label.ko : n.label.en,
        data: {
          label: ko ? n.label.ko : n.label.en,
          kind: n.kind,
          country: n.country,
          fate: n.fate,
          state: n.country === 'KR' && n.companyKey ? stateByKey?.[n.companyKey] : undefined,
          dim: (!!path && !path.nodes.has(n.id)) || (!!stateFilter && n.country === 'KR' && !!n.companyKey && stateByKey?.[n.companyKey] !== stateFilter),
          sel: n.id === selected,
          onPath: !!path && path.nodes.has(n.id),
        },
      })),
    [graph, path, selected, ko, stateByKey, stateFilter],
  );

  const keyOfNode = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n.country === 'KR' ? n.companyKey : null])), [graph]);

  const edges: Edge[] = useMemo(
    () =>
      graph.edges.map((e) => {
        const on = !!path && path.edges.has(e.id);
        const ck = keyOfNode.get(e.source) ?? keyOfNode.get(e.target) ?? null;
        const filteredOut = !!stateFilter && !!ck && stateByKey?.[ck] !== stateFilter;
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          type: 'smoothstep',
          animated: on,
          className: ['le', `le-${e.layer}`, e.verified ? '' : 'le-unv', on ? 'le-on' : '', (path && !on) || filteredOut ? 'le-dim' : ''].join(' '),
          label: undefined, // 사건 설명은 그래프 아래 EventStrip이 읽기 쉽게 보여 준다
          labelClassName: 'le-label',
          labelBgClassName: 'le-label-bg',
          labelBgPadding: [4, 2] as [number, number],
          focusable: false,
        };
      }),
    [graph, path, ko, keyOfNode, stateFilter, stateByKey],
  );

  const ticks = useMemo(() => {
    const t: number[] = [];
    for (let y = YEAR0; y <= YEAR_END; y += 4) t.push(y);
    return t;
  }, []);
  const maxY = Math.max(0, ...graph.nodes.map((n) => n.y)) + 60;
  // The year ticks ride just above the picked lineage, so the time axis stays in view when the camera
  // is on a lower lane; with nothing picked they sit above the first lane.
  const tickTop = useMemo(() => {
    if (!path) return 0;
    const ys = graph.nodes.filter((n) => path.nodes.has(n.id) && !n.id.startsWith('g:')).map((n) => n.y);
    return ys.length ? Math.min(...ys) : 0;
  }, [graph, path]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.06 }}
      minZoom={0.15}
      maxZoom={2.5}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable
      onNodeClick={(_, n) => onSelect(n.id)}
      onPaneClick={() => onSelect(null)}
      proOptions={{ hideAttribution: true }}
      colorMode="dark"
      className={sz.far ? 'lf far' : 'lf'}
      style={{ ['--kz' as string]: sz.far ? sz.kz.toFixed(2) : '1' }}
    >
      <FitOnChange fitKey={fitKey} focusCompany={focusCompany} focusIds={() => (path ? [...path.nodes].filter((id) => !id.startsWith('g:')) : null)} />
      <ViewportPortal>
        {ticks.map((y) => (
          <div key={y} className={`yr-tick ${y <= year ? 'past' : ''}`} style={{ transform: `translate(${X0 + (y - YEAR0) * PX_YEAR}px, ${tickTop - 44}px)` }}>
            {y}
          </div>
        ))}
        <div className="yr-now" style={{ transform: `translate(${X0 + (year - YEAR0 + 0.999) * PX_YEAR}px, ${tickTop - 50}px)`, height: maxY - tickTop + 60 }} aria-hidden />
      </ViewportPortal>
      <Background variant={BackgroundVariant.Dots} gap={26} size={1} color="#1c2a44" />
      {/* top right: bottom left covered the company names once the graph fills the pane */}
      <Controls showInteractive={false} position="top-right" />
    </ReactFlow>
  );
}
