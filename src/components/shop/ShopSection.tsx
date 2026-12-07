import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '@/components/product/ProductCard';
import { SearchIcon } from '@/components/ui/icons';
import { Reveal } from '@/components/ui/Reveal';
import { env } from '@/config/env';
import { useCatalogList, useStoreConfig } from '@/hooks/useCatalog';
import type { Product } from '@/types/nexus.dto';

type Sort = 'pos' | 'asc' | 'desc';

/** La tienda: búsqueda, categorías, marcas, orden y "Ver más" (páginas de 24). */
export function ShopSection() {
  const { data: store } = useStoreConfig();
  const [params, setParams] = useSearchParams();
  const categoryId = params.get('categoria') ?? '';

  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('');
  const [sort, setSort] = useState<Sort>('pos');

  // Búsqueda con pausa de 250 ms mientras se escribe.
  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  const list = useCatalogList({
    search,
    categoryId,
    brandId: brand ? Number(brand) : null,
  });

  const products = useMemo(() => {
    const all = (list.data?.pages ?? [])
      .flatMap((page) => page.products)
      .map((item) => item.product)
      .filter((p): p is Product => p !== null);
    if (sort === 'pos') return all;
    return [...all].sort((a, b) =>
      sort === 'asc' ? a.sellingPrice - b.sellingPrice : b.sellingPrice - a.sellingPrice,
    );
  }, [list.data, sort]);

  const total = list.data?.pages[0]?.pagination.total ?? 0;

  const setCategory = (id: string) => {
    const next = new URLSearchParams(params);
    if (id) next.set('categoria', id);
    else next.delete('categoria');
    setParams(next, { replace: true, preventScrollReset: true });
  };

  return (
    <section id="tienda" className="band">
      <div className="mx-auto max-w-wrap">
        <Reveal className="mb-[26px] flex flex-wrap items-end justify-between gap-4">
          <h2>La tienda</h2>
          {env.mock && (
            <p className="m-0 text-[13px] text-ink2">
              Productos, precios y stock de ejemplo, con la misma estructura que devuelve Nexus.
            </p>
          )}
        </Reveal>

        <div className="mb-3.5 mt-[26px] grid grid-cols-2 gap-3 min-[681px]:grid-cols-[minmax(0,1fr)_auto_auto]">
          <label className="relative col-span-2 min-[681px]:col-span-1">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2" />
            <input
              id="q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar sofá, mesa, espejo…"
              aria-label="Buscar productos"
              className="field !pl-[42px]"
            />
          </label>
          <select
            aria-label="Marca"
            className="field"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          >
            <option value="">Marcas: todas</option>
            {store?.brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Ordenar"
            className="field"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
          >
            <option value="pos">Destacados</option>
            <option value="asc">Menor precio</option>
            <option value="desc">Mayor precio</option>
          </select>
        </div>

        <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Categorías">
          {[{ id: '', name: 'Todo' }, ...(store?.categories ?? [])].map((c) => {
            const active = c.id === categoryId;
            return (
              <button
                key={c.id || 'todo'}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(c.id)}
                className={`min-h-10 cursor-pointer rounded-sm border px-4 text-[15px] ${
                  active ? 'border-ink bg-ink text-paper' : 'border-line bg-transparent'
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>

        <div className="mb-[18px] mt-4 flex justify-between border-t border-line pt-3.5 text-[13px] text-ink2">
          <span>{list.isPending ? 'Cargando…' : `${total} producto${total === 1 ? '' : 's'}`}</span>
          <span>{products.length ? `Mostrando ${products.length}` : ''}</span>
        </div>

        <div
          aria-live="polite"
          className={`grid grid-cols-2 gap-x-3 gap-y-[26px] min-[681px]:grid-cols-3 min-[681px]:gap-x-[18px] min-[681px]:gap-y-[34px] min-[1001px]:grid-cols-4 ${
            list.isFetching && !list.isFetchingNextPage ? 'opacity-60' : ''
          }`}
        >
          {list.isError ? (
            <p className="col-span-full py-12 text-center text-ink2">
              No pudimos cargar los productos. Probá de nuevo en un rato.
            </p>
          ) : !list.isPending && products.length === 0 ? (
            <p className="col-span-full py-12 text-center text-ink2">
              No encontramos productos con esa búsqueda. Probá con otra palabra o escribinos.
            </p>
          ) : (
            products.map((p) => <ProductCard key={p.id} product={p} />)
          )}
        </div>

        {list.hasNextPage && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              className="btn btn-line"
              disabled={list.isFetchingNextPage}
              onClick={() => void list.fetchNextPage()}
            >
              {list.isFetchingNextPage ? 'Cargando…' : 'Ver más productos'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
