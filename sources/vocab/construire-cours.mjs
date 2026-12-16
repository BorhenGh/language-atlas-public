// Construit les pages animées Grammaire et Conjugaison (anglais et français) dans « Cours animés »,
// à partir des 4 cours complets de sources\ : une partie par onglet, trous à remplir corrigés par le corrigé du cours.
// Lancer : node construire-cours.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { G, GQ } from './lecons.mjs';
import { versDrive, bilanDrive } from './drive.mjs';

const ici = dirname(fileURLToPath(import.meta.url));
const sources = join(ici, '..');
const racine = join(ici, '..', '..', 'Cours animés');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const txt = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const COURS = [
  { src: 'anglais-cours-grammaire', cible: 'en', page: 'Grammaire', emoji: '🧩', lecons: true,
    emojis: ['🍎', '🧱', '🏷️', '⚖️', '🔗', '🔀', '❓', '📏', '👤', '🧮', '👥', '📍', '🎯', '🌡️', '🪢', '🏓', '💬', '✍️'],
    // réponses à deux trous que le corrigé donne d'un seul tenant : « bloc:n° » → un morceau par trou
    partage: { '9:5': ['was', 'smaller'], '9:6': ['will be', 'more stable'] },
    lead: "La grammaire anglaise de ton métier, une partie à la fois : la règle, des exemples à écouter, puis des exercices corrigés tout de suite." },
  { src: 'anglais-cours-conjugaison', cible: 'en', page: 'Conjugaison', emoji: '⏰',
    emojis: ['🗂️', '🔁', '▶️', '⏮️', '🌉', '🕰️', '⏪', '🚀', '🚦', '🧍', '🧱', '🛠️', '🤔', '🧭', '🔄', '🗣️', '🌍', '✍️'],
    lead: "Les temps anglais, une partie à la fois : le mot signal, la forme, des exemples à écouter, puis des textes à trous corrigés tout de suite." },
  { src: 'francais-cours-grammaire', cible: 'fr', page: 'Grammaire', emoji: '🧩',
    emojis: ['👫', '🧩', '👍', '🤝', '🔗', '🎨', '🔧', '❓', '👔', '🔤', '👉', '👜', '🚫', '🪢', '🗺️', '💬', '🛠️', '✍️'],
    lead: "La grammaire française du travail et de l'entretien : la règle, des exemples à écouter, puis des exercices corrigés tout de suite." },
  { src: 'francais-cours-conjugaison', cible: 'fr', page: 'Conjugaison', emoji: '⏰',
    emojis: ['🗂️', '▶️', '🕰️', '✅', '🎞️', '⏪', '🚀', '📣', '🤔', '🎯', '🗣️', '🌍', '✍️'],
    partage: { '3:12': ['avait', 'commencé'], '3:13': ['avions', 'corrigé'] },
    lead: "Les temps français, une partie à la fois : la forme, des exemples à écouter, puis des phrases et un texte à trous corrigés tout de suite." },
];
const LANGUES = {
  en: { dossier: 'Anglais', nom: 'Anglais', langue: 'anglaise', voix: 'Sonia', autre: 'fr' },
  fr: { dossier: 'Francais', nom: 'Français', langue: 'française', voix: 'Denise', autre: 'en' },
};
const AUTRE_NOM = { Grammaire: { en: 'Grammaire anglaise', fr: 'Grammaire française' }, Conjugaison: { en: 'Conjugaison anglaise', fr: 'Conjugaison française' } };
// un nom de fichier par langue (Grammaire-EN.html, Grammaire-FR.html) : les pièces jointes d'un mail se distinguent
const fichier = (page, cible) => `${page}-${cible.toUpperCase()}.html`;
const nav = (page, cible) => ['Vocabulaire', 'Grammaire', 'Conjugaison']
  .map(n => `<a href="${fichier(n, cible)}"${n === page ? ' aria-current="page"' : ''}>${n}</a>`).join('');

function entre(h, a, b) {
  const i = h.indexOf(a);
  if (i < 0) throw new Error(`introuvable : ${a}`);
  return h.slice(i + a.length, h.indexOf(b, i + a.length));
}

