import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { SCREENS } from '@/lib/screens';
import { expect, expectLoaded, test } from './test';

/**
 * Le blanc sur l'orange de la maquette : 3,3:1, pour 4,5:1 demandés. Seule
 * exception, à retirer si la maquette change de couleur.
 */
const ACCEPTED = { fgColor: '#ffffff', bgColor: '#fe4f1c' };

/** Les règles automatiques de WCAG 2.2, niveaux A et AA. */
async function expectAccessible(page: Page) {
  await expectLoaded(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const found = violations.flatMap(({ help, nodes }) =>
    nodes
      .filter(
        ({ any }) =>
          !any.some(
            ({ data }) =>
              data?.fgColor === ACCEPTED.fgColor &&
              data.bgColor === ACCEPTED.bgColor,
          ),
      )
      .map(({ html }) => `${help} : ${html}`),
  );
  expect(found).toEqual([]);
}

for (const path of ['/connexion', '/invitation', '/page-inconnue']) {
  test(`la page ${path} est accessible`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectAccessible(page);
  });
}

for (const { path, title } of SCREENS) {
  test(`l’écran « ${title} » est accessible`, async ({ page, logIn }) => {
    await logIn();
    await page
      .getByRole('navigation', { name: 'Écrans' })
      .getByRole('link', { name: title })
      .click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectAccessible(page);
  });
}

test('l’écran de publication est accessible', async ({ page, logIn }) => {
  await logIn('privacy');
  await page.getByRole('link', { name: 'Publier une version' }).click();
  await expect(page.getByRole('radio').first()).toBeVisible();
  await expectAccessible(page);
});

test('une fenêtre ouverte est accessible', async ({ page, logIn }) => {
  await logIn();
  await page.getByRole('button', { name: 'Envoyer une invitation' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectAccessible(page);
});
