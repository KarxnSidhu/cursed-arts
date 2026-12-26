# Cursed Arts

A gesture playground for a phone camera. The canvas handles particles, impact rings and marks. The hand decoder maps landmarks to the mirrored preview.

Run `node build.mjs`, then `python -m http.server 8000 -d dist`. Open http://localhost:8000 and use the touch controls. A phone connecting remotely needs HTTPS for camera access.

## Optional local files
- For tracking, put the MediaPipe Tasks Vision module in dist/vision/vision_bundle.js, its WASM files in dist/vision/wasm and the hand landmarker model in dist/vision/hand.task.
- The original title art and typeface use dist/city.webp, dist/hand.webp and dist/anton.ttf.
- The build embeds any local voice clips from src/lines. The sound module lists the cue names. The repository excludes the recordings.

The full hosted version is at https://veltrix-limitless-lab.memorablestar16.chatgpt.site.
