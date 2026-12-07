import { create } from 'zustand';

type Panel = 'cart' | 'account' | null;

interface UiState {
  /** Producto abierto en la vista rápida. */
  quickViewId: string | null;
  panel: Panel;
  openQuickView: (productId: string) => void;
  closeQuickView: () => void;
  openPanel: (panel: Exclude<Panel, null>) => void;
  closePanel: () => void;
}

export const useUiStore = create<UiState>()((set) => ({
  quickViewId: null,
  panel: null,
  openQuickView: (quickViewId) => set({ quickViewId, panel: null }),
  closeQuickView: () => set({ quickViewId: null }),
  openPanel: (panel) => set({ panel, quickViewId: null }),
  closePanel: () => set({ panel: null }),
}));
