import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { AuthCover } from '@/components/auth-cover';

test('la photo est décorative et porte le rappel de confidentialité', () => {
  const { container } = render(<AuthCover />);

  // Sans texte de remplacement : elle n'apporte rien à comprendre la page.
  expect(container.querySelector('img')?.getAttribute('alt')).toBe('');
  expect(screen.getByText('Ici, aucun récit n’est lisible.')).toBeDefined();
  expect(
    screen.getByText(/jamais le contenu du journal d’une personne/),
  ).toBeDefined();
});
