import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Al navegar: si hay ancla (#tienda, #ambientes…) la lleva a la vista;
 * si cambia la página sin ancla, vuelve arriba. Cambiar solo filtros no mueve el scroll.
 */
export function ScrollToHash() {
  const { pathname, hash, key } = useLocation();
  const lastPath = useRef(pathname);
  const firstLoad = useRef(true);

  useEffect(() => {
    const changedPage = lastPath.current !== pathname;
    const isFirstLoad = firstLoad.current;
    lastPath.current = pathname;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!hash) {
      firstLoad.current = false;
      if (changedPage) window.scrollTo({ top: 0 });
      return;
    }

    const target = () => document.getElementById(decodeURIComponent(hash.slice(1)));
    const instant = reduced || changedPage || isFirstLoad;
    const frame = requestAnimationFrame(() =>
      target()?.scrollIntoView({ behavior: instant ? 'auto' : 'smooth' }),
    );

    // Al entrar directo con ancla, las secciones de arriba crecen cuando llegan los datos:
    // reajustamos un par de veces para quedar en el lugar correcto.
    const timers =
      isFirstLoad || changedPage
        ? [300, 900].map((ms) =>
            window.setTimeout(() => {
              target()?.scrollIntoView();
              // Se marca recién acá: así el doble montaje de StrictMode no pierde el reajuste.
              if (ms === 900) firstLoad.current = false;
            }, ms),
          )
        : [];

    return () => {
      cancelAnimationFrame(frame);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [pathname, hash, key]);

  return null;
}
