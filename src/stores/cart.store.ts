import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Línea del carrito. Guarda lo necesario para mostrarla y para armar el pedido. */
export interface CartLine {
  key: string;
  productId: string;
  productVariantId: string | null;
  sku: string;
  variantSku: string | null;
  name: string;
  /** Ej. "Tela: Arena". Va como `description` en el pedido. */
  description: string;
  /** Precio unitario mostrado. Nexus lo vuelve a validar al crear el pedido. */
  price: number;
  qty: number;
  /** Stock disponible al momento de agregarlo. */
  max: number;
  imageUrl: string | null;
  colorHex: string | null;
  categories: string[];
}

interface CartState {
  /** Id local del carrito (externalCartId al sincronizar con Nexus). */
  cartId: string;
  lines: CartLine[];
  add: (line: Omit<CartLine, 'key'>) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

const lineKey = (productId: string, variantId: string | null) => `${productId}|${variantId ?? ''}`;

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      cartId: crypto.randomUUID(),
      lines: [],
      add: (line) =>
        set((state) => {
          const key = lineKey(line.productId, line.productVariantId);
          const existing = state.lines.find((l) => l.key === key);
          if (existing) {
            return {
              lines: state.lines.map((l) =>
                l.key === key
                  ? { ...l, max: line.max, qty: Math.min(line.max, l.qty + line.qty) }
                  : l,
              ),
            };
          }
          return { lines: [...state.lines, { ...line, key, qty: Math.min(line.max, line.qty) }] };
        }),
      setQty: (key, qty) =>
        set((state) => ({
          lines:
            qty <= 0
              ? state.lines.filter((l) => l.key !== key)
              : state.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(l.max, qty) } : l)),
        })),
      remove: (key) => set((state) => ({ lines: state.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [], cartId: crypto.randomUUID() }),
    }),
    { name: 'brunetta-cart', storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);

export const selectCartCount = (s: CartState) => s.lines.reduce((total, l) => total + l.qty, 0);
