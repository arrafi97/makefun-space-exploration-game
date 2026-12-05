// SAMUDRA — hand-in program (Node 22, standard library only).
//
// What it does: copy this repo's game/ and screenshots/ into the output
// directory, then write dossier.json with the kit's vendored buildDossier,
// so the sealed gate can re-derive the same dossier byte for byte. It is
// pure copying: the same input files always produce the same output bytes,
// which is what makes the entry reproducible.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, lstatSync, mkdirSync, openSync, closeSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function isDirectory(path) {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function listDir(path) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    return null;
  }
}

// Walk the output tree the way buildDossier does and collect every
// refusal at once, so a local run reports all problems instead of the
// first one only.
function collectRefusals(root) {
  const refusals = [];
  const fmt = (v) => v.toLocaleString('en-US');
  const gameDir = join(root, 'game');
  if (!isDirectory(gameDir)) {
    refusals.push('game/ is missing or not a directory');
  } else {
    let count = 0;
    let totalBytes = 0;
    let indexBytes = -1;
    const pending = [''];
    while (pending.length > 0) {
      const rel = pending.pop();
      const dir = rel === '' ? gameDir : join(gameDir, rel);
      const entries = listDir(dir);
      if (!entries) {
        refusals.push(`game/${rel === '' ? '' : rel + '/'} cannot be read`);
        continue;
      }
      for (const e of entries) {
        const relPath = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(relPath) > caps.game_path_max_bytes) {
          refusals.push(`game/${relPath}: path is ${fmt(Buffer.byteLength(relPath))} bytes (max ${fmt(caps.game_path_max_bytes)})`);
        }
        count++;
        const full = join(gameDir, relPath);
        const st = lstatSync(full);
        if (st.isDirectory()) pending.push(relPath);
        else if (st.isFile()) {
          totalBytes += st.size;
          if (relPath === 'index.html') indexBytes = st.size;
        } else {
          refusals.push(`game/${relPath} is a link or special file (plain files only)`);
        }
      }
    }
    if (count > caps.game_max_files) refusals.push(`game/ has ${fmt(count)} entries (max ${fmt(caps.game_max_files)})`);
    if (totalBytes > caps.game_max_bytes) refusals.push(`game/ files total ${fmt(totalBytes)} bytes (max ${fmt(caps.game_max_bytes)})`);
    if (indexBytes === -1) refusals.push('game/index.html is missing');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) refusals.push(`game/index.html is ${fmt(indexBytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }
  const shotsDir = join(root, 'screenshots');
  if (!isDirectory(shotsDir)) {
    refusals.push('screenshots/ is missing or not a directory');
  } else {
    const entries = listDir(shotsDir) ?? [];
    const shots = entries.filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort();
    if (shots.length === 0) refusals.push('screenshots/ holds no image');
    const maxShots = Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES);
    if (shots.length > maxShots) refusals.push(`screenshots/ has ${shots.length} files (max ${maxShots})`);
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const maxShotBytes = Math.min(caps.screenshots.max_bytes, DOSSIER_MAX_BYTES);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) refusals.push(`screenshots/${name}: bad name (letters, digits, . _ -)`);
      const full = join(shotsDir, name);
      const size = lstatSync(full).size;
      if (size > maxShotBytes) refusals.push(`screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(full, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const png = head.equals(pngHead);
      const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!png && !jpeg) refusals.push(`screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  return refusals;
}

mkdirSync(out, { recursive: true });
mkdirSync(join(out, 'game'), { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const dossierBytes = lstatSync(join(out, 'dossier.json')).size;
  console.log(`main.ts: wrote dossier.json (${dossierBytes.toLocaleString('en-US')} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const refusals = collectRefusals(out);
  const lines = ['main.ts: no dossier.json written: buildDossier refuses this entry.'];
  for (const r of refusals) lines.push(`  - ${r}`);
  lines.push(`(buildDossier stopped at the first it met: ${err.message})`);
  console.error(lines.join('\n'));
  process.exitCode = 1;
}
