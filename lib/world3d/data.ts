/**
 * Data for the 3D 2026 world (version 5, design: Claude Design hand-off of 2026-11-30).
 * Everything here is derived from the archive: the same model as the other 2026 versions
 * (lib/botanical/model.ts, lib/botanical/world.ts) and the U.S. corpus. Nothing is typed in by hand,
 * so the 3D world cannot disagree with the terminal or the explorer.
 */
import type { Lang } from '@/lib/types';
import { PublicRepo } from '@/lib/archive/repo';
import { publisherIn } from '@/lib/archive/load';
import { usCorpus } from '@/lib/archive/global';
import { buildBotanicalModel, type BotanicalPathState } from '@/lib/botanical/model';
import { ATLAS_GROUP_COUNT, layoutWorld, outcomeOf } from '@/lib/botanical/world';

export type WorldState = 'still' | 'last' | 'ended' | 'gap';
export interface Named { en: string; ko: string }
export interface WorldGroup extends Named { id: string; atlasUrl: string | null }
/** One cited document, as the record log prints it: id, publisher, date (no headline, so wire stories stay out). */
export interface WorldSource { id: string; publisher: Named; date: string }
export interface WorldEvent { eventId: string; date: string; title: Named; sourceCount: number; sources: WorldSource[] }
export interface WorldPath {
  /** The archive's company key (daewoo.json affiliate id). */
  id: string;
  /** What the terminal understands, e.g. `ARTICLES Daewoo International`. */
  terminalName: string;
  from: Named;
  to: Named | null;
  state: WorldState;
  /** As of (still), last record (last), year (ended), record stops (gap). */
  date: string;
  group: string | null;
  events: WorldEvent[];
}
export interface WorldUSFiling { date: string; title: Named; url: string | null; form: string | null }
export interface WorldUS extends Named {
  id: string;
  /** Name as filed (the short name is for labels in the 3D world). */
  full: string;
  /** Key into US_EVENTS: the event that decides the company's outcome. */
  event: string;
  date: string;
  filings: WorldUSFiling[];
}

/** Log lines are narrow: the English publisher labels in their short form (the terminal's tags). */
const SHORT_PUB: Record<string, string> = {
  'Seoul Economic Daily': 'SED',
  'Seoul Economic Daily (English edition)': 'SED English',
  'Yonhap News Agency via Seoul Economic Daily': 'Yonhap via SED',
};
const STATE: Record<BotanicalPathState, WorldState> = { live: 'still', last: 'last', ended: 'ended', gap: 'gap' };

const modelEn = buildBotanicalModel('en', PublicRepo);
const modelKo = buildBotanicalModel('ko', PublicRepo);
const worldEn = layoutWorld(modelEn, PublicRepo, 'en');
const worldKo = layoutWorld(modelKo, PublicRepo, 'ko');
const koPath = new Map(modelKo.paths.map((p) => [p.key, p]));
const koEvent = new Map(modelKo.events.map((e) => [e.id, e]));
const enEvent = new Map(modelEn.events.map((e) => [e.id, e]));
const koGroup = new Map(worldKo.districts.map((d) => [d.id, d.group]));

/** Groups of today that hold a former Daewoo piece (ATLAS lists them). Alphabetical, as the engine expects. */
export const GROUPS: WorldGroup[] = worldEn.districts
  .map((d) => ({ id: d.id, en: d.group, ko: koGroup.get(d.id) ?? d.group, atlasUrl: d.atlasUrl }))
  .sort((a, b) => a.en.localeCompare(b.en));
const groupOfPath = new Map(worldEn.districts.flatMap((d) => d.companies.map((c) => [c.key, d.id] as const)));

function dateOf(state: WorldState, asOf: string | null, recordThrough: number): string {
  if (state === 'gap') return String(recordThrough);
  if (state === 'ended') return (asOf ?? String(recordThrough)).slice(0, 4);
  return (asOf ?? String(recordThrough)).slice(0, 7);
}

export const PATHS: WorldPath[] = modelEn.paths.map((p) => {
  const ko = koPath.get(p.key);
  const state = STATE[p.state];
  const events = p.eventIds
    .map((id) => enEvent.get(id))
    .filter((e): e is NonNullable<typeof e> => !!e)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => ({
      eventId: e.id,
      date: e.date,
      title: { en: e.title.en ?? e.title.ko, ko: koEvent.get(e.id)?.title.ko ?? e.title.ko },
      sourceCount: e.sourceIds.length,
      sources: e.sourceIds.map((id) => {
        const doc = PublicRepo.source(id);
        const pub = doc?.publisher ?? '';
        return { id, publisher: { en: SHORT_PUB[publisherIn(pub, 'en')] ?? publisherIn(pub, 'en'), ko: publisherIn(pub, 'ko') }, date: doc?.published_at ?? '' };
      }),
    }));
  return {
    id: p.key,
    terminalName: p.from,
    from: { en: p.from, ko: ko?.from ?? p.from },
    to: p.to ? { en: p.to, ko: ko?.to || p.to } : null,
    state,
    date: dateOf(state, p.asOf, p.recordThrough),
    group: groupOfPath.get(p.key) ?? null,
    events,
  };
});

/** Label of the deciding event per U.S. company, from the filing-based event itself. */
export const US_EVENTS: Record<string, Named> = {};
export const US: WorldUS[] = usCorpus.companies.map((c) => {
  const outcome = outcomeOf(c);
  const latest = outcome?.type === 'current_state';
  // The event's own title, up to its first ';' or ':' ("Emerged; old common stock cancelled …" → "Emerged").
  const head = (s: string | null | undefined) => (s ?? '').split(/[;:]/)[0]!.trim();
  US_EVENTS[c.id] = latest
    ? { en: 'Latest filing', ko: '최근 공시' }
    : { en: head(outcome?.title.en ?? outcome?.title.ko), ko: head(outcome?.title.ko ?? outcome?.title.en) };
  const filings = [...c.events]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => {
      const ref = e.sources[0];
      const doc = ref ? (PublicRepo.source(ref.doc_id) as { form?: string } | null) : null;
      return { date: e.date, title: { en: e.title.en ?? e.title.ko, ko: e.title.ko ?? e.title.en ?? '' }, url: ref?.url ?? null, form: doc?.form ?? null };
    });
  const short = c.name.replace(/,? (Inc\.|Corp\.|Corporation|Company|Holdings Inc\.)$/, '').replace(/ Holdings$/, '');
  return { id: c.id, en: short, ko: short, full: c.name, event: c.id, date: outcome?.date ?? '', filings };
});

export const TOTALS = {
  paths: PATHS.length,
  events: modelEn.events.length,
  sources: modelEn.sourceCount,
  atlasGroups: ATLAS_GROUP_COUNT,
  named: GROUPS.length,
  us: US.length,
  stillHere: PATHS.filter((p) => p.state === 'still').length,
};

/** The 1998 name the terminal resolves, for "Read it in the 1998 terminal". */
export function terminalCommand(id: string, lang: Lang): string {
  if (id === 'chamber') return lang === 'ko' ? 'ARTICLES 대우' : 'ARTICLES DAEWOO';
  const p = PATHS.find((x) => x.id === id);
  if (p) return `ARTICLES ${lang === 'ko' ? p.from.ko : p.terminalName}`;
  const u = US.find((x) => x.id === id);
  return u ? `ARTICLES ${u.en}` : 'GO MAIN';
}
