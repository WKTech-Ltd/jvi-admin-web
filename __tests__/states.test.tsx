import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';

afterEach(cleanup);

test('le chargement est annoncé aux lecteurs d’écran', () => {
  render(<LoadingState />);
  expect(screen.getByRole('status').textContent).toBe('Chargement…');
});

test("l'état vide affiche le message de l'écran", () => {
  render(<EmptyState>Aucune invitation.</EmptyState>);
  expect(screen.getByText('Aucune invitation.')).toBeDefined();
});

test("l'erreur est annoncée et « Réessayer » relance l'action", () => {
  const onRetry = vi.fn();
  render(<ErrorState onRetry={onRetry} />);
  expect(screen.getByRole('alert').textContent).toContain(
    'Impossible de charger les données.',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
  expect(onRetry).toHaveBeenCalledOnce();
});
