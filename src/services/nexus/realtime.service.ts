import { io, type Socket } from 'socket.io-client';
import { env } from '@/config/env';
import type {
  ClubCatalogUpdatedEvent,
  ClubReviewChangedEvent,
  JoinClubCatalogPayload,
} from '@/types/nexus.dto';

/**
 * Tiempo real con Socket.io (blueprint, punto 9.1).
 * Se conecta a VITE_NEXUS_SOCKET_URL, en la raíz y SIN /api.
 * El hook `useNexusRealtime` (src/hooks) usa esta función e invalida la caché.
 */

interface ServerToClientEvents {
  'club-catalog-updated': (payload: ClubCatalogUpdatedEvent) => void;
  'club-review-changed': (payload: ClubReviewChangedEvent) => void;
}

interface ClientToServerEvents {
  'join-club-catalog': (payload: JoinClubCatalogPayload) => void;
}

export interface CatalogRealtimeHandlers {
  onCatalogUpdated?: (payload: ClubCatalogUpdatedEvent) => void;
  onReviewChanged?: (payload: ClubReviewChangedEvent) => void;
}

/** Se une a la sala del catálogo y devuelve una función para desconectarse. */
export function subscribeToCatalog(slug: string, handlers: CatalogRealtimeHandlers): () => void {
  // En modo mock o BFF sin socket directo al cliente, no abrimos conexión externa desde el navegador.
  if (env.mock || !env.realtimeEnabled || !env.socketUrl) return () => undefined;

  const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(env.socketUrl, {
    transports: ['websocket', 'polling'],
  });

  socket.on('connect', () => socket.emit('join-club-catalog', { slug }));
  if (handlers.onCatalogUpdated) socket.on('club-catalog-updated', handlers.onCatalogUpdated);
  if (handlers.onReviewChanged) socket.on('club-review-changed', handlers.onReviewChanged);

  return () => {
    socket.removeAllListeners();
    socket.disconnect();
  };
}
