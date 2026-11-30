'use client';

/**
 * 1998 타임머신 TUI — React/CSS 판.
 *
 * 예전 화면은 80×25 문자 격자(`lib/timemachine/screen.ts`)를 캔버스에 그렸다. 글자 격자는
 * 한 칸이 8~9px이라 이름이 잘리고(`396 o...`), 연도별 구조를 그릴 자리가 없었다. 이 판은
 * 같은 상태(`TmState`)와 같은 자료(`lib/timemachine/model.ts`)를 읽어, 연도마다 다른
 * 구조를 실제 DOM/CSS로 그린다.
 *
 * - 상태는 하나다. 클릭도 키도 `TUI ...` 한 줄로만 상태를 바꾼다(`onCommand`). 그래서
 *   클릭·키보드·상태 막대가 늘 같은 곳을 가리킨다.
 * - 사실은 model.ts·daewoo.json에서 확인된 것만 쓴다. 지분 배지는 데이터에 있는 수치만
 *   적고, 수치가 없으면 소유 그룹 이름만 적는다(지어내지 않는다).
 * - 글자 격자 판은 그대로 살아 있다(SSH·telnet·테스트가 그 화면을 쓴다).
 */
import { useEffect, useState } from 'react';
import type { Lang } from '@/lib/types';
import type { ArchiveRepo } from '@/lib/archive/repo';
import { PublicRepo } from '@/lib/archive/repo';
import { stripAnsi } from '@/lib/terminal/ansi';
import {
  englishNameAt,
  eventsOf,
  frameFor,
  nameAt,
  sourcesOf,
  textOf,
  TM_YEARS,
  type TmBranch,
  type TmFrame,
  type TmYear,
} from '@/lib/timemachine/model';
import { FLOW_END, type TmState } from '@/lib/timemachine/screen';
import { buildPrintReport } from '@/lib/timemachine/tui';

export interface TimemachineViewProps {
  state: TmState;
  lang: Lang;
  /** 공개·비공개 아카이브 조회 계층. 아직 없으면 공개 데이터만 쓴다. */
  repo?: ArchiveRepo;
  /** 연도 연동 시계(YYYY-MM-DD HH:MM:SS). */
  clock: string;
  /** 오늘(KST, YYYY-MM-DD). */
  today: string;
  /** TUI 한 줄 명령. 키·클릭·단축키 버튼이 모두 이 길로 온다. */
  onCommand: (cmd: string) => void;
  /** 입력 줄에 남은 글자를 비운다(모달을 닫을 때). */
  onClearInput: () => void;
}

type L = { ko: string; en: string };

const t = (lang: Lang, ko: string, en: string) => (lang === 'ko' ? ko : en);
const tl = (lang: Lang, x: L) => (lang === 'ko' ? x.ko : x.en);

/** 화면에 쓰는 이름: 영문 화면은 데이터의 영문 표기, 없으면 한국어 표기. */
function labelOf(b: TmBranch, year: TmYear, lang: Lang): string {
  if (lang === 'en') return englishNameAt(b, year) ?? nameAt(b, year);
  return nameAt(b, year);
}

const pct = (flow: number) => (flow >= FLOW_END ? 100 : Math.max(0, Math.round((flow / FLOW_END) * 100)));

// ---------------------------------------------------------------- 연도별 구조

const ICON = {
  trade: ['    |\\    ', '  __|_\\__ ', ' /________\\', ' ~~~~~~~~~~'],
  heavy: ['   ______  ', '   |    |  ', '   |____|__', '      |   |', '      |___|'],
  motor: ['   ____    ', '  /    \\   ', ' o|____|o  '],
  finance: ['      __   ', '   __|  |  ', '  |  |  |  ', '  |__|__|__'],
};

interface Pillar {
  no: string;
  title: L;
  sub: L;
  icon: string[];
  keys: string[];
}

const PILLARS_1998: Pillar[] = [
  {
    no: '1',
    title: { ko: '무역', en: 'TRADING' },
    sub: { ko: '세계 각지의 무역·자원 네트워크', en: 'Global trade & resources networks' },
    icon: ICON.trade,
    keys: ['daewoo-corp', 'corp-intl'],
  },
  {
    no: '2',
    title: { ko: '중공업·건설', en: 'HEAVY INDUSTRY & CONSTRUCTION' },
    sub: { ko: '조선·플랜트·엔지니어링·건설', en: 'Shipbuilding, plant, engineering, construction' },
    icon: ICON.heavy,
    keys: ['daewoo-heavy', 'heavy-ship', 'heavy-mach', 'heavy-air', 'corp-enc'],
  },
  {
    no: '3',
    title: { ko: '자동차', en: 'MOTOR' },
    sub: { ko: '완성차와 부품', en: 'Automobile manufacturing & parts' },
    icon: ICON.motor,
    keys: ['daewoo-motor', 'ssangyong-motor'],
  },
  {
    no: '4',
    title: { ko: '금융', en: 'FINANCE' },
    sub: { ko: '은행·증권·보험·리스·카드', en: 'Banking, securities, insurance, leasing, card' },
    icon: ICON.finance,
    keys: ['daewoo-securities', 'diners-club-korea'],
  },
];

const WORKOUT_1999 = [
  'daewoo-corp',
  'daewoo-heavy',
  'daewoo-motor',
  'daewoo-electronics',
  'ssangyong-motor',
  'daewoo-telecom',
  'daewoo-motor-sales',
  'daewoo-capital',
  'diners-club-korea',
  'kyungnam-enterprises',
  'daewoo-electronic-components',
  'orion-electric',
];

