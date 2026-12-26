import { afterEach, beforeEach, expect, test, vi } from 'vitest';

/** Relit le module avec cette valeur : l'adresse est lue à l'import. */
async function apiUrlFor(value: string | undefined) {
  vi.stubEnv('NEXT_PUBLIC_API_URL', value);
  return (await import('@/lib/api-url')).API_URL;
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

test.each([
  ['http://localhost:3000', 'http://localhost:3000'],
  ['https://api.exemple.fr/', 'https://api.exemple.fr'],
])("l'adresse %s est lue sans barre finale", async (value, expected) => {
  expect(await apiUrlFor(value)).toBe(expected);
});

test.each([undefined, ''])(
  'une adresse absente (%j) est signalée par le nom de la variable',
  async (value) => {
    await expect(apiUrlFor(value)).rejects.toThrow(
      'NEXT_PUBLIC_API_URL est absente',
    );
  },
);

test.each(['localhost:3000', '/v1', 'http://localhost:3000/v1'])(
  "l'adresse mal écrite « %s » est refusée",
  async (value) => {
    await expect(apiUrlFor(value)).rejects.toThrow(
      `NEXT_PUBLIC_API_URL est invalide : « ${value} »`,
    );
  },
);
