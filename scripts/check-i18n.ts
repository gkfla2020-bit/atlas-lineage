/**
 * 다국어 짝 검사(훅 check-i18n-parity). data/groups/*.json 안의 모든 번역 필드
 * ({en, ko, ja?, zh?} 모양)에서 켜진 언어(지금은 en, ko)가 빈칸 없이 있는지 본다.
 * lib/i18n/messages/*.json이 생기면 같은 규칙으로 키 짝도 본다.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const ENABLED = ['en', 'ko'] as const;
const LANG_KEYS = new Set(['en', 'ko', 'ja', 'zh']);

export interface I18nIssue {
  file: string;
  at: string;
  missing: string;
}

function isLocalized(v: unknown): v is Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const keys = Object.keys(v);
  return keys.length > 0 && keys.every((k) => LANG_KEYS.has(k)) && keys.some((k) => typeof (v as Record<string, unknown>)[k] === 'string');
}

export function checkValue(v: unknown, file: string, at = '$', out: I18nIssue[] = []): I18nIssue[] {
  if (isLocalized(v)) {
    for (const lang of ENABLED) {
      const s = v[lang];
      if (typeof s !== 'string' || !s.trim()) out.push({ file, at, missing: lang });
    }
    return out;
  }
  if (Array.isArray(v)) v.forEach((x, i) => checkValue(x, file, `${at}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) checkValue(x, file, `${at}.${k}`, out);
  return out;
}

export function checkMessages(dir: string): I18nIssue[] {
  if (!existsSync(dir)) return [];
  const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
  const keys = new Map(files.map((f) => [f, new Set(Object.keys(JSON.parse(readFileSync(join(dir, f), 'utf8'))))]));
  const all = new Set([...keys.values()].flatMap((s) => [...s]));
  const out: I18nIssue[] = [];
  for (const [f, s] of keys) for (const k of all) if (!s.has(k)) out.push({ file: f, at: k, missing: f.replace(/\.json$/, '') });
  return out;
}

export function checkRepo(root: string): { fields: number; issues: I18nIssue[] } {
  const dir = join(root, 'data', 'groups');
  const issues: I18nIssue[] = [];
  let fields = 0;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const data = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const count = (v: unknown): void => {
      if (isLocalized(v)) fields++;
      else if (Array.isArray(v)) v.forEach(count);
      else if (v && typeof v === 'object') Object.values(v).forEach(count);
    };
    count(data);
    checkValue(data, `data/groups/${f}`, '$', issues);
  }
  issues.push(...checkMessages(join(root, 'lib', 'i18n', 'messages')));
  return { fields, issues };
}

if (process.argv[1] && /check-i18n/.test(process.argv[1])) {
  const r = checkRepo(resolve(process.cwd()));
  console.log(`check:i18n: ${r.fields} localized fields, enabled ${ENABLED.join('/')}, issues ${r.issues.length}`);
  for (const i of r.issues.slice(0, 40)) console.log(`  missing ${i.missing}\t${i.file} ${i.at}`);
  process.exit(r.issues.length ? 1 : 0);
}
