import type { PublicCatalogQuery } from '@/types/nexus.dto';

/** Claves de TanStack Query. Todo el catálogo cuelga de ['catalog'] para invalidarlo junto. */
export const queryKeys = {
  catalog: ['catalog'] as const,
  publicCatalog: (slug: string, query: PublicCatalogQuery) =>
    ['catalog', 'public', slug, query] as const,
  catalogPage: (slug: string, query: PublicCatalogQuery, sort: string) =>
    ['catalog', 'page', slug, query, sort] as const,
  outstanding: (companyId: number, limit: number) =>
    ['catalog', 'outstanding', companyId, limit] as const,
  product: (companyId: number, productId: string) =>
    ['catalog', 'product', companyId, productId] as const,
  paymentDiscounts: (companyId: number) => ['checkout', 'payment-discounts', companyId] as const,
  shippingOptions: (companyId: number) => ['checkout', 'shipping', companyId] as const,
  mpReturn: (params: string) => ['checkout', 'mp-return', params] as const,
};
