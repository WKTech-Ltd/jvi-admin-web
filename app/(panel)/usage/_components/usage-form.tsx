import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select, TextField } from '@/components/ui/field';
import {
  type Granularity,
  periodError,
  type UsageFilters,
} from './usage-filters';

/** Rien ne part avant « Afficher » : l'API note chaque lecture. */
export function UsageForm({
  filters,
  query,
  onShow,
}: {
  /** Les filtres des chiffres affichés, et l'adresse qui les porte. */
  filters: UsageFilters;
  query: string;
  onShow: (filters: UsageFilters) => void;
}) {
  const [draft, setDraft] = useState(filters);
  const [error, setError] = useState<string>();
  const [shownQuery, setShownQuery] = useState(query);

  // Retour en arrière : les champs redisent ce que montrent les graphiques.
  if (query !== shownQuery) {
    setShownQuery(query);
    setDraft(filters);
    setError(undefined);
  }

  const change = (fields: Partial<UsageFilters>) => {
    setDraft({ ...draft, ...fields });
    setError(undefined);
  };

  return (
    <form
      aria-label="Choisir la période"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const refused = periodError(draft);
        setError(refused);
        if (!refused) onShow(draft);
      }}
      className="flex flex-col gap-4 rounded-lg bg-surface-1 p-4"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Select
          label="Vue"
          value={draft.granularity}
          onChange={({ target }) =>
            change({ granularity: target.value as Granularity })
          }
        >
          <option value="week">Par semaine</option>
          <option value="day">Par jour</option>
        </Select>
        <TextField
          label="Du"
          type="date"
          help="Ramené au lundi. Vide : 12 semaines."
          error={error}
          value={draft.from}
          onChange={({ target }) => change({ from: target.value })}
        />
        <TextField
          label="Au"
          type="date"
          help="Prolongé au dimanche. Vide : aujourd'hui."
          value={draft.to}
          onChange={({ target }) => change({ to: target.value })}
        />
      </div>
      <Button type="submit" size="sm" className="self-end">
        Afficher
      </Button>
    </form>
  );
}
