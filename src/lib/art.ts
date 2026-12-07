/**
 * Dibujos de respaldo del prototipo (ilustración plana con sombras suaves).
 * Se usan cuando un producto no tiene imagen, en la escena del inicio y en
 * las tarjetas de ambientes. Devuelven el contenido interno de un SVG con
 * viewBox "0 0 400 300". Los colores se validan antes de entrar al markup.
 */

export type ArtKind =
  | 'sofa'
  | 'armchair'
  | 'coffee'
  | 'table'
  | 'chair'
  | 'bed'
  | 'nightstand'
  | 'shelf'
  | 'lamp'
  | 'mirror'
  | 'plant'
  | 'desk';

const ART_KINDS: readonly ArtKind[] = [
  'sofa',
  'armchair',
  'coffee',
  'table',
  'chair',
  'bed',
  'nightstand',
  'shelf',
  'lamp',
  'mirror',
  'plant',
  'desk',
];

export const DEFAULT_FABRIC = '#D9C2A3';
export const DEFAULT_WOOD = '#C49A6C';

const HEX = /^#[0-9a-f]{6}$/i;
export const safeHex = (value: string | null | undefined, fallback: string): string =>
  value && HEX.test(value) ? value : fallback;

export const isArtKind = (value: string): value is ArtKind =>
  (ART_KINDS as readonly string[]).includes(value);

