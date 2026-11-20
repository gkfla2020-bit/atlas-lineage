'use client';

import type { Lang } from '@/lib/types';
import { affiliateById, L } from '@/lib/archive/load';
import { groupExists, stateAt } from '@/lib/mock/lineage-state';
import { yearOf } from '@/lib/lineage/dates';
import { affChip, DISPLAY_ORDER, ownerColor } from './LineageGraph';

interface Props {
  year: number;
  lang: Lang;
  selected: string | null;
  onSelect: (id: string) => void;
}

/** Narrow screens: the same per-year lineage state as the graph, as a vertical tree. */
export default function LineageList({ year, lang, selected, onSelect }: Props) {
  const ko = lang === 'ko';
  const alive = groupExists(year);
  return (
    <div className="lineage-list">
      <button className={`ll-hub ${alive ? '' : 'dead'}`} onClick={() => onSelect('hub')}>
        <b>{ko ? '대우그룹' : 'DAEWOO GROUP'}</b> 1967 – 2000
        <span>{alive ? (ko ? '재계 2위 · 계열사 41개 (1998)' : 'No. 2 group · 41 affiliates (1998)') : ko ? '2000년 4월 해체' : 'Dissolved April 2000'}</span>
      </button>
      <ol>
        {DISPLAY_ORDER.map((id) => {
          const a = affiliateById.get(id)!;
          const st = stateAt(a, year);
          const parent = a.parentId ? affiliateById.get(a.parentId)! : null;
          const { chip, chipCls } = affChip(st, lang, parent?.name ?? null);
          const own = st.owner && st.owner.key !== 'daewoo' ? st.owner : null;
          const fresh = st.last ? yearOf(st.last.date) === year : false;
          return (
            <li key={id} className={`${a.parentId ? 'child' : ''} ${st.formed ? '' : 'ghost'} ${st.ended ? 'ended' : ''}`}>
              <button className={`ll-item ${selected === id ? 'sel' : ''} ${fresh ? 'fresh' : ''}`} onClick={() => onSelect(id)}>
                <span className="ll-name">{L(st.name, lang)}</span>
                <span className={`gchip ${chipCls}`}>{chip}</span>
                {own && (
                  <span className={`ll-owner ${own.kind === 'unknown' ? 'unk' : ''}`}>
                    <i style={{ background: ownerColor(own.key) }} />→ {L(own.name, lang)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
