/**
 * 데모 영상 조립(초안): 실제 제품 화면을 녹화하고, 자막과 카드를 입혀 mp4로 만든다.
 * 사용:
 *   BASE=http://127.0.0.1:3999 node tools/video/build.mjs          초안(합성 음성, DRAFT 표시)
 *   BASE=... node tools/video/build.mjs --final                    최종: 초안 표시가 남으면 실패(요구사항 검사 포함)
 * 결과: out/video/atlas-lineage-demo-draft.mp4 (최종은 atlas-lineage-demo.mp4), out/video/requirements.json
 *
 * 교체 가능한 사용자 자료(있으면 우선 사용):
 *   assets/video/S6.mp4        실제 터미널 SSH 접속 녹화
 *   assets/video/S9.mp4        Kiro 화면 녹화
 *   assets/narration/S1.wav 등  사람 내레이션(wav, m4a, mp3, aiff). 없으면 macOS 합성 음성(초안 전용)
 *   assets/video/url.txt       공개 URL 한 줄(마지막 카드에 표시)
 * 도구: Playwright(녹화, 카드와 자막 이미지), ffmpeg(조립). 외부 음원이나 서비스 로고는 쓰지 않는다.
 * Remotion은 쓰지 않는다: 직원 4명 이상의 영리 조직에는 유료 Company License가 필요하다(공식 LICENSE.md).
 */
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { assertPublicServer, publicEnv } from '../../scripts/lib/private-guard.mjs';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';

const root = resolve(import.meta.dirname, '..', '..');
const FINAL = process.argv.includes('--final');
const out = join(root, 'out', 'video');
const work = join(out, 'work');
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const { scenes } = JSON.parse(readFileSync(join(root, 'tools/video/scenes.json'), 'utf8'));
const W = 1920, H = 1080, FPS = 30;
const log = (...a) => console.log(...a);

// ---------- 서버 ----------
const PORT = 3990;
const base = process.env.BASE ?? `http://127.0.0.1:${PORT}`;
const srv = process.env.BASE ? null : spawn('npx', ['next', 'dev', 'frontend', '-H', '127.0.0.1', '-p', String(PORT)], { cwd: root, stdio: 'ignore', detached: true, env: publicEnv() });
const up = async () => { try { return (await fetch(base)).ok; } catch { return false; } };
for (let i = 0; i < 120 && !(await up()); i++) await new Promise((r) => setTimeout(r, 500));

const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
const probe = (f, entry) => execFileSync('ffprobe', ['-v', 'error', '-show_entries', entry, '-of', 'csv=p=0', f], { encoding: 'utf8' }).trim();
const findAsset = (dir, id, exts) => { const d = join(root, dir); if (!existsSync(d)) return null; const f = readdirSync(d).find((n) => n.startsWith(id + '.') && exts.some((e) => n.endsWith(e))); return f ? join(d, f) : null; };

