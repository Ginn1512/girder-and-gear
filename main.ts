// Girder & Gear, handed in (Node 22, standard library plus the kit's vendored make.fun library).
// The game is the static site in game/ (index.html, style.css and ES modules under game/src/, no
// library, no build step, no network). This program copies game/ and screenshots/ to /output and
// writes /output/dossier.json with buildDossier, the summary the judge reads.
//   Outside the grader: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   Play locally: serve game/ with any static server, e.g. python3 -m http.server -d game 8080
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The gate's own limits: only text_max_bytes shapes the dossier's bytes; the rest refuse what the gate would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
