import type { ArtKind } from '@/lib/art';

/**
 * Escena del inicio: un living que se amuebla con el scroll.
 * Coordenadas en el viewBox 1000 × 640 de la escena. `at` es el progreso de
 * scroll (0 a 1) en el que aparece la capa.
 *
 * Cada pieza acepta `src` con una foto PNG recortada (fondo transparente);
 * si no hay `src`, se pinta el dibujo del prototipo. Para usar fotos, copiar
 * los PNG a `public/escena/` y poner, por ejemplo, `src: '/escena/sofa.png'`.
 */

export interface ScenePiece {
  kind: 'piece';
  art: ArtKind;
  fabric?: string;
  wood?: string;
  src?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  at: number;
  label: string;
}

/** Decoración fija de la escena (alfombra o cuadro). */
export type SceneDecor = { kind: 'rug'; at: number } | { kind: 'frame'; at: number };

export type SceneLayer = ScenePiece | SceneDecor;

export interface SceneConfig {
  /** Foto del ambiente vacío (opcional). Sin foto se dibuja la pared, el piso y la ventana. */
  room: string | null;
  layers: SceneLayer[];
}

export const LIVING_SCENE: SceneConfig = {
  room: null,
  layers: [
    {
      kind: 'piece',
      art: 'lamp',
      fabric: '#E6DACA',
      x: 590,
      y: 190,
      w: 300,
      h: 400,
      at: 0.46,
      label: 'Lámpara de pie',
    },
    { kind: 'rug', at: 0.28 },
    {
      kind: 'piece',
      art: 'sofa',
      fabric: '#D9C2A3',
      wood: '#8A5A3B',
      x: 300,
      y: 262,
      w: 470,
      h: 352,
      at: 0.12,
      label: 'Sofá',
    },
    {
      kind: 'piece',
      art: 'coffee',
      wood: '#B07D52',
      x: 370,
      y: 440,
      w: 270,
      h: 202,
      at: 0.32,
      label: 'Mesa ratona',
    },
    {
      kind: 'piece',
      art: 'armchair',
      fabric: '#8E9B74',
      wood: '#8A5A3B',
      x: 100,
      y: 340,
      w: 280,
      h: 210,
      at: 0.58,
      label: 'Sillón',
    },
    {
      kind: 'piece',
      art: 'plant',
      x: 740,
      y: 430,
      w: 170,
      h: 128,
      at: 0.72,
      label: 'Maceta con planta',
    },
    { kind: 'frame', at: 0.84 },
  ],
};

/** Composición de cada tarjeta de "Comprá por ambiente": [dibujo, tela, x, y, ancho]. */
export type RoomArt = [ArtKind, string | null, number, number, number];

export const ROOM_ART: Record<string, RoomArt[]> = {
  living: [
    ['armchair', '#8E9B74', 20, 40, 190],
    ['sofa', '#D9C2A3', 170, 30, 300],
    ['plant', null, 420, 120, 110],
  ],
  comedor: [
    ['chair', '#E6DACA', 10, 40, 170],
    ['table', null, 110, 40, 300],
    ['chair', '#E6DACA', 380, 40, 170],
  ],
  dormitorio: [
    ['nightstand', null, 0, 70, 160],
    ['bed', '#8E9B74', 120, 30, 330],
    ['nightstand', null, 420, 70, 160],
  ],
  office: [
    ['shelf', null, 20, 10, 220],
    ['desk', null, 190, 40, 320],
    ['plant', null, 470, 120, 100],
  ],
  deco: [
    ['mirror', null, 40, 10, 230],
    ['lamp', '#E6DACA', 210, 0, 230],
    ['plant', null, 390, 80, 170],
  ],
};

/** Elige la composición por nombre de categoría (funciona con los ids reales de Nexus). */
export function roomArtFor(categoryName: string): RoomArt[] {
  const name = categoryName.toLowerCase();
  if (name.includes('living')) return ROOM_ART.living ?? [];
  if (name.includes('comedor')) return ROOM_ART.comedor ?? [];
  if (name.includes('dormitorio')) return ROOM_ART.dormitorio ?? [];
  if (name.includes('office') || name.includes('escritorio')) return ROOM_ART.office ?? [];
  return ROOM_ART.deco ?? [];
}
