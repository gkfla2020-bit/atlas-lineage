#!/usr/bin/env node
/**
 * ATLAS Lineage submission v3 — Kiro-driven rough product footage.
 *
 * Records the real public app through the Hanwha Ocean judge path. It does not overwrite the old
 * guide or demo builder. The output is raw product footage to cut to docs/submission/video-script-v7.md
 * (it records the screens in an earlier draft's order; the edit follows v7), not the final
 * narrated submission.
 *
 *   BASE=https://al.sedaily.ai node tools/video/record-v3.mjs
 *
 * Output (git-ignored): out/video/atlas-lineage-v3-product-draft.mp4
 */
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { assertPublicServer } from '../../scripts/lib/private-guard.mjs';

const root = resolve(import.meta.dirname, '..', '..');
const base = (process.env.BASE ?? 'https://al.sedaily.ai').replace(/\/$/, '');
const out = join(root, 'out', 'video');
const work = join(out, `v3-work-${Date.now()}`);
mkdirSync(work, { recursive: true });
mkdirSync(out, { recursive: true });

const W = 1280;
const H = 720;
const wait = (page, ms) => page.waitForTimeout(ms);
const chapters = [];
let started = 0;

await assertPublicServer(base);
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: W, height: H },
  recordVideo: { dir: work, size: { width: W, height: H } },
});
const page = await context.newPage();

await page.addInitScript(() => {
  // The rough cut stays public-data-only and shortens repeat dial-up waits without changing the app.
  try {
    localStorage.setItem('atlas.sound', 'off');
    sessionStorage.setItem('atlas.dial.rung', '1');
    sessionStorage.setItem('atlas.prologue.seen', '1');
  } catch {}
  window.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = `
      nextjs-portal,[data-nextjs-toast],[data-next-badge-root]{display:none!important}
      #v3-cursor{position:fixed;z-index:2147483647;width:22px;height:22px;margin:-4px 0 0 -4px;pointer-events:none}
      #v3-cursor svg{filter:drop-shadow(0 1px 2px rgba(0,0,0,.7))}
      .v3-click{position:fixed;z-index:2147483646;width:36px;height:36px;margin:-18px 0 0 -18px;border:3px solid #3ee8ff;border-radius:50%;pointer-events:none;animation:v3click .55s ease-out forwards}
      @keyframes v3click{from{transform:scale(.3);opacity:1}to{transform:scale(1.55);opacity:0}}
      #v3-step{position:fixed;z-index:2147483645;left:50%;bottom:28px;transform:translateX(-50%);max-width:1080px;background:rgba(4,6,12,.9);color:#fff;border:1px solid rgba(242,230,200,.55);padding:12px 22px;font:700 25px/1.25 "Helvetica Neue",Arial,sans-serif;opacity:0;transition:opacity .25s;pointer-events:none;text-align:center}
      #v3-step.on{opacity:1}`;
    document.head.appendChild(style);
    const cursor = document.createElement('div');
    cursor.id = 'v3-cursor';
    cursor.innerHTML = '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2 L3 17 L7 13 L10 20 L13 19 L10 12 L16 12 Z" fill="#fff" stroke="#000" stroke-width="1.2"/></svg>';
    const step = document.createElement('div');
    step.id = 'v3-step';
    document.body.append(cursor, step);
    window.addEventListener('mousemove', (event) => {
      cursor.style.left = `${event.clientX}px`;
      cursor.style.top = `${event.clientY}px`;
    }, true);
    window.addEventListener('mousedown', (event) => {
      const ring = document.createElement('div');
      ring.className = 'v3-click';
      ring.style.left = `${event.clientX}px`;
      ring.style.top = `${event.clientY}px`;
      document.body.appendChild(ring);
      setTimeout(() => ring.remove(), 650);
    }, true);
    window.__atlasVideoStep = (text) => {
      step.classList.remove('on');
      step.textContent = text;
      requestAnimationFrame(() => step.classList.add('on'));
    };
  });
});

