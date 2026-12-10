import { keepPreviousData, useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query';
import { env } from '@/config/env';
import {
  filterBootstrapCatalog,
  getBootstrap,
  getBootstrapCategoryCounts,
  hasFullBootstrapCatalog,
} from '@/lib/bootstrap';
import { catalogService } from '@/services/nexus';
import type { Category, PublicCatalogQuery } from '@/types/nexus.dto';
import { queryKeys } from './queryKeys';

export const CATALOG_PAGE_SIZE = 24;
const DEFAULT_QUERY: PublicCatalogQuery = { page: 1, limit: CATALOG_PAGE_SIZE };

/** Catálogo público por slug (configuración comercial + productos paginados). */
export function usePublicCatalog(query: PublicCatalogQuery = DEFAULT_QUERY) {
  const boot = getBootstrap();
  const fullBoot = hasFullBootstrapCatalog(boot);
  const page = query.page ?? 1;
  const limit = query.limit ?? CATALOG_PAGE_SIZE;

  return useQuery({
    queryKey: queryKeys.publicCatalog(env.catalogSlug, query),
    queryFn: () =>
      fullBoot
        ? Promise.resolve(
            filterBootstrapCatalog(
              boot,
              {
                search: query.search,
                categoryId: query.categoryId,
                brandId: query.brandId,
              },
              page,
              limit,
            ),
          )
        : catalogService.getPublicCatalog(env.catalogSlug, query),
    initialData: fullBoot
      ? filterBootstrapCatalog(
          boot,
          {
            search: query.search,
            categoryId: query.categoryId,
            brandId: query.brandId,
          },
          page,
          limit,
        )
      : undefined,
    staleTime: fullBoot ? Infinity : 60_000,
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
  const boot = getBootstrap();
  const fullBoot = hasFullBootstrapCatalog(boot);

  const base: Omit<PublicCatalogQuery, 'page'> = {
    limit: CATALOG_PAGE_SIZE,
    search: filters.search || undefined,
    categoryId: filters.categoryId || undefined,
    brandId: filters.brandId ?? undefined,
  };

  const firstPage = fullBoot ? filterBootstrapCatalog(boot, filters, 1, CATALOG_PAGE_SIZE) : undefined;

  return useInfiniteQuery({
    queryKey: queryKeys.catalogList(env.catalogSlug, base),
    queryFn: ({ pageParam }) =>
      fullBoot
        ? Promise.resolve(filterBootstrapCatalog(boot, filters, pageParam, CATALOG_PAGE_SIZE))
        : catalogService.getPublicCatalog(env.catalogSlug, { ...base, page: pageParam }),
    initialPageParam: 1,
    initialData: firstPage ? { pages: [firstPage], pageParams: [1] } : undefined,
    staleTime: fullBoot ? Infinity : 60_000,
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
    placeholderData: keepPreviousData,
  });
}

/** Cantidad de productos por categoría (para las tarjetas de ambientes). */
export function useCategoryCounts(categories: Category[]) {
  const boot = getBootstrap();
  const fullBoot = hasFullBootstrapCatalog(boot);
  const bootCounts = fullBoot ? getBootstrapCategoryCounts(boot, categories) : null;

  const remote = useQueries({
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
      enabled: !fullBoot,
    })),
    combine: (results) =>
      Object.fromEntries(
        categories.map((c, i) => [c.id, results[i]?.data?.pagination.total]),
      ) as Record<string, number | undefined>,
  });

  return bootCounts ?? remote;
}

/** Productos destacados para "Lo más elegido". */
export function useOutstandingProducts(limit = 10) {
  const boot = getBootstrap();
  const hasBoot = Boolean(boot);

  return useQuery({
    queryKey: queryKeys.outstanding(env.companyId, limit),
    queryFn: () =>
      boot
        ? Promise.resolve(boot.outstanding.slice(0, limit))
        : catalogService.getOutstandingProducts(env.companyId, limit),
    initialData: boot ? boot.outstanding.slice(0, limit) : undefined,
    staleTime: hasBoot ? Infinity : 60_000,
  });
}
