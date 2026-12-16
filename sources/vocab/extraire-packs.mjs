// Lit les 3 packs HTML de Learn-With-Daddy et écrit packs.json (lecture seule sur les packs).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const docs = process.env.LWD_DOCS || join(ici, '..', '..', '..', '..', 'Learn-With-Daddy', 'docs'); // dépôt Learn-With-Daddy à côté du dossier Courses
const CLES = {
  'Mot anglais / English word': 'en',
  'Verbe anglais / English verb': 'en',
  'Question en anglais / English question': 'en',
  'Prononciation simple / Simple pronunciation': 'pron',
  'Traduction francaise / French translation': 'fr',
  'Traduction arabe / Arabic translation': 'ar',
  "Phrase d'exemple en anglais / Example sentence in English": 'ex',
  'Categorie / Category': 'cat',
  'Note personnelle / Personal note': 'note',
  'Description / Description': 'desc',
  'Infinitif / Base form / Base form': 'base',
  'Present / Present': 'present',
  'Passe / Past / Past': 'past',
  'Participe passe / Past participle': 'pp',
  'Forme nominale / Noun form': 'noun',
  'Forme adjectivale / Adjective form': 'adj',
  'Forme adverbiale / Adverb form': 'adv',
  'Situation / Situation': 'situation',
  'Exemple de dialogue / Dialogue example': 'dialogue',
};
const net = s => s.replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/[ \t]+/g, ' ').replace(/\n\s+/g, '\n').trim();

const sortie = {};
for (const [id, fichier] of [['a1', 'Vocab-A1'], ['b1', 'Vocab-B1'], ['questions', 'Questions-Quotidien']]) {
  const html = readFileSync(join(docs, `Learn-With-Daddy-${fichier}-Pack.html`), 'utf8');
  const fiches = [];
  for (const [art] of html.matchAll(/<article[\s\S]*?<\/article>/g)) {
    const f = { kind: /card--verb/.test(art) ? 'verb' : id === 'questions' ? 'question' : 'word' };
    for (const m of art.matchAll(/field__label">([^<]*)<\/div>\s*<div class="field__value[^"]*">([\s\S]*?)<\/div>/g)) {
      const k = CLES[m[1].trim()];
      if (k) f[k] = net(m[2]);
      else (f.autres ??= {})[m[1].trim()] = net(m[2]);
    }
    fiches.push(f);
  }
  sortie[id] = fiches;
  console.log(id, fiches.length, 'fiches', fiches.filter(f => f.autres).length, 'avec champs inconnus');
}
writeFileSync(join(ici, 'packs.json'), JSON.stringify(sortie, null, 1));
