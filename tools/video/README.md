# Demo video pipeline

Builds the Devpost demo video from the **real product** (no mock footage), with captions and cards,
and checks it against the contest's video rules.

```
BASE=http://127.0.0.1:3999 node tools/video/build.mjs           # draft (synthetic voice, DRAFT marks)
BASE=http://127.0.0.1:3999 node tools/video/build.mjs --final   # fails while any placeholder remains
```

Output: `out/video/atlas-lineage-demo-draft.mp4` and `out/video/requirements.json` (git-ignored).

## What it checks (Devpost rules, Kiroween 2026 overview)
- Shorter than 3 minutes; 16:9 and at least 720p; has narration audio.
- Shows the project working (scenes are recorded from the running app, with a visible cursor).
- No copyrighted music and no third-party trademarks: the bell is synthesized, all text is ours.
  Review any footage you add (`assets/video/*`) for logos and music.
- Every narration fits its scene; the final build fails while placeholders remain.

## Replace the placeholders (all optional until `--final`)
| File | Purpose |
|---|---|
| `assets/video/S7.mp4` | Real terminal recording: `ssh -p 1998 guest@127.0.0.1`, then `STORY 1999` |
| `assets/video/S9.mp4` | Kiro screen recording (what Kiro did) |
| `assets/narration/S1.wav` ... `S10.wav` | Human narration (wav, m4a, mp3 or aiff). Without it the draft uses a macOS synthetic voice |
| `assets/video/url.txt` | The public URL shown on the closing card |

## Why not Remotion
Remotion requires a paid Company License for for-profit organizations with more than three
employees (see its LICENSE.md). This pipeline uses Playwright, ffmpeg and headless-browser images.

## Scenes
Defined in `scenes.json` (length, caption, narration). Keep the order in sync with
`docs/design/storyboard/storyboard.html`.
