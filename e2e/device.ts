import { generateKeyPairSync, randomBytes } from 'node:crypto';
import type { Page } from '@playwright/test';

/**
 * Un appareil à lecteur d'empreinte, simulé par Chromium, qui accepte toujours.
 * Playwright a aussi `context.credentials`, mais il remplace les fonctions du
 * navigateur : nos en-têtes de sécurité ne seraient plus essayés.
 */
export async function connectDevice(page: Page) {
  const chromium = await page.context().newCDPSession(page);
  await chromium.send('WebAuthn.enable');
  const { authenticatorId } = await chromium.send(
    'WebAuthn.addVirtualAuthenticator',
    {
      options: {
        protocol: 'ctap2',
        transport: 'internal',
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    },
  );

  return {
    /** Une passkey créée avant le test. Rend son identifiant. */
    async addPasskey(): Promise<string> {
      const id = randomBytes(16);
      const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
      await chromium.send('WebAuthn.addCredential', {
        authenticatorId,
        credential: {
          credentialId: id.toString('base64'),
          isResidentCredential: false,
          rpId: 'localhost',
          privateKey: privateKey
            .export({ format: 'der', type: 'pkcs8' })
            .toString('base64'),
          signCount: 0,
        },
      });
      return id.toString('base64url');
    },
  };
}
