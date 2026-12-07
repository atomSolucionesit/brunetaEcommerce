import { useEffect } from 'react';

const BASE = 'Brunetta · Muebles y Deco';

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · Brunetta` : BASE;
  }, [title]);
}
