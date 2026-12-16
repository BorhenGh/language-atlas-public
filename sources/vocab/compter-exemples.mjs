// Compte les fiches sans phrase d'exemple (anglais ou français), par collection
import { readFileSync } from 'node:fs';
const h = readFileSync(new URL('../../Cours animés/Anglais/Vocabulaire.html', import.meta.url), 'utf8');
const j = h.slice(h.indexOf('const D=') + 8, h.indexOf(';\nconst CIBLE'));
const D = JSON.parse(j);
for (const c of D.cols) {
  let n = 0, sansEn = [], sansFr = [];
  for (const t of c.themes) for (const e of t.w) {
    n++;
    if (!e.ex || !e.ex.trim()) sansEn.push(t.id + ':' + e.en);
    if (!e.xf || !e.xf.trim()) sansFr.push(t.id + ':' + e.en);
  }
  console.log(`${c.id} : ${n} fiches · sans exemple anglais ${sansEn.length} · sans exemple français ${sansFr.length}`);
  if (sansEn.length) console.log('  EN :', sansEn.slice(0, 12).join(' | '));
  if (sansFr.length) console.log('  FR :', sansFr.slice(0, 12).join(' | '));
}
