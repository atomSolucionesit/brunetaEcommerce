import { useEffect, useRef, type ReactNode } from 'react';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  label: string;
  /** Contenido del encabezado, a la izquierda del botón cerrar. */
  header: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}

/** Panel lateral del prototipo (ficha rápida, carrito, ingreso). */
export function Sheet({
  open,
  onClose,
  label,
  header,
  footer,
  wide = false,
  children,
}: SheetProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // Guardamos onClose en una ref para que el efecto dependa solo de open
  // (si no, se re-ejecuta en cada render y le roba el foco a los campos).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="sheet-bg absolute inset-0 bg-[rgb(40_26_16/.4)]" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`sheet-panel absolute inset-y-0 right-0 flex w-full flex-col bg-paper ${
          wide ? 'max-w-[920px]' : 'max-w-[480px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-line px-[22px] py-4">
          {header}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="h-11 w-11 cursor-pointer border-0 bg-transparent text-[26px] leading-none"
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-auto p-[22px]">{children}</div>
        {footer && (
          <div className="grid gap-3 border-t border-line bg-paper px-[22px] py-[18px]">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );
}
