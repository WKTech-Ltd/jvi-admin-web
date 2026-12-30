'use client';

import { useState } from 'react';
import { Pagination } from '@/components/ui/pagination';
import { ErrorState, LoadingState } from '@/components/ui/states';
import type { AccountsPage } from '@/lib/api-types';
import { useApi } from '@/lib/use-api';
import { AccountsTable } from './accounts-table';

const PAGE_SIZE = 10;

export function AccountsScreen() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<AccountsPage>(
    `/v1/admin/accounts?page=${page}&limit=${PAGE_SIZE}`,
  );

  return (
    <div className="flex flex-col gap-6 p-6">
      <h1 className="text-section">Liste des administrateurs</h1>
      {data ? (
        <div aria-busy={loading} className="flex flex-col gap-4">
          <AccountsTable accounts={data.accounts} />
          <Pagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            onPageChange={setPage}
          />
        </div>
      ) : error && !loading ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <LoadingState />
      )}
    </div>
  );
}
