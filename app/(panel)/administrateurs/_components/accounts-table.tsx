import { RoleBadge } from '@/components/role-badge';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Table } from '@/components/ui/table';
import { STATUS_LABELS } from '@/lib/account-statuses';
import type { Account, AccountStatus } from '@/lib/api-types';
import { formatDateTime } from '@/lib/format-date';
import { useAdmin } from '@/lib/session';
import { AccountButtons, type AccountActionType } from './account-buttons';

const STATUS_TONES: Record<AccountStatus, BadgeTone> = {
  invited: 'neutral',
  active: 'success',
  suspended: 'danger',
};

const COLUMNS = [
  'Administrateur',
  'Rôle',
  'Statut',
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
          {/* Une longue adresse passe à la ligne : les actions restent visibles. */}
          <td className="min-w-44 wrap-anywhere">
            {account.name}
            {account.id === admin?.id && ' (vous)'}
            <span className="block text-help text-muted">{account.email}</span>
          </td>
          <td className="whitespace-nowrap">
            <RoleBadge role={account.role} />
          </td>
          <td className="whitespace-nowrap">
            <Badge tone={STATUS_TONES[account.status]}>
              {STATUS_LABELS[account.status]}
            </Badge>
            <span className="block text-help text-muted">
              {account.mfaEnabled ? 'Passkey enregistrée' : 'Sans passkey'}
            </span>
          </td>
          <td>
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
