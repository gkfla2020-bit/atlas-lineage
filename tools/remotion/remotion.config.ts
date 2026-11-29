import { Config } from '@remotion/cli/config';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// 이 환경에서는 Remotion 내려받기 브라우저가 시작 직후 종료된다(Target closed).
// Playwright가 받아 둔 headless shell이 있으면 그것을 쓴다. REMOTION_BROWSER 로 직접 지정할 수도 있다.
const pwRoot = join(homedir(), 'Library/Caches/ms-playwright');
const fromPlaywright = existsSync(pwRoot)
  ? readdirSync(pwRoot)
      .filter((n) => n.startsWith('chromium_headless_shell-'))
      .sort()
      .reverse()
      .map((n) => join(pwRoot, n, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'))
      .find(existsSync)
  : undefined;
const browser = process.env.REMOTION_BROWSER ?? fromPlaywright;
if (browser) Config.setBrowserExecutable(browser);
Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
