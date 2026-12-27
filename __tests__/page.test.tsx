import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import Home from '@/app/(panel)/page';

test("la page d'accueil affiche le nom du panel", () => {
  render(<Home />);
  expect(
    screen.getByRole('heading', { level: 1, name: 'Griomino Admin' }),
  ).toBeDefined();
});
