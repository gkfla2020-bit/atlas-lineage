#!/usr/bin/env node
/**
 * PreToolUse 훅: 쓰기 도구가 .gitignore를 바꾸려 할 때, 바뀐 뒤의 내용이 /.kiro를 숨기면
 * exit 2로 쓰기를 막는다. 훅은 STDIN으로 도구 입력(JSON)을 받는다.
 * 도구 입력 모양을 모르면 막지 않는다(exit 0). .gitignore가 아닌 파일도 그대로 통과.
 */
import { existsSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { hiddenKiroPaths } from '../lib/kiro-ignore.mjs';

function readStdin() {
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

let payload = {};
try {
  payload = JSON.parse(readStdin() || '{}');
} catch {
  process.exit(0);
}
const input = payload.tool_input ?? payload.toolInput ?? payload.input ?? payload.arguments ?? payload;
const target = input.path ?? input.targetFile ?? input.file_path ?? input.filePath;
if (typeof target !== 'string' || basename(target) !== '.gitignore') process.exit(0);

const abs = resolve(payload.cwd ?? process.cwd(), target);
const current = existsSync(abs) ? readFileSync(abs, 'utf8') : '';
let next = null;
if (typeof input.text === 'string' && /append/i.test(String(payload.tool_name ?? payload.toolName ?? ''))) next = current + '\n' + input.text;
else if (typeof input.text === 'string' || typeof input.content === 'string') next = input.text ?? input.content;
else if (typeof input.oldStr === 'string' && typeof input.newStr === 'string') next = current.split(input.oldStr).join(input.newStr);
else if (typeof input.old_string === 'string' && typeof input.new_string === 'string') next = current.split(input.old_string).join(input.new_string);
if (next === null) process.exit(0);

const hidden = hiddenKiroPaths(next);
if (hidden.length) {
  console.error(`Blocked: this .gitignore change would hide ${hidden.join(', ')}. Kiroween requires /.kiro (specs, hooks, steering) to stay committed.`);
  process.exit(2);
}
process.exit(0);
