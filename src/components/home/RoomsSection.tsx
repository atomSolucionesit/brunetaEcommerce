import { useEffect, useRef, useState } from 'react';
import { ProductImage } from '@/components/product/ProductImage';
import { useFeaturedForRooms, useStoreConfig } from '@/hooks/useCatalog';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { formatPrice } from '@/lib/format';
import { categoryName, firstColorHex, hasPriceOptions } from '@/lib/product';
import { useUiStore } from '@/stores/ui.store';
import type { Product } from '@/types/nexus.dto';

/** Máximo de productos en el carril: evita un scroll horizontal interminable. */
const MAX_PRODUCTS = 5;

function RoomCard({
  product,
  showPrice,
  onSelect,
}: {
  product: Product;
  showPrice: boolean;
  onSelect: () => void;
}) {
  const room = categoryName(product);
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-[min(80vw,430px)] flex-none cursor-pointer snap-start flex-col overflow-hidden rounded-card border border-line bg-paper p-0 text-left"
    >
      <div className="aspect-[4/3] overflow-hidden bg-[#F1E4D4]">
        <ProductImage
          url={product.images[0]?.url}
          alt={product.name}
          hex={firstColorHex(product)}
          category={room}
        />
      </div>
      <div className="flex items-end justify-between gap-3 px-5 pb-5 pt-[18px]">
        <div className="min-w-0">
          {room && <span className="text-[13px] text-ink2">{room}</span>}
          <h3 className="text-[26px] leading-[1.15]">{product.name}</h3>
          {showPrice && (
            <span className="price mt-1 block text-[15px]">
              {hasPriceOptions(product) ? 'Desde ' : ''}
              {formatPrice(product.sellingPrice)}
            </span>
          )}
        </div>
        <span className="whitespace-nowrap border-b border-ink pb-0.5 text-sm">Ver producto</span>
      </div>
    </button>
  );
}

/**
 * "Comprá por ambiente": hasta 5 productos destacados de Nexus en un carril
 * con scroll horizontal fijado; con reduced motion, scroll nativo.
 */
export function RoomsSection() {
  const products = useFeaturedForRooms(MAX_PRODUCTS);
  const { data: store } = useStoreConfig();
  const openQuickView = useUiStore((s) => s.openQuickView);
  const reduced = useReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [maxShift, setMaxShift] = useState(0);
  const native = reduced;

  useEffect(() => {
    if (native) return;
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    let frame = 0;
    let shift = 0;
    const apply = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const q = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - window.innerHeight)));
      track.style.transform = `translate3d(${-q * shift}px,0,0)`;
    };
    const measure = () => {
      shift = Math.max(0, track.scrollWidth - window.innerWidth);
      setMaxShift(shift);
      apply();
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
    };
  }, [native, products.length]);

  if (!products.length) return null;

  return (
    <section
      ref={sectionRef}
      id="ambientes"
      className="relative bg-cream"
      style={native ? undefined : { height: `calc(100svh + ${maxShift}px)` }}
    >
      <div
        className={
          native
            ? 'flex flex-col justify-center gap-7 py-[72px]'
            : 'sticky top-16 flex h-[calc(100svh-64px)] flex-col justify-center gap-7 overflow-hidden'
        }
      >
        <div className="mx-auto w-full max-w-wrap px-gutter">
          <div className="flex w-full flex-wrap items-end justify-between gap-5">
            <h2>Comprá por ambiente</h2>
            <p className="m-0 max-w-[36ch] text-ink2">
              Una selección de nuestros destacados para armar cada espacio de la casa.
            </p>
          </div>
        </div>
        <div
          ref={trackRef}
          className={`flex gap-[18px] px-gutter ${
            native ? 'snap-x snap-mandatory overflow-x-auto pb-2' : 'w-max will-change-transform'
          }`}
        >
          {products.map((product) => (
            <RoomCard
              key={product.id}
              product={product}
              showPrice={store?.showPrices ?? true}
              onSelect={() => openQuickView(product.id)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
