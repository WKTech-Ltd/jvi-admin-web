import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    // `e2e/` est à Playwright.
    dir: '__tests__',
    // Exigée dès l'import de `lib/api.ts`. Aucun serveur ne répond ici.
    env: { NEXT_PUBLIC_API_URL: 'http://localhost:3000' },
  },
});
