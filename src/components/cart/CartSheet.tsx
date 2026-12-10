import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProductImage } from '@/components/product/ProductImage';
import { Sheet } from '@/components/ui/Sheet';
import { env } from '@/config/env';
import { useCart, useCartTotals, type CartTotals } from '@/hooks/useCart';
import { useStoreConfig } from '@/hooks/useCatalog';
import {
  useCreateOrder,
  usePaymentDiscounts,
  useShippingOptions,
  useValidateCoupon,
} from '@/hooks/useCheckout';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { formatPrice } from '@/lib/format';
import { discountForMethod, PAYMENT_LABELS } from '@/lib/product';
import { useUiStore } from '@/stores/ui.store';
import { formText } from '@/lib/form';
import type {
  CouponValidation,
  DeliveryType,
  PaymentMethod,
  PublicOrderResponse,
} from '@/types/nexus.dto';

type Step = 'cart' | 'data' | 'done';

interface AppliedCoupon {
  code: string;
  result: CouponValidation;
  /** Carrito con el que se validó: si cambia, el cupón deja de aplicarse. */
  signature: string;
}

const qtyBtn = 'h-9 w-9 cursor-pointer border-0 bg-transparent text-lg';

function Summary({
  totals,
  delivery,
  paymentLabel,
}: {
  totals: CartTotals;
  delivery: DeliveryType;
  paymentLabel: string;
}) {
  const row = 'flex justify-between py-[3px] text-[15px]';
  return (
    <div>
      <div className={row}>
        <span>Subtotal</span>
        <span className="price">{formatPrice(totals.subtotal)}</span>
      </div>
      {totals.club > 0 && (
        <div className={row}>
          <span>Club Amigos ({totals.clubPercent}%)</span>
          <span className="price">− {formatPrice(totals.club)}</span>
        </div>
      )}
      {totals.coupon > 0 && (
        <div className={row}>
          <span>Cupón</span>
          <span className="price">− {formatPrice(totals.coupon)}</span>
        </div>
      )}
      {totals.payment > 0 && (
        <div className={row}>
          <span>
            {totals.paymentPercent}% {paymentLabel.toLowerCase()}
          </span>
          <span className="price">− {formatPrice(totals.payment)}</span>
        </div>
      )}
      <div className={row}>
        <span>{delivery === 'pickup' ? 'Retiro en el local' : 'Envío'}</span>
        <span className="price">{totals.shipping ? formatPrice(totals.shipping) : 'Gratis'}</span>
      </div>
      <div className="flex justify-between pt-2 font-display text-[26px]">
        <span>Total</span>
        <span className="price">{formatPrice(totals.total)}</span>
      </div>
    </div>
  );
}

