import { useMutation, useQuery } from '@tanstack/react-query';
import { env } from '@/config/env';
import { getBootstrap } from '@/lib/bootstrap';
import { checkoutService } from '@/services/nexus';
import type {
  CouponValidationRequest,
  MercadoPagoReturnPayload,
  PaymentDiscount,
  PublicOrderPayload,
} from '@/types/nexus.dto';
import { queryKeys } from './queryKeys';

/** Descuentos por medio de pago habilitados para ecommerce. */
export function usePaymentDiscounts() {
  const boot = getBootstrap();
  return useQuery({
    queryKey: queryKeys.paymentDiscounts(env.companyId),
    queryFn: () =>
      boot ? Promise.resolve(boot.discounts) : checkoutService.getPaymentDiscounts(env.companyId),
    initialData: boot?.discounts,
    select: (res): PaymentDiscount[] => res.info.filter((d) => d.isActive && d.isEcommerceEnabled),
    staleTime: boot ? Infinity : 10 * 60_000,
  });
}

export function useShippingOptions() {
  const boot = getBootstrap();
  return useQuery({
    queryKey: queryKeys.shippingOptions(env.companyId),
    queryFn: () =>
      boot
        ? Promise.resolve(boot.shippingOptions)
        : checkoutService.getShippingOptions(env.companyId),
    initialData: boot?.shippingOptions,
    staleTime: boot ? Infinity : 10 * 60_000,
  });
}

export function useValidateCoupon() {
  return useMutation({
    mutationFn: (body: Omit<CouponValidationRequest, 'companyId'>) =>
      checkoutService.validateCouponPublic({ ...body, companyId: env.companyId }),
  });
}

export function useCreateOrder() {
  return useMutation({
    mutationFn: (payload: Omit<PublicOrderPayload, 'catalogSlug'>) =>
      checkoutService.createPublicOrder({ ...payload, catalogSlug: env.catalogSlug }),
  });
}

/** Confirma el retorno de Mercado Pago (una sola vez por combinación de parámetros). */
export function useMercadoPagoReturn(payload: MercadoPagoReturnPayload, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.mpReturn(JSON.stringify(payload)),
    queryFn: () => checkoutService.confirmMpReturn(payload),
    enabled,
    staleTime: Infinity,
    retry: 2,
  });
}
