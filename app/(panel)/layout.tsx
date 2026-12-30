import { PanelShell } from './_components/panel-shell';
import { SessionGuard } from './_components/session-guard';

/** Toute page réservée aux admins connectés va dans ce dossier. */
export default function PanelLayout({ children }: LayoutProps<'/'>) {
  return (
    <SessionGuard>
      <PanelShell>{children}</PanelShell>
    </SessionGuard>
  );
}