const HEAVY_2000 = ['heavy-split-ship', 'heavy-split-mach'];
const CORP_2000 = ['corp-split-intl', 'corp-split-enc', 'corp-split-rump'];
const LIQUIDATED_2005 = ['heavy-rump', 'corp-rump'];
const SUCCESSION_2005 = ['daewoo-machinery', 'daewoo-securities', 'diners-club-korea', 'orion-electric'];
const EVENTS_2005 = ['evt-2005-supreme', 'kim-return-2005'];
const FLOW_2023 = [
  'daewoo-shipbuilding',
  'daewoo-international',
  'daewoo-enc',
  'ssangyong-motor',
  'daewoo-securities',
  'daewoo-machinery',
  'daewoo-motor',
  'daewoo-electronics',
  'diners-club-korea',
];

/** 2026 물줄기가 닿는 다섯 회사. 배지는 데이터에 있는 지분만 적는다. */
const PULSE_2026: { key: string; stake: L }[] = [
  { key: 'daewoo-shipbuilding', stake: { ko: '한화그룹', en: 'HANWHA GROUP' } },
  { key: 'kai-2026', stake: { ko: '한화 15.89% · 수은 26.41%', en: 'HANWHA 15.89% · KEXIM 26.41%' } },
  { key: 'diners-club-korea', stake: { ko: '78.04% · 현대차그룹', en: '78.04% · HYUNDAI MOTOR GROUP' } },
  { key: 'daewoo-international', stake: { ko: '포스코그룹', en: 'POSCO GROUP' } },
  { key: 'daewoo-enc', stake: { ko: '중흥그룹', en: 'JUNGHEUNG GROUP' } },
];
const OTHER_2026 = ['forfeiture-2026', 'daewoo-machinery', 'daewoo-electronics', 'daewoo-securities', 'daewoo-motor', 'ssangyong-motor'];

/** 그 해 화면이 실제로 그리는 줄(왼쪽 구조가 빠짐없이 담는지 확인하는 잠금장치). */
function sceneKeys(year: TmYear): string[] {
  switch (year) {
    case 1998:
      return [...PILLARS_1998.flatMap((p) => p.keys), 'gap-1998-plan'];
    case 1999:
      return [...WORKOUT_1999, 'kai-1999', 'daewoo-securities', 'gap-1999-resignation'];
    case 2000:
      return ['group-2000', ...HEAVY_2000, 'gap-corp-split', ...CORP_2000, 'daewoo-motor', 'ssangyong-motor'];
    case 2005:
      return [...LIQUIDATED_2005, 'gap-2005-ruling', ...SUCCESSION_2005, ...EVENTS_2005];
    case 2023:
      return [...FLOW_2023, 'gap-2023-infracore'];
    default:
      return [...PULSE_2026.map((e) => e.key), ...OTHER_2026];
  }
}

// ---------------------------------------------------------------- 작은 조각

function BranchRow(props: {
  b: TmBranch;
  i: number;
  sel: boolean;
  year: TmYear;
  lang: Lang;
  flow: number;
  no?: string;
  badge?: string;
  onCommand: (cmd: string) => void;
}) {
  const { b, i, sel, year, lang, flow, no, badge, onCommand } = props;
  const gap = b.kind === 'gap';
  return (
    <button
      type="button"
      className={`tmw-row${sel ? ' sel' : ''}${gap ? ' gap' : ''}`}
      aria-pressed={sel}
      title={textOf(b.status, lang)}
      onClick={() => onCommand(gap ? `TUI GAP ${b.key}` : `TUI SEL ${i}`)}
    >
      <span className="tmw-row-no" aria-hidden="true">
        {no ?? String(i + 1).padStart(2, '0')}
      </span>
      <span className="tmw-row-name">{labelOf(b, year, lang)}</span>
      {badge ? <span className="tmw-tag w">{badge}</span> : null}
      {gap ? <span className="tmw-tag gap">[GAP]</span> : null}
      {b.kind === 'event' && !gap ? <span className="tmw-tag ev">EV</span> : null}
      <span className={`tmw-water${gap ? ' gap' : ''}`} aria-hidden="true">
        <span className="tmw-water-fill" style={{ width: gap ? '100%' : `${pct(flow)}%` }} />
      </span>
    </button>
  );
}

function SourceChip(props: { id: string; repo: ArchiveRepo; onCommand: (cmd: string) => void }) {
  const { id, repo, onCommand } = props;
  if (!repo.source(id)) return <span className="tmw-src static">{id}</span>;
  return (
    <button
      type="button"
      className="tmw-src"
      title={id}
      onClick={() => onCommand(`TUI CMD SOURCE ${id}`)}
    >
      {id}
    </button>
  );
}

function FactLine(props: { text: string; sources: string[]; repo: ArchiveRepo; onCommand: (cmd: string) => void }) {
  const { text, sources, repo, onCommand } = props;
  return (
    <li className="tmw-fact">
      <span className="tmw-fact-text">{text}</span>
      <span className="tmw-fact-src">
        {sources.map((id) => (
          <SourceChip key={id} id={id} repo={repo} onCommand={onCommand} />
        ))}
      </span>
    </li>
  );
}

// ---------------------------------------------------------------- 위: 연도 바

