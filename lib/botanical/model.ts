import type { Lang, Localized, TimelineEvent } from '@/lib/types';
import { PublicRepo, type ArchiveRepo } from '@/lib/archive/repo';
import { buildBranches, countStates, type State } from '@/lib/story/model';

/** Editorial left-to-right order. Parents sit beside their children so splits remain legible. */
export const BOTANICAL_ORDER = [
  'daewoo-international',
  'daewoo-enc',
  'daewoo-corp',
  'daewoo-shipbuilding',
  'daewoo-machinery',
  'daewoo-heavy',
  'daewoo-heavy-aerospace',
  'daewoo-motor',
  'daewoo-electronics',
  'daewoo-securities',
  'daewoo-electronic-components',
  'ssangyong-motor',
  'diners-club-korea',
  'orion-electric',
  'daewoo-telecom',
  'daewoo-motor-sales',
  'daewoo-capital',
  'kyungnam-enterprises',
] as const;

export type BotanicalPathState = State;

export interface BotanicalEvent {
  id: string;
  date: string;
  year: number;
  type: string;
  title: Localized;
  key: boolean;
  companyKeys: string[];
  sourceIds: string[];
  verified: boolean;
}

export interface BotanicalPath {
  key: string;
  no: number | null;
  ref: string;
  parentKey: string | null;
  familyKey: string;
  from: string;
  to: string;
  state: BotanicalPathState;
  asOf: string | null;
  /** Last year with a cited transition; for a gap this is where the lineage line must stop. */
  recordThrough: number;
  transitionYears: number[];
  eventIds: string[];
  sourceIds: string[];
}

export interface BotanicalModel {
  groupKey: string;
  groupName: string;
  paths: BotanicalPath[];
  events: BotanicalEvent[];
  counts: Record<BotanicalPathState, number>;
  sourceCount: number;
  lastVerified: string;
}

const yearOf = (date: string | null | undefined, fallback = 1998) => {
  const year = Number(date?.slice(0, 4));
  return Number.isFinite(year) ? year : fallback;
};

function sourceIds(event: TimelineEvent): string[] {
  const ids = event.sources?.map((source) => source.doc_id) ?? [event.sourceArticle.id, ...event.additionalSources.map((source) => source.id)];
  return [...new Set(ids)];
}

function recordThrough(state: State, asOf: string | null, dates: string[]): number {
  if (state === 'live') return 2026;
  if (state === 'last') return yearOf(asOf);
  const latest = Math.max(1998, ...dates.map((date) => yearOf(date)));
  return state === 'ended' ? yearOf(asOf, latest) : latest;
}

export function buildBotanicalModel(lang: Lang, repo: ArchiveRepo = PublicRepo): BotanicalModel {
  const branches = buildBranches(lang, repo, 60);
  const branchByKey = new Map(branches.map((branch) => [branch.key, branch]));
  const companies = repo.companiesIn('KR').filter((company) => company.affiliate);
  const companyByKey = new Map(companies.map((company) => [company.key, company]));
  const events: BotanicalEvent[] = repo.group.events.map((event) => ({
    id: event.id,
    date: event.date,
    year: yearOf(event.date),
    type: event.type,
    title: event.title,
    key: event.key ?? false,
    companyKeys: [...event.affiliateIds],
    sourceIds: sourceIds(event),
    verified: event.verified ?? true,
  }));
  const eventByCompany = new Map<string, BotanicalEvent[]>();
  for (const event of events) {
    for (const key of event.companyKeys) eventByCompany.set(key, [...(eventByCompany.get(key) ?? []), event]);
  }
  const known = new Set(BOTANICAL_ORDER);
  const keys = [
    ...BOTANICAL_ORDER.filter((key) => companyByKey.has(key)),
    ...companies.filter((company) => !known.has(company.key as (typeof BOTANICAL_ORDER)[number])).sort((a, b) => (a.no ?? 999) - (b.no ?? 999)).map((company) => company.key),
  ];
  const paths: BotanicalPath[] = keys.flatMap((key) => {
    const company = companyByKey.get(key);
    const branch = branchByKey.get(key);
    const affiliate = company?.affiliate;
    if (!company || !branch || !affiliate) return [];
    const pathEvents = eventByCompany.get(key) ?? [];
    const transitionYears = [...new Set(affiliate.transitions.map((transition) => yearOf(transition.date)))].sort((a, b) => a - b);
    return [{
      key,
      no: company.no,
      ref: branch.ref,
      parentKey: affiliate.parentId,
      familyKey: affiliate.parentId ?? key,
      from: branch.from,
      to: branch.to,
      state: branch.state,
      asOf: branch.asOf,
      recordThrough: recordThrough(branch.state, branch.asOf, affiliate.transitions.map((transition) => transition.date)),
      transitionYears,
      eventIds: pathEvents.map((event) => event.id),
      sourceIds: [...new Set(pathEvents.flatMap((event) => event.sourceIds))],
    }];
  });
  return {
    groupKey: repo.group.groupId,
    groupName: lang === 'ko' ? repo.group.name.ko : repo.group.name.en,
    paths,
    events,
    counts: countStates(branches),
    sourceCount: repo.group.sources.length,
    lastVerified: repo.group.meta.lastVerified,
  };
}
