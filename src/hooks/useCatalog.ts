import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { env } from '@/config/env';
import {
  type CatalogSort,
  filterBootstrapCatalog,
  getBootstrap,
  getBootstrapCategoryCounts,
  hasFullBootstrapCatalog,
  sortCatalogItems,
} from '@/lib/bootstrap';
import { catalogService } from '@/services/nexus';
import type { Category, Product, PublicCatalogQuery } from '@/types/nexus.dto';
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

/** Productos por página en "La tienda". */
export const SHOP_PAGE_SIZE = 10;

/** Una página de la tienda (10 productos) con filtros y orden. */
export function useCatalogPage(filters: CatalogFilters, page: number, sort: CatalogSort) {
  const boot = getBootstrap();
  const fullBoot = hasFullBootstrapCatalog(boot);

  const query: PublicCatalogQuery = {
    page,
    limit: SHOP_PAGE_SIZE,
    search: filters.search || undefined,
    categoryId: filters.categoryId || undefined,
    brandId: filters.brandId ?? undefined,
  };

  const local = fullBoot
    ? filterBootstrapCatalog(boot, filters, page, SHOP_PAGE_SIZE, sort)
    : undefined;

  return useQuery({
    queryKey: queryKeys.catalogPage(env.catalogSlug, query, sort),
    queryFn: async () => {
      if (local) return local;
      // Sin el catálogo completo en memoria, Nexus no ordena por precio: se ordena la página.
      const res = await catalogService.getPublicCatalog(env.catalogSlug, query);
      return { ...res, products: sortCatalogItems(res.products, sort) };
    },
    initialData: local,
    staleTime: fullBoot ? Infinity : 60_000,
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

/** Destacados para "Comprá por ambiente": solo productos marcados como destacados, hasta `max`. */
export function useFeaturedForRooms(max = 5) {
  const { data } = useOutstandingProducts(10);
  const products: Product[] = (data ?? []).filter((p) => p.outstanding).slice(0, max);
  return products;
}
