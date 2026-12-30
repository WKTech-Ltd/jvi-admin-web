import { RoleBadge } from '@/components/role-badge';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Table } from '@/components/ui/table';
import type { Account, AccountStatus } from '@/lib/api-types';
import { formatDateTime } from '@/lib/format-date';
import { useAdmin } from '@/lib/session';
import { AccountButtons, type AccountActionType } from './account-buttons';

const STATUSES: Record<AccountStatus, { label: string; tone: BadgeTone }> = {
  invited: { label: 'Invitation envoyée', tone: 'neutral' },
  active: { label: 'Actif', tone: 'success' },
  suspended: { label: 'Suspendu', tone: 'danger' },
};

const COLUMNS = [
  'Administrateur',
  'Rôle',
  'Statut',
  'Passkey',
  'Dernière connexion',
  'Actions',
];

export function AccountsTable({
  accounts,
  onAction,
}: {
  accounts: Account[];
  onAction: (type: AccountActionType, account: Account) => void;
}) {
  const admin = useAdmin();
  return (
    <Table caption="Administrateurs" hideCaption columns={COLUMNS}>
      {accounts.map((account) => (
        <tr key={account.id}>
          <td>
            {account.name}
            {account.id === admin?.id && ' (vous)'}
            <span className="block text-help text-muted">{account.email}</span>
          </td>
          <td className="whitespace-nowrap">
            <RoleBadge role={account.role} />
          </td>
          <td className="whitespace-nowrap">
            <Badge tone={STATUSES[account.status].tone}>
              {STATUSES[account.status].label}
            </Badge>
          </td>
          <td>{account.mfaEnabled ? 'Enregistrée' : 'Aucune'}</td>
          <td className="whitespace-nowrap">
            {account.lastLoginAt
              ? formatDateTime(account.lastLoginAt)
              : 'Jamais'}
          </td>
          <td>
            <AccountButtons
              account={account}
              // L'API refuse à chacun de modifier son propre compte.
              disabled={account.id === admin?.id}
              onAction={(type) => onAction(type, account)}
            />
          </td>
        </tr>
      ))}
    </Table>
  );
}
