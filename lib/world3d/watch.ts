import type { Lang } from '@/lib/types';
import { PublicRepo } from '@/lib/archive/repo';
import { watchCards, type WatchCard } from '@/lib/botanical/watch';
import { PATHS } from './data';

/**
 * Watch in the 3D world (VER 5): the same eleven chapters as the time city (lib/botanical/watch.ts),
 * each with the object the camera flies to. The engine's own focus puts the 1998 chamber and ended
 * companies underground and the companies that are still here above ground, so the camera rises from
 * the past to today as the story goes on. Nothing here is a new fact: the focus is a choice of object.
 *
 * `chamber` (the 1998 Daewoo Group core) is used for events that the archive records for the group,
 * not for one company. A company focus must be a path whose own record holds the event.
 */
export type WatchFocus = 'chamber' | (typeof PATHS)[number]['id'];

export const WATCH_FOCUS: Record<string, WatchFocus> = {
  'evt-1998-peak': 'chamber',
  'evt-1998-12-08-restructuring-plan': 'chamber',
  'evt-1999-06-big-deal-collapse': 'chamber',
  'evt-1999-08-26-workout': 'chamber', // 13 companies at once: the group view
  'evt-2000-04-group-dissolved': 'chamber',
  'evt-2000-06-27-heavy-split': 'daewoo-heavy',
  'evt-2002-04-30-gm-sale': 'daewoo-motor',
  'evt-2010-08-30-posco-contract': 'daewoo-international',
  'evt-2016-04-07-mirae-closing': 'daewoo-securities',
  'evt-2023-05-23-hanwha-ocean': 'daewoo-shipbuilding',
  'evt-2026-01-01-hd-construction-equipment': 'daewoo-machinery',
};

export interface WorldChapter extends WatchCard {
  focus: WatchFocus;
}

export function worldChapters(lang: Lang): WorldChapter[] {
  return watchCards(lang, PublicRepo).map((card) => ({ ...card, focus: WATCH_FOCUS[card.eventId] ?? 'chamber' }));
}
