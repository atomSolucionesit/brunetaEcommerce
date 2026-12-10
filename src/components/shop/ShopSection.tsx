import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '@/components/product/ProductCard';
import { SearchIcon } from '@/components/ui/icons';
import { Reveal } from '@/components/ui/Reveal';
import { env } from '@/config/env';
import { useCatalogPage, useCategoryCounts, useStoreConfig } from '@/hooks/useCatalog';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { type CatalogSort, normalizeText } from '@/lib/bootstrap';
import type { Product } from '@/types/nexus.dto';

const filterTitle = 'mb-3 font-sans text-[13px] font-medium text-ink2';
const filterItem = (active: boolean) =>
  `flex w-full cursor-pointer items-baseline justify-between gap-3 border-0 border-l-2 bg-transparent py-1.5 pl-3 pr-0 text-left text-[15px] ${
    active ? 'border-ink font-medium text-ink' : 'border-transparent text-ink2 hover:text-ink'
  }`;

/** Números de página a mostrar: primera, última y vecinas de la actual, con saltos. */
function pageWindow(page: number, totalPages: number): (number | 'gap')[] {
  const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
  const pages = [...wanted].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out: (number | 'gap')[] = [];
  pages.forEach((p, i) => {
    const prev = pages[i - 1];
    if (prev !== undefined && p - prev > 1) out.push('gap');
    out.push(p);
  });
  return out;
}

