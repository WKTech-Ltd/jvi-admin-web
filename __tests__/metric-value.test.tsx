import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { MetricValue } from '@/components/metric-value';

const textOf = (element: React.ReactElement) =>
  render(element).container.textContent;

test('une valeur masquée ou en attente ne montre aucun chiffre', () => {
  expect(textOf(<MetricValue status="suppressed" value={null} />)).toBe(
    'Masqué : Trop peu de personnes concernées',
  );
  expect(textOf(<MetricValue status="pending" value={null} />)).toBe(
    'En attente : Données encore incomplètes',
  );
  // Le statut l'emporte, même si un chiffre arrive par erreur.
  expect(textOf(<MetricValue status="suppressed" value={3} />)).not.toContain(
    '3',
  );
});

test('un vrai zéro reste un zéro, une valeur nulle n’en devient pas un', () => {
  expect(textOf(<MetricValue status="available" value={0} />)).toBe('0');
  expect(textOf(<MetricValue status="available" value={null} />)).toBe(
    'Non disponible',
  );
});

test('une valeur disponible suit le format demandé', () => {
  expect(
    textOf(
      <MetricValue
        status="available"
        value={42.5}
        format={(value) => `${value.toLocaleString('fr-FR')} %`}
      />,
    ),
  ).toBe('42,5 %');
});
