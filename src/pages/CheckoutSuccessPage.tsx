import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { env } from '@/config/env';
import { useCart } from '@/hooks/useCart';
import { useMercadoPagoReturn } from '@/hooks/useCheckout';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import type { MercadoPagoReturnPayload } from '@/types/nexus.dto';

/**
 * Vuelta de Mercado Pago: /checkout/success?collection_id=…&collection_status=…&external_reference=order-<saleId>
 * Reenvía los parámetros a POST /sales/mercadopago/return para que Nexus verifique el pago.
 */
export function CheckoutSuccessPage() {
  useDocumentTitle('Tu compra');
  const [params] = useSearchParams();
  const { clear } = useCart();

  const payload: MercadoPagoReturnPayload = {
    collection_id: params.get('collection_id') ?? undefined,
    collection_status: params.get('collection_status') ?? undefined,
    payment_id: params.get('payment_id') ?? undefined,
    status: params.get('status') ?? undefined,
    external_reference: params.get('external_reference') ?? undefined,
  };
  const hasReturn = Boolean(payload.external_reference);
  const { data, isPending, isError } = useMercadoPagoReturn(payload, hasReturn);

  const status = payload.collection_status ?? payload.status;
  const approved = Boolean(data?.success);
  const pending = status === 'pending' || status === 'in_process';

  useEffect(() => {
    if (data?.success) clear();
  }, [data?.success, clear]);

  let title = 'Estamos confirmando tu pago…';
  let text = 'Esto tarda unos segundos.';
  if (!hasReturn) {
    title = 'No encontramos un pago para confirmar.';
    text = 'Si ya pagaste, te llega la confirmación por email.';
  } else if (!isPending && approved) {
    title = '¡Gracias por tu compra!';
    text =
      'El pago quedó aprobado. Te mandamos la confirmación por email con los datos del pedido.';
  } else if (!isPending && pending) {
    title = 'Tu pago está en proceso.';
    text = 'Mercado Pago lo está revisando. Te avisamos por email apenas se acredite.';
  } else if (!isPending && isError && status === 'approved') {
    title = 'Estamos terminando de validar tu pago.';
    text = 'Mercado Pago aprobó el cobro. Te enviaremos la confirmación del pedido por email.';
  } else if (!isPending && (isError || !approved)) {
    title = 'El pago no se completó.';
    text =
      'No se hizo ningún cobro. Podés volver a intentarlo desde el carrito o elegir otro medio de pago.';
  }

  return (
    <section className="band">
      <div className="mx-auto max-w-wrap">
        <h1 className="max-w-[18ch] text-[clamp(40px,5vw,64px)]">{title}</h1>
        <p className="mb-7 mt-4 max-w-[48ch] text-ink2">{text}</p>
        {env.mock && (
          <p className="text-[13px] text-ink2">Prototipo: no se generó ninguna venta ni cobro.</p>
        )}
        <Link to="/#tienda" className="btn">
          Seguir comprando
        </Link>
      </div>
    </section>
  );
}
