import { ArtSvg } from '@/components/ui/ArtSvg';
import { fallbackArtFor, parseArtUrl } from '@/lib/art';

interface ProductImageProps {
  /** `product.images[0].url` (o null si el producto no tiene imagen). */
  url: string | null | undefined;
  alt: string;
  /** Color de tela elegido: recolorea el dibujo de respaldo. */
  hex?: string | null;
  category?: string;
  className?: string;
}

/** Imagen de producto: la foto de Nexus o, si no hay, el dibujo de respaldo del prototipo. */
export function ProductImage({ url, alt, hex, category, className = '' }: ProductImageProps) {
  const cls = `block h-full w-full object-cover ${className}`;
  if (url) {
    const art = parseArtUrl(url);
    if (art) return <ArtSvg kind={art.kind} fabric={hex} wood={art.wood} className={cls} />;
    return <img src={url} alt={alt} loading="lazy" className={cls} />;
  }
  return <ArtSvg kind={fallbackArtFor(category)} fabric={hex} className={cls} />;
}
