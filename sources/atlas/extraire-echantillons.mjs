// Lancer : node extraire-echantillons.mjs echantillons.json (le script de construction l'appelle tout seul)
// Extrait quelques exemples réels des 6 pages (lecture seule) pour le prototype Language Atlas
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('../../Cours animés/', import.meta.url));
const D = f => JSON.parse(readFileSync(R + f, 'utf8').match(/const D=(\{.*?\});\s*\n/s)[1]);
const out = { source: 'Extraits des 6 pages Cours animés, ' + new Date().toISOString().slice(0, 10), vocab: {}, cours: {} };
// Vocabulaire : quelques onglets de chaque rubrique, quelques cartes par onglet
const CHOIX = { a: [['a-maison', 8], ['a-salutations', 5]], b: [['b-cuisine', 6]], p: [['p-up', 6]], m: [['m-connecteurs', 5]], f: [['f-familles-1', 4], ['f-familles-2', 3]], sons: [['sons-th', 6]], questions: [['q-restaurant-cafe', 4]] };
for (const L of ['en', 'fr']) {
  const v = D(`${L === 'en' ? 'Anglais/Vocabulaire-EN' : 'Francais/Vocabulaire-FR'}.html`);
  const svg = {};
  const cols = v.cols.filter(c => CHOIX[c.id]).map(c => ({ ...c, themes: CHOIX[c.id].map(([id, n]) => {
    const t = c.themes.find(x => x.id === id); if (!t) return null;
    let w = t.w.slice(0, n);
    if (id === 'a-maison' && !w.some(e => e.k === 'v')) w = [...w.slice(0, n - 1), t.w.find(e => e.k === 'v')];
    w.forEach(e => { if (String(e.p).startsWith('svg:')) svg[e.p.slice(4)] = v.svg[e.p.slice(4)]; });
    return { ...t, w, total: t.w.length };
  }).filter(Boolean), total: c.themes.length }));
  out.vocab[L] = { cible: v.cible, svg, cols, totalCartes: v.cols.reduce((a, c) => a + c.themes.reduce((b, t) => b + t.w.length, 0), 0) };
}
// Grammaire et conjugaison : 2 parties de règle + 1 partie avec exercice, les corrigés renumérotés
const COURS = { 'en-grammaire': 'Anglais/Grammaire-EN', 'en-conjugaison': 'Anglais/Conjugaison-EN', 'fr-grammaire': 'Francais/Grammaire-FR', 'fr-conjugaison': 'Francais/Conjugaison-FR' };
const PARTIES = { 'en-grammaire': [3, 4, 12], 'en-conjugaison': [1, 5, 12], 'fr-grammaire': [3, 7, 11], 'fr-conjugaison': [4, 5, 9] };
for (const [k, f] of Object.entries(COURS)) {
  const d = D(f + '.html');
  const exos = [], map = {};
  const secs = PARTIES[k].map(n => {
    const s = d.secs.find(x => x.n === n);
    const html = s.html.replace(/data-b="(\d+)"/g, (_, b) => { if (!(b in map)) { map[b] = exos.length; exos.push(d.exos[+b]); } return `data-b="${map[b]}"`; });
    return { ...s, html };
  });
  out.cours[k] = { cible: d.cible, page: d.page, emoji: d.emoji, essentiel: d.essentiel, chiffres: d.chiffres, retenir: d.retenir.slice(0, 4), secs, exos,
    total: d.secs.length, plan: d.secs.map(s => ({ n: s.n, court: s.court, emoji: s.emoji })),
    ...(d.G ? { G: [...d.G.filter(g => g.pic).slice(0, 1), ...d.G.filter(g => !g.pic).slice(0, 2)], GQ: d.GQ.slice(0, 8) } : {}) };
}
writeFileSync(process.argv[2], JSON.stringify(out));
const n = L => out.vocab[L].cols.reduce((a, c) => a + c.themes.reduce((b, t) => b + t.w.length, 0), 0);
console.log(`vocab en ${n('en')} cartes, fr ${n('fr')} · ` + Object.entries(out.cours).map(([k, c]) => `${k} ${c.secs.length} parties ${c.exos.length} exercices`).join(' · ') + ` · ${(JSON.stringify(out).length / 1024).toFixed(0)} Ko`);
