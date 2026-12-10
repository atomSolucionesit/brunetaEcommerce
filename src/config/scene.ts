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
