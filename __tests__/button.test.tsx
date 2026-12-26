import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Button } from '@/components/ui/button';

afterEach(cleanup);

test("un bouton n'envoie pas le formulaire sans qu'on le demande", () => {
  render(<Button>Annuler</Button>);
  expect(screen.getByRole('button').getAttribute('type')).toBe('button');
});

test('une action en cours bloque un second clic', () => {
  const onClick = vi.fn();
  const { rerender } = render(<Button onClick={onClick}>Publier</Button>);
  fireEvent.click(screen.getByRole('button'));
  rerender(
    <Button onClick={onClick} pending>
      Publier
    </Button>,
  );
  fireEvent.click(screen.getByRole('button'));
  expect(onClick).toHaveBeenCalledOnce();
  expect(screen.getByRole('button').getAttribute('aria-busy')).toBe('true');
});
