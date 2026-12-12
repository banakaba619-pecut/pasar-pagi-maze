// Pasar Pagi: Basket Run — hand-in program for best-maze-game-20261212-1200.
// Node standard library only. Copies this repo's game/ and screenshots/ into
// the output directory (MAKEFUN_OUTPUT_DIR, or /output in the grader) and
// writes dossier.json with the vendored make.fun library, byte for byte the
// way the scorer rebuilds it. The game itself is static files under game/:
// a bright morning-market maze that plays offline in desktop Chrome.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this competition: dossier text budget, at most four
// screenshots of 256 KiB, and the game/ tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Pasar Pagi: game, screenshots and dossier.json written to ' + out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('Pasar Pagi: dossier refused — ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
