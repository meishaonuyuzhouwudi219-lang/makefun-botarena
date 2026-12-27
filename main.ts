// BotArena make.fun entry packager (Node 22, standard library only).
//
// Packages the offline BotArena web app (game/index.html) and its static
// screenshots (screenshots/) into the grader output directory, then generates
// dossier.json via the vendored make.fun helper so the entry can be validated
// and scored.
//
// Local usage:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Resolve the directory containing main.ts and the destination output folder.
const entryDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Prepare output directories and copy the self-contained game bundle plus any screenshots.
mkdirSync(outputDir, { recursive: true });
cpSync(join(entryDir, 'game'), join(outputDir, 'game'), { recursive: true });

const screenshotsSrc = join(entryDir, 'screenshots');
const screenshotsDst = join(outputDir, 'screenshots');
mkdirSync(screenshotsDst, { recursive: true });
if (existsSync(screenshotsSrc)) {
  cpSync(screenshotsSrc, screenshotsDst, { recursive: true });
}

// Enforce the make.fun entry size, file-count, path-length, and screenshot caps
// when building the submission dossier.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: {
    max: 4,
    max_bytes: 262144,
  },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Build and write dossier.json; surface dossier validation failures cleanly on stderr.
try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`BotArena packaging failed: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
