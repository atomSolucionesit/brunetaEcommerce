import { useStoreConfig } from './useCatalog';
import { usePaymentDiscounts } from './useCheckout';
import { discountForMethod } from '@/lib/product';
import { selectCartCount, useCartStore } from '@/stores/cart.store';
import { useSessionStore } from '@/stores/session.store';
import type { CouponValidation, DeliveryType, PaymentMethod } from '@/types/nexus.dto';

export interface CartTotals {
  subtotal: number;
  club: number;
  clubPercent: number;
  coupon: number;
  payment: number;
  paymentPercent: number;
  shipping: number;
  freeShipping: boolean;
  total: number;
}

/** Carrito local (Zustand persistido). */
export function useCart() {
  const lines = useCartStore((s) => s.lines);
  const count = useCartStore(selectCartCount);
  const { add, setQty, remove, clear, cartId } = useCartStore();
  return { lines, count, add, setQty, remove, clear, cartId };
}

/**
 * Resumen del blueprint (punto 10.4):
 * Total = max(0, Subtotal − Club − Cupón − Medio de pago) + Envío.
 * Es una estimación: Nexus recalcula todo al crear el pedido.
 */
export function useCartTotals(options: {
  delivery: DeliveryType;
  payment: PaymentMethod;
  coupon: CouponValidation | null;
}): CartTotals {
  const lines = useCartStore((s) => s.lines);
  const user = useSessionStore((s) => s.user);
  const { data: store } = useStoreConfig();
  const { data: discounts } = usePaymentDiscounts();

  const subtotal = lines.reduce((total, l) => total + l.price * l.qty, 0);
  const clubPercent =
    store?.isClubActive && user?.isClubMember ? (user.clubLevel?.discountPercent ?? 0) : 0;
  const club = (subtotal * clubPercent) / 100;
  const coupon = options.coupon?.isValid ? (options.coupon.descuento ?? 0) : 0;
  const paymentPercent = discountForMethod(discounts, options.payment)?.percentage ?? 0;
  const base = Math.max(0, subtotal - club - coupon);
  const payment = (base * paymentPercent) / 100;
  const net = Math.max(0, subtotal - club - coupon - payment);

  const threshold = store?.freeShippingThreshold ?? 0;
  const freeShipping = options.delivery === 'delivery' && threshold > 0 && base >= threshold;
  const shipping =
    options.delivery === 'delivery' && !freeShipping ? (store?.deliveryPrice ?? 0) : 0;

  return {
    subtotal,
    club,
    clubPercent,
    coupon,
    payment,
    paymentPercent,
    shipping,
    freeShipping,
    total: net + shipping,
  };
}
