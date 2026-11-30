import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\/components\//, replacement: fileURLToPath(new URL('./frontend/components/', import.meta.url)) },
      { find: /^@\/app\//, replacement: fileURLToPath(new URL('./frontend/app/', import.meta.url)) },
      { find: /^@\//, replacement: fileURLToPath(new URL('./', import.meta.url)) },
    ],
  },
  test: {
    include: ['tests/**/*.test.ts'],
    // 비공개 데이터 테스트는 vitest.private.config.ts로만 돈다(스냅샷이 저장소 밖에 쓰이게).
    exclude: ['tests/private/**', 'node_modules/**'],
    environment: 'node',
    testTimeout: 30_000,
    hookTimeout: 30_000,
    reporters: ['default'],
  },
});
