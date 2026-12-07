import { artMarkup, type ArtKind } from '@/lib/art';

interface ArtSvgProps {
  kind: ArtKind;
  fabric?: string | null;
  wood?: string | null;
  className?: string;
}

/** Dibujo de respaldo del prototipo. El markup sale de lib/art (colores validados). */
export function ArtSvg({ kind, fabric, wood, className }: ArtSvgProps) {
  return (
    <svg
      viewBox="0 0 400 300"
      aria-hidden="true"
      className={className}
      dangerouslySetInnerHTML={{ __html: artMarkup(kind, fabric ?? undefined, wood ?? undefined) }}
    />
  );
}
