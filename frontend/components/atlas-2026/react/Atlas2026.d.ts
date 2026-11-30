import type { ReactElement } from 'react';
export interface Atlas2026Props {
  lang?: 'en' | 'ko';
  initialView?: 'world' | 'groups' | 'underground' | 'us';
  /** A path id (archive company key), a U.S. id ("us-enron") or "chamber". */
  initialSelect?: string | null;
  initialYear?: number;
  still?: boolean;
  /** `cmd` runs that terminal command instead of the item's own lookup (the answer card's BYE). */
  onNavigate?: (href: '#article' | '/graph' | '/terminal', ctx: { id: string; eventId?: string; cmd?: string }) => void;
  hideLang?: boolean;
  onNoWebgl?: () => void;
  /** Start Watch by itself, right after the terminal's line drop (the visitor redialed from 1998). */
  continueStory?: boolean;
}
declare function Atlas2026(props: Atlas2026Props): ReactElement;
export default Atlas2026;
