/** Assez pour que le navigateur ait commencé à lire le fichier. */
const RELEASE_AFTER_MS = 60_000;

/** Enregistre dans les téléchargements un fichier déjà reçu. */
export function saveFile(file: Blob, name: string): void {
  const address = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = address;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(address), RELEASE_AFTER_MS);
}
