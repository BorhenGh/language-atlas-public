// Écrit la liste des phrases d'exemple (n° | mot anglais | exemple anglais), une collection par fichier, pour la traduction arabe
import { readFileSync, writeFileSync } from 'node:fs';
const dest = process.argv[2];
const h = readFileSync(new URL('../../Cours animés/Anglais/Vocabulaire.html', import.meta.url), 'utf8');
const D = JSON.parse(h.slice(h.indexOf('const D=') + 8, h.indexOf(';\nconst CIBLE')));
for (const c of D.cols) {
  const lignes = c.themes.flatMap(t => t.w).map((e, i) => `${i} | ${e.en} | ${e.ex.replace(/\s+/g, ' ')}`);
  writeFileSync(`${dest}/exemples-${c.id}.txt`, lignes.join('\n'));
  console.log(c.id, lignes.length);
}
