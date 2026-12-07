import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductDetail } from '@/components/product/ProductDetail';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useProduct } from '@/hooks/useProduct';
import { categoryName } from '@/lib/product';
import { useUiStore } from '@/stores/ui.store';

/** Ficha de producto con URL propia: /producto/:id */
export function ProductPage() {
  const { id } = useParams();
  const { data: product, isPending, isError } = useProduct(id);
  const openPanel = useUiStore((s) => s.openPanel);
  const navigate = useNavigate();
  useDocumentTitle(product?.name);

  return (
    <section className="band !pt-10">
      <div className="mx-auto max-w-wrap">
        <nav aria-label="Ruta" className="mb-6 text-[13px] text-ink2">
          <Link to="/#tienda" className="no-underline hover:underline">
            Tienda
          </Link>
          {product && (
            <>
              {' · '}
              <button
                type="button"
                className="link font-normal no-underline hover:underline"
                onClick={() =>
                  navigate({
                    pathname: '/',
                    search: `?categoria=${encodeURIComponent(product.CategoryProduct[0]?.category.id ?? '')}`,
                    hash: '#tienda',
                  })
                }
              >
                {categoryName(product)}
              </button>
            </>
          )}
        </nav>
        {product ? (
          <ProductDetail key={product.id} product={product} onAdded={() => openPanel('cart')} />
        ) : isError ? (
          <div>
            <h1 className="text-4xl">No encontramos este producto.</h1>
            <Link to="/#tienda" className="btn mt-6">
              Ir a la tienda
            </Link>
          </div>
        ) : (
          isPending && <p className="text-ink2">Cargando…</p>
        )}
      </div>
    </section>
  );
}