/** Aclara (p > 0) u oscurece (p < 0) un color hex. */
export function shade(hex: string, p: number): string {
  const n = parseInt(hex.slice(1), 16);
  const channels = [n >> 16, (n >> 8) & 255, n & 255].map((v) =>
    Math.round(p < 0 ? v * (1 + p) : v + (255 - v) * p),
  );
  return `#${channels.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function artMarkup(kind: ArtKind, fabric = DEFAULT_FABRIC, wood = DEFAULT_WOOD): string {
  const f = safeHex(fabric, DEFAULT_FABRIC);
  const w = safeHex(wood, DEFAULT_WOOD);
  const fd = shade(f, -0.16);
  const fl = shade(f, 0.2);
  const wd = shade(w, -0.28);
  const wl = shade(w, 0.18);
  const m = '#3E3129';
  const sh = (rx = 150) =>
    `<ellipse cx="200" cy="250" rx="${rx}" ry="9" fill="#5a3a20" opacity=".12"/>`;

  switch (kind) {
    case 'sofa':
      return `${sh(165)}<rect x="84" y="220" width="9" height="28" rx="2" fill="${wd}"/><rect x="307" y="220" width="9" height="28" rx="2" fill="${wd}"/><rect x="74" y="104" width="252" height="88" rx="26" fill="${fd}"/><rect x="70" y="184" width="260" height="42" rx="9" fill="${f}"/><rect x="92" y="158" width="106" height="38" rx="11" fill="${fl}"/><rect x="202" y="158" width="106" height="38" rx="11" fill="${fl}"/><rect x="46" y="138" width="52" height="90" rx="20" fill="${f}"/><rect x="302" y="138" width="52" height="90" rx="20" fill="${f}"/><rect x="250" y="122" width="50" height="40" rx="10" fill="${shade(f, 0.35)}" transform="rotate(-8 275 142)"/>`;
    case 'armchair':
      return `${sh(105)}<path d="M120 224l-9 26M280 224l9 26" stroke="${wd}" stroke-width="8" stroke-linecap="round"/><rect x="122" y="86" width="156" height="106" rx="32" fill="${fd}"/><rect x="110" y="186" width="180" height="40" rx="9" fill="${f}"/><rect x="138" y="160" width="124" height="36" rx="11" fill="${fl}"/><rect x="94" y="136" width="48" height="92" rx="20" fill="${f}"/><rect x="258" y="136" width="48" height="92" rx="20" fill="${f}"/>`;
    case 'coffee':
      return `${sh(130)}<rect x="128" y="196" width="10" height="52" fill="${wd}"/><rect x="262" y="196" width="10" height="52" fill="${wd}"/><rect x="195" y="200" width="10" height="46" fill="${shade(w, -0.4)}"/><ellipse cx="200" cy="226" rx="88" ry="14" fill="${wd}"/><ellipse cx="200" cy="198" rx="120" ry="24" fill="${wd}"/><ellipse cx="200" cy="191" rx="120" ry="24" fill="${w}"/><rect x="150" y="170" width="64" height="10" rx="1" fill="#8E9B74"/><rect x="156" y="162" width="52" height="8" rx="1" fill="#EFE5D7"/><path d="M240 182c-6-14-2-34 8-40 10 6 14 26 8 40z" fill="#EFE5D7"/>`;
    case 'table':
      return `${sh(160)}<rect x="72" y="150" width="12" height="98" fill="${wd}"/><rect x="316" y="150" width="12" height="98" fill="${wd}"/><rect x="66" y="148" width="268" height="12" fill="${wd}"/><rect x="44" y="134" width="312" height="16" rx="2" fill="${w}"/><rect x="44" y="146" width="312" height="5" fill="${shade(w, -0.12)}"/><rect x="186" y="104" width="28" height="30" rx="9" fill="#EFE5D7"/><path d="M200 106c-4-24-20-40-34-46M200 106c4-22 18-38 32-42M200 106V58" stroke="#6E7D57" stroke-width="2.5" fill="none"/>`;
    case 'chair':
      return `${sh(80)}<rect x="150" y="58" width="10" height="190" fill="${wd}"/><rect x="240" y="58" width="10" height="190" fill="${wd}"/><rect x="146" y="58" width="108" height="24" rx="6" fill="${w}"/><rect x="170" y="82" width="8" height="68" fill="${w}"/><rect x="196" y="82" width="8" height="68" fill="${w}"/><rect x="222" y="82" width="8" height="68" fill="${w}"/><rect x="138" y="148" width="124" height="22" rx="6" fill="${f}"/><rect x="138" y="166" width="124" height="6" rx="3" fill="${fd}"/><rect x="146" y="170" width="10" height="78" fill="${w}"/><rect x="244" y="170" width="10" height="78" fill="${w}"/>`;
    case 'bed':
      return `${sh(170)}<rect x="56" y="234" width="8" height="14" fill="${wd}"/><rect x="336" y="234" width="8" height="14" fill="${wd}"/><rect x="44" y="222" width="312" height="14" rx="3" fill="${w}"/><rect x="62" y="80" width="276" height="124" rx="46" fill="${fd}"/><rect x="40" y="170" width="320" height="56" rx="12" fill="#F3ECE3"/><rect x="84" y="146" width="102" height="34" rx="16" fill="#FBF7F1"/><rect x="214" y="146" width="102" height="34" rx="16" fill="#FBF7F1"/><rect x="40" y="192" width="320" height="38" rx="12" fill="${fl}"/><rect x="40" y="186" width="320" height="12" rx="6" fill="${f}"/>`;
    case 'nightstand':
      return `${sh(90)}<rect x="142" y="224" width="8" height="24" fill="${wd}"/><rect x="250" y="224" width="8" height="24" fill="${wd}"/><rect x="130" y="118" width="140" height="108" rx="6" fill="${w}"/><rect x="142" y="130" width="116" height="40" rx="3" fill="${wl}"/><rect x="142" y="176" width="116" height="40" rx="3" fill="${wl}"/><circle cx="200" cy="150" r="4" fill="${wd}"/><circle cx="200" cy="196" r="4" fill="${wd}"/><rect x="184" y="88" width="32" height="30" rx="8" fill="#8E9B74"/><path d="M168 90l12-36h40l12 36z" fill="#EFE5D7"/>`;
    case 'shelf':
      return `${sh(100)}<path d="M120 248L150 38h10L132 248z" fill="${w}"/><path d="M280 248L250 38h-10l28 210z" fill="${w}"/><rect x="146" y="78" width="108" height="7" fill="${wl}"/><rect x="138" y="134" width="124" height="7" fill="${wl}"/><rect x="130" y="190" width="140" height="7" fill="${wl}"/><rect x="156" y="52" width="10" height="26" fill="#8E9B74"/><rect x="168" y="58" width="10" height="20" fill="#D9C2A3"/><rect x="180" y="55" width="8" height="23" fill="#6B4A35"/><circle cx="228" cy="122" r="12" fill="#EFE5D7"/><rect x="150" y="110" width="34" height="24" rx="2" fill="#B9B3AA"/><rect x="150" y="166" width="12" height="24" fill="#6B4A35"/><rect x="164" y="170" width="12" height="20" fill="#8E9B74"/><path d="M224 190c0-16 8-24 20-26 4 10 2 20-4 26z" fill="#6E7D57"/>`;
    case 'lamp':
      return `${sh(60)}<ellipse cx="200" cy="244" rx="36" ry="7" fill="${m}"/><rect x="197" y="70" width="6" height="174" fill="${m}"/><path d="M148 86l20-66h64l20 66z" fill="${f}"/><path d="M148 86l20-66h10l-14 66z" fill="${fl}"/><ellipse cx="200" cy="86" rx="52" ry="5" fill="${fd}"/>`;
    case 'mirror':
      return `${sh(100)}<path d="M120 250V112a80 80 0 0 1 160 0v138z" fill="${w}"/><path d="M134 250V114a66 66 0 0 1 132 0v136z" fill="#E4EAE5"/><path d="M150 150l60-60M150 190l90-90" stroke="#fff" stroke-width="6" opacity=".6"/><path d="M134 250V114a66 66 0 0 1 8-32" stroke="${wd}" stroke-width="3" fill="none" opacity=".4"/>`;
    case 'plant':
      return `${sh(70)}<ellipse cx="160" cy="120" rx="18" ry="54" fill="#6E7D57" transform="rotate(-30 160 120)"/><ellipse cx="240" cy="112" rx="18" ry="58" fill="#55633F" transform="rotate(28 240 112)"/><ellipse cx="200" cy="96" rx="18" ry="64" fill="#7F8E66"/><ellipse cx="135" cy="160" rx="14" ry="40" fill="#8E9B74" transform="rotate(-58 135 160)"/><ellipse cx="266" cy="156" rx="14" ry="40" fill="#6E7D57" transform="rotate(56 266 156)"/><path d="M138 168h124l-12 80H150z" fill="#C9A57A"/><path d="M142 190h116M146 212h108M148 232h104" stroke="#AE8A5E" stroke-width="3"/>`;
    case 'desk':
      return `${sh(160)}<rect x="66" y="148" width="10" height="100" fill="${wd}"/><rect x="324" y="196" width="10" height="52" fill="${wd}"/><rect x="250" y="150" width="84" height="48" rx="3" fill="${wl}"/><rect x="250" y="172" width="84" height="2" fill="${wd}"/><rect x="52" y="136" width="296" height="14" rx="2" fill="${w}"/><path d="M118 134l12-46h86l-10 46z" fill="#CFC8BE"/><rect x="108" y="130" width="116" height="6" rx="2" fill="#B5ADA2"/><rect x="262" y="112" width="18" height="24" rx="4" fill="#8E9B74"/>`;
  }
}

/** Interpreta la convención del mock `art:<dibujo>?w=<madera>`. */
export function parseArtUrl(url: string): { kind: ArtKind; wood: string } | null {
  if (!url.startsWith('art:')) return null;
  const [kind = '', query = ''] = url.slice(4).split('?');
  if (!isArtKind(kind)) return null;
  const wood = new URLSearchParams(query).get('w');
  return { kind, wood: safeHex(wood ? `#${wood}` : null, DEFAULT_WOOD) };
}

/** Dibujo de respaldo según la categoría, para productos reales sin imagen. */
export function fallbackArtFor(categoryName: string | undefined): ArtKind {
  const name = (categoryName ?? '').toLowerCase();
  if (name.includes('living')) return 'sofa';
  if (name.includes('comedor')) return 'table';
  if (name.includes('dormitorio')) return 'bed';
  if (name.includes('office') || name.includes('escritorio')) return 'desk';
  if (name.includes('deco')) return 'lamp';
  return 'armchair';
}
