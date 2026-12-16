// Découpage par niveau : A1-A2, B1-B2, C1-C2, puis « Verbes + préposition ».
// niveaux.json         : { "<thème d'origine>:<mot anglais>": "A|cuisine" | "B|code" | "C|c-tech" | "P|up" }
// nouvelles-fiches.json : { "c-tech": [fiche à 10 champs…], "p-for": […] } ; le 10e champ est la phrase arabe
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ici = dirname(fileURLToPath(import.meta.url));

const MAX = 75; // au-delà, un thème est coupé en deux onglets

// Onglets de chaque niveau, dans l'ordre. « de » = les thèmes du classement réunis dans cet onglet.
// « note » : texte du « Le savais-tu ? », ou « lecons/<id> » / « tech/<id> » pour reprendre la note d'un ancien thème.
const NIVEAUX = [
  { id: 'a', cle: 'A', name: 'A1-A2', src: 'Niveau A1-A2', themes: [
    { id: 'essentiels', name: 'Essentiels', de: ['essentiels', 'ecole'] },
    { id: 'salutations', name: 'Salutations et politesse', de: ['salutations'], note: '60/a-salutations' },
    { id: 'ordinaux', name: 'Nombres et ordinaux', de: ['ordinaux'], note: 'Les ordinaux se forment avec <b>-th</b> : <b>fourth</b>, <b>tenth</b>, <b>twentieth</b>. Trois exceptions : <b>first</b>, <b>second</b>, <b>third</b>, et aussi pour 21, 22, 23 : <b>twenty-first</b>, <b>twenty-second</b>, <b>twenty-third</b>. Les dates et les siècles se disent avec l’ordinal : <b>the 5th of May</b>, <b>the 21st century</b>.' },
    { id: 'nombres', name: 'Nombres et quantités', de: ['nombres'], note: '60/a-nombres' },
    { id: 'temps', name: 'Temps et dates', de: ['temps'], note: '60/a-temps' },
    { id: 'couleurs', name: 'Couleurs et formes', de: ['couleurs'], note: '60/a-couleurs' },
    { id: 'contraires', name: 'Contraires', de: ['contraires'], note: 'Les adjectifs vont par paires : <b>deep</b> ≠ <b>shallow</b>, <b>full</b> ≠ <b>empty</b>. Chaque fiche donne son contraire dans l’astuce. Beaucoup de contraires se forment avec un préfixe : <b>un</b>lucky, <b>im</b>possible, <b>il</b>legal.' },
    { id: 'pays', name: 'Pays et nationalités', de: ['pays'], note: 'Pays, nationalités et langues prennent une majuscule en anglais : <b>Tunisia</b>, <b>Tunisian</b>, <b>Arabic</b>. Pour dire d’où l’on vient : <b>I’m from Tunisia</b> ou <b>I’m Tunisian</b>.' },
    { id: 'famille', name: 'Famille', de: ['famille'], note: 'lecons/famille' },
    { id: 'relations', name: 'Relations sociales', de: ['relations'], note: '60/a-relations' },
    { id: 'corps-humain', name: 'Corps humain', de: ['corps-humain'], note: '60/a-corps-humain' },
    { id: 'sante', name: 'Santé et sécurité', de: ['corps', 'securite'], note: 'lecons/sante' },
    { id: 'emotions', name: 'Émotions', de: ['emotions'], note: '60/a-emotions' },
    { id: 'personnalite', name: 'Personnalité', de: ['personnalite'], note: '60/a-personnalite' },
    { id: 'maison', name: 'Maison', de: ['maison'], note: 'lecons/chambre' },
    { id: 'bain', name: 'Salle de bain', de: ['bain'], note: 'lecons/bain' },
    { id: 'outils-maison', name: 'Outils de la maison', de: ['outils-maison'], note: '60/a-outils-maison' },
    { id: 'cuisine', name: 'Cuisine', de: ['cuisine'], note: 'lecons/cuisine' },
    { id: 'nourriture', name: 'Nourriture', de: ['nourriture'] },
    { id: 'fruits-legumes', name: 'Fruits et légumes', de: ['fruits-legumes'], note: 'Beaucoup de noms viennent du français : <b>aubergine</b>, <b>courgette</b>, <b>artichoke</b>. L’anglais américain dit souvent autrement : <b>eggplant</b>, <b>zucchini</b>, <b>beet</b>. Les herbes (<b>parsley</b>, <b>mint</b>) sont indénombrables : <b>some parsley</b>.' },
    { id: 'restaurant', name: 'Restaurant et café', de: ['restaurant'], note: '60/a-restaurant' },
    { id: 'vetements', name: 'Vêtements et accessoires', de: ['vetements'], note: 'lecons/vetements' },
    { id: 'magasins', name: 'Magasins', de: ['magasins'], note: 'lecons/magasins' },
    { id: 'argent', name: 'Argent et banque', de: ['argent'], note: '60/a-argent' },
    { id: 'ville', name: 'Ville et transport', de: ['ville'] },
    { id: 'orientation', name: 'Orientation', de: ['orientation'], note: '60/a-orientation' },
    { id: 'voiture', name: 'Voiture et conduite', de: ['voiture'], note: '60/a-voiture' },
    { id: 'vacances', name: 'Vacances', de: ['vacances'], note: '<b>a holiday</b> (anglais britannique) = <b>a vacation</b> (américain). « Être en vacances » = <b>be on holiday</b>, avec <b>on</b>, jamais « in holiday ».' },
    { id: 'papiers', name: 'Papiers et aéroport', de: ['papiers'], note: '60/a-papiers' },
    { id: 'nature', name: 'Nature et météo', de: ['nature'], note: '60/a-nature' },
    { id: 'animaux', name: 'Animaux', de: ['animaux'], note: '60/a-animaux' },
    { id: 'quotidien', name: 'Quotidien', de: ['quotidien', 'travail', 'expressions'] },
    { id: 'etudes', name: 'École et études', de: ['etudes'], note: '60/a-etudes' },
    { id: 'metiers', name: 'Métiers', de: ['metiers'], note: '60/a-metiers' },
    { id: 'sport', name: 'Sport et forme', de: ['sport'], note: '60/a-sport' },
    { id: 'salle-sport', name: 'Musculation et nutrition', de: ['salle-sport'], note: '60/a-salle-sport' },
    { id: 'loisirs', name: 'Loisirs', de: ['loisirs'], note: '60/a-loisirs' },
    { id: 'technologie', name: 'Technologie au quotidien', de: ['technologie'], note: '60/a-technologie' },
  ] },
  { id: 'b', cle: 'B', name: 'B1-B2', src: 'Niveau B1-B2', themes: [
    { id: 'maison', name: 'Maison', de: ['maison', 'bain', 'essentiels'], note: 'lecons/chambre' },
    { id: 'cuisine', name: 'Cuisine', de: ['cuisine', 'nourriture'], note: 'lecons/cuisine' },
    { id: 'famille', name: 'Famille', de: ['famille'], note: 'lecons/famille' },
    { id: 'relations', name: 'Relations humaines', de: ['relations'], note: '60/b-relations' },
    { id: 'sante', name: 'Santé et médecine', de: ['corps', 'medecine'], note: 'lecons/sante' },
    { id: 'medecins', name: 'Médecins et spécialités', de: ['medecins'], note: 'Le nom d’un spécialiste se forme souvent avec <b>-ologist</b> : <b>cardio</b> (cœur) → <b>cardiologist</b>, <b>derma</b> (peau) → <b>dermatologist</b>, <b>neuro</b> (nerfs) → <b>neurologist</b>. L’accent tombe juste avant : car-di-<b>OL</b>-o-gist. <b>a radiologist</b> est le médecin, <b>a radiographer</b> le technicien.' },
    { id: 'vitamines', name: 'Vitamines et carences', de: ['vitamines'], note: 'Quatre vitamines sont liposolubles : <b>A, D, E, K</b> ; la vitamine C et le groupe B sont hydrosolubles. Les maladies de carence portent souvent un nom ancien : <b>scurvy</b> (vitamine C), <b>rickets</b> (vitamine D). Ces fiches apprennent du vocabulaire ; elles ne remplacent pas l’avis d’un médecin.' },
    { id: 'magasins', name: 'Magasins et vêtements', de: ['magasins', 'vetements'], note: 'lecons/magasins' },
    { id: 'expressions', name: 'Quotidien et expressions', de: ['expressions', 'quotidien', 'nature', 'ville', 'ecole'], note: 'lecons/expressions' },
    { id: 'habitudes', name: 'Habitudes et mode de vie', de: ['habitudes'], note: '60/b-habitudes' },
    { id: 'vacances', name: 'Voyages et vacances', de: ['vacances'], note: '<b>travel</b> = voyager, en général. <b>a trip</b> = un voyage précis, avec le retour. <b>a journey</b> = le trajet. On dit <b>a business trip</b>, jamais « a business travel ».' },
    { id: 'culture', name: 'Culture et traditions', de: ['culture'], note: '60/b-culture' },
    { id: 'environnement', name: 'Environnement', de: ['environnement'], note: '60/b-environnement' },
    { id: 'actualites', name: 'Actualités et médias', de: ['actualites'], note: '60/b-actualites' },
    { id: 'organisations', name: 'Organisations internationales', de: ['organisations'], note: 'Les sigles anglais suivent souvent l’ordre inverse du français : <b>the IMF</b> = le FMI, <b>the WHO</b> = l’OMS, <b>an NGO</b> = une ONG. Lus lettre par lettre, ils prennent <b>the</b> (<b>the UN</b>, <b>the EU</b>) ; lus comme un mot, ils n’en prennent pas (<b>NATO</b>, <b>UNESCO</b>, <b>OPEC</b>).' },
    { id: 'abreviations', name: 'Abréviations courantes', de: ['abreviations'], note: 'Britannique : souvent sans point (<b>Mr</b>, <b>Mrs</b>, <b>Dr</b>) ; américain : avec point (<b>Mr.</b>, <b>Mrs.</b>). <b>Mrs.</b> se lit « mi-siz » (<b>Missus</b>) ; <b>Ms.</b> (miz) ne dit pas si la femme est mariée. Trois abréviations latines : <b>e.g.</b> = par exemple, <b>i.e.</b> = c’est-à-dire, <b>etc.</b> = et cetera.' },
    { id: 'reseaux', name: 'Réseaux sociaux', de: ['reseaux'], note: '60/b-reseaux' },
    { id: 'opinions', name: 'Opinions', de: ['opinions'], note: '60/b-opinions' },
    { id: 'communication', name: 'Communication', de: ['communication'], note: '60/b-communication' },
    { id: 'decision', name: 'Prise de décision', de: ['decision'], note: '60/b-decision' },
    { id: 'problemes', name: 'Problèmes et solutions', de: ['problemes'], note: '60/b-problemes' },
    { id: 'experiences', name: 'Expériences de vie', de: ['experiences'], note: '60/b-experiences' },
    { id: 'objectifs', name: 'Objectifs et ambitions', de: ['objectifs'], note: '60/b-objectifs' },
    { id: 'avenir', name: 'Projets et avenir', de: ['avenir'], note: '60/b-avenir' },
    { id: 'travail', name: 'Travail et sécurité', de: ['travail', 'securite'], note: 'lecons/securite' },
    { id: 'chantier', name: 'Chantier et bâtiment', de: ['chantier'], note: '60/b-chantier' },
    { id: 'reunions', name: 'Réunions', de: ['reunions'], note: 'tech/reunions' },
    { id: 'phrases-reunion', name: 'Phrases de réunion', de: ['phrases-reunion'], note: '60/b-phrases-reunion' },
    { id: 'gestion-finance', name: 'Gestion et finance', de: ['gestion-finance'], note: '60/b-gestion-finance' },
    { id: 'entretien', name: 'Entretien', de: ['entretien'], note: 'tech/entretien' },
    { id: 'code', name: 'Code', de: ['code'], note: 'tech/code' },
    { id: 'tests', name: 'Tests', de: ['tests'], note: 'tech/tests' },
    { id: 'devops', name: 'DevOps', de: ['devops'], note: 'tech/devops' },
    { id: 'sigles-tech', name: 'Sigles tech', de: ['sigles-tech'], note: 'Deux façons de lire un sigle : lettre par lettre (<b>CPU</b>, <b>URL</b>, <b>HTML</b>) ou comme un mot (<b>RAM</b>, <b>JSON</b>, <b>SaaS</b>). L’article suit le son : <b>an SSD</b>, <b>an OS</b>, mais <b>a URL</b>, <b>a USB port</b> (« you »). <b>Wi-Fi</b> est un nom de marque, pas un sigle.' },
    { id: 'support', name: 'Support', de: ['support'], note: 'tech/support' },
    { id: 'erp', name: 'ERP', de: ['erp'], note: 'tech/erp' },
    { id: 'crm', name: 'CRM', de: ['crm'], note: 'tech/crm' },
    { id: 'genie', name: 'Gestion de projet', de: ['genie'], note: 'tech/genie' },
  ] },
  { id: 'c', cle: 'C', name: 'C1-C2', src: 'Niveau C1-C2', themes: [
    { id: 'travail', name: 'Vie pro', de: ['c-travail'] },
    { id: 'compro', name: 'Communication professionnelle', de: ['c-compro'], note: '60/c-compro' },
    { id: 'carriere', name: 'Carrière', de: ['c-carriere'] },
    { id: 'leadership', name: 'Leadership', de: ['c-leadership'], note: '60/c-leadership' },
    { id: 'communication', name: 'Négociation et discussion', de: ['c-communication'] },
    { id: 'entreprendre', name: 'Entrepreneuriat', de: ['c-entreprendre'], note: '60/c-entreprendre' },
    { id: 'tech', name: 'Architecture et code', de: ['c-tech'] },
    { id: 'ia', name: 'Intelligence artificielle', de: ['c-ia'], note: '60/c-ia' },
    { id: 'projet', name: 'Projet et stratégie', de: ['c-projet'] },
    { id: 'argent', name: 'Argent et économie', de: ['c-argent'] },
    { id: 'politique', name: 'Politique', de: ['c-politique'], note: '60/c-politique' },
    { id: 'droit', name: 'Droit', de: ['c-droit'], note: 'Le Royaume-Uni et les États-Unis suivent la <b>common law</b> : les décisions des juges (<b>case law</b>) comptent autant que les lois écrites (<b>statutes</b>). La Tunisie et la France suivent le droit civil, fondé sur des codes. Faux amis : <b>jurisprudence</b> = philosophie du droit, <b>a sentence</b> = une peine, <b>an offence</b> = une infraction.' },
    { id: 'societe', name: 'Société', de: ['c-societe'] },
    { id: 'ethique', name: 'Éthique et valeurs', de: ['c-ethique'], note: '60/c-ethique' },
    { id: 'science', name: 'Science et innovation', de: ['c-science'], note: '60/c-science' },
    { id: 'esprit-critique', name: 'Esprit critique', de: ['c-esprit-critique'], note: '60/c-esprit-critique' },
    { id: 'debat', name: 'Débat et argumentation', de: ['c-debat'], note: '60/c-debat' },
    { id: 'abstrait', name: 'Concepts abstraits', de: ['c-abstrait'], note: '60/c-abstrait' },
    { id: 'psychologie', name: 'Psychologie', de: ['c-psychologie'], note: '60/c-psychologie' },
    { id: 'devperso', name: 'Développement personnel', de: ['c-devperso'], note: '60/c-devperso' },
    { id: 'sante', name: 'Santé', de: ['c-sante'] },
    { id: 'maladies', name: 'Maladies', de: ['c-maladies'], note: 'Le suffixe <b>-itis</b> veut dire inflammation : <b>gastritis</b>, <b>bronchitis</b>, <b>tonsillitis</b>. Faux ami : <b>angina</b> = angine de <b>poitrine</b> ; l’angine de la gorge = <b>tonsillitis</b>. Orthographe britannique avec <b>ae</b> / <b>oe</b> : <b>diarrhoea</b>, <b>oesophagitis</b> ; l’américain simplifie : <b>diarrhea</b>.' },
    { id: 'caractere', name: 'Caractère et émotions', de: ['c-caractere'] },
    { id: 'expressions', name: 'Expressions', de: ['c-expressions'] },
  ] },
];

