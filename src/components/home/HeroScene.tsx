import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LIVING_SCENE, type SceneLayer } from '@/config/scene';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { artMarkup } from '@/lib/art';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Piso de madera: tablas en perspectiva. */
const PLANKS = Array.from({ length: 30 }, (_, i) => (
  <path
    key={i}
    d={`M${i * 125 - 1500} 470L${i * 125 - 1590} 640`}
    stroke="#D6BE9E"
    strokeWidth="1.5"
  />
));

function Layer({ layer, visible }: { layer: SceneLayer; visible: boolean }) {
  const cls = `pc ${visible ? 'in' : ''}`;
  if (layer.kind === 'rug') {
    return (
      <g className={cls}>
        <ellipse cx="540" cy="582" rx="340" ry="42" fill="#C9B48F" opacity=".55" />
        <ellipse
          cx="540"
          cy="582"
          rx="310"
          ry="34"
          fill="none"
          stroke="#FBF8F3"
          strokeWidth="3"
          opacity=".6"
        />
      </g>
    );
  }
  if (layer.kind === 'frame') {
    return (
      <g className={cls}>
        <rect
          x="440"
          y="140"
          width="150"
          height="110"
          fill="#FBF8F3"
          stroke="#8A5A3B"
          strokeWidth="6"
        />
        <path d="M456 234l38-48 26 30 20-18 32 36z" fill="#C8D0B8" />
        <circle cx="560" cy="168" r="9" fill="#E6C9A3" />
      </g>
    );
  }
  if (layer.src) {
    return (
      <g className={cls}>
        <image href={layer.src} x={layer.x} y={layer.y} width={layer.w} height={layer.h} />
      </g>
    );
  }
  return (
    <g className={cls}>
      <svg
        x={layer.x}
        y={layer.y}
        width={layer.w}
        height={layer.h}
        viewBox="0 0 400 300"
        dangerouslySetInnerHTML={{ __html: artMarkup(layer.art, layer.fabric, layer.wood) }}
      />
    </g>
  );
}

/** Escena del living que se amuebla con el scroll (sticky + progreso). */
export function HeroScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [scrollProgress, setProgress] = useState(0);
  // Con reduced motion la escena aparece completa, sin animación de scroll.
  const progress = reduced ? 1 : scrollProgress;

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const next = clamp01(-rect.top / Math.max(1, rect.height - window.innerHeight));
      // Redondeamos para no re-renderizar en cada píxel.
      setProgress(Math.round(next * 100) / 100);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reduced]);

  const { room, layers } = LIVING_SCENE;

  return (
    <section ref={sectionRef} id="inicio" className={`relative ${reduced ? '' : 'h-[280vh]'}`}>
      <div
        className={`overflow-hidden bg-[#F1E5D6] ${
          reduced ? 'relative h-[calc(100svh-64px)]' : 'sticky top-16 h-[calc(100svh-64px)]'
        }`}
      >
        <div className="absolute inset-0">
          <svg
            viewBox="0 0 1000 640"
            preserveAspectRatio="xMidYMax meet"
            role="img"
            aria-label="Living que se va amueblando al hacer scroll"
            className="absolute bottom-0 left-[-25%] h-[56%] w-[150%] overflow-visible min-[821px]:left-0 min-[821px]:h-full min-[821px]:w-full"
          >
            {room ? (
              <image
                href={room}
                x="0"
                y="0"
                width="1000"
                height="640"
                preserveAspectRatio="xMidYMax slice"
              />
            ) : (
              <>
                <rect x="-2000" y="-2000" width="5000" height="2470" fill="#F1E5D6" />
                <rect x="-2000" y="470" width="5000" height="170" fill="#E6D0B2" />
                {PLANKS}
                <rect x="-2000" y="458" width="5000" height="14" fill="#E9DACA" />
                <rect x="690" y="40" width="220" height="280" fill="#EAF0EB" />
                <path d="M690 40h220v280H690z" fill="none" stroke="#FBF8F3" strokeWidth="12" />
                <path d="M800 40v280M690 180h220" stroke="#FBF8F3" strokeWidth="7" />
                <rect x="678" y="316" width="244" height="10" fill="#FBF8F3" />
              </>
            )}
            {layers.map((layer, i) => (
              <Layer key={i} layer={layer} visible={progress >= layer.at} />
            ))}
          </svg>
        </div>

        <div className="relative z-[2] mx-auto max-w-wrap px-gutter pt-[clamp(28px,5vh,64px)]">
          <h1 className="max-w-[11ch] text-[clamp(36px,10vw,46px)] min-[821px]:text-[clamp(40px,5vw,72px)]">
            Muebles hechos para quedarse.
          </h1>
          <p className="mb-[18px] mt-3 max-w-[36ch] text-[15px] text-ink2 min-[821px]:mb-[22px] min-[821px]:mt-4 min-[821px]:text-base">
            Living, comedor, dormitorio y deco. Comprá online, retiralo en el local o recibilo en tu
            casa.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link className="btn" to="/#tienda">
              Ver la tienda
            </Link>
            <Link className="btn btn-line" to="/#interiores">
              Diseñemos tu ambiente
            </Link>
          </div>
        </div>

        {!reduced && (
          <p
            className="absolute bottom-5 left-gutter z-[2] m-0 flex items-center gap-2.5 text-[13px] text-ink transition-opacity duration-300"
            style={{ opacity: progress > 0.04 ? 0 : 1 }}
            aria-hidden="true"
          >
            <i className="cue-line relative h-px w-10 overflow-hidden bg-[rgb(85_57_35/.3)]" />
            Bajá y armá el living
          </p>
        )}
      </div>
    </section>
  );
}
