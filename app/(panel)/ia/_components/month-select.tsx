import { Select } from '@/components/ui/field';
import { formatMonth } from '@/lib/format-date';
import type { Month } from './months';

const NOTES: Record<Month['state'], string> = {
  current: ' (en cours)',
  complete: '',
  purged: ' (en partie effacé)',
};

export function MonthSelect({
  months,
  value,
  onChange,
}: {
  months: Month[];
  value: string;
  onChange: (month: string) => void;
}) {
  return (
    <Select
      label="Mois"
      value={value}
      onChange={({ target }) => onChange(target.value)}
    >
      {months.map(({ value, state }) => (
        <option key={value} value={value}>
          {/* Le 15 : le 1er à minuit UTC est encore la veille en Amérique. */}
          {formatMonth(`${value}-15`)}
          {NOTES[state]}
        </option>
      ))}
    </Select>
  );
}
