/**
 * Shared data types: the TypeScript form of data/schema/lineage-group.schema.json
 * (spec 02, "Data model").
 *
 * A group file stores every article once in `sources` and cites it by ID (`Citation`).
 * The loader resolves citations into `SourceArticle` objects, which carry the directive's
 * fields (title, publishedAt, url, excerpt) plus `kind`, computed against the claim date.
 */

export type Lang = 'en' | 'ko' | 'ja' | 'zh';

/** English and Korean are required; Japanese and Chinese are added later. */
export interface Localized {
  en: string;
  ko: string;
  ja?: string;
  zh?: string;
}

/** 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD' (precision is kept exactly as the source gives it). */
export type PartialDate = string;

/** One Seoul Economic Daily article, verified once (see data/verification/sources.json). */
export interface SourceRecord {
  id: string;
  /** Verbatim headline. */
  title: string;
  /** The page's input date (article:published_time, "입력"), as a KST calendar date. */
  publishedAt: string;
  url: string;
  lang: 'en' | 'ko';
  /** Reporter as printed; null when the page carries no byline. */
  byline: string | null;
  /** 'yonhap' when the page is a Yonhap wire story carried by Seoul Economic Daily. */
  wire: 'yonhap' | null;
  /**
   * 'naver-news' when no www.sedaily.com page was found and the citation points to the same
   * Seoul Economic Daily story on Naver News (press code 011). Shown as
   * "Seoul Economic Daily via Naver News".
   */
  via?: 'naver-news';
  /** Step 1 (scripts/migrate-sources.ts): when the page was fetched and on what record. */
  retrieved_at?: string;
  retrieved_basis?: 'source-ledger' | 'open-check';
  /** First verbatim excerpt cited from this source (<= 200 chars) and sha256(NFC(quote)). */
  quote?: string | null;
  quote_hash?: string | null;
}

/** A claim's reference to a source, as stored in the group file. */
export interface Citation {
  source: string;
  /**
   * Verbatim text from the body, at most 200 Korean characters or 30 English words. Only for
   * Seoul Economic Daily articles and official records; never for any other outlet's article
   * (wire stories included).
   */
  excerpt?: string;
  /** Our own sentence; required instead of an excerpt for another outlet's article. */
  wireSummary?: Localized;
  /** Editor's correction shown next to the citation. */
  editorNote?: Localized;
}

/** A citation resolved against the source registry (what the app and archivist use). */
export interface SourceArticle extends SourceRecord {
  excerpt: string | null;
  wireSummary: Localized | null;
  editorNote: Localized | null;
  /** contemporary = published within 365 days after the claim's date. */
  kind: 'contemporary' | 'retrospective';
}

/**
 * A non-Seoul-Economic-Daily record used only to cross-check a date. Never cited, never
 * shown as the source of a claim (journalism-grounding rule 1).
 */
export interface CrossCheck {
  publisher: string;
  title: string;
  date: string;
  url: string;
  note: string;
  checkedAt: string;
}

export interface EntityRef {
  kind: 'entity';
  name: Localized;
  atlasGroupId: string | null;
}

export type TransitionType =
  | 'acquired-by-group'
  | 'creditor-support'
  | 'creditor-control'
  | 'workout'
  | 'workout-exit'
  | 'big-deal'
  | 'acquired'
  | 'merged'
  | 'renamed'
  | 'split'
  | 'separated'
  | 'default'
  | 'liquidation'
  /** 법원 회생절차 개시·신청 */
  | 'rehabilitation'
  /** 파산 선고 */
  | 'bankruptcy'
  /** 상장폐지 */
  | 'delisted'
  /** 사업부·자산을 다른 회사로 넘김 */
  | 'divested';

/** Transition types that change who owns or controls the company. */
export const OWNERSHIP_TRANSITIONS: ReadonlySet<TransitionType> = new Set<TransitionType>([
  'acquired-by-group',
  'creditor-support',
  'creditor-control',
  'big-deal',
  'acquired',
  'merged',
]);