function YearBar(props: { state: TmState; lang: Lang; onCommand: (cmd: string) => void }) {
  const { state, lang, onCommand } = props;
  const frame = frameFor(state.year);
  return (
    <div className="tmw-top">
      <div className="tmw-years">
        <button
          type="button"
          className="tmw-arrow"
          aria-label={t(lang, '이전 시점', 'previous snapshot')}
          onClick={() => onCommand('TUI KEY LEFT')}
        >
          ←
        </button>
        {TM_YEARS.map((y, i) => (
          <span className="tmw-year-cell" key={y}>
            {i > 0 ? (
              <span className="tmw-dash" aria-hidden="true">
                ---
              </span>
            ) : null}
            <button
              type="button"
              className={`tmw-year${y === state.year ? ' on' : ''}`}
              aria-pressed={y === state.year}
              onClick={() => onCommand(`TUI ${y}`)}
            >
              {y === state.year ? <span className="tmw-br" aria-hidden="true">{'['}</span> : null}
              {y === state.year ? <span className="tmw-caret" aria-hidden="true">{'>'}</span> : null}
              {y}
              {y === state.year ? <span className="tmw-caret" aria-hidden="true">{'<'}</span> : null}
              {y === state.year ? <span className="tmw-br" aria-hidden="true">{']'}</span> : null}
            </button>
          </span>
        ))}
        <button
          type="button"
          className="tmw-arrow"
          aria-label={t(lang, '다음 시점', 'next snapshot')}
          onClick={() => onCommand('TUI KEY RIGHT')}
        >
          →
        </button>
      </div>
      <div className="tmw-badge">{textOf(frame.counter, lang)}</div>
    </div>
  );
}

