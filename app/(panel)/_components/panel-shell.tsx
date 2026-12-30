'use client';

import { useSelectedLayoutSegment } from 'next/navigation';
import type { ReactNode } from 'react';
import { SCREENS } from '@/lib/screens';
import { useAdmin } from '@/lib/session';
import { SideMenu } from './side-menu';

/** Cadre commun à tous les écrans : le menu, puis le titre et le contenu. */
export function PanelShell({ children }: { children: ReactNode }) {
  const admin = useAdmin();
  const path = `/${useSelectedLayoutSegment() ?? ''}`;
  if (!admin) return null;
  const screen = SCREENS.find((screen) => screen.path === path);

  return (
    <div className="flex flex-1">
      <SideMenu admin={admin} currentPath={path} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-topbar shrink-0 items-center border-b border-border px-6 text-label">
          {screen?.title}
        </header>
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}
