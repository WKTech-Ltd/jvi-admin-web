import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select, TextField } from '@/components/ui/field';
import type { AccountsPage } from '@/lib/api-types';
import { useApi } from '@/lib/use-api';
import { ACTION_GROUPS } from './audit-labels';
import type { AuditFilters as Filters } from './use-audit-events';

/**
 * Rien ne part avant « Filtrer » : chaque lecture de l'historique y ajoute une
 * ligne.
 */
export function AuditFilters({
  filters,
  query,
  onSearch,
}: {
  /** Les filtres de la liste affichée, et l'adresse qui les porte. */
  filters: Filters;
  query: string;
  onSearch: (filters: Filters) => void;
}) {
  const { data, error } = useApi<AccountsPage>('/v1/admin/accounts?limit=100');
  const [draft, setDraft] = useState(filters);
  const [shownQuery, setShownQuery] = useState(query);

  // Autre page, retour en arrière : les champs redisent ce que montre la liste.
  if (query !== shownQuery) {
    setShownQuery(query);
    setDraft(filters);
  }

  const { actorAdminId = '', action = '', from = '', to = '' } = draft;
  const accounts = data?.accounts ?? [];
  const change = (name: keyof Filters) => ({
    onChange: ({ target }: { target: { value: string } }) =>
      setDraft({ ...draft, [name]: target.value }),
  });

  return (
    <form
      role="search"
      aria-label="Filtrer l'historique"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(draft);
      }}
      className="flex flex-col gap-4 rounded-lg bg-surface-1 p-4"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Select
          label="Auteur"
          value={actorAdminId}
          error={error && "La liste des comptes n'a pas pu être chargée."}
          {...change('actorAdminId')}
        >
          <option value="">Tous</option>
          {/* Liste absente ou pas encore là : le filtre reste visible. */}
          {actorAdminId && !accounts.some(({ id }) => id === actorAdminId) && (
            <option value={actorAdminId}>Compte choisi</option>
          )}
          {accounts.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
        <Select label="Action" value={action} {...change('action')}>
          <option value="">Toutes</option>
          {Object.entries(ACTION_GROUPS).map(([group, actions]) => (
            <optgroup key={group} label={group}>
              {Object.entries(actions).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
        <TextField
          label="Du"
          type="date"
          help="Ce jour compris, en heure UTC."
          value={from}
          max={to}
          {...change('from')}
        />
        <TextField
          label="Au"
          type="date"
          help="Ce jour compris, en heure UTC."
          value={to}
          min={from}
          {...change('to')}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setDraft({});
            onSearch({});
          }}
        >
          Effacer
        </Button>
        <Button type="submit" size="sm">
          Filtrer
        </Button>
      </div>
    </form>
  );
}