// « Mots outils » : fiches m-… de themes-60.json ; langues : onglet réservé à une page
const MOTS = [
  { id: 'irreguliers', name: 'Verbes irréguliers', langues: ['en'] },
  { id: 'adverbes', name: 'Adverbes' },
  { id: 'connecteurs', name: 'Connecteurs logiques' },
  { id: 'expressions', name: 'Expressions quotidiennes' },
  { id: 'collocations', name: 'Collocations' },
  { id: 'colloc-have', name: 'Collocations : have, take, give' },
  { id: 'colloc-get', name: 'Collocations : get, stay, lose' },
  { id: 'colloc-make', name: 'Collocations : make, do, break' },
  { id: 'verbes-complements', name: 'Verbes + compléments' },
  { id: 'synonymes', name: 'Synonymes et contraires' },
  { id: 'synonymes-2', name: 'Synonymes (suite)' },
];

const PARTICULES = [
  ['up', '… up', '<b>up</b> = vers le haut, ou jusqu’au bout : <b>get up</b> (se lever), <b>use up</b> (tout utiliser), <b>wrap up</b> (conclure).'],
  ['down', '… down', '<b>down</b> = vers le bas, ou moins : <b>sit down</b>, <b>slow down</b>, <b>shut down</b> (arrêter complètement).'],
  ['out', '… out', '<b>out</b> = dehors, ou jusqu’à trouver une solution : <b>go out</b>, <b>find out</b> (découvrir), <b>sort out</b> (régler).'],
  ['on', '… on', '<b>on</b> = sur, ou continuer : <b>put on</b> (mettre un vêtement), <b>carry on</b> (continuer), <b>depend on</b> (dépendre de).'],
  ['off', '… off', '<b>off</b> = séparer, enlever, arrêter : <b>take off</b> (enlever, décoller), <b>turn off</b> (éteindre), <b>call off</b> (annuler).'],
  ['in', '… in / into', '<b>in</b> = entrer, s’inscrire : <b>log in</b>, <b>fill in</b> (remplir). <b>into</b> = vers l’intérieur ou un changement : <b>turn into</b> (devenir).'],
  ['back', '… back', '<b>back</b> = revenir au point de départ : <b>come back</b>, <b>call back</b> (rappeler), <b>pay back</b> (rembourser).'],
  ['over', '… over', '<b>over</b> = par-dessus, ou du début à la fin : <b>get over</b> (se remettre de), <b>go over</b> (relire), <b>take over</b> (reprendre).'],
  ['away', '… away', '<b>away</b> = s’éloigner, faire disparaître : <b>go away</b>, <b>throw away</b> (jeter), <b>put away</b> (ranger).'],
  ['for', '… for', '<b>for</b> = le but ou la chose voulue : <b>wait for</b> (attendre), <b>look for</b> (chercher), <b>pay for</b> (payer). Piège : on dit <b>wait for the bus</b>, jamais « wait the bus ».'],
  ['at', '… at', '<b>at</b> = la cible précise : <b>look at</b> (regarder), <b>laugh at</b> (se moquer de), <b>be good at</b> (être doué en).'],
  ['with', '… with', '<b>with</b> = avec quelqu’un ou quelque chose : <b>agree with</b> (être d’accord avec), <b>deal with</b> (gérer), <b>put up with</b> (supporter).'],
  ['about', '… about', '<b>about</b> = le sujet : <b>talk about</b>, <b>think about</b>, <b>worry about</b> (s’inquiéter de).'],
  ['to', '… to', '<b>to</b> = la direction ou la personne : <b>listen to</b> (écouter), <b>talk to</b>, <b>belong to</b> (appartenir à). Après <b>look forward to</b>, le verbe prend -ing.'],
  ['autres', 'Autres particules', 'Through, across, around, along, by, after… <b>go through</b> (traverser, examiner), <b>get along</b> (s’entendre), <b>look after</b> (s’occuper de).'],
];

