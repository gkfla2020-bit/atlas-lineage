// 렌더 전에 한 번: 데이터 추출, 녹화 조각 복사, 합성 음성을 wav로 변환한다.
//   npm run prep   (저장소 루트에서 tools/video/build.mjs를 한 번 돌려 out/video/work 가 있어야 함)
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const here = import.meta.dirname;
const root = resolve(here, '..', '..');
const work = join(root, 'out/video/work');
if (!existsSync(work)) throw new Error('out/video/work 가 없음: 먼저 BASE=... node tools/video/build.mjs 를 실행하세요');
execFileSync('npx', ['tsx', 'tools/remotion/dump-data.ts'], { cwd: root, stdio: 'inherit' });
mkdirSync(join(here, 'public/footage'), { recursive: true });
mkdirSync(join(here, 'public/audio'), { recursive: true });
for (let i = 1; i <= 8; i++) {
  const src = join(work, `S${i}-rec.mp4`);
  if (existsSync(src)) cpSync(src, join(here, 'public/footage', `S${i}.mp4`));
}
const still = join(root, 'docs/design/storyboard/frames/s8b-dashboard.png');
if (existsSync(still)) cpSync(still, join(here, 'public/footage/S8-still.png'));
for (let i = 1; i <= 10; i++) {
  const id = `S${i}`;
  const human = ['wav', 'm4a', 'mp3', 'aiff'].map((e) => join(root, 'assets/narration', `${id}.${e}`)).find(existsSync);
  const src = human ?? join(work, `${id}.aiff`);
  if (!existsSync(src)) { console.warn(`음성 없음: ${id}`); continue; }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-ar', '48000', '-ac', '2', join(here, 'public/audio', `${id}.wav`)]);
}
console.log('prep 완료');
