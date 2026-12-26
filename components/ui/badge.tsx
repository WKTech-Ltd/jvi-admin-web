import type { ReactNode } from 'react';

const TONES = {
  neutral: { dot: 'bg-role-pending', text: 'text-muted' },
  success: { dot: 'bg-success', text: 'text-success' },
  danger: { dot: 'bg-danger', text: 'text-danger-text' },
  purple: { dot: 'bg-role-access', text: 'text-role-access' },
  green: { dot: 'bg-role-privacy', text: 'text-role-privacy-text' },
  blue: { dot: 'bg-role-ops', text: 'text-role-ops-text' },
};

export type BadgeTone = keyof typeof TONES;

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: BadgeTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-label ${TONES[tone].text}`}
    >
      <span
        aria-hidden="true"
        className={`size-2 rounded-full ${TONES[tone].dot}`}
      />
      {children}
    </span>
  );
}
