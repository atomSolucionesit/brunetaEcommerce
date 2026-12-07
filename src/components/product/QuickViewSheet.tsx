import { Sheet } from '@/components/ui/Sheet';
import { useProduct } from '@/hooks/useProduct';
import { categoryName } from '@/lib/product';
import { useUiStore } from '@/stores/ui.store';
import { ProductDetail } from './ProductDetail';

/** Vista rápida de producto (panel ancho del prototipo). */
export function QuickViewSheet() {
  const productId = useUiStore((s) => s.quickViewId);
  const close = useUiStore((s) => s.closeQuickView);
  const openPanel = useUiStore((s) => s.openPanel);
  const { data: product, isPending, isError } = useProduct(productId);

  return (
    <Sheet
      open={Boolean(productId)}
      onClose={close}
      wide
      label={product?.name ?? 'Producto'}
      header={
        <span className="text-[13px] text-ink2">
          {product ? [categoryName(product), product.brand?.name].filter(Boolean).join(' · ') : ''}
        </span>
      }
    >
      {product ? (
        <ProductDetail
          key={product.id}
          product={product}
          showPageLink
          onAdded={() => openPanel('cart')}
        />
      ) : isError ? (
        <p className="text-ink2">No pudimos cargar este producto.</p>
      ) : (
        isPending && <p className="text-ink2">Cargando…</p>
      )}
    </Sheet>
  );
}
