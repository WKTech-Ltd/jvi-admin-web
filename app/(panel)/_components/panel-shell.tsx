'use client';

import { Menu } from 'lucide-react';
import { useSelectedLayoutSegment } from 'next/navigation';
import { type ReactNode, useId } from 'react';
import { hasPermissions } from '@/lib/permissions';
import { SCREENS } from '@/lib/screens';
import { useAdmin } from '@/lib/session';
import { AccessDenied } from './access-denied';
import { SideMenu } from './side-menu';

/** Cadre commun à tous les écrans : le menu, puis le titre et le contenu. */
export function PanelShell({ children }: { children: ReactNode }) {
  const admin = useAdmin();
  const menuId = useId();
  const path = `/${useSelectedLayoutSegment() ?? ''}`;
  if (!admin) return null;
  const screen = SCREENS.find((screen) => screen.path === path);
  const denied = screen && !hasPermissions(admin.role, screen.permissions);

  return (
    <div className="flex flex-1">
      <SideMenu id={menuId} admin={admin} currentPath={path} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-topbar shrink-0 items-center gap-4 border-b border-border px-6 text-label">
          <button
            type="button"
            popoverTarget={menuId}
            aria-label="Menu"
            className="-ml-2 flex size-10 cursor-pointer items-center justify-center rounded-sm hover:bg-surface-2 lg:hidden"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
          {screen?.title}
        </header>
        <main className="flex flex-1 flex-col">
          {denied ? <AccessDenied /> : children}
        </main>
      </div>
    </div>
  );
}
