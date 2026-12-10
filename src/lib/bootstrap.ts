import type { QueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/hooks/queryKeys';
import type {
  CatalogItem,
  Category,
  PaymentDiscountsResponse,
  Product,
  PublicCatalog,
  ShippingOption,
} from '@/types/nexus.dto';

export interface BrunettaBootstrap {
  companyId: number;
  catalogSlug: string;
  hasPublicCatalog: boolean;
  catalog: PublicCatalog;
  outstanding: Product[];
  discounts: PaymentDiscountsResponse;
  shippingOptions: ShippingOption[];
}

let cached: BrunettaBootstrap | null | undefined;

export function getBootstrap(): BrunettaBootstrap | null {
  if (cached !== undefined) return cached;
  if (typeof document === 'undefined') {
    cached = null;
    return null;
  }
  const el = document.getElementById('__BRUNETTA_BOOTSTRAP__');
  if (!el?.textContent) {
    cached = null;
    return null;
  }
  try {
    cached = JSON.parse(el.textContent) as BrunettaBootstrap;
  } catch {
    cached = null;
  }
  return cached;
}

export function hasFullBootstrapCatalog(boot: BrunettaBootstrap | null): boot is BrunettaBootstrap {
  if (!boot) return false;
  return boot.catalog.products.length >= boot.catalog.pagination.total;
}

/** Minúsculas y sin tildes, para comparar textos de búsqueda. */
export const normalizeText = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const productHaystack = (p: Product): string =>
  normalizeText(
    [
      p.name,
      p.sku,
      p.description ?? '',
      p.brand?.name ?? '',
      ...p.CategoryProduct.map((c) => c.category.name),
    ].join(' '),
  );

/** Orden de la tienda: destacados (orden del catálogo), menor o mayor precio. */
export type CatalogSort = 'pos' | 'asc' | 'desc';

/** Ordena por precio sin modificar el arreglo original. */
export function sortCatalogItems(items: CatalogItem[], sort: CatalogSort): CatalogItem[] {
  if (sort === 'pos') return items;
  const price = (item: CatalogItem) => item.product?.sellingPrice ?? 0;
  return [...items].sort((a, b) => (sort === 'asc' ? price(a) - price(b) : price(b) - price(a)));
}

export function filterBootstrapCatalog(
  boot: BrunettaBootstrap,
  filters: { search?: string; categoryId?: string; brandId?: number | null },
  page: number,
  limit: number,
  sort: CatalogSort = 'pos',
): PublicCatalog {
  const words = normalizeText(filters.search ?? '')
    .split(/\s+/)
    .filter(Boolean);

  const matches = boot.catalog.products.filter((item: CatalogItem) => {
    const p = item.product;
    if (!p) return false;
    if (
      filters.categoryId &&
      !p.CategoryProduct.some((c) => c.category.id === filters.categoryId)
    ) {
      return false;
    }
    if (filters.brandId && p.brand?.id !== filters.brandId) {
      return false;
    }
    if (words.length > 0) {
      const text = productHaystack(p);
      if (!words.every((w) => text.includes(w))) return false;
    }
    return true;
  });
  // Con el catálogo completo en memoria, el orden por precio abarca todas las páginas.
  const filtered = sortCatalogItems(matches, sort);

  const safeLimit = Math.max(1, limit);
  const safePage = Math.max(1, page);
  const slice = filtered.slice((safePage - 1) * safeLimit, safePage * safeLimit);

  return {
    ...boot.catalog,
    pagination: {
      total: filtered.length,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(filtered.length / safeLimit)),
    },
    products: slice,
  };
}

export function getBootstrapCategoryCounts(
  boot: BrunettaBootstrap,
  categories: Category[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const cat of categories) counts[cat.id] = 0;
  for (const item of boot.catalog.products) {
    if (!item.product) continue;
    for (const cp of item.product.CategoryProduct) {
      if (cp.category.id in counts) {
        counts[cp.category.id] = (counts[cp.category.id] ?? 0) + 1;
      }
    }
  }
  return counts;
}

export function getBootstrapProduct(productId: string): Product | undefined {
  const boot = getBootstrap();
  if (!boot) return undefined;
  return boot.catalog.products.map((i) => i.product).find((p) => p?.id === productId) ?? undefined;
}

export function hydrateBootstrap(queryClient: QueryClient): void {
  const boot = getBootstrap();
  if (!boot) return;

  const slug = boot.catalogSlug;
  queryClient.setQueryData(
    queryKeys.publicCatalog(slug, { page: 1, limit: 24 }),
    filterBootstrapCatalog(boot, {}, 1, 24),
  );
  queryClient.setQueryData(queryKeys.outstanding(boot.companyId, 10), boot.outstanding);
  queryClient.setQueryData(queryKeys.paymentDiscounts(boot.companyId), boot.discounts);
  queryClient.setQueryData(queryKeys.shippingOptions(boot.companyId), boot.shippingOptions);

  for (const item of boot.catalog.products) {
    if (item.product) {
      queryClient.setQueryData(queryKeys.product(boot.companyId, item.product.id), item.product);
    }
  }
}
