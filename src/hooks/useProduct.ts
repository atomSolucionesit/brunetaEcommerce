import { useQuery } from '@tanstack/react-query';
import { env } from '@/config/env';
import { catalogService } from '@/services/nexus';
import { queryKeys } from './queryKeys';

/** Ficha de producto (GET /product/ecommerce/:companyId/product/:productId). */
export function useProduct(productId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.product(env.companyId, productId ?? ''),
    queryFn: () => catalogService.getProductDetail(env.companyId, productId ?? ''),
    enabled: Boolean(productId),
  });
}
