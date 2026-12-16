// Construit les 6 pages complètes Language Atlas :
//   Language-Atlas/{Anglais,Francais}/{Vocabulaire,Grammaire,Conjugaison}-{EN,FR}.html
// Les données pédagogiques sont recopiées telles quelles (même texte JSON) depuis les pages « Cours animés »,
// qui ne sont que lues. Le script vérifie ensuite que les données relues dans chaque page sont identiques.
// Produit aussi le site publié sur Vercel autour des 6 pages (voir site.mjs) : index.html (accueil),
// sw.js (hors ligne), manifest.webmanifest (écran d'accueil du téléphone), robots.txt.
// Lancer : node construire-atlas.mjs   (après node construire.mjs et node construire-cours.mjs dans sources/vocab)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { tete, accueil, cssAccueil, manifeste, robots, serviceWorker, ICONES } from './site.mjs';

const ici = dirname(fileURLToPath(import.meta.url));
const SRC = join(ici, '..', '..', 'Cours animés');
const OUT = join(ici, '..', '..', 'Language-Atlas');
const LANGS = { en: { dossier: 'Anglais', suffix: 'EN', m: 'anglais', f: 'anglaise' }, fr: { dossier: 'Francais', suffix: 'FR', m: 'français', f: 'française' } };
const MODS = { vocabulaire: 'Vocabulaire', grammaire: 'Grammaire', conjugaison: 'Conjugaison' };
const modele = readFileSync(join(ici, 'template.html'), 'utf8');
const css = readFileSync(join(ici, 'atlas.css'), 'utf8'), js = readFileSync(join(ici, 'atlas.js'), 'utf8');

// « Comment travailler » réécrit pour la nouvelle interface ; les autres paragraphes du pied de page d'origine sont gardés
const COMMENT_VOCAB = "Un thème par séance : choisis un niveau puis un thème dans la colonne de gauche (sur tablette et téléphone : dans les rangées du haut). Clique sur une carte : sa fiche montre la traduction, l'arabe, le sens, l'exemple et l'astuce. Écoute le mot et sa phrase, puis coche « Je le connais » quand le mot est acquis. Pour réviser, le bouton « A ع » en haut (ou « Masquer les traductions » dans la fiche) cache les traductions sur toutes les pages : seul le mot reste, et « Afficher la traduction » montre l'autre langue et l'arabe. Passe ensuite en mode Quiz pour vérifier. Le Quiz arabe donne le mot en arabe : retrouve-le parmi les quatre réponses. Le Quiz mélangé (sous la liste des thèmes) tire des mots au hasard dans les niveaux et les thèmes choisis, avec le nombre de questions voulu, jusqu'à tous les mots trouvés. La partie Familles de mots part d'un verbe et donne son nom, son adjectif, son adverbe et le contraire de l'adjectif ; son quiz demande la bonne forme du mot. La recherche, en haut, trouve un mot en anglais, en français ou en arabe. Le bouton des réglages, en haut à droite, choisit la voix et sa vitesse.";
const COMMENT_COURS = g => "Une partie par séance : choisis-la dans la colonne de gauche (sur tablette et téléphone : dans la rangée du haut), lis la règle, écoute les exemples soulignés, puis coche « J'ai compris ». Les flèches ← et → du clavier passent d'une partie à l'autre. Les exercices à trous se corrigent tout de suite, avec un tableau de correction." + (g ? " « Mes leçons » reprend la grammaire des leçons, avec son quiz." : '') + " Le bouton « A ع », en haut, masque les traductions (l'autre langue et l'arabe) sur toutes les pages : touche un texte flou pour le voir. La recherche, en haut, trouve une règle ou un exemple, aussi en arabe. Le bouton des réglages, en haut à droite, choisit la voix et sa vitesse.";

function brut(s, f) { const m = s.match(/const D=(\{.*?\});\s*\n/s); if (!m) throw new Error(f + ' : données introuvables'); return m[1]; }
function pied(s, f, comment) {
  const ft = s.match(/<footer[\s\S]*?<\/footer>/); if (!ft) throw new Error(f + ' : pied de page introuvable');
  const ps = [...ft[0].matchAll(/<p(?: id="nosound" hidden)?>[\s\S]*?<\/p>/g)].map(m => m[0]);
  if (!/^<p>Une? (thème|partie) par séance/.test(ps[0] || '')) throw new Error(f + ' : premier paragraphe inattendu');
  return `  <h2>Comment travailler</h2>\n  <p>${comment}</p>\n  ${ps.slice(1).join('\n  ')}`;
}

// Le logo « LA Language Atlas » ramène à la page d'accueil du site
const MARQUE = '<div class="brand"><span class="brand-mark" aria-hidden="true">LA</span><span class="full">Language Atlas</span>/*BADGE*/</div>';
const MARQUE_LIEN = '<a class="brand" href="../index.html" title="Accueil : tous les cours"><span class="brand-mark" aria-hidden="true">LA</span><span class="full">Language Atlas</span></a>';
if (!modele.includes(MARQUE) || !modele.includes('/*TETE*/')) throw new Error('template.html : logo ou /*TETE*/ introuvable');
const EMOJI = { vocabulaire: '📖', grammaire: '✏️', conjugaison: '⏳' };

