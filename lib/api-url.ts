const EXPECTED =
  'Attendu : une adresse sans chemin, comme http://localhost:3000. La définir dans .env.local (voir .env.example), puis relancer le serveur ou le build.';

function readApiUrl(value: string | undefined): string {
  if (!value) {
    throw new Error(`NEXT_PUBLIC_API_URL est absente. ${EXPECTED}`);
  }
  const url = URL.canParse(value) ? new URL(value) : null;
  // « localhost:3000 » est analysable, mais « localhost: » y est le protocole.
  if (!url || !/^https?:$/.test(url.protocol) || url.pathname !== '/') {
    throw new Error(
      `NEXT_PUBLIC_API_URL est invalide : « ${value} ». ${EXPECTED}`,
    );
  }
  return url.origin;
}

/**
 * Adresse de l'API, sans barre finale ni version : les chemins commencent par
 * `/v1/`. Next.js remplace la variable au build : son nom doit rester écrit
 * en toutes lettres, sans `process.env[nom]`.
 */
export const API_URL = readApiUrl(process.env.NEXT_PUBLIC_API_URL);