const browser = await chromium.launch();
try {
  await assertPublicServer(base);
  // ---------- 1) 제품 화면 녹화(S1~S8을 한 번에, 장면마다 길이를 맞춘다) ----------
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: work, size: { width: W, height: H } } });
  const page = await ctx.newPage();
  const created = Date.now();
  await page.addInitScript(() => {
    // 영상에 마우스 포인터와 클릭 표시가 보이도록 한다(녹화는 포인터를 담지 않는다). 개발 서버 표시기는 숨긴다.
    window.addEventListener('DOMContentLoaded', () => {
      const st = document.createElement('style');
      st.textContent = 'nextjs-portal,[data-nextjs-toast],[data-next-badge-root]{display:none!important} #vcur{position:fixed;z-index:2147483647;width:22px;height:22px;margin:-4px 0 0 -4px;pointer-events:none;transition:transform .05s} #vcur svg{filter:drop-shadow(0 1px 2px rgba(0,0,0,.7))} .vclick{position:fixed;z-index:2147483646;width:34px;height:34px;margin:-17px 0 0 -17px;border:3px solid #3ee8ff;border-radius:50%;pointer-events:none;animation:vc .5s ease-out forwards} @keyframes vc{from{transform:scale(.3);opacity:1}to{transform:scale(1.5);opacity:0}}';
      document.head.appendChild(st);
      const c = document.createElement('div');
      c.id = 'vcur';
      c.innerHTML = '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2 L3 17 L7 13 L10 20 L13 19 L10 12 L16 12 Z" fill="#fff" stroke="#000" stroke-width="1.2"/></svg>';
      document.body.appendChild(c);
      window.addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
      window.addEventListener('mousedown', (e) => { const r = document.createElement('div'); r.className = 'vclick'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 600); }, true);
    });
  });

  const moveTo = async (loc, steps = 28) => { const b = await loc.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps }); return b; };
  const clickLoc = async (loc) => { await moveTo(loc); await page.waitForTimeout(250); await page.mouse.down(); await page.mouse.up(); };
  const type = async (text) => { await page.locator('textarea').first().focus(); await page.keyboard.type(text, { delay: 70 }); await page.keyboard.press('Enter'); };

  const actions = {
    // S1: the default entry with the prologue (black, one line, 1998) and then the question card.
    S1: async () => { await page.goto(`${base}/?prologue=1`, { waitUntil: 'networkidle' }); },
    S2: async () => { await clickLoc(page.getByText(/See the other 17 lines/)); },
    S3: async () => { await page.waitForSelector('.sg-branch.click', { timeout: 9000 }); await page.mouse.move(520, 300, { steps: 30 }); },
    S4: async () => {
      await page.waitForTimeout(2500);
      // the signal view ends in 2023 with the names veiled: pick the shipyard's line by its 1998 name
      await clickLoc(page.locator('.sg-branch', { hasText: 'Daewoo Shipbuilding' }).first());
      await page.waitForTimeout(3500);
      await type('2');
    },
    S5: async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(600); await clickLoc(page.getByText('Compare the sources').first()); },
    // S6: the breakup screen on the web (the real SSH recording replaces it: assets/video/S6.mp4)
    S6: async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(700); await clickLoc(page.getByRole('button', { name: 'STORY 1999' })); },
    // S7: TO 2026, the transition, the opening (silent), then the "no record" filter and one opened row
    S7: async () => {
      await clickLoc(page.getByRole('button', { name: 'TO 2026' }));
      await page.waitForSelector('.arrival.intro', { timeout: 9000 }).catch(() => {});
      await page.waitForTimeout(8200);
      await clickLoc(page.locator('.ar-small button').nth(2));
      await page.waitForTimeout(2000);
      await clickLoc(page.locator('.ar-small button').nth(2));
      await page.waitForTimeout(1200);
      await clickLoc(page.locator('.ar-row > button').nth(3));
    },
    // S8: Ask the archive: a cited answer, then a refusal with its reason
    S8: async () => {
      await clickLoc(page.locator('.ar-links button').nth(1));
      await page.waitForTimeout(1500);
      await clickLoc(page.getByRole('button', { name: /Where is Daewoo Shipbuilding now/ }));
      await page.waitForTimeout(6000);
      await clickLoc(page.getByRole('button', { name: /Telecom now/ }));
    },
  };
  const offsets = {};
  let lead = 0;
  let elapsed = 0;
  for (const sc of scenes.filter((s) => s.kind === 'rec')) {
    const t0 = Date.now();
    if (sc.id === 'S1') {
      await actions.S1();
      await page.waitForSelector('.cs-answer.on', { timeout: 12000 });
      lead = (Date.now() - created) / 1000 - 0.1; // 첫 장면 내용이 준비된 시점 이전은 잘라낸다
      // 답이 나타난 순간부터 S1 길이를 센다. 카드 등장 연출(약 4.4초)은 S1 안에 포함되도록 조금 되감는다.
      lead = Math.max(0, lead - 7.6);
    } else {
      await actions[sc.id]();
    }
    const spent = (Date.now() - t0) / 1000;
    const rest = sc.seconds - spent - (sc.id === 'S1' ? 0 : 0);
    if (sc.id !== 'S1' && rest < 0) log(`경고: ${sc.id} 동작이 장면 길이를 ${(-rest).toFixed(1)}초 넘김`);
    if (sc.id === 'S1') {
      await page.waitForTimeout(Math.max(0, (sc.seconds - 7.6) * 1000));
    } else if (rest > 0) await page.waitForTimeout(rest * 1000);
    offsets[sc.id] = elapsed;
    elapsed += sc.seconds;
  }
  await page.waitForTimeout(300);
  const videoPath = await page.video().path();
  await ctx.close();
  log(`녹화 완료: ${elapsed}s, 앞부분 ${lead.toFixed(1)}s 제외`);

  // ---------- 2) 자막, 카드 이미지 ----------
  const shotCtx = await browser.newContext({ viewport: { width: W, height: H } });
  const sp = await shotCtx.newPage();
  const url = existsSync(join(root, 'assets/video/url.txt')) ? readFileSync(join(root, 'assets/video/url.txt'), 'utf8').trim() : '';
  const pending = [];
  const baseCss = `html,body{margin:0;width:${W}px;height:${H}px;font-family:"Helvetica Neue",Arial,"Apple SD Gothic Neo",sans-serif;color:#fff}`;
  const captionHtml = (text, tag) => `<style>${baseCss} body{background:transparent} .bar{position:absolute;left:0;right:0;bottom:70px;display:flex;justify-content:center} .c{background:rgba(5,4,3,.82);border:2px solid #3ee8ff;padding:16px 34px;font-size:40px;font-weight:700;letter-spacing:.2px;max-width:1500px;text-align:center;line-height:1.25} .d{position:absolute;right:28px;top:22px;font-size:22px;font-weight:700;color:#ff6b6b;background:rgba(0,0,0,.6);padding:6px 12px}</style>${text ? `<div class="bar"><div class="c">${text}</div></div>` : ''}${tag ? `<div class="d">${tag}</div>` : ''}`;
  const card = {
    kiro: () => `<style>${baseCss} body{background:#050403} .w{padding:90px 110px} h1{margin:0 0 6px;font-size:64px;color:#ffb43a} h2{margin:0 0 40px;font-size:30px;font-weight:400;color:#9a927c} .g{display:grid;grid-template-columns:1fr 1fr;gap:56px} .row{display:flex;gap:24px;align-items:baseline;margin:0 0 18px} .n{font-size:68px;font-weight:800;color:#3ee8ff;min-width:90px;text-align:right} .l{font-size:34px} .s{font-size:22px;color:#9a927c} .catch{border-left:5px solid #ffb43a;padding:6px 22px;margin:0 0 22px;font-size:28px;line-height:1.35} .catch small{display:block;color:#9a927c;font-size:20px;margin-top:4px}</style><div class="w"><h1>What Kiro did here</h1><h2>Everything below is in the repository's <b>.kiro</b> folder and docs/kiro/README.md</h2><div class="g"><div>
<div class="row"><div class="n">4</div><div class="l">specs<div class="s">requirements before code</div></div></div>
<div class="row"><div class="n">8</div><div class="l">steering files<div class="s">rules the agent must follow</div></div></div>
<div class="row"><div class="n">7</div><div class="l">agent hooks<div class="s">validate on every save</div></div></div>
<div class="row"><div class="n">1</div><div class="l">MCP server, 6 tools<div class="s">the archive as an agent tool</div></div></div>
<div class="row"><div class="n">3</div><div class="l">property-test files<div class="s">fast-check on terminal input</div></div></div></div><div>
<div class="catch">Stopped us from citing a link we never fetched<small>steering rule: never cite an unfetched URL</small></div>
<div class="catch">Stopped us from naming a successor no article states<small>steering rule: never infer a successor</small></div>
<div class="catch">Kept a "founder" claim out of the data: articles say "the late Chairman" or "former Chairman"<small>steering rule: roles follow the source</small></div>
<div class="catch">Held every excerpt to 200 characters<small>validator + save hook</small></div></div></div></div>`,
    close: () => `<style>${baseCss} body{background:#050403;display:flex;align-items:center;justify-content:center;text-align:center} h1{font-size:96px;margin:0;color:#ffb43a} p{font-size:44px;margin:26px 0 0;color:#e8dcc4} small{display:block;margin-top:46px;font-size:26px;color:#9a927c}</style><div><h1>ATLAS Lineage</h1><p>What remains after a name disappears.</p><small>Built at Seoul Economic Daily · Kiroween 2026 · Resurrection</small><small>${url || 'public URL: pending'}</small></div>`,
  };
  const png = async (name, html, transparent) => { await sp.setContent(html); await sp.screenshot({ path: join(work, name), omitBackground: !!transparent }); return join(work, name); };
  if (!url) pending.push('public URL (assets/video/url.txt)');

  // ---------- 3) 장면별 조립 ----------
  const segs = [];
  for (const sc of scenes) {
    const dur = sc.seconds;
    let srcArgs, srcKind;
    const asset = sc.asset ? findAsset('assets/video', sc.asset, ['.mp4', '.mov', '.webm']) : null;
    if (asset) { srcArgs = ['-i', asset]; srcKind = 'asset'; }
    else if (sc.kind === 'rec') {
      const clip = join(work, `${sc.id}-rec.mp4`);
      ff(['-ss', String(lead + offsets[sc.id]), '-t', String(dur), '-i', videoPath, '-vf', `scale=${W}:${H},fps=${FPS}`, '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', clip]);
      srcArgs = ['-i', clip]; srcKind = 'rec';
    } else {
      const img = await png(`${sc.id}-card.png`, card[sc.card]());
      srcArgs = ['-loop', '1', '-framerate', String(FPS), '-t', String(dur), '-i', img]; srcKind = 'card';
    }
    if (sc.asset && !asset) pending.push(`${sc.id} footage (assets/video/${sc.asset}.mp4)`);
    const narrFile = findAsset('assets/narration', sc.id, ['.wav', '.m4a', '.mp3', '.aiff']);
    let narr = narrFile;
    if (!narr) {
      narr = join(work, `${sc.id}.aiff`);
      execFileSync('say', ['-v', 'Samantha', '-o', narr, sc.narration]);
      if (!pending.includes('human narration (assets/narration/S*.wav)')) pending.push('human narration (assets/narration/S*.wav)');
    }
    const ndur = Number(probe(narr, 'format=duration'));
    const tag = FINAL ? '' : `DRAFT · ${sc.id}${sc.asset && !asset ? ' · footage pending' : ''}`;
    const inputs = [...srcArgs];
    let filter = `[0:v]scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,fps=${FPS},format=yuv420p[v0]`;
    let vlabel = 'v0';
    let idx = 1;
    if (sc.caption || tag) {
      const cap = await png(`${sc.id}-cap.png`, captionHtml(sc.caption ?? '', tag), true);
      inputs.push('-loop', '1', '-framerate', String(FPS), '-t', String(dur), '-i', cap);
      filter += `;[${vlabel}][${idx}:v]overlay=0:0:enable='between(t,0.5,${dur - 0.4})'[v1]`;
      vlabel = 'v1'; idx++;
    }
    inputs.push('-i', narr);
    const dl = Math.round((sc.delay ?? 0.6) * 1000);
    filter += `;[${idx}:a]adelay=${dl}|${dl},apad,atrim=0:${dur},aresample=48000,aformat=channel_layouts=stereo[a]`;
    const seg = join(work, `${sc.id}.mp4`);
    ff([...inputs, '-filter_complex', filter, '-map', `[${vlabel}]`, '-map', '[a]', '-t', String(dur), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-r', String(FPS), seg]);
    segs.push({ id: sc.id, seg, dur, ndur, slotOk: ndur + (sc.delay ?? 0.6) <= dur, kind: srcKind });
    log(`${sc.id}: ${dur}s  내레이션 ${ndur.toFixed(1)}s ${ndur + (sc.delay ?? 0.6) <= dur ? 'ok' : '장면보다 김'}  (${srcKind})`);
  }
  const list = join(work, 'list.txt');
  writeFileSync(list, segs.map((s) => `file '${s.seg}'`).join('\n'));
  const outFile = join(out, FINAL ? 'atlas-lineage-demo.mp4' : 'atlas-lineage-demo-draft.mp4');
  ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', outFile]);

  // ---------- 4) 요구사항 검사 ----------
  const dur = Number(probe(outFile, 'format=duration'));
  const [vw, vh] = probe(outFile, 'stream=width,height').split(/\r?\n/)[0].split(',').map(Number);
  const hasAudio = probe(outFile, 'stream=codec_type').includes('audio');
  const checks = [
    { rule: 'Under 3 minutes (Devpost: judges need not watch beyond 3:00)', ok: dur < 180, value: `${dur.toFixed(1)} s` },
    { rule: '16:9, at least 1280x720 (YouTube HD)', ok: vw / vh > 1.77 && vw >= 1280, value: `${vw}x${vh}` },
    { rule: 'Has an audio track (narration); no music is used', ok: hasAudio, value: hasAudio ? 'yes' : 'no' },
    { rule: 'Shows the project working (real product recording)', ok: segs.some((s) => s.kind === 'rec' || s.kind === 'asset'), value: `${segs.filter((s) => s.kind !== 'card').length} scenes` },
    { rule: 'Every narration fits its scene', ok: segs.every((s) => s.slotOk), value: segs.filter((s) => !s.slotOk).map((s) => s.id).join(',') || 'all fit' },
    { rule: 'No third-party trademarks or copyrighted music (none used: synthetic bell, own text)', ok: true, value: 'by construction; review footage you add' },
    { rule: 'Final build has no placeholders', ok: !FINAL || pending.length === 0, value: pending.length ? pending.join('; ') : 'none' },
  ];
  writeFileSync(join(out, 'requirements.json'), JSON.stringify({ file: outFile, final: FINAL, durationSeconds: dur, checks, pending }, null, 2));
  log('\n요구사항 검사');
  for (const c of checks) log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.rule}  [${c.value}]`);
  if (pending.length) log(`\n남은 항목: ${pending.join('; ')}`);
  log(`\n결과: ${outFile} (${(statSync(outFile).size / 1e6).toFixed(1)} MB)`);
  if (FINAL && checks.some((c) => !c.ok)) process.exitCode = 1;
} finally {
  await browser.close();
  if (srv) { try { process.kill(-srv.pid, 'SIGTERM'); } catch {} }
}
