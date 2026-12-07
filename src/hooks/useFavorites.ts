import { useFavoritesStore } from '@/stores/favorites.store';

export function useFavorites() {
  const ids = useFavoritesStore((s) => s.ids);
  const toggle = useFavoritesStore((s) => s.toggle);
  return { ids, toggle, isFavorite: (id: string) => ids.includes(id) };
}
