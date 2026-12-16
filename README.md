# Language Atlas : cours d'anglais et de français

Cours animés d'anglais et de français (vocabulaire, grammaire, conjugaison), avec traductions arabes et lecture à voix haute.
Site statique sans framework, pensé d'abord pour le téléphone, utilisable hors ligne.

Site : https://language-atlas-xi.vercel.app

## Construire le site

Il faut Node.js 18 ou plus. Aucune dépendance à installer.

1. Dans `sources/vocab` : `node construire.mjs` (vocabulaire), puis `node construire-cours.mjs` (grammaire, conjugaison).
2. Dans `sources/atlas` : `node construire-atlas.mjs` (les 6 pages, l'accueil, le mode hors ligne), puis `node construire-template.mjs` (modèle de page).

Les pages produites ne se modifient jamais à la main : on change les sources, puis on reconstruit.

## Dossiers

- `Language-Atlas/` : le site publié (accueil `index.html`, `Anglais/`, `Francais/`, `sw.js`, `manifest.webmanifest`, `icones/`).
- `sources/atlas/` : interface (atlas.css, atlas.js, template.html), page d'accueil et mode hors ligne (site.mjs), icônes (icone.svg, construire-icones.mjs).
- `sources/vocab/` et `sources/*.html` : contenus des cours et scripts qui les construisent.
- `Cours animés/` : pages d'origine, d'où viennent les données des pages Atlas.
