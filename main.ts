// Indonesia in Numbers — program hand-in (Node 22, hanya pustaka standar).
// Menyalin app/ dan screenshots/ dari samping berkas ini ke direktori output,
// lalu menulis /output/dossier.json dengan buildDossier dari pustaka make.fun
// yang divendor di vendor/makefun-frontend.ts (jangan diubah: scorer membandingkan
// dossier hasil program ini dengan dossier yang ditulis ulang dari salinan kit).
//
// Di luar grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Batas scorer (lihat RULES.txt): paling banyak 4 screenshot @ 256 KiB,
// app/ paling banyak 993 berkas+direktori dan 16 MiB.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
