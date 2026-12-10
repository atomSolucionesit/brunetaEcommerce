import { env } from '@/config/env';
import type {
  City,
  Country,
  CouponValidation,
  CouponValidationRequest,
  MercadoPagoReturnPayload,
  MercadoPagoReturnResponse,
  PaymentDiscountsResponse,
  PaywayPublicConfig,
  PublicOrderPayload,
  PublicOrderResponse,
  ShippingOption,
  StateProvince,
} from '@/types/nexus.dto';
import { nexusRequest } from './client';
import { mockCheckoutService } from './mock/handlers';

/** Cupones, envíos, descuentos por medio de pago y pedidos (puntos 4, 7 y 8). */
export interface CheckoutService {
  /** POST /coupon/validate-coupon-public — solo pre-valida, no consume. */
  validateCouponPublic(body: CouponValidationRequest): Promise<CouponValidation>;
  /** GET /shipping/public-options/:companyId */
  getShippingOptions(companyId: number): Promise<ShippingOption[]>;
  /** GET /payment/discounts/ecommerce/:companyId */
  getPaymentDiscounts(companyId: number): Promise<PaymentDiscountsResponse>;
  /** POST /sales/public-order */
  createPublicOrder(payload: PublicOrderPayload): Promise<PublicOrderResponse>;
  /** POST /sales/mercadopago/return */
  confirmMpReturn(payload: MercadoPagoReturnPayload): Promise<MercadoPagoReturnResponse>;
  getCountries(): Promise<Country[]>;
  getStates(countryId: number): Promise<StateProvince[]>;
  getCities(stateId: number): Promise<City[]>;
  /** GET /payway/public-config?companyId= */
  getPaywayConfig(companyId: number): Promise<PaywayPublicConfig>;
}

const httpCheckoutService: CheckoutService = {
  validateCouponPublic: (body) =>
    nexusRequest<CouponValidation>(
      env.bffMode ? '/coupons/validate' : '/coupon/validate-coupon-public',
      { method: 'POST', body },
    ),

  getShippingOptions: (companyId) =>
    nexusRequest<ShippingOption[]>(`/shipping/public-options/${companyId}`),

  getPaymentDiscounts: (companyId) =>
    nexusRequest<PaymentDiscountsResponse>(`/payment/discounts/ecommerce/${companyId}`),

  createPublicOrder: (payload) =>
    nexusRequest<PublicOrderResponse>(env.bffMode ? '/orders' : '/sales/public-order', {
      method: 'POST',
      body: payload,
      timeoutMs: 30_000,
    }),

  confirmMpReturn: (payload) =>
    nexusRequest<MercadoPagoReturnResponse>(
      env.bffMode ? '/mercadopago/return' : '/sales/mercadopago/return',
      {
        method: 'POST',
        body: payload,
      },
    ),

  getCountries: () => nexusRequest<Country[]>('/companies/public-country'),
  getStates: (countryId) => nexusRequest<StateProvince[]>(`/companies/public-states/${countryId}`),
  getCities: (stateId) => nexusRequest<City[]>(`/companies/public-cities/${stateId}`),

  getPaywayConfig: (companyId) =>
    nexusRequest<PaywayPublicConfig>('/payway/public-config', { query: { companyId } }),
};

export const checkoutService: CheckoutService = env.mock
  ? mockCheckoutService
  : httpCheckoutService;
