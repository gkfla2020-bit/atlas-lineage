/** sha256 of the public archive content; a cache built from other content is not used. Node-only, so it lives here and not in lib/. */
import { createHash } from 'node:crypto';
import { daewoo } from '@/lib/archive/load';

export const currentArchiveHash = (): string => createHash('sha256').update(JSON.stringify(daewoo)).digest('hex');
