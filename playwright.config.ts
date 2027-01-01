import { defineConfig } from '@playwright/test';
import { API_URL } from './e2e/fake-api';

const CI = Boolean(process.env.CI);
const ORIGIN = 'http://localhost:5174';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: CI,
  reporter: CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: ORIGIN,
    // Celui de la machine, déjà présent en CI : aucun navigateur à télécharger.
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
  // Toujours un nouveau build : la CSP, le cache des pages et l'adresse de
  // l'API ne sont pas les mêmes en développement.
  webServer: {
    command: 'npm run build && npm start -- -p 5174',
    url: `${ORIGIN}/connexion`,
    env: { NEXT_PUBLIC_API_URL: API_URL },
    timeout: 180_000,
  },
});
