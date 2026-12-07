// Final RT 04: Turnamen Kampung — hand-in program (Node 22, standard library only).
//
// main.ts copies the game's static files (game/) and the screenshots into the
// output directory and writes /output/dossier.json with the vendored make.fun
// library (vendor/makefun-game.ts). Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program runs twice in grading and both runs must write identical bytes,
// so it does nothing time- or order-dependent: files are copied in sorted
// order and the dossier is a pure function of the files it reads.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps taken from the gate so a local run refuses exactly what the scorer
// would refuse, instead of handing in an entry that cannot be valid.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  const names = readdirSync(sourceDir).sort();
  for (const name of names) {
    cpSync(join(sourceDir, name), join(targetDir, name), { recursive: true });
  }
}

mkdirSync(outputDir, { recursive: true });
if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing — nothing to hand in.');
  process.exitCode = 1;
} else {
  copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
}
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
} else {
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  console.log('dossier.json written.');
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: buildDossier refused the entry: ${err.message}`);
    console.error(
      `main.ts: caps — at most ${DOSSIER_MAX_IMAGES} screenshots of ${DOSSIER_MAX_BYTES} bytes each, ` +
        `game/ at most ${caps.game_max_files} files and ${caps.game_max_bytes} bytes.`,
    );
    process.exitCode = 1;
  } else {
    throw err;
  }
}
