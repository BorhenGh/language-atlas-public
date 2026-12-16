// Construit les pages de vocabulaire animées (anglais et français) dans « Cours animés ».
// Lancer : node construire.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { T } from './lecons.mjs';
import SVG from './svg.mjs';
import TECH from './tech.mjs';
import CA1 from './complements-a1.mjs';
import CB1 from './complements-b1.mjs';
import CQ from './complements-questions.mjs';
import AR_TECH from './arabe-tech.mjs';
import AR_LECONS from './arabe-lecons.mjs';
import AR_A1 from './arabe-a1.mjs';
import AR_B1 from './arabe-b1.mjs';
import AR_Q from './arabe-questions.mjs';
import SONS from './sons.mjs';
import { organiser } from './niveaux.mjs';
import { versDrive, bilanDrive } from './drive.mjs';

const ici = dirname(fileURLToPath(import.meta.url));
const racine = process.env.SORTIE || join(ici, '..', '..', 'Cours animés');
const packs = JSON.parse(readFileSync(join(ici, 'packs.json'), 'utf8'));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fr = cat => cat.split(' / ')[0].trim();

// [image, anglais, prononciation, français, arabe, sens, exemple, traduction, astuce]
const carte = ([p, en, pr, frw, ar, d, ex, xf, t]) => ({ p, en, pr, fr: frw, ar, d, ex, xf, t });
const theme = t => ({ id: t.id, name: t.name, src: t.src, note: t.note, w: t.w.map(carte) });

function verifier(nom, liste, comp) {
  if (liste.length !== comp.length) throw new Error(`${nom} : ${liste.length} fiches, ${comp.length} compléments`);
  liste.forEach((f, i) => { if (f.en !== comp[i][0]) throw new Error(`${nom} n° ${i} : ${f.en} ≠ ${comp[i][0]}`); });
}

function pack(id, liste, comp, source) {
  verifier(id, liste, comp);
  const groupes = new Map();
  liste.forEach((f, i) => {
    const verbe = f.kind === 'verb';
    const c = fr(f.cat);
    const cle = (verbe ? 'v:' : 'm:') + c;
    if (!groupes.has(cle)) groupes.set(cle, {
      id: `${id}-${verbe ? 'verbes-' : ''}${slug(c)}`,
      name: verbe ? (c === 'Quotidien' ? 'Verbes du quotidien' : c === 'Professionnel' ? 'Verbes pro' : `Verbes · ${c}`) : c,
      src: source, w: [],
    });
    const e = { p: comp[i][1], en: f.en, pr: f.pron, fr: f.fr, ar: f.ar, ex: f.ex, xf: comp[i][2], t: f.note ? esc(f.note) : '' };
    if (verbe) {
      e.k = 'v';
      e.d = f.desc || '';
      e.f = [f.base, f.past, f.pp].join(' · ');
      e.r = [f.noun && 'nom : ' + f.noun, f.adj && 'adjectif : ' + f.adj, f.adv && 'adverbe : ' + f.adv].filter(Boolean).join(' · ');
    }
    groupes.get(cle).w.push(e);
  });
  return [...groupes.values()];
}

function questions() {
  verifier('questions', packs.questions, CQ);
  const groupes = new Map();
  packs.questions.forEach((f, i) => {
    const c = fr(f.situation);
    if (!groupes.has(c)) groupes.set(c, { id: 'q-' + slug(c), name: c, src: 'Learn With Daddy · questions du quotidien', w: [] });
    groupes.get(c).w.push({ k: 'q', p: CQ[i][1], en: f.en, pr: f.pron, fr: f.fr, ar: f.ar, ex: f.dialogue, xf: `${f.fr} — ${CQ[i][2]}`, t: f.note ? esc(f.note) : '' });
  });
  return [...groupes.values()];
}

// Sons proches : la fiche porte déjà sa phrase arabe (10e champ) ; k:'s' affiche « Le son »
const themeSon = t => ({ id: t.id, name: t.name, src: t.src, note: t.note, son: true, taille: t.taille, homo: !!t.homo,
  w: t.w.map(f => ({ ...carte(f), k: 's', xa: f[9] })) });

