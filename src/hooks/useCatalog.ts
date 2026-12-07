import { keepPreviousData, useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query';
import { env } from '@/config/env';
import { catalogService } from '@/services/nexus';
import type { Category, PublicCatalogQuery } from '@/types/nexus.dto';
import { queryKeys } from './queryKeys';

export const CATALOG_PAGE_SIZE = 24;
const DEFAULT_QUERY: PublicCatalogQuery = { page: 1, limit: CATALOG_PAGE_SIZE };

/** Catálogo público por slug (configuración comercial + productos paginados). */
export function usePublicCatalog(query: PublicCatalogQuery = DEFAULT_QUERY) {
  return useQuery({
    queryKey: queryKeys.publicCatalog(env.catalogSlug, query),
    queryFn: () => catalogService.getPublicCatalog(env.catalogSlug, query),
    placeholderData: keepPreviousData,
  });
}

/** Configuración de la tienda (envío, retiro, medios de pago, categorías, marcas). */
export function useStoreConfig() {
  return usePublicCatalog(DEFAULT_QUERY);
}

export interface CatalogFilters {
  search: string;
  categoryId: string;
  brandId: number | null;
}

/** Listado de la tienda con "Ver más" (páginas de 24). */
export function useCatalogList(filters: CatalogFilters) {
  const base: Omit<PublicCatalogQuery, 'page'> = {
    limit: CATALOG_PAGE_SIZE,
    search: filters.search || undefined,
    categoryId: filters.categoryId || undefined,
    brandId: filters.brandId ?? undefined,
  };
  return useInfiniteQuery({
    queryKey: queryKeys.catalogList(env.catalogSlug, base),
    queryFn: ({ pageParam }) =>
      catalogService.getPublicCatalog(env.catalogSlug, { ...base, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
    placeholderData: keepPreviousData,
  });
}

/** Cantidad de productos por categoría (para las tarjetas de ambientes). */
export function useCategoryCounts(categories: Category[]) {
  return useQueries({
    queries: categories.map((category) => ({
      queryKey: queryKeys.publicCatalog(env.catalogSlug, {
        page: 1,
        limit: 1,
        categoryId: category.id,
      }),
      queryFn: () =>
        catalogService.getPublicCatalog(env.catalogSlug, {
          page: 1,
          limit: 1,
          categoryId: category.id,
        }),
    })),
    combine: (results) =>
      Object.fromEntries(
        categories.map((c, i) => [c.id, results[i]?.data?.pagination.total]),
      ) as Record<string, number | undefined>,
  });
}

/** Productos destacados para "Lo más elegido". */
export function useOutstandingProducts(limit = 10) {
  return useQuery({
    queryKey: queryKeys.outstanding(env.companyId, limit),
    queryFn: () => catalogService.getOutstandingProducts(env.companyId, limit),
  });
}
