// Copie facultative de chaque page construite dans un dossier Google Drive, avec les mêmes sous-dossiers
// que « Cours animés ». Le nom du dossier vient de la variable DRIVE_DOSSIER ou du fichier local
// drive.local.json ({ "dossier": "…" }, ignoré par Git) ; il est cherché dans « Mon Drive » de chaque
// lecteur Google Drive pour ordinateur (G:, H:…). DRIVE=… force un chemin complet. Copie sautée si rien
// n'est trouvé ou si la sortie est redirigée (SORTIE, pages de test).
import { existsSync, copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const local = new URL('./drive.local.json', import.meta.url);
const NOM = process.env.DRIVE_DOSSIER || (existsSync(local) ? JSON.parse(readFileSync(local, 'utf8')).dossier : '');
const trouver = () => {
  if (!NOM) return null;
  for (const l of 'GHIJKLMNOPQRSTUVWXYZEF')
    for (const d of ['Mon Drive', 'My Drive']) {
      const p = `${l}:/${d}/${NOM}`;
      if (existsSync(p)) return p;
    }
  return null;
};
export const DRIVE = process.env.DRIVE || trouver();
const actif = !process.env.SORTIE && !!DRIVE && existsSync(DRIVE);

export function versDrive(source, dossier, nom) {
  if (!actif) return;
  mkdirSync(join(DRIVE, dossier), { recursive: true });
  copyFileSync(source, join(DRIVE, dossier, nom));
}

export function bilanDrive() {
  console.log(actif ? `Drive : pages copiées dans ${DRIVE}` : 'Drive : aucun dossier Drive trouvé sur ce PC, copie sautée');
}