// Corrigé : « <b>Corrigé, phrases :</b> 1. x · 2. y (note) · 3. a (ou b) » par groupe, séparés par <br>
function lireCorrige(html) {
  return html.split(/<br\s*\/?>/).map(s => s.trim()).filter(Boolean).map(s => {
    const m = s.match(/^<b>([\s\S]*?)<\/b>\s*([\s\S]*)$/);
    if (!m) throw new Error('corrigé illisible : ' + s.slice(0, 80));
    const items = m[2].trim().replace(/\.\s*$/, '').split(/\s+·\s+/).map(e => {
      const x = e.match(/^(\d+)\.\s*([\s\S]*)$/);
      if (!x) throw new Error('réponse illisible : ' + e);
      const alts = [], notes = [];
      const corps = x[2].replace(/\s*\(([^()]*)\)/g, (_, inner) => {
        const t = txt(inner);
        if (/^ou /.test(t)) alts.push(t.slice(3)); else notes.push(inner.trim());
        return '';
      }).trim();
      return { n: +x[1], rep: txt(corps), alts, note: notes.join(' · ') };
    });
    return { label: txt(m[1]).replace(/\s*:$/, ''), items };
  });
}

// Remplace chaque trou (<span class="ligne"></span>) par un champ ; un bloc = une liste, un tableau ou un texte numéroté
// base = nombre de blocs des parties précédentes : les blocs sont numérotés dans tout le cours, comme les groupes du corrigé
function exercices(html, base = 0) {
  const blocs = [];
  let out = '', last = 0, texte = null;
  const IN = (b, i, j) => `<input class="trou" data-b="${b}" data-i="${i}" data-j="${j}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Trou ${i + 1}">`;
  const CORR = b => `<div class="corr" data-b="${b}"></div>`;
  const re = /<h3[\s\S]*?<\/h3>|<ol class="exo"[\s\S]*?<\/ol>|<div class="scroll"><table[\s\S]*?<\/table><\/div>|<p>[\s\S]*?<\/p>/g;
  for (const m of html.matchAll(re)) {
    const t = m[0];
    const estTexte = t.startsWith('<p>') && /<b>\(\d+\)<\/b>&nbsp;<span class="ligne"><\/span>/.test(t);
    if (!estTexte && texte) { out += html.slice(last, m.index).replace(/\s+$/, '') + CORR(texte.b); last = m.index; texte = null; }
    out += html.slice(last, m.index);
    last = m.index + t.length;
    if (t.startsWith('<ol')) {
      const b = base + blocs.length, blancs = [];
      const t2 = t.replace(/<li>([\s\S]*?)<\/li>/g, (_, li) => { const i = blancs.length; let j = 0; const r = li.replace(/<span class="ligne"><\/span>/g, () => IN(b, i, j++)); blancs.push(j); return `<li>${r}</li>`; });
      blocs.push({ b, blancs, titre: '' });
      out += t2 + CORR(b);
    } else if (t.includes('<table') && t.includes('class="ligne"')) {
      const b = base + blocs.length, blancs = [];
      const t2 = t.replace(/<tr>([\s\S]*?)<\/tr>/g, (tr, row) => { if (!row.includes('class="ligne"')) return tr; const i = blancs.length; let j = 0; const r = row.replace(/<span class="ligne"><\/span>/g, () => IN(b, i, j++)); blancs.push(j); return `<tr>${r}</tr>`; });
      blocs.push({ b, blancs });
      out += t2 + CORR(b);
    } else if (estTexte) {
      if (!texte) { texte = { b: base + blocs.length, blancs: [] }; blocs.push(texte); }
      out += t.replace(/<b>\((\d+)\)<\/b>&nbsp;<span class="ligne"><\/span>/g, (_, n) => { const i = +n - 1; texte.blancs[i] = 1; return `<b>(${n})</b>&nbsp;${IN(texte.b, i, 0)}`; });
    } else out += t;
  }
  if (texte) { out += CORR(texte.b); }
  out += html.slice(last);
  return { html: out, blocs };
}

