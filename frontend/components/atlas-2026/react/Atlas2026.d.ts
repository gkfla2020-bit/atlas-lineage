import type { ReactElement } from 'react';
export interface Atlas2026Props {
  lang?: 'en' | 'ko';
  initialView?: 'world' | 'groups' | 'underground' | 'us';
  /** A path id (archive company key), a U.S. id ("us-enron") or "chamber". */
  initialSelect?: string | null;
  initialYear?: number;
  still?: boolean;
  onNavigate?: (href: '#article' | '/graph' | '/terminal', ctx: { id: string; eventId?: string }) => void;
  hideLang?: boolean;
  onNoWebgl?: () => void;
}
declare function Atlas2026(props: Atlas2026Props): ReactElement;
export default Atlas2026;
