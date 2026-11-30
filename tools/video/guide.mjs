/**
 * How-to-use video: records one real walk through the product (cursor and click rings visible, step banner on screen).
 * No narration; every step has an English title and a Korean line. Output: out/video/atlas-lineage-how-to-use.mp4 and a chapter list.
 *   BASE=https://d2bj9wyw7f27vv.cloudfront.net node tools/video/guide.mjs      (default: the live site)
 *   BASE=http://127.0.0.1:3999 node tools/video/guide.mjs                      (a local dev server)
 */
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { assertPublicServer } from '../../scripts/lib/private-guard.mjs';

const root = resolve(import.meta.dirname, '..', '..');
const base = (process.env.BASE ?? 'https://d2bj9wyw7f27vv.cloudfront.net').replace(/\/$/, '');
const out = join(root, 'out', 'video');
const work = join(out, 'guide-work');
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const W = 1920, H = 1080;

await assertPublicServer(base);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: work, size: { width: W, height: H } } });
const page = await ctx.newPage();
const t0 = Date.now();
const chapters = [];

await page.addInitScript(() => {
  window.addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = `
      nextjs-portal,[data-nextjs-toast],[data-next-badge-root]{display:none!important}
      #vcur{position:fixed;z-index:2147483647;width:26px;height:26px;margin:-4px 0 0 -4px;pointer-events:none}
      #vcur svg{filter:drop-shadow(0 1px 2px rgba(0,0,0,.7))}
      .vclick{position:fixed;z-index:2147483646;width:40px;height:40px;margin:-20px 0 0 -20px;border:3px solid #3ee8ff;border-radius:50%;pointer-events:none;animation:vc .55s ease-out forwards}
      @keyframes vc{from{transform:scale(.3);opacity:1}to{transform:scale(1.6);opacity:0}}
      #vtag{position:fixed;z-index:2147483645;left:28px;top:20px;font:600 15px/1 ui-monospace,Menlo,monospace;letter-spacing:.12em;color:#f2e6c8;background:rgba(5,6,10,.72);padding:8px 12px;border:1px solid rgba(242,230,200,.35);pointer-events:none}
      #vstep{position:fixed;z-index:2147483645;left:50%;bottom:44px;transform:translateX(-50%);display:flex;gap:18px;align-items:center;max-width:1500px;background:rgba(5,6,10,.86);border:1px solid rgba(242,230,200,.5);padding:14px 26px 14px 16px;pointer-events:none;opacity:0;transition:opacity .35s}
      #vstep.on{opacity:1}
      #vstep .n{font:700 30px/1 ui-monospace,Menlo,monospace;color:#07101f;background:#3ee8ff;padding:10px 14px;min-width:34px;text-align:center}
      #vstep .en{font:600 34px/1.2 "Helvetica Neue",Arial,sans-serif;color:#fff}
      #vstep .ko{font:400 24px/1.3 "Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#cfc8b4;margin-top:4px}`;
    document.head.appendChild(st);
    const c = document.createElement('div');
    c.id = 'vcur';
    c.innerHTML = '<svg width="26" height="26" viewBox="0 0 22 22"><path d="M3 2 L3 17 L7 13 L10 20 L13 19 L10 12 L16 12 Z" fill="#fff" stroke="#000" stroke-width="1.2"/></svg>';
    document.body.appendChild(c);
    const tag = document.createElement('div'); tag.id = 'vtag'; tag.textContent = 'ATLAS LINEAGE · HOW TO USE'; document.body.appendChild(tag);
    const bar = document.createElement('div'); bar.id = 'vstep'; bar.innerHTML = '<div class="n"></div><div><div class="en"></div><div class="ko"></div></div>'; document.body.appendChild(bar);
    window.addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    window.addEventListener('mousedown', (e) => { const r = document.createElement('div'); r.className = 'vclick'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 650); }, true);
    window.__step = (n, en, ko) => { const b = document.getElementById('vstep'); b.classList.remove('on'); setTimeout(() => { b.querySelector('.n').textContent = n; b.querySelector('.en').textContent = en; b.querySelector('.ko').textContent = ko; b.classList.add('on'); }, 380); };
  });
});

const wait = (ms) => page.waitForTimeout(ms);
const step = async (n, en, ko) => { chapters.push({ n, en, ko, at: (Date.now() - t0) / 1000 }); await page.evaluate(([a, b, c]) => window.__step?.(a, b, c), [String(n), en, ko]); await wait(500); };
const moveTo = async (loc, steps = 36) => { const b = await loc.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps }); };
const click = async (loc) => { await moveTo(loc); await wait(350); await page.mouse.down(); await page.mouse.up(); };
const hover = async (loc, ms = 900) => { await moveTo(loc); await wait(ms); };