const step = async (label) => {
  const at = (Date.now() - started) / 1000;
  chapters.push({ at, label });
  await page.evaluate((text) => window.__atlasVideoStep?.(text), label);
  await wait(page, 450);
};
const moveTo = async (locator, steps = 28) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`Cannot locate visible target: ${locator}`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps });
};
const click = async (locator) => {
  await moveTo(locator);
  await wait(page, 180);
  await page.mouse.down();
  await page.mouse.up();
};
const typeCommand = async (command) => {
  await page.locator('textarea').first().focus();
  await page.keyboard.type(command, { delay: 46 });
  await page.keyboard.press('Enter');
};

let sourceVideo;
try {
  started = Date.now();

  await page.goto(`${base}/?v=old&co=daewoo-shipbuilding&ev=t-dsme-2023-hanwha&lang=en`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.dash-explorer-head h1', { timeout: 20_000 });
  await step('Hanwha Ocean took this name in 2023. Which Daewoo lineage led here?');
  await page.mouse.move(970, 235, { steps: 30 });
  await wait(page, 2800);

  await step('Dial 1998 and ask by today’s name');
  await click(page.getByRole('tab', { name: /1998 THEN/ }));
  await page.waitForSelector('[data-testid="screen-text"]', { timeout: 12_000 });
  await wait(page, 900);
  await typeCommand('WHOIS Hanwha Ocean');
  await wait(page, 3200);

  await step('The answer includes the recorded steps');
  await page.keyboard.press('n');
  await wait(page, 2700);

  await step('Open the evidence from the same terminal');
  await page.keyboard.press('q');
  await wait(page, 350);
  await typeCommand('SOURCE sed-13680252');
  await wait(page, 3200);

  await step('Explorer verifies the same 2023 event');
  await page.goto(`${base}/?v=old&co=daewoo-shipbuilding&ev=t-dsme-2023-hanwha&lang=en`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.dash-explorer-head h1', { timeout: 20_000 });
  await wait(page, 2200);

  const original = page.getByRole('button', { name: /Read the original in the microfilm reader/ });
  if (await original.count()) {
    await step('Microfilm opens the original source');
    await click(original.first());
    await wait(page, 3200);
    await page.keyboard.press('Escape');
    await wait(page, 700);
  }

  await step('The 1999 line drops. Redial 2026.');
  await click(page.getByRole('tab', { name: /1998 THEN/ }));
  await wait(page, 900);
  await typeCommand('STORY 1999');
  await wait(page, 3000);
  await page.keyboard.press('F5');
  await wait(page, 2400);
  await page.waitForSelector('.atlas2026, .arrival, canvas', { timeout: 20_000 }).catch(() => {});
  await wait(page, 6500);

  await step('One record, from the 1998 terminal to the 2026 world');
  await wait(page, 2800);

  sourceVideo = await page.video().path();
} finally {
  await context.close();
  await browser.close();
}

const output = join(out, 'atlas-lineage-v3-product-draft.mp4');
execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error', '-ss', '0.4', '-i', sourceVideo,
  '-vf', `fps=30,scale=${W}:${H}`,
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-an', output,
], { stdio: 'inherit' });

const duration = Number(execFileSync('ffprobe', [
  '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', output,
], { encoding: 'utf8' }).trim());
const chapterText = chapters.map(({ at, label }) => `${at.toFixed(1)}\t${label}`).join('\n') + '\n';
writeFileSync(join(out, 'atlas-lineage-v3-product-draft.txt'), chapterText);

console.log(chapterText.trim());
console.log(`VIDEO ${output}`);
console.log(`DURATION ${duration.toFixed(1)}s`);
console.log(`SIZE ${(statSync(output).size / 1e6).toFixed(1)}MB`);
console.log(`PROVENANCE ${base} · live public server · no fixtures · sound-off fast-redial mode`);
