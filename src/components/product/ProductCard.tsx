import { HeartIcon } from '@/components/ui/icons';
import { useStoreConfig } from '@/hooks/useCatalog';
import { usePaymentDiscounts } from '@/hooks/useCheckout';
import { useFavorites } from '@/hooks/useFavorites';
import { formatPrice } from '@/lib/format';
import { categoryName, discountForMethod, firstColorHex, hasPriceOptions } from '@/lib/product';
import { useUiStore } from '@/stores/ui.store';
import type { Product } from '@/types/nexus.dto';
import { ProductImage } from './ProductImage';

/** Tarjeta de producto del prototipo: etiqueta de stock, favorito, precio y precio con transferencia. */
export function ProductCard({ product }: { product: Product }) {
  const openQuickView = useUiStore((s) => s.openQuickView);
  const { isFavorite, toggle } = useFavorites();
  const { data: discounts } = usePaymentDiscounts();
  const { data: store } = useStoreConfig();
  const transfer = discountForMethod(discounts, 'transferencia');
  const fav = isFavorite(product.id);
  const showStock = store?.showStock ?? true;
  const showPrices = store?.showPrices ?? true;

  const stock = product.stock;
  let tag: { text: string; dark: boolean } | null = null;
  if (showStock && stock === 0) tag = { text: 'Sin stock', dark: true };
  else if (showStock && stock <= 2) tag = { text: `Últimas ${stock}`, dark: true };
  else if (product.outstanding && product.outstandingDescription)
    tag = { text: product.outstandingDescription, dark: false };

  const swatches = product.variantGroups.find((g) => g.kind === 'COLOR');
  const open = () => openQuickView(product.id);

  return (
    <article
      className="group relative flex cursor-pointer flex-col gap-1 text-left"
      tabIndex={0}
      role="button"
      aria-label={product.name}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      }}
    >
      <div className="relative mb-2.5 aspect-square overflow-hidden rounded-card bg-[#F3EADF] transition-colors duration-300 group-hover:bg-[#EEE2D3]">
        <ProductImage
          url={product.images[0]?.url}
          alt={product.name}
          hex={firstColorHex(product)}
          category={categoryName(product)}
          className="transition-transform duration-[600ms] group-hover:scale-[1.04]"
        />
        {tag && (
          <span
            className={`absolute left-2.5 top-2.5 rounded-sm px-2 py-1 text-xs ${
              tag.dark ? 'bg-ink text-paper' : 'bg-paper'
            }`}
          >
            {tag.text}
          </span>
        )}
        <button
          type="button"
          aria-pressed={fav}
          aria-label={fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          onClick={(e) => {
            e.stopPropagation();
            toggle(product.id);
          }}
          onKeyDown={(e) => e.stopPropagation()}
          className="absolute right-2 top-2 grid h-10 w-10 cursor-pointer place-items-center rounded-full border-0 bg-white/85"
        >
          <HeartIcon className={`h-[18px] w-[18px] ${fav ? '[&_path]:fill-ink' : ''}`} />
        </button>
      </div>
      <span className="text-xs text-ink2">{product.brand?.name}</span>
      <h3 className="font-sans text-[15px] font-medium leading-[1.35] min-[681px]:text-base">
        {product.name}
      </h3>
      {showPrices && (
        <>
          <span className="price text-[17px] font-semibold">
            {hasPriceOptions(product) ? 'Desde ' : ''}
            {formatPrice(product.sellingPrice)}
          </span>
          {transfer && (
            <span className="price whitespace-normal text-[13px] text-sageD">
              {formatPrice(product.sellingPrice * (1 - transfer.percentage / 100))} con
              transferencia
            </span>
          )}
        </>
      )}
      {swatches && (
        <span className="mt-1.5 flex gap-1.5">
          {swatches.options.map((o) => (
            <i
              key={o.id}
              title={o.name}
              className="h-3.5 w-3.5 rounded-full border border-black/10"
              style={{ background: o.colorHex ?? undefined }}
            />
          ))}
        </span>
      )}
    </article>
  );
}
