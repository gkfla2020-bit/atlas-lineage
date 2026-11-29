# Remotion prototype of the demo video (infographic style)

An **evaluation prototype**. It shows how the demo video looks when built as infographic scenes with
real app recordings inset. It is not the final video.

## Licence (read before using the output)
Remotion is free for individuals, non-profits, organizations with up to three employees, and for
evaluation. A for-profit organization with more than three employees needs a paid Company License
(see Remotion's LICENSE.md). The output of this folder is marked "PROTOTYPE · Remotion (evaluation
use only)". Before publishing a final video made with Remotion, confirm or buy the licence, or
rebuild the same scenes with another tool (`tools/video/` has an ffmpeg-based pipeline without the issue).

## How it works
| Step | Command (from `tools/remotion`) |
|---|---|
| Install | `npm install` |
| Prepare (data from the archive, recorded clips, narration audio) | `npm run prep` (needs `out/video/work` from `tools/video/build.mjs`) |
| Preview | `npm run studio` |
| Render | `npm run render` → `out/video/atlas-lineage-demo-remotion-prototype.mp4` |

- Every number on screen comes from `dump-data.ts` (archive records, `.kiro` file counts, DEVLOG cases), not typed by hand.
- Scenes: question, signal map (18 branches), evidence chain with the original article, SEC vs Seoul Economic Daily, refusal, screen structure, what Kiro did, closing.
- Real app recordings are inset in the infographic so the video still shows the project working (a contest rule).
- Narration is a synthetic draft voice. Put human recordings in `assets/narration/S1.wav` ... `S10.wav` and run `npm run prep` again.
- Rendering uses Playwright's headless Chrome when found (Remotion's own browser closes at launch on this machine); see `remotion.config.ts`.

## Replace later
- Kiro screen recording (the dashed placeholder in the last content scene).
- Real SSH terminal recording (scene "One fact, one screen" currently inserts the web terminal).
- Public URL on the closing card.

## Notes
This follows the team's Remotion approach (React code renders the video) but contains no code from
the internal AI Lens video project, because this repository is going public.
