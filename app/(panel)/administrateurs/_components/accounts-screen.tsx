'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { Pagination } from '@/components/ui/pagination';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { StatusMessage } from '@/components/ui/status-message';
import type { Account, AccountsPage } from '@/lib/api-types';
import { useApi } from '@/lib/use-api';
import type { ConfirmedActionType } from './account-buttons';
import { AccountsTable } from './accounts-table';
import { ConfirmActionModal } from './confirm-action-modal';
import { InviteModal } from './invite-modal';
import { RoleModal } from './role-modal';
import type { Notice } from './use-account-action';

const PAGE_SIZE = 10;

/** La modale ouverte. Un objet, pour distinguer deux ouvertures de suite. */
type Dialog =
  | { type: 'invite' }
  | { type: 'role'; account: Account }
  | { type: ConfirmedActionType; account: Account };

export function AccountsScreen() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<AccountsPage>(
    `/v1/admin/accounts?page=${page}&limit=${PAGE_SIZE}`,
  );
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  // L'action a pu partir du bas de la page, où le message ne se voit pas.
  useEffect(() => {
    if (notice) noticeRef.current?.scrollIntoView({ block: 'nearest' });
  }, [notice]);

  // Next.js garde les pages quittées : au retour, seule la liste reste.
  useLayoutEffect(
    () => () => {
      setDialog(null);
      setNotice(null);
    },
    [],
  );

  function open(next: Dialog) {
    setNotice(null);
    setDialog(next);
  }

  const modalProps = {
    // Une réponse en retard ne doit pas fermer la modale ouverte depuis.
    onClose: () => setDialog((opened) => (opened === dialog ? null : opened)),
    onSettled: (result?: Notice) => {
      reload();
      if (!result) return;
      setNotice(result);
      modalProps.onClose();
      // Le compte invité est le plus récent : il ouvre la première page.
      if (dialog?.type === 'invite') setPage(1);
    },
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      <h1 className="text-section">Liste des administrateurs</h1>
      <div ref={noticeRef} className={`scroll-m-6 ${notice ? '' : '-mb-6'}`}>
        <div role="status">
          {notice && notice.kind !== 'failed' && (
            <StatusMessage
              tone={notice.kind === 'done' ? 'success' : 'waiting'}
            >
              {notice.text}
            </StatusMessage>
          )}
        </div>
        {notice?.kind === 'failed' && (
          <ErrorMessage>{notice.text}</ErrorMessage>
        )}
      </div>
      {data ? (
        <div aria-busy={loading} className="flex flex-col gap-4">
          <AccountsTable
            accounts={data.accounts}
            onAction={(type, account) => open({ type, account })}
          />
          <Pagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            onPageChange={setPage}
          />
          <Button className="self-end" onClick={() => open({ type: 'invite' })}>
            Envoyer une invitation
          </Button>
        </div>
      ) : error && !loading ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <LoadingState />
      )}
      {dialog?.type === 'invite' ? (
        <InviteModal {...modalProps} />
      ) : dialog?.type === 'role' ? (
        <RoleModal account={dialog.account} {...modalProps} />
      ) : (
        dialog && <ConfirmActionModal {...dialog} {...modalProps} />
      )}
    </div>
  );
}