function lire(c) {
  const h = readFileSync(join(sources, c.src + '.html'), 'utf8');
  const titre = txt(entre(h, '<h1>', '</h1>'));
  const chiffres = [...h.matchAll(/<span class="score">([\s\S]*?)<\/span>\s*(?=<span class="score">|<\/div>)/g)].map(m => m[1].trim());
  const essentiel = entre(h, '<div class="essentiel">', '</div>').trim();
  const debut = h.indexOf('</nav>') + 6, fin = h.indexOf('<div class="corrige"');
  const parts = h.slice(debut, fin).split(/<h2><span class="num">/).slice(1);
  const nbSommaire = (entre(h, '<nav class="sommaire">', '</nav>').match(/<li>/g) || []).length;
  if (parts.length !== nbSommaire) throw new Error(`${c.src} : ${parts.length} parties, ${nbSommaire} au sommaire`);
  const groupes = lireCorrige(entre(h, '<div class="corrige">', '</div>'));
  const exos = [];
  let nbBlocs = 0;
  const secs = parts.map((p, k) => {
    const j = p.indexOf('</h2>');
    const head = p.slice(0, j);
    const n = +head.match(/^(\d+)<\/span>/)[1];
    const titreHtml = head.replace(/^\d+<\/span>/, '').replace(/<span class="jours">[\s\S]*?<\/span>/, '').trim();
    let html = p.slice(j + 5).replace(/<!--[\s\S]*?-->/g, '').trim()
      .replace(/<table/g, '<div class="scroll"><table').replace(/<\/table>/g, '</table></div>');
    if (html.includes('class="ligne"')) {
      const r = exercices(html, nbBlocs);
      nbBlocs += r.blocs.length;
      html = r.html;
      r.blocs.forEach((bl, x) => {
        const g = groupes[bl.b];
        if (!g) throw new Error(`${c.src} : bloc ${bl.b} sans corrigé`);
        if (g.items.length !== bl.blancs.length) throw new Error(`${c.src} : bloc ${bl.b} « ${g.label} » : ${bl.blancs.length} trous, ${g.items.length} réponses`);
        exos[bl.b] = { titre: g.label, items: g.items.map((it, i) => {
          const nb = bl.blancs[i], parts2 = it.rep.split(/\s+\/\s+/);
          let rep;
          const fixe = c.partage && c.partage[`${bl.b}:${i + 1}`];
          if (fixe && fixe.length === nb) rep = fixe;
          else if (nb === parts2.length) rep = parts2;
          else if (nb === 1) rep = [it.rep];
          else { console.warn(`  ! ${c.src} bloc ${bl.b} n° ${i + 1} : ${nb} trous pour « ${it.rep} »`); rep = [it.rep, ...Array(nb - 1).fill('')]; }
          return { rep, alts: it.alts, note: it.note };
        }) };
      });
    }
    const court = txt(titreHtml).split(/ : | — /)[0].trim();
    return { id: 'p' + n, n, titre: titreHtml, court: court.length > 30 ? court.slice(0, 28) + '…' : court, emoji: c.emojis[k] || '📘', html };
  });
  if (exos.length !== groupes.length) throw new Error(`${c.src} : ${exos.length} blocs d'exercices, ${groupes.length} groupes au corrigé`);
  const retenir = [...entre(h, '<footer class="revoir">', '</footer>').matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => m[1].trim());
  return { titre, chiffres, essentiel, secs, exos, retenir };
}

const modele = readFileSync(join(ici, 'modele-cours.html'), 'utf8');
for (const c of COURS) {
  const L = LANGUES[c.cible], A = LANGUES[L.autre];
  const d = lire(c);
  const donnees = { cible: c.cible, page: c.page, emoji: c.emoji, essentiel: d.essentiel, chiffres: d.chiffres, secs: d.secs, exos: d.exos, retenir: d.retenir };
  if (c.lecons) Object.assign(donnees, { G, GQ });
  const html = modele
    .replace('{{ONGLET}}', `${L.nom} · ${c.page}`)
    .replace('{{KICKER}}', `${L.nom} · ${c.page}`)
    .replace('{{TITRE}}', esc(d.titre))
    .replace('{{LEAD}}', esc(c.lead))
    .replace('{{AUTRE_FICHIER}}', `../${A.dossier}/${fichier(c.page, L.autre)}`)
    .replace('{{AUTRE_NOM}}', AUTRE_NOM[c.page][L.autre])
    .replace('{{NAV}}', nav(c.page, c.cible))
    .replace('{{LANGUE}}', L.langue)
    .replace('{{VOIX}}', L.voix)
    .replace('/*DONNEES*/null', JSON.stringify(donnees).replace(/</g, '\\u003c'));
  mkdirSync(join(racine, L.dossier), { recursive: true });
  writeFileSync(join(racine, L.dossier, fichier(c.page, c.cible)), html);
  versDrive(join(racine, L.dossier, fichier(c.page, c.cible)), L.dossier, fichier(c.page, c.cible));
  const trous = d.exos.reduce((n, e) => n + e.items.length, 0);
  console.log(`${L.dossier}/${fichier(c.page, c.cible)} : ${d.secs.length} parties, ${trous} trous corrigés, ${(html.length / 1024).toFixed(0)} Ko`);
}
bilanDrive();
