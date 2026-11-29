/**
 * 스토리보드 화면 캡처: 영상 장면 순서대로 실제 제품을 조작해 docs/design/storyboard/frames/ 에 저장한다.
 * 사용: node scripts/storyboard.mjs   (개발 서버는 스스로 띄우고 끝나면 내린다. 포트 3995)
 * 화면이 바뀌면 다시 실행해 장면 이미지를 갱신한다. 걸린 시간도 출력한다(첫 방문자 흐름 점검용).
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const out = resolve(root, 'docs/design/storyboard/frames');
mkdirSync(out, { recursive: true });
const PORT = 3995;
const base = `http://127.0.0.1:${PORT}`;
const srv = spawn('npx', ['next', 'dev', '-H', '127.0.0.1', '-p', String(PORT)], { cwd: root, stdio: 'ignore', detached: true });
const up = async () => { try { return (await fetch(base)).ok; } catch { return false; } };
for (let i = 0; i < 120 && !(await up()); i++) await new Promise((r) => setTimeout(r, 500));

const log = [];
const b = await chromium.launch();
try {
  const page = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const shot = (name) => page.screenshot({ path: `${out}/${name}.png` });
  const live = async () => (await page.locator('[aria-live]').allTextContents()).join(' ');
  const typeCmd = async (cmd) => {
    await page.locator('textarea').first().focus();
    await page.keyboard.type(cmd);
    await page.keyboard.press('Enter');
  };
  const clickText = async (loc) => {
    const bb = await loc.boundingBox();
    await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
  };

  // S1 첫 화면(질문 카드), 이어서 터미널 첫 화면과 "Trace Daewoo" 한 번으로 근거까지 걸리는 시간
  await page.goto(`${base}/?concept=case`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(5500);
  await shot('s1-case');
  await page.goto(`${base}/?concept=terminal`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await shot('s1-first-screen');
  let t0 = Date.now();
  await page.getByRole('button', { name: /Trace Daewoo/ }).click();
  await page.waitForFunction(() => /LINEAGE ::/.test(document.body.innerText) || [...document.querySelectorAll('[aria-live]')].some((e) => /LINEAGE ::/.test(e.textContent || '')), null, { timeout: 8000 }).catch(() => {});
  log.push(`S1 Trace Daewoo: 클릭 1회, 결과 표시까지 ${(Date.now() - t0) / 1000}s, 출처 ID 포함=${/sed-|en-20/.test(await live())}`);

  // S2~S4 Dial 1998 → 신호 → 선 클릭 → 계보
  await page.getByText('Dial 1998').first().click();
  await page.waitForTimeout(500);
  await shot('s2-dial-ring');
  await page.waitForTimeout(3800);
  await shot('s3-signal-map');
  t0 = Date.now();
  const tgt = page.locator('.sg-branch .sg-to', { hasText: 'Hanwha Ocean' }).first();
  await clickText(tgt);
  await page.waitForTimeout(1200);
  await shot('s4-lineage');
  log.push(`S4 신호 선 클릭 → 계보: ${(Date.now() - t0) / 1000}s, 클릭 1회`);
  await typeCmd('2'); // 계보 결과의 "2.original article" 번호 선택
  await page.waitForTimeout(1200);
  await shot('s4b-microfilm');
  await page.keyboard.press('Escape');

  // S5 원문 대조
  await page.getByText('Compare the sources').first().click();
  await page.waitForTimeout(800);
  await shot('s5-compare');
  await page.keyboard.press('Escape');

  // S6 정직한 거절
  await typeCmd('TRACE 9999');
  await page.waitForTimeout(900);
  await shot('s6-refusal');

  // S7 PC통신 이야기 화면
  await page.getByRole('button', { name: 'STORY 1999' }).click();
  await page.waitForTimeout(1500);
  await shot('s7-story');

  // S8 2026 전환
  await page.getByRole('button', { name: 'TO 2026' }).click();
  await page.waitForTimeout(1000);
  await shot('s8a-morph');
  await page.waitForTimeout(3500);
  await shot('s8b-dashboard');
} catch (e) {
  log.push('ERROR ' + String(e).slice(0, 300));
} finally {
  await b.close();
  try { process.kill(-srv.pid, 'SIGTERM'); } catch {}
}
console.log(log.join('\n'));
