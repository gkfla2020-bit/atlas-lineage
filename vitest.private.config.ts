/**
 * 비공개 데이터 테스트: `npm run test:private`
 * - ATLAS_PRIVATE_DIR이 없으면 테스트는 건너뛴다.
 * - 스냅샷은 저장소 밖 <ATLAS_PRIVATE_DIR>/tests/__snapshots__/에만 쓴다.
 */
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import { basename, join } from 'node:path';

const privateDir = process.env.ATLAS_PRIVATE_DIR ?? '';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./', import.meta.url)) },
  },
  test: {
    include: ['tests/private/**/*.test.ts'],
    environment: 'node',
    passWithNoTests: true,
    testTimeout: 60_000,
    resolveSnapshotPath: (testPath, ext) =>
      privateDir ? join(privateDir, 'tests', '__snapshots__', basename(testPath) + ext) : join('/nonexistent', basename(testPath) + ext),
  },
});
