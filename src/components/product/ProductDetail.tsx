import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartIcon } from '@/components/ui/icons';
import { useCart } from '@/hooks/useCart';
import { useStoreConfig } from '@/hooks/useCatalog';
import { usePaymentDiscounts } from '@/hooks/useCheckout';
import { useFavorites } from '@/hooks/useFavorites';
import { formatPrice } from '@/lib/format';
import {
  categoryName,
  categoryNames,
  discountForMethod,
  initialSelection,
  isOptionAvailable,
  resolveVariant,
  selectionHex,
  selectionLabel,
  unitPrice,
  type OptionSelection,
} from '@/lib/product';
import type { Product } from '@/types/nexus.dto';
import { ProductImage } from './ProductImage';

interface ProductDetailProps {
  product: Product;
  /** Se llama después de agregar al carrito (la vista rápida se cierra y abre el carrito). */
  onAdded?: () => void;
  /** Muestra el link a la ficha completa (solo en la vista rápida). */
  showPageLink?: boolean;
}

/**
 * Ficha de producto: selector de variantes que resuelve `productVariantId`,
 * stock por variante y bloqueo de combinaciones sin stock.
 * Los padres lo montan con key={product.id} para reiniciar la selección.
 */
export function ProductDetail({ product: p, onAdded, showPageLink = false }: ProductDetailProps) {
  const [selection, setSelection] = useState<OptionSelection>(() => initialSelection(p));
  const [qty, setQty] = useState(1);
  const { add } = useCart();
  const { data: store } = useStoreConfig();
  const { data: discounts } = usePaymentDiscounts();
  const { isFavorite, toggle } = useFavorites();

  const variant = resolveVariant(p, selection);
  const stock = p.hasVariants ? (variant?.stock ?? 0) : p.stock;
  const price = unitPrice(p, selection);
  const transfer = discountForMethod(discounts, 'transferencia');
  const hex = selectionHex(p, selection);
  const canBuy = stock > 0 && (!p.hasVariants || variant !== null);
  const fav = isFavorite(p.id);

  const choose = (groupId: string, optionId: string) => {
    setSelection((s) => ({ ...s, [groupId]: optionId }));
    setQty(1);
  };

  const addToCart = () => {
    if (!canBuy) return;
    add({
      productId: p.id,
      productVariantId: variant?.id ?? null,
      sku: p.sku,
      variantSku: variant?.sku ?? null,
      name: p.name,
      description: selectionLabel(p, selection),
      price,
      qty,
      max: stock,
      imageUrl: p.images[0]?.url ?? null,
      colorHex: hex,
      categories: categoryNames(p),
    });
    onAdded?.();
  };

  const stockText = !stock
    ? 'Sin stock en esta variante'
    : stock <= 2
      ? `Quedan ${stock} en el depósito`
      : 'En stock, listo para entregar';

  return (
    <div className="grid grid-cols-1 gap-7 min-[761px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="relative aspect-square overflow-hidden rounded-card bg-[#F3EADF]">
        <ProductImage url={p.images[0]?.url} alt={p.name} hex={hex} category={categoryName(p)} />
        <button
          type="button"
          aria-pressed={fav}
          aria-label={fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          onClick={() => toggle(p.id)}
          className="absolute right-3 top-3 grid h-10 w-10 cursor-pointer place-items-center rounded-full border-0 bg-white/85"
        >
          <HeartIcon className={`h-[18px] w-[18px] ${fav ? '[&_path]:fill-ink' : ''}`} />
        </button>
      </div>

      <div>
        <h2 className="mb-2.5 mt-1 text-[28px] min-[761px]:text-[34px]">{p.name}</h2>
        {(store?.showPrices ?? true) && (
          <>
            <div className="price text-[26px] font-semibold">{formatPrice(price)}</div>
            {transfer && (
              <div className="price text-[15px] text-sageD">
                {formatPrice(price * (1 - transfer.percentage / 100))} pagando por transferencia
              </div>
            )}
          </>
        )}

        {p.variantGroups.map((group) => {
          const selected = group.options.find((o) => o.id === selection[group.id]);
          return (
            <div key={group.id} className="mt-[22px]">
              <p className="mb-2 mt-0 text-sm">
                {group.name}:{' '}
                <b className="font-semibold">{selected?.name ?? 'elegí una opción'}</b>
              </p>
              <div className="flex flex-wrap gap-2">
                {group.options.map((option) => {
                  const available = isOptionAvailable(p, selection, group.id, option.id);
                  const pressed = option.id === selection[group.id];
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={pressed}
                      disabled={!available}
                      title={available ? undefined : 'Sin stock'}
                      onClick={() => choose(group.id, option.id)}
                      className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-btn border bg-white px-3.5 text-[15px] disabled:cursor-not-allowed disabled:line-through disabled:opacity-40 ${
                        pressed
                          ? 'border-ink shadow-[inset_0_0_0_1px_theme(colors.ink)]'
                          : 'border-line'
                      }`}
                    >
                      {option.colorHex && (
                        <i
                          className="h-5 w-5 rounded-full border border-black/10"
                          style={{ background: option.colorHex }}
                        />
                      )}
                      {option.name}
                      {option.price > 0 && (
                        <span className="text-[13px] text-ink2">+{formatPrice(option.price)}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {(store?.showStock ?? true) && (
          <p className="my-[18px] flex items-center gap-2 text-sm">
            <span className={`h-2 w-2 rounded-full ${stock ? 'bg-sage' : 'bg-[#B5652B]'}`} />
            {stockText}
          </p>
        )}

        <div className="mt-[18px] grid grid-cols-[auto_minmax(0,1fr)] gap-2.5">
          <div className="flex items-center rounded-btn border border-field bg-white">
            <button
              type="button"
              aria-label="Uno menos"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="h-[46px] w-11 cursor-pointer border-0 bg-transparent text-lg"
            >
              −
            </button>
            <span className="min-w-7 text-center tabular-nums">{qty}</span>
            <button
              type="button"
              aria-label="Uno más"
              onClick={() => setQty((q) => Math.max(1, Math.min(stock, q + 1)))}
              className="h-[46px] w-11 cursor-pointer border-0 bg-transparent text-lg"
            >
              +
            </button>
          </div>
          <button type="button" className="btn" disabled={!canBuy} onClick={addToCart}>
            Agregar al carrito
          </button>
        </div>

        {p.description && <p className="mt-[22px] text-[15px] text-ink2">{p.description}</p>}

        <div className="mt-6 border-t border-line text-sm [&>div]:grid [&>div]:grid-cols-[8.5em_minmax(0,1fr)] [&>div]:gap-2.5 [&>div]:border-b [&>div]:border-line [&>div]:py-2.5">
          <div>
            <span className="text-ink2">SKU</span>
            <span>{variant?.sku ?? p.sku}</span>
          </div>
          {store && (
            <div>
              <span className="text-ink2">Envío</span>
              <span>
                {formatPrice(store.deliveryPrice)}
                {store.freeShippingThreshold > 0 &&
                  ` · gratis desde ${formatPrice(store.freeShippingThreshold)}`}
              </span>
            </div>
          )}
          {store?.pickupAddress && (
            <div>
              <span className="text-ink2">Retiro</span>
              <span>{store.pickupAddress}</span>
            </div>
          )}
        </div>

        {showPageLink && (
          <p className="mt-5 text-sm">
            <Link
              to={`/producto/${encodeURIComponent(p.id)}`}
              className="underline underline-offset-4"
            >
              Ver ficha completa
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