try {
  await step(1, 'Open the link', '링크를 엽니다. 검은 화면과 한 줄이 지나가면 질문 카드가 열립니다');
  await page.goto(`${base}/?prologue=1`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.cs-answer.on', { timeout: 20000 });
  await wait(1500);

  await step(2, 'Read the answer, with its sources', '질문 카드: 단계마다 서울경제 기사 출처가 붙고, 맨 아래에 지금의 답이 나옵니다');
  await hover(page.locator('.cs-step.on').nth(1), 1400);
  await hover(page.locator('.cs-answer'), 1800);
  await click(page.getByRole('button', { name: /Ask the terminal yourself/ }));
  await wait(1200);

  await step(3, 'Ask in the 1998 terminal', '1998 터미널: 아래 칩을 누르거나 명령을 입력합니다(번호도 됩니다)');
  await click(page.getByRole('button', { name: /WHOIS/ }).first());
  await wait(3800);
  await click(page.getByRole('button', { name: 'STORY 1999' }));
  await wait(4200);

  await step(4, 'Step into 2026', 'TO 2026 칩을 누르면 터미널의 글자가 2026 화면의 이름 자리로 내려앉습니다');
  await click(page.getByRole('button', { name: 'TO 2026' }));
  await page.waitForSelector('.arrival.intro', { timeout: 12000 }).catch(() => {});
  await wait(7500);
  await page.mouse.click(1500, 128); // skip the rest of the opening (a click on the headline area, not on a row)
  await wait(2200);

  await step(5, 'Read one piece', '한 줄을 누르면 그 조각의 사건이 날짜순으로 열리고, 사건마다 원문 링크가 있습니다');
  await hover(page.locator('.ar-row > button').nth(3), 900);
  await click(page.locator('.ar-row > button').nth(3));
  await wait(2800);
  await click(page.getByText(/Read it as 1998 would/));
  await wait(4200);

  await step(6, 'Same record, other way round', '"1998의 방식으로 읽기"를 누르면 같은 기록이 터미널 명령으로 나옵니다. 다시 2026으로 돌아옵니다');
  await click(page.getByRole('tab', { name: /2026/ }));
  await wait(2500);

  await step(7, 'Press a number to filter', '숫자를 누르면 그 상태만 남습니다. 한 번 더 누르면 풀립니다');
  await click(page.locator('.ar-small button').nth(2));
  await wait(2800);
  await click(page.locator('.ar-small button').nth(2));
  await wait(1500);

  await step(8, 'Watch 1998 to 2026', '재생을 누르면 커서가 1998에서 2026까지 훑고, 이름은 마지막 변화 시점에 나타납니다');
  await click(page.locator('.ar-play'));
  await wait(11500);

  await step(9, 'Ask the archive', '아카이브에 묻기: 출처가 있는 답, 기록이 없을 때의 거절, 범위 밖 질문의 거절');
  await click(page.locator('.ar-links button').nth(1));
  await wait(1600);
  await click(page.getByRole('button', { name: /Where is Daewoo Shipbuilding now/ }));
  await wait(5000);
  await click(page.getByRole('button', { name: /Telecom now/ }));
  await wait(3800);
  await click(page.getByRole('button', { name: /market value/ }));
  await wait(3500);

  await step(10, 'Go deeper: the graph and the sources', '그래프와 근거: 회사를 고르면 계보 경로가 켜지고, 사건마다 마이크로필름으로 원문을 읽습니다');
  await click(page.getByRole('tab', { name: /Evidence|근거/ }));
  await wait(800);
  await click(page.locator('.rail-list button').nth(5));
  await wait(3200);
  const film = page.locator('.doc-chip.film').first();
  if (await film.count()) { await click(film); await wait(4200); await page.keyboard.press('Escape'); await wait(800); }

  await step('✓', 'That is the whole flow', '질문 카드 → 1998 터미널 → 2026 도착 → 묻기 → 더 파보기');
  await wait(3000);
} finally {
  const video = await page.video().path();
  await ctx.close();
  await browser.close();
  const mp4 = join(out, 'atlas-lineage-how-to-use.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '0.6', '-i', video, '-vf', 'fps=30,scale=1920:1080', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-an', mp4], { stdio: 'inherit' });
  const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4], { encoding: 'utf8' }).trim());
  const lines = chapters.map((c) => `${new Date(Math.max(0, c.at - 0.6) * 1000).toISOString().slice(14, 19)}  ${c.n}. ${c.en}`);
  writeFileSync(join(out, 'how-to-use-chapters.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  console.log(`\n${mp4}  ${dur.toFixed(1)} s  ${(statSync(mp4).size / 1e6).toFixed(1)} MB`);
}
