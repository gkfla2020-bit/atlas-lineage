#!/usr/bin/env node
/** 저장된 .gitignore가 /.kiro를 숨기면 exit 1 (훅 guard-kiro-gitignore의 저장 뒤 검사). */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hiddenKiroPaths } from './lib/kiro-ignore.mjs';

const file = join(process.argv[2] ?? process.cwd(), '.gitignore');
const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
const hidden = hiddenKiroPaths(text);
if (hidden.length) {
  console.error(`check:gitignore FAILED: .gitignore hides ${hidden.join(', ')}. Kiroween requires /.kiro to be committed.`);
  process.exit(1);
}
console.log('check:gitignore OK (.kiro is committed)');
