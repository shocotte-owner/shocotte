'use client';

import { useEffect, useState } from 'react';

/** マウスホバー操作が使える端末か */
export function useFinePointerHover() {
  const [hoverCapable, setHoverCapable] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(hover: hover) and (pointer: fine)');

    /** メディアクエリの変化を state に反映する */
    function sync() {
      setHoverCapable(media.matches);
    }

    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  return hoverCapable;
}
