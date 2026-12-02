// Sproutwick — the hand-in program (Node 22, standard library only). The game is this
// directory's game/ folder, plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library and no network request), and the program
// hands it in: it copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json, the summary the judge reads, with the vendored make.fun
// library. Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync, type Dirent } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the others refuse
// an entry the scorer would refuse (more than 4 screenshots or one over 256 KiB; more than
// 993 files in game/ or 48 MiB of game files in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with the cap it is
  // over, and exit 1. The grader keeps a run's output from you, so a local run (above) is
  // where you read this before you submit.
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

/**
 * Every refusal buildDossier would make of the output directory under `caps`, one line
 * each, where buildDossier itself stops at the first: a cap with the path over it and what
 * was measured, or another rule a file breaks. It reads only directory listings, file sizes
 * and each screenshot's first 8 bytes.
 */
function refusalReport(dir: string, caps: DossierCaps, first: DossierError): string {
  const lines: string[] = [`dossier: ${first.message}`];
  const n = (v: number): string => v.toLocaleString('en-US');
  const isDirectory = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };

  // Walk game/ the way buildDossier walks it: every entry counts, sizes add up, and a
  // path longer than the cap is a refusal of its own.
  const treeDir = join(dir, 'game');
  if (!isDirectory(treeDir)) {
    lines.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    let entries = 0;
    let bytes = 0;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      let listing: Dirent[];
      try {
        listing = readdirSync(rel === '' ? treeDir : join(treeDir, rel), { withFileTypes: true });
      } catch {
        lines.push(`dossier: ${rel === '' ? 'game/' : `game/${rel}/`} cannot be read`);
        continue;
      }
      for (const e of listing) {
        entries += 1;
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
          lines.push(`dossier: game/${path} is ${n(Buffer.byteLength(path))} bytes of path, over the ${n(caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)} cap`);
        }
        if (e.isDirectory()) stack.push(path);
        else if (e.isFile()) {
          try {
            bytes += lstatSync(join(treeDir, path)).size;
          } catch {
            lines.push(`dossier: game/${path} cannot be measured`);
          }
        } else {
          lines.push(`dossier: game/${path} is not a file or directory`);
        }
      }
    }
    if (entries > (caps.game_max_files ?? Infinity)) {
      lines.push(`dossier: game/ holds ${n(entries)} entries, over the ${n(caps.game_max_files!)} cap`);
    }
    if (bytes > (caps.game_max_bytes ?? Infinity)) {
      lines.push(`dossier: game/ holds ${n(bytes)} bytes, over the ${n(caps.game_max_bytes!)} cap`);
    }
    // index.html must exist and fit its own cap.
    try {
      const size = lstatSync(join(treeDir, 'index.html')).size;
      if (size > INDEX_HTML_MAX_BYTES) lines.push(`dossier: game/index.html is ${n(size)} bytes, over the ${n(INDEX_HTML_MAX_BYTES)} cap`);
    } catch {
      lines.push('dossier: game/index.html is missing');
    }
  }

  // screenshots/ holds 1..4 images, each a PNG or JPEG under the byte cap.
  const shotsDir = join(dir, 'screenshots');
  const maxImages = caps.screenshots?.max ?? DOSSIER_MAX_IMAGES;
  const maxBytes = caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES;
  if (!isDirectory(shotsDir)) {
    lines.push('dossier: screenshots/ is missing or not a directory');
  } else {
    let images: Dirent[] = [];
    try {
      images = readdirSync(shotsDir, { withFileTypes: true }).filter((e) => e.isFile());
    } catch {
      lines.push('dossier: screenshots/ cannot be read');
    }
    if (images.length === 0) lines.push('dossier: screenshots/ holds no image');
    if (images.length > maxImages) lines.push(`dossier: screenshots/ holds ${images.length} images, over the ${maxImages} cap`);
    for (const image of images) {
      const path = join(shotsDir, image.name);
      let size = 0;
      try {
        size = lstatSync(path).size;
      } catch {
        lines.push(`dossier: screenshots/${image.name} cannot be measured`);
        continue;
      }
      if (size > maxBytes) lines.push(`dossier: screenshots/${image.name} is ${n(size)} bytes, over the ${n(maxBytes)} cap`);
      try {
        const fd = openSync(path, 'r');
        const head = Buffer.alloc(8);
        readSync(fd, head, 0, 8, 0);
        closeSync(fd);
        const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
        const isJpeg = head[0] === 0xff && head[1] === 0xd8;
        if (!isPng && !isJpeg) lines.push(`dossier: screenshots/${image.name} is neither PNG nor JPEG`);
      } catch {
        lines.push(`dossier: screenshots/${image.name} cannot be read`);
      }
    }
  }
  return lines.join('\n');
}
