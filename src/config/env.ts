/**
 * Lectura y validación de variables de entorno (blueprint, punto 2.1 y 10).
 * Si falta algo o está mal formado, la app falla al arrancar con un mensaje claro
 * en lugar de pegarle a una URL equivocada.
 */

export interface AppEnv {
  /** URL base HTTP de Nexus. Siempre termina en `/api`. */
  apiUrl: string;
  /** URL de Socket.io. Siempre en la raíz, sin `/api`. */
  socketUrl: string;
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

  const apiUrl = trimSlash(str('VITE_NEXUS_API_URL'));
  if (!/^https?:\/\/.+/.test(apiUrl)) problems.push('VITE_NEXUS_API_URL debe ser una URL http(s).');
  else if (!apiUrl.endsWith('/api')) problems.push('VITE_NEXUS_API_URL debe terminar en /api.');

  const socketUrl = trimSlash(str('VITE_NEXUS_SOCKET_URL'));
  if (!/^https?:\/\/.+/.test(socketUrl))
    problems.push('VITE_NEXUS_SOCKET_URL debe ser una URL http(s).');
  else if (socketUrl.endsWith('/api'))
    problems.push('VITE_NEXUS_SOCKET_URL va en la raíz, sin /api (Socket.io no conecta a /api).');

  const companyId = Number(str('VITE_NEXUS_COMPANY_ID'));
  if (!Number.isInteger(companyId) || companyId <= 0)
    problems.push('VITE_NEXUS_COMPANY_ID debe ser un número entero positivo.');

  const catalogSlug = str('VITE_NEXUS_CATALOG_SLUG');
  if (!catalogSlug) problems.push('VITE_NEXUS_CATALOG_SLUG es obligatorio.');

  const priceListRaw = str('VITE_NEXUS_PRICE_LIST_ID');
  const priceListId = priceListRaw ? Number(priceListRaw) : null;
  if (priceListId !== null && (!Number.isInteger(priceListId) || priceListId <= 0))
    problems.push('VITE_NEXUS_PRICE_LIST_ID, si se usa, debe ser un número entero positivo.');

  const mockRaw = str('VITE_NEXUS_MOCK').toLowerCase();
  if (mockRaw && mockRaw !== 'true' && mockRaw !== 'false')
    problems.push('VITE_NEXUS_MOCK debe ser true o false.');
  const mock = mockRaw === 'true';
  if (mock && raw.PROD) {
    // El mock es solo para desarrollo: lo avisamos fuerte en un build de producción.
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

  return { apiUrl, socketUrl, companyId, catalogSlug, priceListId, mock, firebase };
}

export const env: AppEnv = readEnv(import.meta.env);
