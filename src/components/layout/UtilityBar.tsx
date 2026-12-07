import { useStoreConfig } from '@/hooks/useCatalog';
import { usePaymentDiscounts } from '@/hooks/useCheckout';
import { formatPrice } from '@/lib/format';

/** Barra de beneficios: sale del catálogo (envío, retiro) y de los descuentos por medio de pago. */
export function UtilityBar() {
  const { data: store, isPending, isError } = useStoreConfig();
  const { data: discounts } = usePaymentDiscounts();
  const discount = discounts?.[0];

  const items: string[] = [];
  if (store) {
    if (store.freeShippingThreshold > 0)
      items.push(`Envío gratis desde ${formatPrice(store.freeShippingThreshold)}`);
    if (discount) items.push(discount.description);
    if (store.pickupAddress)
      items.push(`Retiro sin cargo en ${store.pickupAddress.split(',')[0] ?? store.pickupAddress}`);
  }

  return (
    <div className="util-bar flex flex-wrap justify-center gap-7 bg-ink px-4 py-[9px] text-center text-[13px] text-cream max-nav:[&>span:nth-child(n+2)]:hidden">
      {isPending && <span>Cargando beneficios…</span>}
      {isError && <span>Muebles y deco en Paso de los Libres</span>}
      {items.map((text) => (
        <span key={text}>{text}</span>
      ))}
    </div>
  );
}
