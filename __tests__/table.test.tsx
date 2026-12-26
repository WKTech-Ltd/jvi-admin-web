import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Pagination } from '@/components/ui/pagination';
import { Table } from '@/components/ui/table';

afterEach(cleanup);

const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name });

test('le tableau a un nom et des en-têtes de colonne', () => {
  render(
    <Table caption="Administrateurs" columns={['Nom', 'Rôle']}>
      <tr>
        <td>Awa</td>
        <td>Opérations</td>
      </tr>
    </Table>,
  );
  expect(screen.getByRole('table', { name: 'Administrateurs' })).toBeDefined();
  expect(screen.getAllByRole('columnheader')).toHaveLength(2);
});

/** Les numéros affichés, dans l'ordre. */
const pages = () =>
  screen
    .getAllByRole('button', { name: /^Page \d+$/ })
    .map((item) => Number(item.textContent));

test('la pagination avance, recule et s’arrête aux extrémités', () => {
  const onPageChange = vi.fn();
  const props = { limit: 50, total: 101, onPageChange };
  const { rerender } = render(<Pagination {...props} page={1} />);
  expect(pages()).toEqual([1, 2, 3]);
  expect(button('Page 1').getAttribute('aria-current')).toBe('page');
  expect(button('Page précédente').disabled).toBe(true);
  fireEvent.click(button('Page suivante'));
  expect(onPageChange).toHaveBeenLastCalledWith(2);
  fireEvent.click(button('Page 3'));
  expect(onPageChange).toHaveBeenLastCalledWith(3);

  rerender(<Pagination {...props} page={3} />);
  expect(button('Page suivante').disabled).toBe(true);
  fireEvent.click(button('Page précédente'));
  expect(onPageChange).toHaveBeenLastCalledWith(2);
});

test('la pagination montre cinq numéros autour de la page courante', () => {
  const props = { limit: 10, total: 200, onPageChange: vi.fn() };
  const { rerender } = render(<Pagination {...props} page={1} />);
  expect(pages()).toEqual([1, 2, 3, 4, 5]);
  rerender(<Pagination {...props} page={10} />);
  expect(pages()).toEqual([8, 9, 10, 11, 12]);
  rerender(<Pagination {...props} page={20} />);
  expect(pages()).toEqual([16, 17, 18, 19, 20]);
});

test('la pagination disparaît quand tout tient sur une page', () => {
  render(<Pagination page={1} limit={50} total={50} onPageChange={vi.fn()} />);
  expect(screen.queryByRole('navigation')).toBeNull();
});

test('une page devenue trop lointaine ramène à la dernière', () => {
  const onPageChange = vi.fn();
  render(
    <Pagination page={4} limit={50} total={60} onPageChange={onPageChange} />,
  );
  fireEvent.click(button('Page précédente'));
  expect(onPageChange).toHaveBeenCalledWith(2);
});
