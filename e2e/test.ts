import { test as base, expect, type Page } from '@playwright/test';
import type { AdminRole } from '@/lib/api-types';
import { ME } from './data';
import { connectDevice } from './device';
import { type FakeApi, startFakeApi } from './fake-api';

export { expect };

export const PASSWORD = 'mot-de-passe-de-test';

/** Un champ de mot de passe n'a pas de rôle : `getByRole` ne le trouve pas. */
export const passwordField = (page: Page, label: string) =>
  page.getByLabel(label, { exact: true }).filter({ visible: true });

/** Les deux étapes de la connexion, depuis `/connexion`. */
export async function fillLogin(page: Page) {
  await page.getByRole('textbox', { name: 'Adresse e-mail' }).fill(ME.email);
  await passwordField(page, 'Mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.getByRole('button', { name: 'Utiliser ma passkey' }).click();
  await expect(page.getByRole('navigation', { name: 'Écrans' })).toBeVisible();
}

/** L'écran a tout reçu de l'API, sans échec. */
export async function expectLoaded(page: Page) {
  const loading = page.getByText('Chargement…').filter({ visible: true });
  await expect(loading).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Réessayer' })).toHaveCount(0);
}

interface Fixtures {
  api: FakeApi;
  device: Awaited<ReturnType<typeof connectDevice>>;
  /** Avec une passkey déjà sur l'appareil, jusqu'au premier écran du rôle. */
  logIn: (role?: AdminRole) => Promise<void>;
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

  device: [
    async ({ page }, provide) => provide(await connectDevice(page)),
    { auto: true },
  ],

  logIn: async ({ page, api, device }, provide) => {
    await provide(async (role = 'access_manager') => {
      api.setRole(role);
      api.setPasskey(await device.addPasskey());
      await page.goto('/connexion');
      await fillLogin(page);
    });
  },
});
