import { useQuery } from '@tanstack/react-query';
import { env } from '@/config/env';
import { getBootstrapProduct } from '@/lib/bootstrap';
import { catalogService } from '@/services/nexus';
import { queryKeys } from './queryKeys';

/** Ficha de producto: usa el catálogo precargado y solo consulta `/bff/products/:id` si hace falta. */
export function useProduct(productId: string | null | undefined) {
  const cached = productId ? getBootstrapProduct(productId) : undefined;
  return useQuery({
    queryKey: queryKeys.product(env.companyId, productId ?? ''),
    queryFn: () => catalogService.getProductDetail(env.companyId, productId ?? ''),
    enabled: Boolean(productId) && !cached,
    initialData: cached,
    staleTime: cached ? Infinity : 60_000,
  });
}
