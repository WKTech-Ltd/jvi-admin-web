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

test('la pagination avance, recule et s’arrête aux extrémités', () => {
  const onPageChange = vi.fn();
  const props = { limit: 50, total: 101, onPageChange };
  const { rerender } = render(<Pagination {...props} page={1} />);
  expect(screen.getByText('Page 1 sur 3')).toBeDefined();
  expect(button('Précédent').disabled).toBe(true);
  fireEvent.click(button('Suivant'));
  expect(onPageChange).toHaveBeenLastCalledWith(2);

  rerender(<Pagination {...props} page={3} />);
  expect(button('Suivant').disabled).toBe(true);
  fireEvent.click(button('Précédent'));
  expect(onPageChange).toHaveBeenLastCalledWith(2);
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
  fireEvent.click(button('Précédent'));
  expect(onPageChange).toHaveBeenCalledWith(2);
});
