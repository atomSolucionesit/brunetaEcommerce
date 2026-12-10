import { env } from '@/config/env';
import type { OrderTracking } from '@/types/nexus.dto';
import { nexusRequest } from './client';
import { mockTrackingService } from './mock/handlers';

/** Seguimiento público de pedidos (blueprint, punto 7.3). */
export interface TrackingService {
  /** GET /delivery-routes/public/order-tracking/:code?verification=<DNI o CUIT> */
  getOrderTracking(code: string, verification: string): Promise<OrderTracking>;
}

const httpTrackingService: TrackingService = {
  getOrderTracking: (code, verification) =>
    nexusRequest<OrderTracking>(
      env.bffMode
        ? `/tracking/${encodeURIComponent(code)}`
        : `/delivery-routes/public/order-tracking/${encodeURIComponent(code)}`,
      { query: { verification } },
    ),
};

export const trackingService: TrackingService = env.mock
  ? mockTrackingService
  : httpTrackingService;
