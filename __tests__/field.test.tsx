import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import {
  PasswordField,
  Select,
  TextArea,
  TextField,
} from '@/components/ui/field';

afterEach(cleanup);

const descriptionOf = (control: HTMLElement) =>
  control
    .getAttribute('aria-describedby')
    ?.split(' ')
    .map((id) => document.getElementById(id)?.textContent);

test('chaque champ est relié à son libellé', () => {
  render(
    <>
      <TextField label="Courriel" type="email" />
      <TextArea label="Changements" />
      <Select label="Rôle">
        <option>Opérations</option>
      </Select>
    </>,
  );
  expect(screen.getByLabelText('Courriel').tagName).toBe('INPUT');
  expect(screen.getByLabelText('Changements').tagName).toBe('TEXTAREA');
  expect(screen.getByLabelText('Rôle').tagName).toBe('SELECT');
});

test("l'aide et l'erreur décrivent le champ, signalé invalide", () => {
  const field = { label: 'Mot de passe', help: '12 caractères au moins.' };
  const { rerender } = render(<TextField {...field} />);
  const input = screen.getByLabelText('Mot de passe');
  expect(descriptionOf(input)).toEqual(['12 caractères au moins.']);
  expect(input.getAttribute('aria-invalid')).toBe('false');

  rerender(<TextField {...field} error="Trop court." />);
  expect(descriptionOf(input)).toEqual([
    '12 caractères au moins.',
    'Trop court.',
  ]);
  expect(input.getAttribute('aria-invalid')).toBe('true');
});

test("l'œil affiche puis remasque le mot de passe", () => {
  render(<PasswordField label="Mot de passe" />);
  const input = screen.getByLabelText<HTMLInputElement>('Mot de passe');
  const eye = screen.getByRole('button', { name: 'Afficher le mot de passe' });
  expect(input.type).toBe('password');

  fireEvent.click(eye);
  expect(input.type).toBe('text');
  expect(eye.getAttribute('aria-pressed')).toBe('true');

  fireEvent.click(eye);
  expect(input.type).toBe('password');
});
