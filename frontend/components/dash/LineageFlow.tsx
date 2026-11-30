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
}

/** 고른 회사가 있으면 그 계보 경로에 맞춰 읽을 수 있는 크기로 확대하고, 없으면 전체를 보인다. */
function FitOnChange({ fitKey, focus }: { fitKey: string; focus: string[] | null }) {
  const rf = useReactFlow();
  const focusKey = focus ? focus.join('|') : '';
  useEffect(() => {
    const id = window.setTimeout(() => {
      // 맞춘 뒤, 내용이 위에서 떠 있으면(선택 계열사가 위쪽 줄일 때) 맨 위 줄이 위쪽에 붙게 시점을 올린다.
      const tidy = () => {
        const el = document.querySelector('.dash-graph .react-flow') as HTMLElement | null;
        if (!el) return;
        let vp = rf.getViewport();
        const b = rf.getNodesBounds(rf.getNodes());
        const W = el.clientWidth, H = el.clientHeight;
        // 가로: 왼쪽 회사 이름 열과 오른쪽 2026 이름이 잘리지 않게 한다. 내용이 화면보다 넓으면 알맞게 축소한다.
        let zoom = vp.zoom;
        if (b.width * zoom > W - 48) zoom = Math.max(0.3, (W - 48) / b.width);
        const zoomH = (H - 100) / b.height; // 세로로도 넘치지 않게
        if (zoom > zoomH) zoom = Math.max(0.16, zoomH);
        let x = vp.x;
        const left = b.x * zoom + (zoom === vp.zoom ? vp.x : 0);
        if (zoom !== vp.zoom) x = 24 - b.x * zoom;
        else if (left < 24 || left + b.width * zoom > W - 24) x = Math.min(24 - b.x * zoom, Math.max(vp.x, W - 24 - (b.x + b.width) * zoom));
        // 세로: 내용이 위에서 떠 있으면(선택 계열사가 위쪽 줄일 때) 맨 위 줄이 위쪽에 붙게 한다.
        let y = vp.y;
        if (zoom !== vp.zoom) y = vp.y + (b.y * vp.zoom + vp.y) * 0; // 아래에서 다시 계산
        const topAt = (yy: number) => b.y * zoom + yy;
        if (zoom !== vp.zoom) y = b.height * zoom + 140 < H ? Math.round((H - b.height * zoom) / 2 + 20 - b.y * zoom) : 90 - b.y * zoom;
        else if (b.height * zoom + 140 < H) y = Math.round((H - b.height * zoom) / 2 + 20 - b.y * zoom); // 세로 가운데
        if (x !== vp.x || y !== vp.y || zoom !== vp.zoom) rf.setViewport({ x, y, zoom }, { duration: 250 });
      };
      // 축소하면 이름 상자가 커지므로(의미 확대) 한 번 더 맞춘다.
      const after = () => {
        window.setTimeout(tidy, 60);
        window.setTimeout(tidy, 520);
      };
      if (focus && focus.length) void rf.fitView({ nodes: focus.map((id) => ({ id })), padding: 0.12, duration: 450, minZoom: 0.45, maxZoom: 1.15 }).then(after);
      else void rf.fitView({ padding: 0.06, duration: 350 }).then(after);
    }, 40);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, focusKey, rf]);
  return null;
}

/** 멀리서 볼 때(축소) 글자를 화면 기준 약 12px로 유지하는 배율과, 작은 단계 이름을 숨길지 여부 */
export function semanticZoom(zoom: number): { far: boolean; kz: number } {
  const z = zoom > 0 ? zoom : 1;
  return { far: z < 0.9, kz: Math.max(1, Math.min(3, 12 / (11.5 * z))) };
}

export default function LineageFlow({ graph, lang, selected, onSelect, year, fitKey, stateByKey, stateFilter }: Props) {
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
      <FitOnChange fitKey={fitKey} focus={path ? [...path.nodes].filter((id) => !id.startsWith('g:')) : null} />
      <ViewportPortal>
        {ticks.map((y) => (
          <div key={y} className={`yr-tick ${y <= year ? 'past' : ''}`} style={{ transform: `translate(${X0 + (y - YEAR0) * PX_YEAR}px, -44px)` }}>
            {y}
          </div>
        ))}
        <div className="yr-now" style={{ transform: `translate(${X0 + (year - YEAR0 + 0.999) * PX_YEAR}px, -50px)`, height: maxY + 60 }} aria-hidden />
      </ViewportPortal>
      <Background variant={BackgroundVariant.Dots} gap={26} size={1} color="#1c2a44" />
      <Controls showInteractive={false} position="bottom-left" />
    </ReactFlow>
  );
}
