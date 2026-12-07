import type { ReactNode } from 'react';
import { BankIcon, StarIcon, StoreIcon, TruckIcon } from '@/components/ui/icons';
import { Reveal } from '@/components/ui/Reveal';
import { useStoreConfig } from '@/hooks/useCatalog';
import { usePaymentDiscounts } from '@/hooks/useCheckout';
import { formatPrice } from '@/lib/format';
import { discountForMethod, PAYMENT_LABELS } from '@/lib/product';

const ADDRESS = 'Colón 1211, Paso de los Libres, Corrientes';
const MAPS = 'https://maps.google.com/?q=Col%C3%B3n+1211,+Paso+de+los+Libres,+Corrientes';
const INSTAGRAM = 'https://www.instagram.com/brunetta.almacen/';

const listOf = (items: string[]) =>
  items.length > 1
    ? `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`
    : (items[0] ?? '');

/** "Vení a probarlos": horarios, dirección y beneficios (desde el catálogo de Nexus). */
export function VisitSection() {
  const { data: store } = useStoreConfig();
  const { data: discounts } = usePaymentDiscounts();
  const transfer = discountForMethod(discounts, 'transferencia');

  const perks: [ReactNode, string, string][] = [];
  if (store) {
    perks.push([
      <TruckIcon key="t" />,
      'Envío a domicilio',
      `${formatPrice(store.deliveryPrice)} en la ciudad${
        store.freeShippingThreshold > 0
          ? `, gratis desde ${formatPrice(store.freeShippingThreshold)}`
          : ''
      }.`,
    ]);
    perks.push([
      <BankIcon key="b" />,
      transfer ? `${transfer.percentage}% OFF por transferencia` : 'Medios de pago',
      `${listOf(store.enabledPaymentMethods.map((m) => PAYMENT_LABELS[m] ?? m))}.`,
    ]);
    if (store.pickupAddress)
      perks.push([
        <StoreIcon key="s" />,
        'Retiro en el local',
        `Sin cargo${store.pickupHours ? `, en ${store.pickupHours}` : ''}.`,
      ]);
    if (store.isClubActive)
      perks.push([
        <StarIcon key="c" />,
        'Club Amigos',
        'Ingresá con tu DNI, sumá puntos y descuentos.',
      ]);
  }

  return (
    <section id="visitanos" className="band">
      <div className="mx-auto grid max-w-wrap items-start gap-[clamp(32px,6vw,96px)] min-[861px]:grid-cols-2">
        <Reveal>
          <h2>Vení a probarlos</h2>
          <div className="mb-[30px] mt-[26px]">
            {(
              [
                ['Mañana', '8:30 a 12:30 hs'],
                ['Tarde', '17:00 a 21:00 hs'],
              ] as const
            ).map(([label, hours]) => (
              <div
                key={label}
                className="grid grid-cols-[8em_minmax(0,1fr)] items-baseline border-t border-line py-4 last:border-b"
              >
                <span className="text-ink2">{label}</span>
                <b className="whitespace-nowrap font-display text-[clamp(26px,3vw,36px)] font-normal">
                  {hours}
                </b>
              </div>
            ))}
          </div>
          <p className="mb-1 mt-0 text-[19px]">{store?.pickupAddress ?? ADDRESS}</p>
          <p className="mb-6 mt-0 text-ink2">
            <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
              @brunetta.almacen
            </a>{' '}
            en Instagram
          </p>
          <a
            className="btn btn-line"
            href={store?.pickupMapsUrl ?? MAPS}
            target="_blank"
            rel="noopener noreferrer"
          >
            Cómo llegar
          </a>
        </Reveal>
        <Reveal className="grid grid-cols-2 gap-x-6 gap-y-7">
          {perks.map(([icon, title, text]) => (
            <div key={title} className="grid gap-1.5">
              <span className="text-sage [&>svg]:h-7 [&>svg]:w-7">{icon}</span>
              <b className="font-semibold">{title}</b>
              <span className="text-[15px] text-ink2">{text}</span>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
