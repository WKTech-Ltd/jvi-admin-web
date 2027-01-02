import Link from 'next/link';
import type { ComponentProps } from 'react';
import { Spinner } from './spinner';

const VARIANTS = {
  primary:
    'bg-primary text-on-primary hover:bg-primary-hover disabled:bg-disabled',
  secondary: 'bg-indigo text-white hover:bg-indigo-hover disabled:bg-disabled',
  danger: 'bg-danger text-white hover:bg-danger-hover disabled:bg-disabled',
  ghost:
    'font-medium! text-white hover:bg-surface-2 disabled:bg-transparent disabled:text-disabled',
  /** Comme `ghost`, mais rouge au survol : quitter, retirer, interrompre. */
  ghostDanger:
    'font-medium! text-white hover:bg-danger-hover disabled:bg-transparent disabled:text-disabled',
};

const SIZES = {
  /** Dans une ligne de tableau. */
  sm: 'h-8 min-w-30 gap-1 rounded-sm px-4 font-display text-help font-semibold',
  /** Dans une page. */
  md: 'h-11 gap-2 rounded-md px-6 font-display text-lg font-semibold',
  /** En bas d'une modale. */
  lg: 'h-12 gap-2 rounded-sm px-4 font-bold',
  /** Sur les pages de connexion. */
  xl: 'h-16 gap-2 rounded-md px-6 font-display text-lg font-bold',
};

interface Look {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  className?: string;
}

const lookClass = ({
  variant = 'primary',
  size = 'md',
  className = '',
}: Look) =>
  `inline-flex cursor-pointer items-center justify-center disabled:cursor-not-allowed [&>svg]:size-4 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;

/** Une icône se passe en enfant, avant le texte. */
export function Button({
  variant,
  size,
  pending = false,
  type = 'button',
  disabled,
  className,
  children,
  ...props
}: ComponentProps<'button'> &
  Look & {
    /** Action en cours : le bouton est bloqué, pour éviter un double envoi. */
    pending?: boolean;
  }) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || pending}
      aria-busy={pending}
      className={lookClass({ variant, size, className })}
    >
      {pending && (
        <Spinner className="size-4 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}

/** Un lien à l'air de bouton : pour aller à une page, pas pour agir. */
export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & Look) {
  return (
    <Link {...props} className={lookClass({ variant, size, className })} />
  );
}
