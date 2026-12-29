// Northern Stone Curling - entrypoint for the make.fun best-curling-game bounty.
// Runs on Node 22 (TypeScript supported directly). It copies the playable game and
// screenshots into the output directory, then builds dossier.json with the vendored
// make.fun library so the judge can review the entry.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });

const shotsSrc = join(root, 'screenshots');
if (existsSync(shotsSrc)) {
  cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log('Wrote dossier.json and copied game/ + screenshots/ to', outDir);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('Dossier build failed:', err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
