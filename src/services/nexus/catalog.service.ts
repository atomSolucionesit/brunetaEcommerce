import { env } from '@/config/env';
import type {
  PaginatedList,
  Product,
  Promotion,
  PublicCatalog,
  PublicCatalogQuery,
  PublishedProductsQuery,
  Uuid,
} from '@/types/nexus.dto';
import { clampLimit, nexusRequest } from './client';
import { mockCatalogService } from './mock/handlers';

/** Catálogo, productos y promociones (blueprint, puntos 3 y 4.1). */
export interface CatalogService {
  /** GET /public-catalogs/:slug — fuente principal del catálogo. */
  getPublicCatalog(slug: string, query?: PublicCatalogQuery): Promise<PublicCatalog>;
  /** GET /product/ecommerce/:companyId/product/:productId */
  getProductDetail(companyId: number, productId: Uuid): Promise<Product>;
  /** GET /product/ecommerce/:companyId/outstanding?limit= */
  getOutstandingProducts(companyId: number, limit?: number): Promise<Product[]>;
  /** GET /product/ecommerce/:companyId */
  getPublishedProducts(
    companyId: number,
    query: PublishedProductsQuery,
  ): Promise<PaginatedList<Product>>;
  /** GET /product/ecommerce/:companyId/category/:categoryId */
  getProductsByCategory(
    companyId: number,
    categoryId: Uuid,
    query: { page: number; size: number },
  ): Promise<PaginatedList<Product>>;
  /** GET /promotions/ecommerce/:companyId */
  getPromotions(companyId: number): Promise<Promotion[]>;
  /** GET /promotions/ecommerce/:companyId/promotion/:promotionId */
  getPromotionDetail(companyId: number, promotionId: number): Promise<Promotion>;
}

const httpCatalogService: CatalogService = {
  getPublicCatalog: (slug, query = {}) =>
    env.bffMode
      ? nexusRequest<PublicCatalog>('/catalog', {
          query: {
            page: query.page ?? 1,
            limit: clampLimit(query.limit),
            search: query.search,
            categoryId: query.categoryId,
            brandId: query.brandId,
          },
        })
      : nexusRequest<PublicCatalog>(`/public-catalogs/${encodeURIComponent(slug)}`, {
          query: {
            page: query.page ?? 1,
            limit: clampLimit(query.limit),
            search: query.search,
            categoryId: query.categoryId,
            brandId: query.brandId,
            providerId: query.providerId,
            priceListId: query.priceListId ?? env.priceListId ?? undefined,
          },
        }),

  getProductDetail: (companyId, productId) =>
    env.bffMode
      ? nexusRequest<Product>(`/products/${encodeURIComponent(productId)}`)
      : nexusRequest<Product>(
          `/products/ecommerce/${companyId}/product/${encodeURIComponent(productId)}`,
        ),

  getOutstandingProducts: (companyId, limit = 10) =>
    nexusRequest<Product[]>(`/products/ecommerce/${companyId}/outstanding`, {
      query: { limit: clampLimit(limit, 10) },
    }),

  getPublishedProducts: (companyId, query) =>
    nexusRequest<PaginatedList<Product>>(`/products/ecommerce/${companyId}`, {
      query: { ...query, size: clampLimit(query.size), categoryIds: query.categoryIds },
    }),

  getProductsByCategory: (companyId, categoryId, query) =>
    nexusRequest<PaginatedList<Product>>(
      `/products/ecommerce/${companyId}/category/${encodeURIComponent(categoryId)}`,
      { query: { page: query.page, size: clampLimit(query.size) } },
    ),

  getPromotions: (companyId) => nexusRequest<Promotion[]>(`/promotions/ecommerce/${companyId}`),

  getPromotionDetail: (companyId, promotionId) =>
    nexusRequest<Promotion>(`/promotions/ecommerce/${companyId}/promotion/${promotionId}`),
};

export const catalogService: CatalogService = env.mock ? mockCatalogService : httpCatalogService;
