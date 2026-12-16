// Affiche la structure des cours complets (titres de section et classes utilisées)
import { readFileSync } from 'node:fs';
for (const f of ['anglais-cours-grammaire', 'anglais-cours-conjugaison', 'francais-cours-grammaire', 'francais-cours-conjugaison']) {
  const h = readFileSync(new URL(`../${f}.html`, import.meta.url), 'utf8');
  const cls = {};
  for (const m of h.matchAll(/class="([^"]+)"/g)) for (const c of m[1].split(' ')) cls[c] = (cls[c] || 0) + 1;
  console.log(`\n## ${f} (${h.length} car.)`);
  console.log([...h.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()).join(' | '));
  console.log(Object.entries(cls).map(([k, v]) => `${k}:${v}`).join(' '));
}
