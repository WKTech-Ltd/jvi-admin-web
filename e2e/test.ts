import { test as base, expect, type Page } from '@playwright/test';
import { type FakeApi, startFakeApi } from './fake-api';

export { expect };

export const PASSWORD = 'mot-de-passe-de-test';

/** Un champ de mot de passe n'a pas de rôle : `getByRole` ne le trouve pas. */
export const passwordField = (page: Page, label: string) =>
  page.getByLabel(label, { exact: true }).filter({ visible: true });

interface Fixtures {
  api: FakeApi;
  /** Fait échouer tout test qui laisse une erreur dans la console. */
  cleanConsole: void;
}

export const test = base.extend<Fixtures>({
  api: [
    async ({ context }, provide) => {
      const api = await startFakeApi(context);
      await provide(api);
      expect(api.unexpected, "appels sans réponse dans l'API").toEqual([]);
    },
    { auto: true },
  ],

  cleanConsole: [
    async ({ page }, provide) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        // Un refus de l'API s'écrit aussi en console : c'est au test d'en juger.
        const refused = message.text().startsWith('Failed to load resource');
        if (message.type() === 'error' && !refused) errors.push(message.text());
      });
      await provide();
      expect(errors, 'erreurs dans la console').toEqual([]);
    },
    { auto: true },
  ],
});
