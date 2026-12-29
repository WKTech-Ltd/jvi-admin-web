import { type RefObject, useLayoutEffect, useRef } from 'react';

/**
 * À poser sur un formulaire où l'on saisit un secret : `<form ref={form}>`.
 * Next.js garde les pages quittées, avec ce qui y était saisi.
 */
export function useClearedForm(): RefObject<HTMLFormElement | null> {
  const form = useRef<HTMLFormElement>(null);
  useLayoutEffect(() => {
    const fields = form.current;
    return () => fields?.reset();
  }, []);
  return form;
}
