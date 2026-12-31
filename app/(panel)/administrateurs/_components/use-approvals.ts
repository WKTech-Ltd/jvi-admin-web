import type { AccountsPage, PendingActionsPage } from '@/lib/api-types';
import { useApi } from '@/lib/use-api';

/**
 * Les demandes à approuver, et les comptes pour retrouver leurs noms : l'API ne
 * donne que des identifiants. Sans demande, les comptes ne sont pas lus : chaque
 * lecture s'inscrit dans l'historique. 100 est le maximum de l'API.
 */
export function useApprovals() {
  const requests = useApi<PendingActionsPage>(
    '/v1/admin/accounts/approvals?limit=100',
  );
  const accounts = useApi<AccountsPage>(
    requests.data?.total ? '/v1/admin/accounts?limit=100' : null,
  );
  return {
    requests,
    accounts,
    total: requests.data?.total ?? 0,
    reload() {
      requests.reload();
      accounts.reload();
    },
  };
}
