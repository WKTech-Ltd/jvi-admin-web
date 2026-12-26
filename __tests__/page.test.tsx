import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import Home from '@/app/page';

test("la page d'accueil affiche un titre principal", () => {
  render(<Home />);
  expect(screen.getByRole('heading', { level: 1 })).toBeDefined();
});
