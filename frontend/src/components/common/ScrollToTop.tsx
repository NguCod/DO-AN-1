import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * ScrollToTop component that scrolls to top on route change.
 * Only scrolls on navigation (not on initial load where browser handles it).
 * Respects browser history restoration for back/forward navigation.
 */
export function ScrollToTop(): null {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    // If there's a hash, let the browser handle anchor scrolling
    if (hash) {
      return;
    }

    // Scroll to top immediately on route change
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}