const cols = [
  { id: 'tech', name: 'Métier tech', themes: TECH.map(theme) },
  { id: 'sons', name: 'Sons proches', langues: ['en'], themes: SONS.map(themeSon) },
  { id: 'lecons', name: 'Mes leçons', themes: T.filter(t => t.w).map(theme) },
  { id: 'a1', name: 'Pack A1', themes: pack('a1', packs.a1, CA1, 'Learn With Daddy · pack A1') },
  { id: 'b1', name: 'Pack B1', themes: pack('b1', packs.b1, CB1, 'Learn With Daddy · pack B1') },
  { id: 'questions', name: 'Questions', themes: questions() },
];
// Traduction arabe de chaque phrase d'exemple (xa), vérifiée mot par mot
const ARABE = { tech: AR_TECH, lecons: AR_LECONS, a1: AR_A1, b1: AR_B1, questions: AR_Q };
for (const c of cols) {
  if (!ARABE[c.id]) continue;
  const fiches = c.themes.flatMap(t => t.w);
  verifier('arabe ' + c.id, fiches, ARABE[c.id]);
  fiches.forEach((e, i) => { e.xa = c.id === 'questions' ? `${e.ar} — ${ARABE[c.id][i][1]}` : ARABE[c.id][i][1]; });
}
// Rangement final : par niveau (A1-A2, B1-B2, C1-C2), puis verbes + préposition, sons proches et questions
const rangees = organiser(cols, carte);
// une collection ou un onglet avec « langues » n'apparaît que sur ces pages (Sons proches, Verbes irréguliers : page EN)
const pour = cible => rangees.filter(c => !c.langues || c.langues.includes(cible))
  .map(c => ({ ...c, themes: c.themes.filter(t => !t.langues || t.langues.includes(cible)) }))
  .filter(c => c.themes.length);
const compter = l => l.reduce((n, c) => n + c.themes.reduce((m, t) => m + t.w.length, 0), 0);

const modele = readFileSync(join(ici, 'modele.html'), 'utf8');
const LANGUES = {
  en: { dossier: 'Anglais', titre: 'Mon vocabulaire anglais', langue: 'anglaise', voix: 'Sonia', autre: 'fr', lead: "Retourne la carte pour le français, l'arabe et un exemple, écoute la prononciation, puis teste-toi.", autreNom: 'Version française' },
  fr: { dossier: 'Francais', titre: 'Mon vocabulaire français', langue: 'française', voix: 'Denise', autre: 'en', lead: "Les mêmes mots, côté français : retourne la carte pour l'anglais, l'arabe et un exemple, écoute la prononciation, puis teste-toi.", autreNom: 'Version anglaise' },
};
// un nom de fichier par langue (Grammaire-EN.html, Grammaire-FR.html) : les pièces jointes d'un mail se distinguent
const fichier = (page, cible) => `${page}-${cible.toUpperCase()}.html`;
const nav = cible => ['Vocabulaire', 'Grammaire', 'Conjugaison']
  .map(n => `<a href="${fichier(n, cible)}"${n === 'Vocabulaire' ? ' aria-current="page"' : ''}>${n}</a>`).join('');

for (const cible of ['en', 'fr']) {
  const L = LANGUES[cible], A = LANGUES[L.autre];
  const lesCols = pour(cible), nb = compter(lesCols);
  const donnees = JSON.stringify({ cible, svg: SVG, cols: lesCols }).replace(/</g, '\\u003c');
  const html = modele
    .replaceAll('{{TITRE}}', L.titre)
    .replace('{{LEAD}}', esc(L.lead))
    .replace('{{AUTRE_FICHIER}}', `../${A.dossier}/${fichier('Vocabulaire', L.autre)}`)
    .replace('{{AUTRE_NOM}}', L.autreNom)
    .replace('{{AUTRE_LANGUE}}', A.langue)
    .replace('{{LANGUE}}', L.langue)
    .replace('{{VOIX}}', L.voix)
    .replace('{{NAV}}', nav(cible))
    .replace('/*DONNEES*/null', donnees);
  mkdirSync(join(racine, L.dossier), { recursive: true });
  writeFileSync(join(racine, L.dossier, fichier('Vocabulaire', cible)), html);
  versDrive(join(racine, L.dossier, fichier('Vocabulaire', cible)), L.dossier, fichier('Vocabulaire', cible));
  console.log(`${L.dossier}/${fichier('Vocabulaire', cible)} : ${nb} fiches, ${(html.length / 1024).toFixed(0)} Ko`);
}
bilanDrive();