const lire = f => JSON.parse(readFileSync(join(ici, f), 'utf8'));

// cols : les collections d'origine (avec les phrases arabes déjà posées) ; carte : [9 champs] → fiche
export function organiser(cols, carte) {
  const K = lire('niveaux.json');
  // fiches à 10 champs : C1-C2 et verbes, puis les leçons du 04/12 (pays, accessoires, maison, médecine, vacances…)
  // puis les 47 thèmes du 07/12 (themes-60.json, notes dans notes-60.json), puis Nature et Animaux (nature-animaux.json),
  // puis les 40 phrases de réunion du 09/12 (reunion-phrases.json), puis Gestion et finance (gestion-finance.json),
  // puis les collocations et la musculation du 09/12 (collocations-2.json, sport-salle.json),
  // puis les posts du 10/12 : voiture, chantier, synonymes, papiers, outils de la maison, animaux et métiers,
  // puis les posts du 16/12 : contraires, fruits et légumes, nombres et ordinaux, organisations internationales, verbes + compléments,
  // puis la suite du 16/12 : chambre, pays arabes, grands nombres, cuisine, hôpital, médecins, vitamines, maladies, abréviations, sigles tech, droit
  const NEUF = {};
  for (const f of ['nouvelles-fiches.json', 'lecons-04-12.json', 'themes-60.json', 'nature-animaux.json', 'reunion-phrases.json', 'gestion-finance.json', 'collocations-2.json', 'sport-salle.json', 'voiture.json', 'chantier.json', 'synonymes-2.json', 'papiers-aeroport.json', 'maison-animaux-metiers.json',
    'contraires.json', 'fruits-legumes.json', 'nombres-ordinaux.json', 'organisations.json', 'verbes-complements.json',
    'enrichissements-a.json', 'cuisine-hopital.json', 'medecins.json', 'vitamines.json', 'maladies.json', 'abreviations.json', 'sigles-tech.json', 'droit.json'])
    for (const [tid, L] of Object.entries(lire(f))) (NEUF[tid] ||= []).push(...L);
  const NOTES60 = lire('notes-60.json');
  const par = { A: {}, B: {}, C: {}, P: {}, M: {} };
  const ajoute = (niv, th, e) => { if (!par[niv]) throw new Error(`niveau inconnu : ${niv}`); (par[niv][th] ||= []).push(e); };
  const vus = new Set();
  // les mots de base d'abord (packs), puis les leçons, puis le métier
  for (const cid of ['a1', 'b1', 'lecons', 'tech']) {
    for (const t of cols.find(c => c.id === cid).themes) for (const e of t.w || []) {
      const id = t.id + ':' + e.en, v = K[id];
      if (!v) throw new Error(`niveaux.json : pas de niveau pour « ${id} »`);
      vus.add(id); e.id = id;
      const [niv, th] = v.split('|'); ajoute(niv, th, e);
    }
  }
  const orphelins = Object.keys(K).filter(id => !vus.has(id));
  if (orphelins.length) throw new Error(`niveaux.json : cartes inconnues : ${orphelins.slice(0, 5).join(', ')}`);
  for (const [tid, L] of Object.entries(NEUF)) {
    // préfixe : a- = A1-A2, b- = B1-B2, c- = C1-C2 (le thème garde son « c- »), p- = verbes + préposition, m- = mots outils
    const niv = { a: 'A', b: 'B', c: 'C', p: 'P', m: 'M' }[tid[0]];
    if (!niv || tid[1] !== '-') throw new Error(`fiches nouvelles : thème « ${tid} » (a-…, b-…, c-…, p-… ou m-…)`);
    for (const f of L) ajoute(niv, niv === 'C' ? tid : tid.slice(2),
      typeof f === 'string' ? { renvoi: f } : { ...carte(f.slice(0, 9)), xa: f[9], id: tid + ':' + f[1] });
  }
  // Renvoi « thème:mot » (ex. "nourriture:apple") : la fiche déjà rangée change d'onglet à cette place.
  // Son id ne change pas, donc la progression enregistrée (vocab-connus-…) reste valable.
  for (const niv of Object.keys(par)) for (const th of Object.keys(par[niv])) {
    if (!par[niv][th].some(e => e.renvoi)) continue;
    par[niv][th] = par[niv][th].flatMap(e => {
      if (!e.renvoi) return [e];
      const i = e.renvoi.indexOf(':'), src = e.renvoi.slice(0, i), mot = e.renvoi.slice(i + 1);
      const S = par[niv][src] || [], pris = S.filter(x => x.en === mot);
      if (!pris.length) throw new Error(`renvoi sans fiche : ${niv}|${e.renvoi}`);
      par[niv][src] = S.filter(x => x.en !== mot);
      return pris;
    });
  }
  const note = n => {
    if (n && n.startsWith('60/')) return NOTES60[n.slice(3)] || '';
    if (!n || !/^(lecons|tech)\//.test(n)) return n;
    const [c, t] = n.split('/');
    return cols.find(x => x.id === c).themes.find(x => x.id === t).note;
  };
  const decoupe = (id, name, src, nt, w) => {
    const parts = Math.ceil(w.length / MAX), taille = Math.ceil(w.length / parts);
    return Array.from({ length: parts }, (_, i) => ({
      id: parts > 1 ? `${id}-${i + 1}` : id, name: parts > 1 ? `${name} ${i + 1}` : name, src, note: nt, w: w.slice(i * taille, (i + 1) * taille),
    }));
  };
  const res = [];
  for (const N of NIVEAUX) {
    const restants = new Set(Object.keys(par[N.cle]));
    const themes = [];
    for (const d of N.themes) {
      // un mot présent dans deux packs (apple, bread…) n'apparaît qu'une fois dans l'onglet
      const vu = new Set();
      const w = d.de.flatMap(x => { restants.delete(x); return par[N.cle][x] || []; })
        .filter(e => { const k = e.en.toLowerCase().replace(/^(a|an|the) /, ''); return !vu.has(k) && vu.add(k); });
      if (w.length) themes.push(...decoupe(`${N.id}-${d.id}`, d.name, N.src, note(d.note), w));
    }
    if (restants.size) throw new Error(`${N.name} : thèmes du classement sans onglet : ${[...restants].join(', ')}`);
    res.push({ id: N.id, name: N.name, themes });
  }
  const inconnues = Object.keys(par.P).filter(p => !PARTICULES.some(([x]) => x === p));
  if (inconnues.length) throw new Error(`particules inconnues : ${inconnues.join(', ')}`);
  res.push({ id: 'p', name: 'Verbes + préposition', themes: PARTICULES.filter(([p]) => par.P[p]).map(([p, name, nt]) =>
    ({ id: 'p-' + p, name, src: 'Verbes à particule et verbes suivis d’une préposition', note: nt, w: par.P[p] })) });
  const motsInconnus = Object.keys(par.M).filter(m => !MOTS.some(x => x.id === m));
  if (motsInconnus.length) throw new Error(`mots outils inconnus : ${motsInconnus.join(', ')}`);
  const mots = MOTS.filter(m => par.M[m.id]).map(m => ({ id: 'm-' + m.id, name: m.name, src: 'Mots outils', note: NOTES60['m-' + m.id] || '', w: par.M[m.id], ...(m.langues && { langues: m.langues }) }));
  if (mots.length) res.push({ id: 'm', name: 'Mots outils', themes: mots });
  // Familles de mots (familles.json, 10/12) : le verbe [anglais, prononciation, français, arabe], puis
  // n (nom), a (adjectif), d (adverbe), c (contraire de l'adjectif) [anglais, français, arabe], x (exemple), t (astuce)
  const famille = f => {
    const ok = (L, n) => Array.isArray(L) && L.length === n && L.every(s => typeof s === 'string' && s.trim());
    if (!ok(f.v, 4) || !['n', 'a', 'd', 'c', 'x'].every(k => ok(f[k], 3))) throw new Error(`familles.json : famille incomplète « ${f.v && f.v[0]} »`);
    return { k: 'f', p: f.p, en: f.v[0], pr: f.v[1], fr: f.v[2], ar: f.v[3], fm: [f.n, f.a, f.d, f.c], ex: f.x[0], xf: f.x[1], xa: f.x[2], t: f.t || '', id: 'f:' + f.v[0] };
  };
  res.push({ id: 'f', name: 'Familles de mots', themes: lire('familles.json').map(o =>
    ({ id: 'f-' + o.id, name: o.name, src: 'Familles de mots', note: o.note, fam: true, w: o.w.map(famille) })) });
  res.push(cols.find(c => c.id === 'sons'), cols.find(c => c.id === 'questions'));
  return res;
}
