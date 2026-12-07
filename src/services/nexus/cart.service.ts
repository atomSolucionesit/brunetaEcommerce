import { env } from '@/config/env';
import type { CartSyncRequest, RemoteCart } from '@/types/nexus.dto';
import { nexusRequest } from './client';
import { mockCartService } from './mock/handlers';

/**
 * Carrito persistente en la nube (blueprint, punto 6). Solo se usa cuando hay
 * sesión `nxs_`; sin sesión el carrito vive en localStorage (store de Zustand).
 */
export interface CartService {
  /** GET /webhooks/sync/:companyId/me/cart */
  getRemoteCart(companyId: number, customerSession: string): Promise<RemoteCart>;
  /** PUT /webhooks/sync/:companyId/me/cart — devuelve cada línea con stock real. */
  saveRemoteCart(
    companyId: number,
    customerSession: string,
    body: CartSyncRequest,
  ): Promise<RemoteCart>;
  /** DELETE /webhooks/sync/:companyId/me/cart */
  clearRemoteCart(companyId: number, customerSession: string): Promise<void>;
}

const path = (companyId: number) => `/webhooks/sync/${companyId}/me/cart`;

const httpCartService: CartService = {
  getRemoteCart: (companyId, customerSession) =>
    nexusRequest<RemoteCart>(path(companyId), { customerSession }),
  saveRemoteCart: (companyId, customerSession, body) =>
    nexusRequest<RemoteCart>(path(companyId), { method: 'PUT', body, customerSession }),
  clearRemoteCart: (companyId, customerSession) =>
    nexusRequest<void>(path(companyId), { method: 'DELETE', customerSession }),
};

export const cartService: CartService = env.mock ? mockCartService : httpCartService;
