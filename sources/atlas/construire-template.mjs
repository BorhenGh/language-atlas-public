// Construit Language-Atlas/Language-Atlas-Template.html : un seul fichier autonome
// = template.html + atlas.css + atlas.js + quelques exemples réels extraits des 6 pages (lecture seule).
// Lancer : node construire-template.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const sortie = join(ici, '..', '..', 'Language-Atlas');
mkdirSync(sortie, { recursive: true });
const ech = join(ici, 'echantillons.json');
execFileSync(process.execPath, [join(ici, 'extraire-echantillons.mjs'), ech], { stdio: 'inherit' });
const donnees = readFileSync(ech, 'utf8').replace(/</g, '\\u003c');
const PIED = `  <h2>Ce prototype</h2>
  <p>Une seule interface pour les six pages : anglais et français, vocabulaire, grammaire et conjugaison. Le sélecteur de langue garde le module ouvert ; les onglets de module gardent la langue. L’étiquette à côté des modules indique le fichier qui s’ouvrira dans la version complète.</p>
  <p>Les contenus sont de vrais extraits des pages actuelles : quelques fiches par thème et trois parties par cours, avec leurs exercices et leurs corrigés d’origine. La version complète reprend toutes les données sans les modifier : dossiers Anglais et Francais à côté de ce fichier.</p>
  <p>Les mots cochés et les parties comprises sont gardés sur cet appareil, à part de la progression des pages actuelles. Le son utilise une voix du navigateur (Sonia en anglais, Denise en français dans Edge).</p>`;
const page = readFileSync(join(ici, 'template.html'), 'utf8')
  .replace('/*TITRE*/', 'Language Atlas · prototype universel')
  .replace('/*TETE*/\n', '')
  .replace('/*BADGE*/', '<span class="badge-proto">Prototype</span>')
  .replace('/*PIED*/', () => PIED)
  .replace('/*CSS*/', () => readFileSync(join(ici, 'atlas.css'), 'utf8'))
  .replace('/*JS*/', () => readFileSync(join(ici, 'atlas.js'), 'utf8'))
  .replace('/*DONNEES*/', () => donnees);
writeFileSync(join(sortie, 'Language-Atlas-Template.html'), page);
console.log(`Language-Atlas/Language-Atlas-Template.html : ${(page.length / 1024).toFixed(0)} Ko`);