function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  const btn = 'h-10 min-w-10 cursor-pointer rounded-btn border px-3 text-[15px] tabular-nums';
  return (
    <nav
      aria-label="Paginación"
      className="mt-10 flex flex-wrap items-center justify-center gap-1.5"
    >
      <button
        type="button"
        aria-label="Página anterior"
        className={`${btn} border-line bg-transparent disabled:cursor-not-allowed disabled:opacity-40`}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        ←
      </button>
      {pageWindow(page, totalPages).map((p, i) =>
        p === 'gap' ? (
          <span key={`gap-${i}`} className="px-1 text-ink2" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            aria-label={`Página ${p}`}
            aria-current={p === page ? 'page' : undefined}
            className={`${btn} ${p === page ? 'border-ink bg-ink text-paper' : 'border-line bg-transparent'}`}
            onClick={() => onChange(p)}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label="Página siguiente"
        className={`${btn} border-line bg-transparent disabled:cursor-not-allowed disabled:opacity-40`}
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        →
      </button>
    </nav>
  );
}

/**
 * La tienda: buscador global arriba (productos y categorías), filtros en una
 * barra lateral (categorías y marcas) y resultados paginados de a 10.
 */
export function ShopSection() {
  const { data: store } = useStoreConfig();
  const categories = useMemo(() => store?.categories ?? [], [store]);
  const brands = store?.brands ?? [];
  const counts = useCategoryCounts(categories);
  const reduced = useReducedMotion();
  const resultsRef = useRef<HTMLDivElement>(null);

  const [params, setParams] = useSearchParams();
  const categoryId = params.get('categoria') ?? '';

  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('');
  const [sort, setSort] = useState<CatalogSort>('pos');
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Búsqueda con pausa de 250 ms mientras se escribe.
  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  // La página vuelve a 1 cada vez que cambian los filtros o el orden.
  const filterKey = `${search}|${categoryId}|${brand}|${sort}`;
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;

  const result = useCatalogPage(
    { search, categoryId, brandId: brand ? Number(brand) : null },
    page,
    sort,
  );

  const products = (result.data?.products ?? [])
    .map((item) => item.product)
    .filter((p): p is Product => p !== null);
  const total = result.data?.pagination.total ?? 0;
  const totalPages = result.data?.pagination.totalPages ?? 1;

  // Categorías que coinciden con lo que se escribe en el buscador.
  const matchingCategories = useMemo(() => {
    const words = normalizeText(search).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return categories.filter((c) => {
      const name = normalizeText(c.name);
      return c.id !== categoryId && words.every((w) => name.includes(w));
    });
  }, [search, categories, categoryId]);

  const setCategory = (id: string) => {
    const next = new URLSearchParams(params);
    if (id) next.set('categoria', id);
    else next.delete('categoria');
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const pickCategory = (id: string) => {
    setCategory(id);
    setQuery('');
    setSearch('');
  };

  const clearFilters = () => {
    setCategory('');
    setBrand('');
    setQuery('');
    setSearch('');
  };

  const goToPage = (next: number) => {
    setPageState({ key: filterKey, page: next });
    resultsRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  const hasFilters = Boolean(categoryId || brand || search);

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

        {/* Barra superior: buscador global de productos y categorías, y orden. */}
        <div className="sticky top-16 z-20 border-y border-line bg-paper py-3">
          <div className="grid grid-cols-2 gap-3 min-[861px]:grid-cols-[minmax(0,1fr)_auto]">
            <label className="relative col-span-2 min-[861px]:col-span-1">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2" />
              <input
                id="q"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar productos o categorías: sofá, mesa, living…"
                aria-label="Buscar productos o categorías"
                className="field !pl-[42px]"
              />
            </label>
            <button
              type="button"
              className="btn btn-line min-[861px]:hidden"
              aria-expanded={filtersOpen}
              aria-controls="filtros"
              onClick={() => setFiltersOpen((v) => !v)}
            >
              {filtersOpen ? 'Ocultar filtros' : 'Filtros'}
            </button>
            <select
              aria-label="Ordenar"
              className="field"
              value={sort}
              onChange={(e) => setSort(e.target.value as CatalogSort)}
            >
              <option value="pos">Destacados</option>
              <option value="asc">Menor precio</option>
              <option value="desc">Mayor precio</option>
            </select>
          </div>
          {matchingCategories.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[13px]">
              <span className="text-ink2">Categorías:</span>
              {matchingCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => pickCategory(c.id)}
                  className="min-h-9 cursor-pointer rounded-sm border border-line bg-transparent px-3 text-[14px] hover:border-ink"
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-8 min-[861px]:grid-cols-[220px_minmax(0,1fr)] min-[861px]:gap-10">
          {/* Barra lateral de filtros. En mobile se despliega con el botón "Filtros". */}
          <aside
            id="filtros"
            aria-label="Filtros"
            className={`${filtersOpen ? 'grid' : 'hidden'} content-start gap-8 border-b border-line pb-6 min-[861px]:grid min-[861px]:border-0 min-[861px]:pb-0`}
          >
            <div>
              <h3 className={filterTitle}>Categorías</h3>
              <ul className="m-0 grid list-none gap-0.5 p-0">
                {[{ id: '', name: 'Todo' }, ...categories].map((c) => {
                  const active = c.id === categoryId;
                  const count = c.id ? counts[c.id] : undefined;
                  return (
                    <li key={c.id || 'todo'}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategory(c.id)}
                        className={filterItem(active)}
                      >
                        <span>{c.name}</span>
                        {count !== undefined && (
                          <span className="text-[13px] tabular-nums text-ink2">{count}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {brands.length > 0 && (
              <div>
                <h3 className={filterTitle}>Marcas</h3>
                <ul className="m-0 grid max-h-72 list-none gap-0.5 overflow-y-auto p-0">
                  {[{ id: '', name: 'Todas' }, ...brands].map((b) => {
                    const value = String(b.id);
                    const active = value === brand;
                    return (
                      <li key={value || 'todas'}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => setBrand(value)}
                          className={filterItem(active)}
                        >
                          {b.name}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {hasFilters && (
              <button
                type="button"
                className="link justify-self-start text-sm"
                onClick={clearFilters}
              >
                Limpiar filtros
              </button>
            )}
          </aside>

          <div ref={resultsRef} className="min-w-0 scroll-mt-40">
            <div className="mb-[18px] flex justify-between text-[13px] text-ink2">
              <span>
                {result.isPending ? 'Cargando…' : `${total} producto${total === 1 ? '' : 's'}`}
              </span>
              <span>{totalPages > 1 ? `Página ${page} de ${totalPages}` : ''}</span>
            </div>

            <div
              aria-live="polite"
              className={`grid grid-cols-2 gap-x-3 gap-y-[26px] min-[681px]:grid-cols-3 min-[681px]:gap-x-[18px] min-[681px]:gap-y-[34px] min-[861px]:grid-cols-2 min-[1101px]:grid-cols-3 ${
                result.isFetching ? 'opacity-60' : ''
              }`}
            >
              {result.isError ? (
                <p className="col-span-full py-12 text-center text-ink2">
                  No pudimos cargar los productos. Probá de nuevo en un rato.
                </p>
              ) : !result.isPending && products.length === 0 ? (
                <p className="col-span-full py-12 text-center text-ink2">
                  No encontramos productos con esa búsqueda. Probá con otra palabra o escribinos.
                </p>
              ) : (
                products.map((p) => <ProductCard key={p.id} product={p} />)
              )}
            </div>

            <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
          </div>
        </div>
      </div>
    </section>
  );
}