const bilan = [], groupes = [], pages = [];
for (const [lang, L] of Object.entries(LANGS)) for (const [mod, M] of Object.entries(MODS)) {
  const rel = `${L.dossier}/${M}-${L.suffix}.html`, src = readFileSync(join(SRC, rel), 'utf8');
  const raw = brut(src, rel), D = JSON.parse(raw), vocab = mod === 'vocabulaire';
  const page = { lang, module: mod };
  const txt = `{"page":${JSON.stringify(page)},"${vocab ? 'vocab' : 'cours'}":{"${vocab ? lang : lang + '-' + mod}":${raw}}}`;
  const emb = txt.replace(/</g, '\\u003c'); // sans « < » dans le script : même valeur JSON, texte sûr dans la page
  const titre = `${M} ${vocab ? L.m : L.f} · Language Atlas`;
  const html = modele
    .replace('/*TITRE*/', () => titre).replace('/*TETE*/', () => tete('../')).replace(MARQUE, () => MARQUE_LIEN)
    .replace('/*PIED*/', () => pied(src, rel, vocab ? COMMENT_VOCAB : COMMENT_COURS(!!D.G)))
    .replace('/*CSS*/', () => css).replace('/*JS*/', () => js).replace('/*DONNEES*/', () => emb);
  // carte de la page d'accueil : chiffres de la page, clé de progression identique à celle de la page
  const cartes = vocab ? D.cols.reduce((a, c) => a + c.themes.reduce((b, t) => b + t.w.length, 0), 0) : 0;
  const nThemes = vocab ? D.cols.reduce((a, c) => a + c.themes.length, 0) : 0;
  if (!vocab && !D.page) throw new Error(rel + ' : D.page manquant (clé de progression)');
  let g = groupes.find(x => x.lang === lang); if (!g) groupes.push(g = { lang, label: lang === 'en' ? 'Anglais' : 'Français', cours: [] });
  g.cours.push(vocab
    ? { href: rel, emoji: EMOJI[mod], label: M, stats: `${cartes} mots · ${nThemes} thèmes`, cle: `vocab-connus-${lang}`, total: cartes, unite: 'mots connus' }
    : { href: rel, emoji: EMOJI[mod], label: M, stats: `${D.secs.length} parties · ${D.exos.length} exercices${D.G ? ` · ${D.G.length} leçons` : ''}`, cle: `cours-compris-${lang}-${D.page}`, total: D.secs.length, unite: 'parties comprises' });
  pages.push(rel);
  // contrôle : les données relues dans la page produite sont identiques à celles de la page d'origine
  const relu = JSON.parse(html.match(/<script type="application\/json" id="donnees">([\s\S]*?)<\/script>/)[1]);
  const pareil = isDeepStrictEqual(vocab ? relu.vocab[lang] : relu.cours[lang + '-' + mod], D);
  if (!pareil) throw new Error(rel + ' : données différentes après copie');
  mkdirSync(join(OUT, L.dossier), { recursive: true });
  writeFileSync(join(OUT, rel), html);
  const n = vocab ? `${D.cols.reduce((a, c) => a + c.themes.reduce((b, t) => b + t.w.length, 0), 0)} cartes, ${D.cols.reduce((a, c) => a + c.themes.length, 0)} thèmes`
    : `${D.secs.length} parties, ${D.exos.length} exercices${D.G ? `, ${D.G.length} leçons, ${D.GQ.length} questions` : ''}`;
  bilan.push(`${rel} : ${n} · ${(html.length / 1024).toFixed(0)} Ko · données identiques`);
}

// Site publié : accueil, manifeste, robots.txt, puis le service worker dont la version suit le contenu de tous les fichiers
writeFileSync(join(OUT, 'index.html'), accueil(groupes, cssAccueil));
writeFileSync(join(OUT, 'manifest.webmanifest'), manifeste());
writeFileSync(join(OUT, 'robots.txt'), robots());
const manque = ICONES.filter(f => !existsSync(join(OUT, f)));
if (manque.length) throw new Error('icônes manquantes : ' + manque.join(', ') + ' (lancer node construire-icones.mjs)');
const fichiers = ['./', 'index.html', ...pages, 'manifest.webmanifest', ...ICONES];
const h = createHash('sha256'); for (const f of fichiers.slice(1)) h.update(readFileSync(join(OUT, f)));
const version = h.digest('hex').slice(0, 12);
writeFileSync(join(OUT, 'sw.js'), serviceWorker(version, fichiers));
bilan.push(`Site : index.html, manifest.webmanifest, robots.txt, sw.js (version ${version}, ${fichiers.length} fichiers gardés hors ligne)`);
console.log(bilan.join('\n'));
