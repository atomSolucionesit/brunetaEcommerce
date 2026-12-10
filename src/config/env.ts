import { getBootstrap } from '@/lib/bootstrap';

/**
 * Lectura y validación de variables de entorno.
 * En producción/Dokploy el servidor BFF inyecta `__BRUNETTA_BOOTSTRAP__` y atiende `/bff/*`
 * en el mismo origen, evitando exponer `NEXUS_COMPANY_TOKEN` o llamadas directas a `api-nexus`.
 */

export interface AppEnv {
  /** URL base HTTP (`/bff` en modo BFF mismo origen, o URL de Nexus terminada en `/api`). */
  apiUrl: string;
  /** `true` cuando el frontend habla con el servidor BFF de Brunetta en el mismo origen. */
  bffMode: boolean;
  /** URL de Socket.io. Vacía cuando se deshabilita tiempo real en el cliente. */
  socketUrl: string;
  /** `true` solo si se habilita explícitamente Socket.io directo desde el navegador. */
  realtimeEnabled: boolean;
  companyId: number;
  catalogSlug: string;
  priceListId: number | null;
  /** `true` responde con los datos de ejemplo de `src/services/nexus/mock`. */
  mock: boolean;
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    appId: string;
  } | null;
}

class EnvError extends Error {
  constructor(problems: string[]) {
    super(`Configuración inválida en .env:\n- ${problems.join('\n- ')}`);
    this.name = 'EnvError';
  }
}

const trimSlash = (value: string): string => value.replace(/\/+$/, '');

function readEnv(raw: ImportMetaEnv): AppEnv {
  const problems: string[] = [];
  const str = (key: string): string => {
    const value: unknown = raw[key];
    return typeof value === 'string' ? value.trim() : '';
  };

  const boot = getBootstrap();

  const mockRaw = str('VITE_NEXUS_MOCK').toLowerCase();
  if (mockRaw && mockRaw !== 'true' && mockRaw !== 'false') {
    problems.push('VITE_NEXUS_MOCK debe ser true o false.');
  }
  const mock = mockRaw === 'true';

  const rawApiUrl = trimSlash(str('VITE_NEXUS_API_URL'));
  const apiUrl = rawApiUrl || '/bff';
  const bffMode = apiUrl.startsWith('/');

  if (!bffMode) {
    if (!/^https?:\/\/.+/.test(apiUrl)) problems.push('VITE_NEXUS_API_URL debe ser una URL http(s).');
    else if (!apiUrl.endsWith('/api')) problems.push('VITE_NEXUS_API_URL debe terminar en /api.');
  }

  const realtimeEnabled = str('VITE_NEXUS_REALTIME').toLowerCase() === 'true';
  const socketUrl = trimSlash(str('VITE_NEXUS_SOCKET_URL'));
  if (realtimeEnabled) {
    if (!/^https?:\/\/.+/.test(socketUrl)) {
      problems.push('VITE_NEXUS_SOCKET_URL debe ser una URL http(s).');
    } else if (socketUrl.endsWith('/api')) {
      problems.push('VITE_NEXUS_SOCKET_URL va en la raíz, sin /api (Socket.io no conecta a /api).');
    }
  }

  const envCompanyId = Number(str('VITE_NEXUS_COMPANY_ID'));
  const companyId =
    boot?.companyId ?? (Number.isInteger(envCompanyId) && envCompanyId > 0 ? envCompanyId : 68);

  const catalogSlug = boot?.catalogSlug || str('VITE_NEXUS_CATALOG_SLUG') || 'cat-brunetta';

  const priceListRaw = str('VITE_NEXUS_PRICE_LIST_ID');
  const priceListId = priceListRaw ? Number(priceListRaw) : null;
  if (priceListId !== null && (!Number.isInteger(priceListId) || priceListId <= 0)) {
    problems.push('VITE_NEXUS_PRICE_LIST_ID, si se usa, debe ser un número entero positivo.');
  }

  if (mock && raw.PROD) {
    console.warn(
      '[env] VITE_NEXUS_MOCK=true en un build de producción: la tienda usa datos de ejemplo.',
    );
  }

  const firebaseValues = {
    apiKey: str('VITE_FIREBASE_API_KEY'),
    authDomain: str('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: str('VITE_FIREBASE_PROJECT_ID'),
    appId: str('VITE_FIREBASE_APP_ID'),
  };
  const firebase = Object.values(firebaseValues).every(Boolean) ? firebaseValues : null;

  if (problems.length) throw new EnvError(problems);

  return {
    apiUrl,
    bffMode,
    socketUrl,
    realtimeEnabled,
    companyId,
    catalogSlug,
    priceListId,
    mock,
    firebase,
  };
}

export const env: AppEnv = readEnv(import.meta.env);
