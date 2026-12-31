'use client';

import { useEffect } from 'react';

/**
 * localhost と 127.0.0.1 では Cookie が共有されない。
 * 開発時に localhost で開かれた場合、127.0.0.1 へ統一する。
 */
export function CanonicalHostRedirect() {
  useEffect(() => {
    if (window.location.hostname !== 'localhost') {
      return;
    }

    const port = window.location.port || '3000';
    const target = `http://127.0.0.1:${port}${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.location.replace(target);
  }, []);

  return null;
}