/** Carrito y checkout en el panel lateral del prototipo. */
export function CartSheet() {
  const open = useUiStore((s) => s.panel === 'cart');
  const openPanel = useUiStore((s) => s.openPanel);
  const closePanel = useUiStore((s) => s.closePanel);
  const navigate = useNavigate();

  const { lines, setQty, clear } = useCart();
  const { data: store } = useStoreConfig();
  const { data: discounts } = usePaymentDiscounts();
  const { data: shippingOptions } = useShippingOptions();
  const { user } = useCustomerAuth();
  const validateCoupon = useValidateCoupon();
  const createOrder = useCreateOrder();

  const methods: PaymentMethod[] = store?.enabledPaymentMethods ?? [];
  const canPickup = Boolean(store?.pickupAddress);

  const [step, setStep] = useState<Step>('cart');
  const [delivery, setDelivery] = useState<DeliveryType>('pickup');
  const [payment, setPayment] = useState<PaymentMethod>('transferencia');
  const [couponInput, setCouponInput] = useState('');
  const [applied, setApplied] = useState<AppliedCoupon | null>(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [formError, setFormError] = useState('');
  const [order, setOrder] = useState<PublicOrderResponse | null>(null);
  const [orderDelivery, setOrderDelivery] = useState<DeliveryType>('pickup');

  // Medio de pago efectivo: el elegido si está habilitado, si no el primero de Nexus.
  const pay: PaymentMethod = methods.includes(payment) ? payment : (methods[0] ?? payment);
  const deliveryType: DeliveryType = canPickup ? delivery : 'delivery';

  const signature = lines.map((l) => `${l.key}x${l.qty}`).join(',');
  const coupon = applied && applied.signature === signature ? applied.result : null;
  const totals = useCartTotals({ delivery: deliveryType, payment: pay, coupon });
  const payLabel = PAYMENT_LABELS[pay] ?? pay;
  const shippingName = shippingOptions?.[0]?.name ?? 'Envío a domicilio';

  const close = () => {
    closePanel();
    if (step === 'done') {
      setStep('cart');
      setOrder(null);
    }
  };

  const applyCoupon = () => {
    const code = couponInput.trim();
    if (!code) return;
    validateCoupon.mutate(
      {
        codigoDescuento: code,
        productos: lines.map((l) => ({
          cantidad: l.qty,
          precio: l.price,
          categoria: l.categories[0] ?? '',
          categorias: l.categories,
        })),
      },
      {
        onSuccess: (result) => {
          setApplied(result.isValid ? { code, result, signature } : null);
          setCouponMsg(
            result.isValid
              ? `Cupón aplicado${result.type === 'percentage' && result.value ? `: ${result.value}% OFF` : ''}`
              : result.message,
          );
        },
        onError: (error) => setCouponMsg(error.message),
      },
    );
  };

  const confirm = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => formText(fd, k);
    const required = ['name', 'lastName', 'documentNumber', 'email', 'phone'];
    if (deliveryType === 'delivery') required.push('street', 'city');
    if (required.some((k) => !get(k))) {
      setFormError('Completá todos los datos para confirmar.');
      return;
    }
    if (!/^\d{7,11}$/.test(get('documentNumber'))) {
      setFormError('Ingresá un DNI o CUIT válido, sin puntos.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(get('email'))) {
      setFormError('Revisá el email.');
      return;
    }
    // Resiliencia del blueprint: todo producto con variantes debe tener productVariantId.
    if (lines.some((l) => l.variantSku && !l.productVariantId)) {
      setFormError('Hay productos sin variante elegida. Volvé a agregarlos desde la ficha.');
      return;
    }
    setFormError('');

    createOrder.mutate(
      {
        couponCode: coupon ? applied?.code : undefined,
        deliveryCost: totals.shipping,
        customerData: {
          name: get('name'),
          lastName: get('lastName'),
          email: get('email'),
          phone: get('phone'),
          documentNumber: get('documentNumber'),
          deliveryType,
          shippingMethodName: deliveryType === 'pickup' ? 'Retiro en local' : shippingName,
          address:
            deliveryType === 'delivery'
              ? JSON.stringify({
                  street: get('street'),
                  city: get('city'),
                  state: 'Corrientes',
                  zipCode: get('zipCode') || undefined,
                })
              : '',
          paymentMethod: pay,
          notes: get('notes') || undefined,
        },
        cart: lines.map((l) => ({
          product: { id: l.productId, name: l.name, price: l.price },
          qty: l.qty,
          productVariantId: l.productVariantId,
          promotionId: null,
          description: l.description || undefined,
        })),
      },
      {
        onSuccess: (res) => {
          const redirect = res.mercadopagoPreference?.redirectUrl;
          if (redirect) {
            // El carrito se vacía al volver aprobado en /checkout/success.
            closePanel();
            if (redirect.startsWith('/')) navigate(redirect);
            else window.location.assign(redirect);
            return;
          }
          setOrder(res);
          setOrderDelivery(deliveryType);
          setStep('done');
          setApplied(null);
          setCouponInput('');
          setCouponMsg('');
          clear();
        },
        onError: (error) => setFormError(error.message),
      },
    );
  };

  const title =
    step === 'done' ? 'Pedido confirmado' : step === 'data' ? 'Tus datos' : 'Tu carrito';

  let body;
  let footer;

  if (step === 'done' && order) {
    body = (
      <>
        <div className="rounded-btn bg-[#E7EBDD] p-3.5 text-[15px]">
          <b>Pedido {order.correlative}</b>
          <br />
          Te mandamos la confirmación por email.{' '}
          {orderDelivery === 'pickup'
            ? 'Te esperamos en el local para retirarlo.'
            : 'Te avisamos cuando sale el envío.'}
        </div>
        {order.modoIntention?.deeplink && (
          <p className="mt-4">
            <a className="btn" href={order.modoIntention.deeplink}>
              Pagar con MODO
            </a>
          </p>
        )}
        {order.modoIntention?.qr && (
          <img src={order.modoIntention.qr} alt="Código QR de MODO" className="mt-4 w-56" />
        )}
        {env.mock && (
          <p className="text-[13px] text-ink2">Prototipo: no se generó ninguna venta.</p>
        )}
      </>
    );
    footer = (
      <button type="button" className="btn" onClick={close}>
        Seguir comprando
      </button>
    );
  } else if (!lines.length) {
    body = <p className="text-ink2">Tu carrito está vacío.</p>;
    footer = (
      <button
        type="button"
        className="btn btn-line"
        onClick={() => {
          close();
          navigate('/#tienda');
        }}
      >
        Ir a la tienda
      </button>
    );
  } else if (step === 'data') {
    const input = 'field';
    body = (
      <form id="checkout-form" noValidate onSubmit={confirm} className="grid gap-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="form-label">
            Nombre
            <input
              name="name"
              className={input}
              autoComplete="given-name"
              defaultValue={user?.name ?? ''}
            />
          </label>
          <label className="form-label">
            Apellido
            <input
              name="lastName"
              className={input}
              autoComplete="family-name"
              defaultValue={user?.lastName ?? ''}
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="form-label">
            DNI
            <input
              name="documentNumber"
              className={input}
              inputMode="numeric"
              defaultValue={user?.documentNumber ?? ''}
            />
          </label>
          <label className="form-label">
            Teléfono
            <input
              name="phone"
              type="tel"
              className={input}
              autoComplete="tel"
              defaultValue={user?.phone ?? ''}
            />
          </label>
        </div>
        <label className="form-label">
          Email
          <input
            name="email"
            type="email"
            className={input}
            autoComplete="email"
            defaultValue={user?.email ?? ''}
          />
        </label>
        {deliveryType === 'delivery' ? (
          <>
            <label className="form-label">
              Dirección de entrega
              <input name="street" className={input} autoComplete="street-address" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="form-label">
                Ciudad
                <input
                  name="city"
                  className={input}
                  autoComplete="address-level2"
                  defaultValue="Paso de los Libres"
                />
              </label>
              <label className="form-label">
                Código postal
                <input
                  name="zipCode"
                  className={input}
                  autoComplete="postal-code"
                  inputMode="numeric"
                />
              </label>
            </div>
          </>
        ) : (
          <p className="m-0 text-[13px] text-ink2">
            Retirás en {store?.pickupAddress}
            {store?.pickupHours ? `, de ${store.pickupHours}` : ''}.
          </p>
        )}
        <label className="form-label">
          Notas
          <input name="notes" className={input} placeholder="Opcional" />
        </label>
        {pay === 'mercadopago' && (
          <p className="m-0 text-[13px] text-ink2">
            Al confirmar te llevamos a Mercado Pago para pagar.
          </p>
        )}
        {formError && (
          <p className="msg err" role="alert">
            {formError}
          </p>
        )}
      </form>
    );
    footer = (
      <>
        <Summary totals={totals} delivery={deliveryType} paymentLabel={payLabel} />
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
          <button type="button" className="btn btn-line" onClick={() => setStep('cart')}>
            Volver
          </button>
          <button
            type="submit"
            form="checkout-form"
            className="btn"
            disabled={createOrder.isPending}
          >
            {createOrder.isPending
              ? 'Procesando…'
              : pay === 'mercadopago'
                ? 'Ir a pagar con Mercado Pago'
                : 'Confirmar pedido'}
          </button>
        </div>
      </>
    );
  } else {
    body = (
      <>
        {lines.map((l) => (
          <div
            key={l.key}
            className="grid grid-cols-[76px_minmax(0,1fr)_auto] gap-3.5 border-b border-line py-3.5"
          >
            <div className="aspect-square overflow-hidden rounded-btn bg-[#F3EADF]">
              <ProductImage
                url={l.imageUrl}
                alt={l.name}
                hex={l.colorHex}
                category={l.categories[0]}
              />
            </div>
            <div>
              <b className="font-medium">{l.name}</b>
              {l.description && <div className="text-[13px] text-ink2">{l.description}</div>}
              <div className="mt-2 flex w-max items-center rounded-btn border border-field bg-white">
                <button
                  type="button"
                  className={qtyBtn}
                  aria-label="Uno menos"
                  onClick={() => setQty(l.key, l.qty - 1)}
                >
                  −
                </button>
                <span className="min-w-7 text-center tabular-nums">{l.qty}</span>
                <button
                  type="button"
                  className={qtyBtn}
                  aria-label="Uno más"
                  disabled={l.qty >= l.max}
                  onClick={() => setQty(l.key, l.qty + 1)}
                >
                  +
                </button>
              </div>
            </div>
            <span className="price">{formatPrice(l.price * l.qty)}</span>
          </div>
        ))}

        <div className="mt-5 grid gap-3.5">
          {canPickup && (
            <div
              role="group"
              aria-label="Entrega"
              className="grid grid-cols-2 overflow-hidden rounded-btn border border-field"
            >
              {(
                [
                  ['pickup', 'Retiro en el local'],
                  ['delivery', shippingName],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={deliveryType === value}
                  onClick={() => setDelivery(value)}
                  className={`min-h-11 cursor-pointer border-0 text-sm ${
                    deliveryType === value ? 'bg-ink text-paper' : 'bg-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {deliveryType === 'delivery' &&
            store &&
            store.freeShippingThreshold > 0 &&
            !totals.freeShipping && (
              <p className="m-0 -mt-1.5 text-[13px] text-ink2">
                Te faltan{' '}
                {formatPrice(
                  store.freeShippingThreshold - (totals.subtotal - totals.club - totals.coupon),
                )}{' '}
                para el envío gratis.
              </p>
            )}

          {methods.length > 0 && (
            <label className="form-label">
              Medio de pago
              <select className="field" value={pay} onChange={(e) => setPayment(e.target.value)}>
                {methods.map((m) => {
                  const d = discountForMethod(discounts, m);
                  return (
                    <option key={m} value={m}>
                      {PAYMENT_LABELS[m] ?? m}
                      {d ? ` (${d.percentage}% OFF)` : ''}
                    </option>
                  );
                })}
              </select>
            </label>
          )}

          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <input
              className="field"
              placeholder="Código de descuento"
              aria-label="Código de descuento"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyCoupon();
              }}
            />
            <button
              type="button"
              className="btn btn-line"
              onClick={applyCoupon}
              disabled={validateCoupon.isPending}
            >
              Aplicar
            </button>
          </div>
          {couponMsg && (
            <p className={`m-0 -mt-1.5 text-[13px] ${coupon ? '' : 'text-ink2'}`} role="status">
              {applied && !coupon ? 'El carrito cambió: aplicá el cupón de nuevo.' : couponMsg}
            </p>
          )}

          {!user && store?.isClubActive && (
            <p className="m-0 text-[13px] text-ink2">
              <button type="button" className="link" onClick={() => openPanel('account')}>
                Ingresá con tu DNI
              </button>{' '}
              para sumar puntos y descuentos del Club Amigos.
            </p>
          )}
        </div>
      </>
    );
    footer = (
      <>
        <Summary totals={totals} delivery={deliveryType} paymentLabel={payLabel} />
        <button type="button" className="btn" onClick={() => setStep('data')}>
          Continuar
        </button>
      </>
    );
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      label="Carrito"
      header={<h2 className="text-[26px]">{title}</h2>}
      footer={footer}
    >
      {body}
    </Sheet>
  );
}