export interface Transition {
  id: string;
  date: PartialDate;
  /** 'by' = the source only states the situation as of `date`; the change happened earlier. */
  dateQualifier?: 'on' | 'by';
  dateNote?: string;
  type: TransitionType;
  /** Owner or entity after the change; null for status-only changes (workout, exit, split). */
  to: EntityRef | null;
  /** New company name, for renames and splits. */
  newName?: Localized;
  eventId: string;
}

export interface SuccessorOf<S> {
  /** The latest verified form of the company. */
  name: Localized;
  group: Localized | null;
  atlasGroupId: string | null;
  atlasUrl: string | null;
  /** The date the stated situation applies to. */
  asOf: PartialDate;
  /** true when the evidence describes the present (2026) state; false = last verified state. */
  current: boolean;
  evidence: S[];
}

export type AffiliateStatus =
  | 'acquired'
  | 'merged'
  | 'split'
  | 'renamed'
  | 'liquidated'
  | 'separated'
  | 'unknown';

export interface AffiliateOf<S> {
  id: string;
  name: Localized;
  aliases: Partial<Record<Lang, string[]>>;
  /** Set when this record is a division or spin-off of another affiliate. */
  parentId: string | null;
  /** In the list of 12 affiliates placed under workout on 26 August 1999. */
  workout1999: boolean;
  status: AffiliateStatus;
  membershipEvidence: S[];
  transitions: Transition[];
  successor: SuccessorOf<S> | null;
}

export interface TimelineEventOf<S> {
  id: string;
  date: PartialDate;
  dateNote?: string;
  /** A key turning point (shown first in the timeline and the demo path). */
  key?: boolean;
  type: string;
  title: Localized;
  summary: Localized;
  policyContext: Localized | null;
  affiliateIds: string[];
  sourceArticle: S;
  additionalSources: S[];
  crossChecks?: CrossCheck[];
  /** Step 1 directive form: every event carries >= 1 source and a verified flag. */
  sources?: { doc_id: string; url: string | null; retrieved_at: string | null; quote: string | null; quote_hash: string | null }[];
  verified?: boolean;
}

export type GapClaimType =
  | 'successor'
  | 'transition'
  | 'membership'
  | 'era'
  | 'founder'
  | 'contemporary-source'
  | 'event';

export interface ArchiveGap {
  id: string;
  claimType: GapClaimType;
  affiliateId: string | null;
  eventId: string | null;
  subject: Localized;
  why: Localized;
  /** Archive search terms for a person. Hints are not facts and are never shown as such. */
  searchHints: string[];
}

export interface LineageGroupOf<S> {
  schemaVersion: 1;
  groupId: string;
  name: Localized;
  era: { founded: number | null; dissolved: number | null; peakRank: number | null };
  eraEvidence: Partial<Record<'founded' | 'dissolved' | 'peakRank', S[]>>;
  founder: { name: Localized; evidence: S[] } | null;
  chairman: { name: Localized; evidence: S[] } | null;
  summary: Localized;
  aliases: Partial<Record<Lang, string[]>>;
  sources: SourceRecord[];
  affiliates: AffiliateOf<S>[];
  events: TimelineEventOf<S>[];
  gaps: ArchiveGap[];
  meta: { lastVerified: string; editor: string; note?: string };
}

/** The group file as stored on disk. */
export type RawLineageGroup = LineageGroupOf<Citation>;
/** The group after citations are resolved (used by every view and by the archivist). */
export type LineageGroup = LineageGroupOf<SourceArticle>;
export type Affiliate = AffiliateOf<SourceArticle>;
export type Successor = SuccessorOf<SourceArticle>;
export type TimelineEvent = TimelineEventOf<SourceArticle>;

export interface Archive {
  groups: LineageGroup[];
  /** IDs present on https://en.sedaily.com/atlas/groups when the snapshot was taken. */
  atlasGroupIds: ReadonlySet<string>;
}
