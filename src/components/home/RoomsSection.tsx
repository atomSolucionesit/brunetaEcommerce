import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { roomArtFor } from '@/config/scene';
import { useCategoryCounts, useStoreConfig } from '@/hooks/useCatalog';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { artMarkup } from '@/lib/art';
import type { Category } from '@/types/nexus.dto';

function RoomCard({
  category,
  count,
  onSelect,
}: {
  category: Category;
  count?: number;
  onSelect: () => void;
}) {
  const pieces = roomArtFor(category.name);
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-[min(80vw,430px)] flex-none cursor-pointer snap-start flex-col overflow-hidden rounded-card border border-line bg-paper p-0 text-left"
    >
      <div className="aspect-[4/3] bg-[#F1E4D4]">
        <svg viewBox="0 0 600 450" aria-hidden="true" className="block h-full w-full">
          <rect width="600" height="300" fill="#F1E5D6" />
          <rect y="300" width="600" height="150" fill="#E8D5BA" />
          <g transform="translate(0 110)">
            {pieces.map(([kind, fabric, x, y, w], i) => (
              <svg
                key={i}
                x={x}
                y={y}
                width={w}
                height={w * 0.75}
                viewBox="0 0 400 300"
                dangerouslySetInnerHTML={{
                  __html: artMarkup(kind, fabric ?? undefined, '#B07D52'),
                }}
              />
            ))}
          </g>
        </svg>
      </div>
      <div className="flex items-end justify-between gap-3 px-5 pb-5 pt-[18px]">
        <div>
          <h3 className="text-[30px]">{category.name}</h3>
          <span className="text-[13px] text-ink2">
            {count === undefined ? ' ' : `${count} producto${count === 1 ? '' : 's'}`}
          </span>
        </div>
        <span className="whitespace-nowrap border-b border-ink pb-0.5 text-sm">
          Ver {category.name.toLowerCase()}
        </span>
      </div>
    </button>
  );
}

/** "Comprá por ambiente": scroll horizontal fijado; con reduced motion, scroll nativo. */
export function RoomsSection() {
  const { data: store } = useStoreConfig();
  const categories = store?.categories ?? [];
  const counts = useCategoryCounts(categories);
  const navigate = useNavigate();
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
  }, [native, categories.length]);

  const select = (id: string) =>
    navigate({ pathname: '/', search: `?categoria=${encodeURIComponent(id)}`, hash: '#tienda' });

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
              Elegí un espacio de la casa y te mostramos todo lo que tenemos para armarlo.
            </p>
          </div>
        </div>
        <div
          ref={trackRef}
          className={`flex gap-[18px] px-gutter ${
            native ? 'snap-x snap-mandatory overflow-x-auto pb-2' : 'w-max will-change-transform'
          }`}
        >
          {categories.map((category) => (
            <RoomCard
              key={category.id}
              category={category}
              count={counts[category.id]}
              onSelect={() => select(category.id)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
