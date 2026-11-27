// Midnight Coop — the entrypoint that hands the game in.
//
// The game itself is game/: plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library, no network request). This
// program stages it into /output (or MAKEFUN_OUTPUT_DIR outside the grader):
// it checks the inputs first, copies game/ and screenshots/ over, writes
// /output/dossier.json with the vendored make.fun library, then reads the
// dossier back and checks it is what the scorer expects before reporting.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_SCHEMA, readGameTree } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes: game/ counts
// beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
const GATE_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

// How many screenshots the bounty wants: 3 or 4 PNG or JPEG renders of the
// game, the first by name the cover.
const SCREENSHOTS_MIN = 3;

// A PNG's first bytes and a JPEG's first bytes, the only two image kinds the
// dossier holds.
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_MAGIC = [0xff, 0xd8, 0xff];

/** Stop the hand-in with a plain reason instead of a stack trace from a copy. */
function fail(message: string): never {
  throw new Error(`midnight-coop: ${message}`);
}

/** Whether bytes start with a magic: a PNG or a JPEG. */
function startsWith(bytes: Buffer, magic: readonly number[]): boolean {
  return bytes.length >= magic.length && magic.every((b, i) => bytes[i] === b);
}

/**
 * The screenshots as the dossier will see them: the image files of screenshots/
 * in name order, each a PNG or JPEG inside its byte cap. Anything else is a
 * hand-in mistake, caught here before the copy instead of by the scorer.
 */
function checkScreenshots(dir: string): { name: string; bytes: number }[] {
  if (!existsSync(dir)) fail('screenshots/: no such directory (the bounty wants 3 or 4 renders of the game)');
  const names = readdirSync(dir)
    .filter((n) => !n.startsWith('.'))
    .sort();
  if (names.length < SCREENSHOTS_MIN) fail(`screenshots/: holds ${names.length} images, the bounty wants at least ${SCREENSHOTS_MIN}`);
  if (names.length > GATE_CAPS.screenshots.max) fail(`screenshots/: holds ${names.length} images, over the ${GATE_CAPS.screenshots.max} allowed`);
  const checked = [];
  for (const name of names) {
    const path = join(dir, name);
    const st = statSync(path);
    if (!st.isFile()) fail(`screenshots/${name}: not a plain file`);
    if (st.size > GATE_CAPS.screenshots.max_bytes) fail(`screenshots/${name}: ${st.size} bytes, over the ${GATE_CAPS.screenshots.max_bytes} allowed`);
    const bytes = readFileSync(path);
    const kind = startsWith(bytes, PNG_MAGIC) ? 'PNG' : startsWith(bytes, JPEG_MAGIC) ? 'JPEG' : null;
    if (kind === null) fail(`screenshots/${name}: neither a PNG nor a JPEG by its first bytes`);
    checked.push({ name, bytes: st.size });
  }
  return checked;
}

// --- pre-flight: the inputs, before anything is copied ---
if (!existsSync(join(here, 'game', 'index.html'))) fail('game/index.html: no such file (a game is a directory of static files, its index.html at its root)');
const shots = checkScreenshots(join(here, 'screenshots'));

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// --- the copy, verified: the staged game must match the source file for file ---
function verifyCopy(): { files: number; bytes: number } {
  const caps = {
    game_max_files: GATE_CAPS.game_max_files,
    game_max_bytes: GATE_CAPS.game_max_bytes,
    game_path_max_bytes: GATE_CAPS.game_path_max_bytes,
  };
  const srcTree = readGameTree(join(here, 'game'), caps);
  const outTree = readGameTree(join(out, 'game'), caps);
  if (srcTree.files.length !== outTree.files.length) {
    fail(`game/: staged ${outTree.files.length} files, the source has ${srcTree.files.length}`);
  }
  for (let i = 0; i < srcTree.files.length; i++) {
    const a = srcTree.files[i]!;
    const b = outTree.files[i]!;
    if (a.path !== b.path || a.bytes !== b.bytes) {
      fail(`game/${a.path}: staged as ${b.path} (${b.bytes} bytes), the source is ${a.bytes} bytes`);
    }
  }
  for (const shot of shots) {
    const staged = readFileSync(join(out, 'screenshots', shot.name));
    const source = readFileSync(join(here, 'screenshots', shot.name));
    if (!staged.equals(source)) fail(`screenshots/${shot.name}: the staged copy differs from the source`);
  }
  return { files: srcTree.files.length, bytes: srcTree.totalBytes };
}
const stagedGame = verifyCopy();

// --- the dossier, written and then read back and checked ---
const dossierBytes = buildDossier(out, {
  text_max_bytes: GATE_CAPS.text_max_bytes,
  screenshots: { max: GATE_CAPS.screenshots.max, max_bytes: GATE_CAPS.screenshots.max_bytes },
  game_max_files: GATE_CAPS.game_max_files,
  game_max_bytes: GATE_CAPS.game_max_bytes,
  game_path_max_bytes: GATE_CAPS.game_path_max_bytes,
});
writeFileSync(join(out, 'dossier.json'), dossierBytes);

const dossier = JSON.parse(new TextDecoder('utf-8').decode(dossierBytes)) as Record<string, unknown>;
if (dossier.schema !== DOSSIER_SCHEMA) fail(`dossier.json: schema ${JSON.stringify(dossier.schema)}, not ${DOSSIER_SCHEMA}`);
if (typeof dossier.text !== 'string' || !dossier.text.startsWith('## Game')) fail('dossier.json: no ## Game text');
if (dossier.cover !== 0) fail(`dossier.json: cover is ${JSON.stringify(dossier.cover)}, not the first screenshot`);
if (!Array.isArray(dossier.images) || dossier.images.length !== shots.length) {
  fail(`dossier.json: holds ${Array.isArray(dossier.images) ? dossier.images.length : 'no'} images, the hand-in has ${shots.length}`);
}
if (dossierBytes.length > DOSSIER_MAX_BYTES) fail(`dossier.json: ${dossierBytes.length} bytes, over the ${DOSSIER_MAX_BYTES} a dossier holds`);

// --- the hand-in, reported ---
console.log(`midnight-coop: handed in to ${out}`);
console.log(`  game: ${stagedGame.files} files, ${stagedGame.bytes} bytes`);
console.log(`  screenshots: ${shots.map((s) => `${s.name} (${s.bytes} bytes)`).join(', ')}`);
console.log(`  dossier: ${dossierBytes.length} bytes, ${Buffer.byteLength(dossier.text as string, 'utf8')} bytes of text, schema ${DOSSIER_SCHEMA}`);
