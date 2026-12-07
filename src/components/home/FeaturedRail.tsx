import { useRef } from 'react';
import { ProductCard } from '@/components/product/ProductCard';
import { Reveal } from '@/components/ui/Reveal';
import { useOutstandingProducts } from '@/hooks/useCatalog';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/** "Lo más elegido": productos destacados de Nexus en un carril con flechas. */
export function FeaturedRail() {
  const { data: products = [] } = useOutstandingProducts(10);
  const railRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const step = () => {
    const first = railRef.current?.firstElementChild;
    return first ? first.getBoundingClientRect().width + 18 : 300;
  };
  const move = (dir: 1 | -1, smooth = true) =>
    railRef.current?.scrollBy({
      left: dir * step(),
      behavior: smooth && !reduced ? 'smooth' : 'auto',
    });

  if (!products.length) return null;

  return (
    <section id="destacados" className="band !pb-0">
      <div className="mx-auto max-w-wrap">
        <Reveal className="mb-[26px] flex flex-wrap items-end justify-between gap-4">
          <h2>Lo más elegido</h2>
          <div className="flex gap-2">
            {(
              [
                [-1, 'Anteriores', '←'],
                [1, 'Siguientes', '→'],
              ] as const
            ).map(([dir, label, arrow]) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                onClick={() => move(dir)}
                className="h-[46px] w-[46px] cursor-pointer rounded-full border border-ink bg-transparent text-lg"
              >
                {arrow}
              </button>
            ))}
          </div>
        </Reveal>
        <div
          ref={railRef}
          tabIndex={0}
          aria-label="Productos destacados"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') move(1, false);
            if (e.key === 'ArrowLeft') move(-1, false);
          }}
          className="grid snap-x snap-mandatory auto-cols-[72%] grid-flow-col gap-[18px] overflow-x-auto pb-2.5 [scrollbar-width:thin] min-[901px]:auto-cols-[minmax(260px,calc((100%-54px)/4))] [&>*]:snap-start"
        >
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