function ClockRow(props: { state: TmState; lang: Lang; clock: string; onCommand: (cmd: string) => void }) {
  const { state, lang, clock, onCommand } = props;
  const frame = frameFor(state.year);
  return (
    <div className="tmw-clockrow">
      <span className="tmw-clock">{clock} KST</span>
      <span className="tmw-rule" aria-hidden="true">
        ·
      </span>
      <span className="tmw-note">{textOf(frame.note, lang)}</span>
      <button
        type="button"
        className={`tmw-snd${state.sound ? ' on' : ''}`}
        aria-pressed={state.sound}
        title={t(lang, '레트로 사운드 (S)', 'retro sound (S)')}
        onClick={() => onCommand('TUI KEY S')}
      >
        {state.sound ? 'SND ON' : 'SND OFF'}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------- 왼쪽: 연도별 구조

interface SceneArgs {
  frame: TmFrame;
  state: TmState;
  lang: Lang;
  row: (key: string, extra?: { no?: string; badge?: string }) => React.ReactElement | null;
  onCommand: (cmd: string) => void;
}

function Scene1998(a: SceneArgs) {
  const { lang, row } = a;
  return (
    <div className="tmw-scene">
      <div className="tmw-scene-head">
        <b>{t(lang, '[대우그룹: 계열사 37곳]', '[DAEWOO GROUP: 37 AFFILIATES]')}</b>
        <span className="tmw-scene-sub">
          {t(lang, '회장 김우중 · 네 개의 기둥 위에 세운 복합기업', 'Chairman Kim Woo-choong · a conglomerate on four pillars')}
        </span>
      </div>
      <div className="tmw-pillars">
        {PILLARS_1998.map((p) => (
          <div className="tmw-pillar" key={p.no}>
            <div className="tmw-pillar-head">
              <pre className="tmw-icon" aria-hidden="true">{p.icon.join('\n')}</pre>
              <div className="tmw-pillar-title">
                <b>
                  {p.no}. {tl(lang, p.title)}
                </b>
                <small>{tl(lang, p.sub)}</small>
              </div>
            </div>
            <div className="tmw-pillar-rows">{p.keys.map((k) => row(k))}</div>
          </div>
        ))}
      </div>
      <div className="tmw-gaprow">
        <span className="tmw-gaprow-label">{t(lang, '확인했으나 사건으로 넣지 않은 분기점', 'verified but not entered as an event')}</span>
        {row('gap-1998-plan')}
      </div>
    </div>
  );
}

function Scene1999(a: SceneArgs) {
  const { lang, row, onCommand, frame, state } = a;
  const kaiIndex = frame.branches.findIndex((b) => b.key === 'kai-1999');
  const kai = kaiIndex >= 0 ? frame.branches[kaiIndex] : undefined;
  return (
    <div className="tmw-scene">
      <div className="tmw-scene-head">
        <b>{t(lang, '대우그룹의 첫 균열 (1999)', 'FIRST CRACKS IN DAEWOO GROUP (1999)')}</b>
        <span className="tmw-scene-sub">1999-08-26 · {t(lang, '워크아웃 12개사', '12 WORKOUT AFFILIATES')}</span>
      </div>
      <div className="tmw-list2">{WORKOUT_1999.map((k, i) => row(k, { no: String(i + 1).padStart(2, '0'), badge: '[W]' }))}</div>
      <div className="tmw-deal">
        <div className="tmw-deal-head">1999-10-01 · {t(lang, '항공 3사 빅딜', '3-WAY AEROSPACE BIG DEAL')}</div>
        <div className="tmw-deal-flow">
          <span className="tmw-node">
            <b>{t(lang, '대우그룹', 'DAEWOO GROUP')}</b>
            <small>{t(lang, '매각자', 'seller')}</small>
          </span>
          <span className="tmw-flow" aria-hidden="true" />
          {kai ? (
            <button
              type="button"
              className={`tmw-node target${kaiIndex === state.cursor ? ' sel' : ''}`}
              onClick={() => onCommand(`TUI SEL ${kaiIndex}`)}
            >
              <b>{labelOf(kai, 1999, lang)}</b>
              <small>{t(lang, '삼성·대우·현대 항공부문 통합', 'Samsung + Daewoo + Hyundai aviation')}</small>
            </button>
          ) : null}
        </div>
        <div className="tmw-deal-banks">
          <span className="tmw-node sm">
            <b>KEXIM</b>
            <small>{t(lang, '수출입은행', 'Export-Import Bank of Korea')}</small>
          </span>
          <span className="tmw-node sm">
            <b>KDB</b>
            <small>{t(lang, '산업은행', 'Korea Development Bank')}</small>
          </span>
        </div>
      </div>
      <div className="tmw-gaprow">
        <span className="tmw-gaprow-label">{t(lang, '워크아웃 명단에서 빠진 곳 · 확인하지 못한 분기점', 'outside the list of 12 · unverified turning point')}</span>
        {row('daewoo-securities')}
        {row('gap-1999-resignation')}
      </div>
    </div>
  );
}

function Scene2000(a: SceneArgs) {
  const { lang, row } = a;
  return (
    <div className="tmw-scene">
      <div className="tmw-scene-head">
        <b>{t(lang, '대우그룹 물줄기 — 2000년 분할', 'DAEWOO GROUP WATERFALL (SPLIT IN 2000)')}</b>
        <span className="tmw-scene-sub">2000-04 {t(lang, '그룹 해체', 'breakup')} · 06-27 {t(lang, '대우중공업 분할', 'heavy split')} · 12-27 {t(lang, '㈜대우 분할', 'corp split')}</span>
      </div>
      <div className="tmw-waterfall">
        <div className="tmw-wf-top">{row('group-2000')}</div>
        <div className="tmw-wf-trunk" aria-hidden="true">
          <span>3-WAY SPLIT</span>
          <span>2000-06-27</span>
        </div>
        <div className="tmw-wf-cols">
          <div className="tmw-wf-col">
            <div className="tmw-col-head">{t(lang, '대우중공업', 'DAEWOO HEAVY IND.')}</div>
            {HEAVY_2000.map((k) => row(k))}
          </div>
          <div className="tmw-wf-col gap">
            <div className="tmw-col-head">{t(lang, '[GAP] ㈜대우 분할 자체 기사', '[ GAP ] corp split article')}</div>
            {row('gap-corp-split')}
          </div>
          <div className="tmw-wf-col">
            <div className="tmw-col-head">{t(lang, '㈜대우', 'DAEWOO CORP.')}</div>
            {CORP_2000.map((k) => row(k))}
          </div>
        </div>
        <div className="tmw-wf-tail">
          <span className="tmw-gaprow-label">{t(lang, '그룹 밖으로 나간 줄', 'lines that left the group')}</span>
          {row('daewoo-motor')}
          {row('ssangyong-motor')}
        </div>
      </div>
    </div>
  );
}

function Scene2005(a: SceneArgs) {
  const { lang, row } = a;
  return (
    <div className="tmw-scene">
      <div className="tmw-scene-head">
        <b>{t(lang, '대우그룹 → 부서진 나무 (위기 이후)', 'DAEWOO GROUP -> SHATTERED TREE (POST-CRISIS)')}</b>
        <span className="tmw-scene-sub">2005-04 {t(lang, '대법원 추징금', 'Supreme Court penalty')} · 06-13 {t(lang, '잔존사 청산', 'rump companies in liquidation')}</span>
      </div>
      <div className="tmw-tree">
        <div className="tmw-tree-col">
          <div className="tmw-col-head dead">{t(lang, '청산 [X LIQUIDATED]', '[X LIQUIDATED]')}</div>
          {LIQUIDATED_2005.map((k) => row(k))}
          <div className="tmw-tree-gap">{row('gap-2005-ruling')}</div>
        </div>
        <div className="tmw-tree-arrow" aria-hidden="true" />
        <div className="tmw-tree-col">
          <div className="tmw-col-head live">{t(lang, '승계 [SUCCESSION]', '[ SUCCESSION ]')}</div>
          {SUCCESSION_2005.map((k) => row(k))}
        </div>
      </div>
      <div className="tmw-events">
        <span className="tmw-gaprow-label">{t(lang, '같은 해의 사건', 'the same year, as events')}</span>
        {EVENTS_2005.map((k) => row(k))}
      </div>
      <div className="tmw-legend" aria-hidden="true">
        <span><i className="sw a" />{t(lang, '자산·사업 이전', 'asset / business transfer')}</span>
        <span><i className="sw b" />{t(lang, '사업 통합', 'business integration')}</span>
        <span><i className="sw c" />{t(lang, '브랜드·고객 이전', 'brand / customer migration')}</span>
        <span><i className="sw d" />{t(lang, '법적 승계', 'legal succession')}</span>
      </div>
    </div>
  );
}

function Scene2023(a: SceneArgs) {
  const { lang, row, frame } = a;
  return (
    <div className="tmw-scene">
      <div className="tmw-scene-head">
        <b>{t(lang, '사명 변경과 M&A', 'REBRANDING & M&A')}</b>
        <span className="tmw-scene-sub">2023-05-23 {t(lang, '한화오션 출범', 'Hanwha Ocean launch')} · 03-22 KG {t(lang, '모빌리티', 'Mobility')}</span>
      </div>
      <div className="tmw-rename">
        {FLOW_2023.map((k) => {
          const i = frame.branches.findIndex((b) => b.key === k);
          const b = i >= 0 ? frame.branches[i] : undefined;
          if (!b) return null;
          const ev = eventsOf(b)[0];
          return (
            <div className="tmw-rename-row" key={k}>
              <span className="tmw-rename-from">{b.labels.then}</span>
              <span className="tmw-rename-arrow" aria-hidden="true" />
              <span className="tmw-rename-to">
                {row(k)}
                {ev ? <span className="tmw-rename-date">{ev.date}</span> : null}
              </span>
            </div>
          );
        })}
      </div>
      <div className="tmw-gaprow">
        <span className="tmw-gaprow-label">{t(lang, '확인하지 못한 사명 연결', 'unverified renaming chain')}</span>
        {row('gap-2023-infracore')}
      </div>
    </div>
  );
}

function Scene2026(a: SceneArgs) {
  const { lang, row, frame, state, onCommand } = a;
  return (
    <div className="tmw-scene">
      <div className="tmw-scene-head">
        <b>{t(lang, '물줄기 (부활의 흐름)', 'WATER PULSE (RESURRECTION FLOW)')}</b>
        <span className="tmw-scene-sub">{t(lang, '1998 → 2026, 2026년에도 기록이 이어지는 다섯 회사', '1998 -> 2026, five companies still on record in 2026')}</span>
      </div>
      <div className="tmw-pulse">
        <div className="tmw-axis">
          {TM_YEARS.map((y) => (
            <span className={`tmw-axis-year${y === state.year ? ' on' : ''}`} key={y}>
              <i aria-hidden="true" />
              {y}
            </span>
          ))}
        </div>
        <div className="tmw-entities">
          {PULSE_2026.map((e, n) => {
            const i = frame.branches.findIndex((b) => b.key === e.key);
            const b = i >= 0 ? frame.branches[i] : undefined;
            if (!b) return null;
            return (
              <button
                type="button"
                className={`tmw-entity${i === state.cursor ? ' sel' : ''}`}
                key={e.key}
                onClick={() => onCommand(`TUI SEL ${i}`)}
              >
                <span className="tmw-spur" aria-hidden="true" style={{ marginLeft: `${n * 12}px` }} />
                <span className="tmw-entity-body">
                  <b>{labelOf(b, 2026, lang)}</b>
                  <small>{tl(lang, e.stake)}</small>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="tmw-gaprow">
        <span className="tmw-gaprow-label">{t(lang, '그 밖의 줄 · 사건', 'other lines & events')}</span>
        {OTHER_2026.map((k) => row(k))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 오른쪽: 3겹 이야기

function RightPanel(props: {
  b: TmBranch | undefined;
  state: TmState;
  frame: TmFrame;
  lang: Lang;
  repo: ArchiveRepo;
  onCommand: (cmd: string) => void;
}) {
  const { b, state, frame, lang, repo, onCommand } = props;
  if (!b) return <aside className="tmw-right" />;
  const event = b.eventIds.map((id) => repo.publicEvent(id)).filter((e): e is NonNullable<typeof e> => !!e)[0];
  const head = (n: number, label: L) => (
    <h4 className="tmw-layer-head">
      <span className="tmw-layer-no">[{n}]</span> {tl(lang, label)}
    </h4>
  );
  return (
    <aside className="tmw-right">
      <div className="tmw-layer">
        {head(1, { ko: '사건 / 무엇이 일어났나', en: 'EVENT / WHAT HAPPENED' })}
        <p className="tmw-status">{textOf(b.status, lang)}</p>
        {event ? (
          <p className="tmw-event">
            <span className="tmw-event-date">{event.date}</span> {textOf({ ko: event.title.ko, en: event.title.en ?? event.title.ko }, lang)}
          </p>
        ) : null}
        {b.eventIds.length > 1 ? <p className="tmw-more">+{b.eventIds.length - 1} {t(lang, '건 더', 'more')}</p> : null}
      </div>
      <div className="tmw-layer">
        {head(2, { ko: '행위자 · 돈 · 지분', en: 'ACTORS & STAKE / MONEY' })}
        {b.money.length ? (
          <ul className="tmw-facts">
            {b.money.map((f, i) => (
              <FactLine key={i} text={textOf(f.text, lang)} sources={f.sources} repo={repo} onCommand={onCommand} />
            ))}
          </ul>
        ) : (
          <p className="tmw-empty">{t(lang, '이 줄에 기록된 돈·지분 사실이 없습니다', 'no money or stake fact recorded on this line')}</p>
        )}
      </div>
      <div className="tmw-layer">
        {head(3, { ko: '2026 파장 · 카운터', en: '2026 FALLOUT / COUNTER' })}
        <ul className="tmw-facts">
          {b.after.map((f, i) => (
            <FactLine key={i} text={textOf(f.text, lang)} sources={f.sources} repo={repo} onCommand={onCommand} />
          ))}
        </ul>
        <div className="tmw-counterbox">
          <span className="tmw-counter-year">{state.year}</span>
          <span className="tmw-counter-text">{textOf(frame.counter, lang)}</span>
        </div>
        {b.gapIds && b.gapIds.length ? (
          <button type="button" className="tmw-gapbtn" onClick={() => onCommand(`TUI GAP ${b.key}`)}>
            {t(lang, '[GAP] 이 구간의 사유·출처 보기', '[GAP] why this segment is unverified')}
          </button>
        ) : null}
      </div>
    </aside>
  );
}

// ---------------------------------------------------------------- 아래: 1차 사료

function Citation(props: { b: TmBranch | undefined; lang: Lang; repo: ArchiveRepo; onCommand: (cmd: string) => void }) {
  const { b, lang, repo, onCommand } = props;
  const ids = b ? sourcesOf(b) : [];
  const id = b && b.leadSource && ids.includes(b.leadSource) ? b.leadSource : ids[0] ?? '';
  const src = id ? repo.source(id) : null;
  const mast = t(lang, '[서울경제 / Seoul Economic Daily', '[Seoul Economic Daily');
  if (!src) {
    return (
      <div className="tmw-cite">
        <div className="tmw-cite-head">
          {mast}] {t(lang, '(출처 미확인)', '(source pending)')}
        </div>
      </div>
    );
  }
  return (
    <div className="tmw-cite">
      <div className="tmw-cite-head">
        <span className="tmw-cite-mast">
          [{mast} {src.published_at}]
        </span>
        <span className="tmw-cite-title">「{src.title}」</span>
      </div>
      <p className="tmw-cite-quote">
        {src.quote ? `“${src.quote}”` : t(lang, '(발췌 미저장 · 기사 원문 확인 필요)', '(no excerpt stored — open the article)')}
      </p>
      <div className="tmw-cite-foot">
        <span className="tmw-cite-src">
          {t(lang, '출처', 'source')} <SourceChip id={id} repo={repo} onCommand={onCommand} />
        </span>
        <span className="tmw-cite-count">
          {ids.length} {t(lang, '건의 출처가 이 줄을 뒷받침한다', 'sources support this line')}
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 단축키

const KEYS: { key: string; label: L; cmd: string }[] = [
  { key: '←→', label: { ko: '연도', en: 'year' }, cmd: 'TUI KEY RIGHT' },
  { key: '↑↓', label: { ko: '가지', en: 'branch' }, cmd: 'TUI KEY DOWN' },
  { key: 'Enter', label: { ko: '물주기', en: 'water' }, cmd: 'TUI KEY ENTER' },
  { key: 'F1', label: { ko: '도움말', en: 'help' }, cmd: 'TUI KEY F1' },
  { key: 'F3', label: { ko: 'WHOIS', en: 'whois' }, cmd: 'TUI KEY F3' },
  { key: 'P', label: { ko: '인쇄', en: 'print' }, cmd: 'TUI KEY P' },
  { key: 'S', label: { ko: '소리', en: 'sound' }, cmd: 'TUI KEY S' },
  { key: 'Space', label: { ko: '2026', en: '2026' }, cmd: 'TUI KEY SPACE' },
  { key: 'Esc', label: { ko: '메뉴', en: 'menu' }, cmd: 'TUI KEY ESC' },
];

function KeyBar(props: { lang: Lang; onCommand: (cmd: string) => void }) {
  const { lang, onCommand } = props;
  return (
    <div className="tmw-keys">
      {KEYS.map((k) => (
        <button type="button" className="tmw-key" key={k.key} onClick={() => onCommand(k.cmd)}>
          <kbd>{k.key}</kbd>
          <span>{tl(lang, k.label)}</span>
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- 모달

function ModalFrame(props: { title: string; children: React.ReactNode; foot?: React.ReactNode }) {
  const { title, children, foot } = props;
  return (
    <div className="tmw-modalwrap" role="dialog" aria-modal="true" aria-label={title}>
      <div className="tmw-modal">
        <div className="tmw-modal-title">[ {title} ]</div>
        <div className="tmw-modal-body">{children}</div>
        {foot ? <div className="tmw-modal-foot">{foot}</div> : null}
      </div>
    </div>
  );
}

function GapModal(props: {
  state: TmState;
  frame: TmFrame;
  lang: Lang;
  repo: ArchiveRepo;
  onCommand: (cmd: string) => void;
}) {
  const { state, frame, lang, repo, onCommand } = props;
  const b = frame.branches.find((x) => x.key === (state.modal && state.modal.kind === 'gap' ? state.modal.branch : '')) ?? frame.branches[state.cursor];
  const gaps = (b?.gapIds ?? []).map((id) => repo.group.gaps.find((g) => g.id === id)).filter((g): g is NonNullable<typeof g> => !!g);
  const idx = state.modal && state.modal.kind === 'gap' ? Math.min(state.modal.gapIndex, Math.max(0, gaps.length - 1)) : 0;
  const gap = gaps[idx];
  const anchors = b
    ? eventsOf(b)
        .slice(0, 3)
        .map((e) => `${e.date} ${textOf(e.title, lang)}`)
    : [];
  const ids = b ? sourcesOf(b) : [];
  const lead = b?.leadSource ?? ids[0] ?? '';
  return (
    <ModalFrame
      title={`${t(lang, '기록 공백·출처 감사', 'ARCHIVE GAP & SOURCE AUDIT')} :: ${b ? labelOf(b, state.year, lang) : '-'}`}
      foot={
        <div className="tmw-modal-actions">
          <button type="button" className="tmw-act" onClick={() => onCommand('TUI KEY ESC')}>
            [Esc] {t(lang, '닫기', 'close')}
          </button>
          <button
            type="button"
            className="tmw-act"
            disabled={!lead}
            onClick={() => onCommand(lead ? `TUI CMD SOURCE ${lead}` : 'TUI KEY ESC')}
          >
            [Enter] {t(lang, '출처 보기', 'view source')}
          </button>
          {gaps.length > 1 ? (
            <button type="button" className="tmw-act" onClick={() => onCommand('TUI KEY N')}>
              [N] {t(lang, '다음 GAP', 'next gap')} ({idx + 1}/{gaps.length})
            </button>
          ) : null}
        </div>
      }
    >
      <h5>[STATUS]</h5>
      {gap ? (
        <p>
          {textOf(gap.subject, lang)} — {textOf(gap.why, lang)}
          <span className="tmw-mono"> ({gap.id})</span>
        </p>
      ) : (
        <p>{t(lang, '이 줄에 기록된 미확인 항목이 없습니다.', 'No gap record on this line.')}</p>
      )}
      <h5>[VERIFIED ANCHORS]</h5>
      {anchors.length ? (
        <p className="tmw-mono">{anchors.join('  ->  ')}</p>
      ) : (
        <p className="tmw-empty">{t(lang, '이 줄에는 확인된 사건이 없습니다.', 'No verified event on this line.')}</p>
      )}
      <h5>[COLLECTED SOURCES]</h5>
      <p className="tmw-srcs">
        {ids.length ? ids.map((id) => <SourceChip key={id} id={id} repo={repo} onCommand={onCommand} />) : <span className="tmw-empty">—</span>}
      </p>
      {gap && gap.searchHints.length ? (
        <p className="tmw-hint">
          {t(lang, '검색어(사실 아님)', 'archive search terms (hints, not facts)')}: {gap.searchHints.slice(0, 3).join(' / ')}
        </p>
      ) : null}
    </ModalFrame>
  );
}

function HelpModal(props: { lang: Lang; onCommand: (cmd: string) => void }) {
  const { lang, onCommand } = props;
  const items: [string, L][] = [
    ['← →', { ko: '연도 바 이동 (1998 → 2026)', en: 'move the year bar (1998 -> 2026)' }],
    ['↑ ↓', { ko: '분열 구조의 가지 선택', en: 'select a branch' }],
    ['Enter', { ko: '선택한 해의 물줄기 다시 흘리기', en: 'let the water flow again' }],
    ['P', { ko: '도트 프린터 보고서 · TXT 저장', en: 'dot-printer report · save TXT' }],
    ['S', { ko: '레트로 사운드 켜기/끄기', en: 'retro sound on/off' }],
    ['Space', { ko: '2026 시점으로 바로 이동', en: 'jump to 2026' }],
    ['F1 / F3', { ko: '도움말 / WHOIS 회사 검색', en: 'help / WHOIS company search' }],
    [':', { ko: '명령줄 (WHOIS · TRACE · SOURCE · GO · MENU)', en: 'command line (WHOIS · TRACE · SOURCE · GO · MENU)' }],
    ['Esc', { ko: '모달 닫기 · 타임머신에서 나가기', en: 'close a modal · leave the time machine' }],
  ];
  return (
    <ModalFrame
      title={t(lang, 'ATLAS-98 타임머신 · 키 도움말', 'ATLAS-98 TIMEMACHINE · KEYS')}
      foot={
        <div className="tmw-modal-actions">
          <button type="button" className="tmw-act" onClick={() => onCommand('TUI KEY ESC')}>
            [Esc] {t(lang, '닫기', 'close')}
          </button>
        </div>
      }
    >
      <dl className="tmw-help">
        {items.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{tl(lang, v)}</dd>
          </div>
        ))}
      </dl>
    </ModalFrame>
  );
}

function PrintModal(props: {
  state: TmState;
  lang: Lang;
  repo: ArchiveRepo;
  today: string;
  onCommand: (cmd: string) => void;
}) {
  const { state, lang, repo, today, onCommand } = props;
  const report = buildPrintReport(state, { lang, repo, today, now: () => new Date() });
  const printed = state.modal && state.modal.kind === 'print' ? Math.min(state.modal.printed, report.length) : report.length;
  const printing = state.modal && state.modal.kind === 'print' ? state.modal.printing : false;
  return (
    <ModalFrame
      title={`${t(lang, '도트 프린터', 'DOT PRINTER')} · ATLAS-98 · 9PIN · ${printed}/${report.length}`}
      foot={
        <div className="tmw-modal-actions">
          <button type="button" className="tmw-act" onClick={() => onCommand('TUI SAVE TXT')}>
            [{t(lang, 'TXT 저장', 'save TXT')}]
          </button>
          <button type="button" className="tmw-act" onClick={() => onCommand('TUI KEY ESC')}>
            [Esc] {t(lang, '닫기', 'close')}
          </button>
        </div>
      }
    >
      <pre className="tmw-print">{report.slice(0, Math.max(printed, 0)).join('\n')}</pre>
      {printing ? <div className="tmw-printing">{t(lang, '인쇄 중…', 'printing…')}</div> : null}
    </ModalFrame>
  );
}

function ReaderModal(props: {
  state: TmState;
  lang: Lang;
  onCommand: (cmd: string) => void;
  onClearInput: () => void;
}) {
  const { state, lang, onCommand, onClearInput } = props;
  const m = state.modal;
  if (!m || (m.kind !== 'reader' && m.kind !== 'whois')) return null;
  const title = m.kind === 'whois' ? `${t(lang, 'WHOIS 검색', 'WHOIS search')}: ${m.q}` : m.title;
  const lines = m.lines.map((l) => stripAnsi(l));
  const body = 16;
  const start = Math.max(0, Math.min(m.scroll, Math.max(0, lines.length - body)));
  const close = () => {
    onClearInput();
    onCommand('TUI KEY ESC');
  };
  return (
    <ModalFrame
      title={title}
      foot={
        <div className="tmw-modal-actions">
          <button type="button" className="tmw-act" onClick={close}>
            [Esc] {t(lang, '닫기', 'close')}
          </button>
          <button type="button" className="tmw-act" onClick={() => onCommand('TUI KEY PGUP')}>
            [PgUp]
          </button>
          <button type="button" className="tmw-act" onClick={() => onCommand('TUI KEY PGDN')}>
            [PgDn]
          </button>
          {lines.length > body ? (
            <span className="tmw-mono">
              {start + 1}-{Math.min(lines.length, start + body)}/{lines.length}
            </span>
          ) : null}
        </div>
      }
    >
      {m.kind === 'whois' && m.typing ? (
        <TmPrompt
          lang={lang}
          label={`WHOIS ${'>'}`}
          placeholder={t(lang, '회사 이름 (예: 대우조선해양)', 'company name (e.g. Daewoo Shipbuilding)')}
          onSubmit={(v) => onCommand(`TUI WHOIS ${v}`)}
          onCancel={() => {
            onClearInput();
            onCommand('TUI KEY ESC');
          }}
        />
      ) : null}
      <pre className="tmw-reader">{lines.slice(start, start + body).join('\n')}</pre>
    </ModalFrame>
  );
}

/** 타임머신 안에서 한 줄을 입력받는 칸(: 명령줄, WHOIS 입력). */
function TmPrompt(props: {
  lang: Lang;
  label: string;
  placeholder: string;
  onSubmit: (value: string) => void;
  onCancel: () => void;
}) {
  const { lang, label, placeholder, onSubmit, onCancel } = props;
  const [v, setV] = useState('');
  useEffect(() => {
    setV('');
  }, [label]);
  return (
    <form
      className="tmw-prompt"
      onSubmit={(e) => {
        e.preventDefault();
        const text = v.trim();
        if (!text) return;
        onSubmit(text);
        setV('');
      }}
    >
      <label className="tmw-prompt-label" htmlFor="tmw-prompt-input">
        {label}
      </label>
      <input
        id="tmw-prompt-input"
        className="tmw-prompt-input"
        autoFocus
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={v}
        placeholder={placeholder}
        onChange={(e) => setV(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onCancel();
          }
        }}
      />
      <kbd>Enter</kbd>
      <kbd>Esc</kbd>
      <span className="tmw-sr">{t(lang, '입력 후 Enter', 'press Enter to run')}</span>
    </form>
  );
}

// ---------------------------------------------------------------- 본문

export default function TimemachineView(props: TimemachineViewProps) {
  const { state, lang, clock, today, onCommand, onClearInput } = props;
  const repo = props.repo ?? PublicRepo;
  const frame = frameFor(state.year);
  const branch = frame.branches[state.cursor] ?? frame.branches[0];
  const row = (key: string, extra?: { no?: string; badge?: string }) => {
    const i = frame.branches.findIndex((b) => b.key === key);
    if (i < 0) return null;
    const b = frame.branches[i]!;
    return (
      <BranchRow
        key={key}
        b={b}
        i={i}
        sel={i === state.cursor}
        year={state.year}
        lang={lang}
        flow={state.flow}
        no={extra?.no}
        badge={extra?.badge}
        onCommand={onCommand}
      />
    );
  };
  const args: SceneArgs = { frame, state, lang, row, onCommand };
  const scene =
    state.year === 1998 ? (
      <Scene1998 {...args} />
    ) : state.year === 1999 ? (
      <Scene1999 {...args} />
    ) : state.year === 2000 ? (
      <Scene2000 {...args} />
    ) : state.year === 2005 ? (
      <Scene2005 {...args} />
    ) : state.year === 2023 ? (
      <Scene2023 {...args} />
    ) : (
      <Scene2026 {...args} />
    );
  const drawn = new Set(sceneKeys(state.year));
  const rest = frame.branches.map((b, i) => ({ b, i })).filter((x) => !drawn.has(x.b.key));
  const modal = state.modal;

  return (
    <div className="tmw" data-year={state.year} role="group" aria-label={t(lang, '1998 타임머신 TUI', '1998 time machine TUI')}>
      <YearBar state={state} lang={lang} onCommand={onCommand} />
      <ClockRow state={state} lang={lang} clock={clock} onCommand={onCommand} />
      <div className="tmw-main">
        <section className="tmw-left" aria-label={t(lang, '분열 구조', 'split structure')}>
          {scene}
          {rest.length ? (
            <div className="tmw-gaprow">
              <span className="tmw-gaprow-label">{t(lang, '그 밖의 줄', 'other lines')}</span>
              {rest.map((x) => (
                <BranchRow
                  key={x.b.key}
                  b={x.b}
                  i={x.i}
                  sel={x.i === state.cursor}
                  year={state.year}
                  lang={lang}
                  flow={state.flow}
                  onCommand={onCommand}
                />
              ))}
            </div>
          ) : null}
        </section>
        <RightPanel b={branch} state={state} frame={frame} lang={lang} repo={repo} onCommand={onCommand} />
      </div>
      <Citation b={branch} lang={lang} repo={repo} onCommand={onCommand} />
      <KeyBar lang={lang} onCommand={onCommand} />
      <div className="tmw-status">
        {state.flash
          ? textOf(state.flash, lang)
          : state.typing
            ? t(lang, '명령 입력 중 · Enter 실행 · Esc 취소', 'typing a command · Enter runs it · Esc cancels')
            : t(
                lang,
                '←→ 연도 · ↑↓ 가지 · 클릭 선택 · Enter 물주기 · : 명령줄',
                '←→ year · ↑↓ branch · click to select · Enter water · : command line',
              )}
      </div>
      {state.typing && !modal ? (
        <TmPrompt
          lang={lang}
          label={':'}
          placeholder={t(lang, 'WHOIS · TRACE · SOURCE · GO · MENU', 'WHOIS · TRACE · SOURCE · GO · MENU')}
          onSubmit={(v) => onCommand(`TUI CMD ${v}`)}
          onCancel={() => {
            onClearInput();
            onCommand('TUI KEY ESC');
          }}
        />
      ) : null}
      {modal && modal.kind === 'gap' ? (
        <GapModal state={state} frame={frame} lang={lang} repo={repo} onCommand={onCommand} />
      ) : null}
      {modal && modal.kind === 'help' ? <HelpModal lang={lang} onCommand={onCommand} /> : null}
      {modal && modal.kind === 'print' ? (
        <PrintModal state={state} lang={lang} repo={repo} today={today} onCommand={onCommand} />
      ) : null}
      {modal && (modal.kind === 'reader' || modal.kind === 'whois') ? (
        <ReaderModal state={state} lang={lang} onCommand={onCommand} onClearInput={onClearInput} />
      ) : null}
    </div>
  );
}
