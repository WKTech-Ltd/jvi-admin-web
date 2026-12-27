import { SessionGuard } from './_components/session-guard';

/** Toute page réservée aux admins connectés va dans ce dossier. */
export default function PanelLayout({ children }: LayoutProps<'/'>) {
  return <SessionGuard>{children}</SessionGuard>;
}
