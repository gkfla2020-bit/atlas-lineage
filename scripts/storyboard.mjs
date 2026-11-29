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
// 이미 떠 있는 개발 서버를 쓰려면 BASE=http://127.0.0.1:3999 node scripts/storyboard.mjs
// (같은 폴더에서는 개발 서버를 둘 띄울 수 없다.) 없으면 스스로 3995 포트에 띄웠다가 내린다.
const PORT = 3995;
const base = process.env.BASE ?? `http://127.0.0.1:${PORT}`;
const srv = process.env.BASE ? null : spawn('npx', ['next', 'dev', '-H', '127.0.0.1', '-p', String(PORT)], { cwd: root, stdio: 'ignore', detached: true });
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

  // S1 질문 카드 → S2 카드의 "See the other 17 lines"(벨) → S3 신호 지도 → S4 선 클릭 → 계보 → 원문
  const tLoad = Date.now();
  await page.goto(`${base}/?concept=case`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.cs-answer.on', { timeout: 12000 });
  log.push(`S1 질문 카드: 열린 뒤 답(Hanwha Ocean)이 보이기까지 ${(Date.now() - tLoad) / 1000}s`);
  await page.waitForTimeout(600);
  await shot('s1-case');
  let t0 = Date.now();
  await page.getByText(/See the other 17 lines/).click();
  await page.waitForTimeout(500);
  await shot('s2-dial-ring');
  await page.waitForSelector('.sg-branch.click', { timeout: 8000 });
  log.push(`S2 카드 → 신호 지도 완성: 벨 포함 ${(Date.now() - t0) / 1000}s, 클릭 1회`);
  await page.waitForTimeout(500);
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
  log.push(`S1→S4 카드에서 원문 기사까지 클릭 3회(카드 CTA, 선, 번호 2), 합계 ${(Date.now() - tLoad) / 1000}s(대기 포함)`);

  // 터미널 첫 화면과 "Trace Daewoo" 한 번으로 근거까지 걸리는 시간
  await page.goto(`${base}/?concept=terminal`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await shot('s1-first-screen');
  t0 = Date.now();
  await page.getByRole('button', { name: /Trace Daewoo/ }).click();
  await page.waitForFunction(() => [...document.querySelectorAll('[aria-live]')].some((e) => /LINEAGE ::/.test(e.textContent || '')), null, { timeout: 8000 }).catch(() => {});
  log.push(`터미널 Trace Daewoo: 클릭 1회, 결과 표시까지 ${(Date.now() - t0) / 1000}s, 출처 ID 포함=${/sed-|en-20/.test(await live())}`);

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
  // S7 2026 도착: 시네마틱 오프닝(전환이 끝난 뒤) → 정지된 한 화면 → 상태 필터 → 한 줄 열기 → 묻기
  await page.waitForSelector('.arrival.intro', { timeout: 9000 }).catch(() => {});
  await page.waitForTimeout(900);
  await shot('s8b1-open-stem');
  await page.waitForTimeout(1400);
  await shot('s8b2-open-branches');
  await page.waitForTimeout(3200);
  await shot('s8b-arrival');
  t0 = Date.now();
  await page.locator('.ar-small button').nth(2).click(); // 행방을 알 수 없는 곳
  await page.waitForTimeout(1200);
  await shot('s8c-state-gap');
  log.push(`도착 화면 상태 필터(기록 없음 5): 클릭 1회, ${(Date.now() - t0) / 1000}s`);
  await page.locator('.ar-small button').nth(2).click();
  await page.waitForTimeout(900);
  await page.locator('.ar-row > button').nth(3).click(); // 대우조선해양
  await page.waitForTimeout(1000);
  await shot('s8d-company-story');
  await page.getByText(/Ask the archive/).first().click();
  await page.waitForTimeout(1200);
  t0 = Date.now();
  await page.getByRole('button', { name: /Where is Daewoo Shipbuilding now/ }).click();
  await page.waitForFunction(() => /Hanwha/.test(document.querySelector('.insp .answer')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
  log.push(`묻기 답변(출처 포함): 클릭 1회, 표시까지 ${(Date.now() - t0) / 1000}s`);
  await page.waitForTimeout(2800);
  await shot('s8e-ask-answer');
  await page.getByRole('button', { name: /Telecom now/ }).click();
  await page.waitForTimeout(2200);
  await shot('s8f-ask-refusal');
} catch (e) {
  log.push('ERROR ' + String(e).slice(0, 300));
} finally {
  await b.close();
  if (srv) { try { process.kill(-srv.pid, 'SIGTERM'); } catch {} }
}
console.log(log.join('\n'));
