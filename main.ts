// Wheelwright's Tide — hand-in program (Node 22, standard library only).
//
// The game is the game/ folder beside this file: plain static files a
// desktop browser loads offline, no library and no network request. This
// program copies game/ and screenshots/ to the output directory and writes
// dossier.json there with the vendored make.fun library, which is the
// summary the judge reads. Outside the grader's container, point
// MAKEFUN_OUTPUT_DIR at a scratch folder to rehearse the hand-in:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail here, in words, rather than in the grader: the game entry page
// and every module it loads must be present, and the screenshots must
// be three or four real files inside the size cap. A missing module
// would otherwise hand in a dossier for a game that cannot start.
const requiredGameFiles = [
  'game/index.html',
  'game/src/main.js',
  'game/src/world.js',
  'game/src/render.js',
  'game/src/hud.js',
  'game/src/data.js',
  'game/src/audio.js',
  'game/src/almanac.js',
  'game/src/weatherfx.js',
];
for (const rel of requiredGameFiles) {
  if (!existsSync(join(here, rel))) {
    console.error(`hand-in refused: ${rel} is missing from the entry`);
    process.exit(1);
  }
}
const shotDir = join(here, 'screenshots');
const shots = existsSync(shotDir)
  ? readdirSync(shotDir).filter((name) => /\.(jpe?g|png)$/i.test(name)).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  console.error(`hand-in refused: ${shots.length} screenshots, the bounty wants 3 or 4`);
  process.exit(1);
}
for (const name of shots) {
  const bytes = statSync(join(shotDir, name)).size;
  if (bytes > 262144) {
    console.error(`hand-in refused: screenshots/${name} is ${bytes} bytes, over the 262144 cap`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: more than four screenshots, one over 256 KiB, or a
// game/ tree past its file and byte budgets are refused here first, where
// the refusal can still be read and repaired before submission.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Wheelwright's Tide handed in: dossier.json ${dossier.length} bytes in ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output from the entrant, so a local rehearsal
  // is where a refusal gets read. Print it whole and fail the run.
  console.error(`dossier refused: ${err.message}`);
  process.exitCode = 1;
}
