// Produit les icônes PNG du site (écran d'accueil du téléphone) à partir de icone.svg :
//   Language-Atlas/icones/icone-{180,192,512}.png
// À relancer seulement si icone.svg change. Utilise un Chrome sans fenêtre (chemin dans la variable CHROME,
// sinon le Chrome de test de Playwright).
// Lancer : node construire-icones.mjs
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const OUT = join(ici, '..', '..', 'Language-Atlas', 'icones');
const CHROME = process.env.CHROME || join(process.env.LOCALAPPDATA || '', 'ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-win64/chrome-headless-shell.exe');
const svg = readFileSync(join(ici, 'icone.svg'), 'utf8');
mkdirSync(OUT, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'icones-'));
try {
  for (const n of [180, 192, 512]) {
    const page = join(tmp, `i${n}.html`);
    writeFileSync(page, `<!DOCTYPE html><html><body style="margin:0;overflow:hidden">${svg.replace('<svg ', `<svg width="${n}" height="${n}" style="display:block" `)}</body></html>`);
    const png = join(OUT, `icone-${n}.png`);
    execFileSync(CHROME, ['--headless', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(tmp, 'profil')}`,
      `--window-size=${n},${n}`, `--screenshot=${png}`, pathToFileURL(page).href], { stdio: 'pipe' });
    const b = readFileSync(png);
    console.log(`icones/icone-${n}.png : ${b.readUInt32BE(16)}×${b.readUInt32BE(20)}, ${(b.length / 1024).toFixed(1)} Ko`);
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
