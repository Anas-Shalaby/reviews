'use client';

import { useEffect } from 'react';

/**
 * Mirrors the light surface theme onto <html> while mounted so portalled UI
 * (modals, confirms, toasts) inherits the light tokens even though it renders
 * outside the page subtree. Dark regions nested inside (e.g. the sidebar)
 * re-declare their own `theme-dark` tokens, so they are unaffected.
 */
export function ThemeSync() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-light');
    return () => root.classList.remove('theme-light');
  }, []);
  return null;
}
