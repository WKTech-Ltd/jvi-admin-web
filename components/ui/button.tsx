import type { ComponentProps } from 'react';
import { Spinner } from './spinner';

const VARIANTS = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'bg-indigo text-white hover:bg-indigo-hover',
  danger: 'bg-danger text-white hover:bg-danger-hover',
};

export function Button({
  variant = 'primary',
  pending = false,
  type = 'button',
  disabled,
  className = '',
  children,
  ...props
}: ComponentProps<'button'> & {
  variant?: keyof typeof VARIANTS;
  /** Action en cours : le bouton est bloqué, pour éviter un double envoi. */
  pending?: boolean;
}) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || pending}
      aria-busy={pending}
      className={`inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md px-4 font-semibold disabled:cursor-not-allowed disabled:bg-disabled disabled:text-black ${VARIANTS[variant]} ${className}`}
    >
      {pending && (
        <Spinner className="size-4 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
