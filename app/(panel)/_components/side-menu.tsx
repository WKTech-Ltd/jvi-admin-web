import {
  BookOpen,
  ChartPie,
  CircleUserRound,
  Folder,
  Inbox,
  LogOut,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { RoleBadge } from '@/components/role-badge';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import type { Session } from '@/lib/api-types';
import { allowedScreens, type ScreenPath } from '@/lib/screens';
import { logOut } from '@/lib/session';

const ICONS: Record<ScreenPath, LucideIcon> = {
  '/administrateurs': ChartPie,
  '/audit': Inbox,
  '/confidentialite': Folder,
  '/sante': BookOpen,
  '/ia': BookOpen,
  '/usage': BookOpen,
};

/**
 * Toujours visible sur grand écran. Sur petit écran, c'est un popover : le
 * navigateur l'ouvre, et le ferme avec Échap ou un appui à côté.
 */
export function SideMenu({
  id,
  admin,
  currentPath,
}: {
  /** À donner en `popoverTarget` au bouton qui ouvre le menu. */
  id: string;
  admin: Session['admin'];
  currentPath: string;
}) {
  const menuRef = useRef<HTMLElement>(null);
  const [leaving, startLeaving] = useTransition();
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <aside
        ref={menuRef}
        id={id}
        popover="auto"
        className="h-dvh w-sidebar shrink-0 flex-col gap-6 overflow-y-auto border-r border-border bg-app p-4 text-white backdrop:bg-black/60 open:flex lg:sticky lg:top-0 lg:flex"
      >
        <div className="flex items-center gap-2">
          <CircleUserRound aria-hidden="true" className="size-6 shrink-0" />
          <div className="min-w-0 text-label">
            <p className="truncate">{admin.name}</p>
            <RoleBadge role={admin.role} />
          </div>
        </div>
        <nav aria-label="Écrans">
          <ul className="flex flex-col gap-1">
            {allowedScreens(admin.role).map(({ path, title }) => {
              const Icon = ICONS[path];
              return (
                <li key={path}>
                  <Link
                    href={path}
                    onNavigate={() => menuRef.current?.hidePopover()}
                    aria-current={path === currentPath ? 'page' : undefined}
                    className="relative flex items-center gap-2 rounded-md px-3 py-2 text-label hover:bg-surface-2 aria-[current=page]:bg-surface-2 aria-[current=page]:before:absolute aria-[current=page]:before:inset-y-2 aria-[current=page]:before:left-0 aria-[current=page]:before:w-1 aria-[current=page]:before:rounded-sm aria-[current=page]:before:bg-lavender"
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    {title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <Button
          variant="ghostDanger"
          size="sm"
          onClick={() => setConfirming(true)}
          className="mt-auto shrink-0"
        >
          <LogOut aria-hidden="true" />
          Se déconnecter
        </Button>
      </aside>
      {/* Hors du menu : sur petit écran, il se referme en emportant ses enfants. */}
      {confirming && (
        <ConfirmModal
          title="Se déconnecter ?"
          description="Votre session se ferme. Pour revenir, il faudra votre mot de passe puis votre passkey."
          confirmLabel="Se déconnecter"
          variant="danger"
          pending={leaving}
          onConfirm={() => startLeaving(logOut)}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  );
}
