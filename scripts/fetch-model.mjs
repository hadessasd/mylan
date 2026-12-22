// Downloads the MediaPipe face landmark model into public/models so it's served from your own domain.
// Runs during the Render build. If it fails, the site still works: browsers load the model from Google.
import { existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
const URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const OUT = new globalThis.URL('../public/models/face_landmarker.task', import.meta.url);
try {
  if (existsSync(OUT) && statSync(OUT).size > 1_000_000) { console.log('face model already present'); process.exit(0); }
  mkdirSync(new globalThis.URL('../public/models/', import.meta.url), { recursive: true });
  const r = await fetch(URL);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 1_000_000) throw new Error('file too small');
  writeFileSync(OUT, buf);
  console.log(`face model saved (${(buf.length / 1e6).toFixed(1)} MB)`);
} catch (e) {
  console.warn('Could not download face model, browsers will fetch it from Google instead:', e.message);
}
