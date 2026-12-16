// Affiche la structure des exercices et du corrigé des 4 cours complets
import { readFileSync } from 'node:fs';
const txt = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
for (const f of ['anglais-cours-grammaire', 'anglais-cours-conjugaison', 'francais-cours-grammaire', 'francais-cours-conjugaison']) {
  const h = readFileSync(new URL(`../${f}.html`, import.meta.url), 'utf8');
  console.log(`\n######## ${f}`);
  const i = h.search(/<h2[^>]*>(?:(?!<\/h2>)[\s\S])*R[ée]vise/);
  const fin = h.indexOf('<div class="corrige"');
  const sec = h.slice(i, fin);
  for (const m of sec.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>|<ol class="exo"[^>]*>([\s\S]*?)<\/ol>|<table[^>]*>([\s\S]*?)<\/table>|<p[^>]*>([\s\S]*?)<\/p>/g)) {
    if (m[1]) console.log('H3:', txt(m[1]));
    else if (m[2]) { const li = [...m[2].matchAll(/<li>([\s\S]*?)<\/li>/g)]; console.log(`  OL ${li.length} :`, li.slice(0, 2).map(x => x[1]).join(' || ')); }
    else if (m[3]) { const tr = [...m[3].matchAll(/<tr>([\s\S]*?)<\/tr>/g)]; console.log(`  TABLE ${tr.length} lignes :`, tr.slice(0, 2).map(x => x[1]).join(' || ')); }
    else console.log('  P:', txt(m[4]).slice(0, 140));
  }
  const c = h.slice(fin, h.indexOf('</div>', fin));
  console.log('CORRIGE:', c.slice(0, 1500));
  console.log('ol.exo ailleurs :', (h.slice(0, i).match(/class="exo"/g) || []).length);
}
