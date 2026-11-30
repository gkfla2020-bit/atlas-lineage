/**
 * Research ingest (spec 04-research-ingest): DEFERRED, outside the submission scope (2026-11-30).
 * The spec stays as design material and none of its tasks except 8.1 and 8.2 are built. This stub keeps the
 * hook `validate-research-ingest` and `npm run validate:research` from failing on a missing file.
 *   npx tsx scripts/research/ingest.ts --check
 */
const args = process.argv.slice(2);
if (args.includes('--check') || args.length === 0) {
  console.log('research ingest deferred (spec 04, 2026-11-30); nothing to check');
  process.exit(0);
}
console.error(`unknown option: ${args.join(' ')} (the ingest is deferred; only --check is accepted)`);
process.exit(1);
