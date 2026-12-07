/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NEXUS_API_URL?: string;
  readonly VITE_NEXUS_SOCKET_URL?: string;
  readonly VITE_NEXUS_COMPANY_ID?: string;
  readonly VITE_NEXUS_CATALOG_SLUG?: string;
  readonly VITE_NEXUS_PRICE_LIST_ID?: string;
  readonly VITE_NEXUS_MOCK?: string;
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
