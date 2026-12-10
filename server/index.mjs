import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const DIST_DIR = resolve(ROOT_DIR, 'dist');

/** Carga variables desde `.env` en local si existen (las variables del entorno siempre tienen prioridad). */
async function loadDotEnv() {
  const envPath = join(ROOT_DIR, '.env');
  if (!existsSync(envPath)) return;
  try {
    const raw = await readFile(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // Si no se puede leer .env, seguimos con las variables del proceso.
  }
}

await loadDotEnv();

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const NEXUS_API_URL = (
  process.env.NEXUS_API_URL || 'https://api-nexus.atomsolucionesit.com.ar/api'
).replace(/\/+$/, '');
const NEXUS_COMPANY_ID = Number(process.env.NEXUS_COMPANY_ID || 68);
const NEXUS_COMPANY_TOKEN = (process.env.NEXUS_COMPANY_TOKEN || '').trim();
const NEXUS_CATALOG_SLUG_ENV = (process.env.NEXUS_CATALOG_SLUG || '').trim();
const NEXUS_PRICE_LIST_ID = process.env.NEXUS_PRICE_LIST_ID
  ? Number(process.env.NEXUS_PRICE_LIST_ID)
  : null;
const PUBLIC_SITE_URL = (process.env.PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
const MERCADOPAGO_ACCESS_TOKEN = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
const CACHE_TTL_MS = Number(process.env.STORE_CACHE_TTL_MS || 30_000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

/* ------------------------------------------------------------------ */
/* Sesión de compañía en Nexus (comp_...)                              */
/* ------------------------------------------------------------------ */

let jwtCache = {
  token: null,
  companyId: NEXUS_COMPANY_ID,
  expiresAt: 0,
};

async function loginWithCompanyToken(forceRefresh = false) {
  if (!NEXUS_COMPANY_TOKEN) {
    throw new Error('Falta configurar NEXUS_COMPANY_TOKEN en el servidor.');
  }
  if (!forceRefresh && jwtCache.token && Date.now() < jwtCache.expiresAt) {
    return jwtCache;
  }

  const res = await fetch(`${NEXUS_API_URL}/auth/ecommerce/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ companyToken: NEXUS_COMPANY_TOKEN }),
    signal: AbortSignal.timeout(15_000),
  });

  const data = await res.json().catch(() => null);
  const accessToken = data?.info?.access_token || data?.access_token;
  if (!res.ok || !accessToken) {
    const msg =
      (Array.isArray(data?.message) ? data.message.join('. ') : data?.message) ||
      `Error ${res.status} autenticando empresa en Nexus`;
    throw new Error(msg);
  }

  const resolvedCompanyId = Number(data?.info?.user?.companyId || NEXUS_COMPANY_ID);
  jwtCache = {
    token: accessToken,
    companyId: Number.isInteger(resolvedCompanyId) && resolvedCompanyId > 0 ? resolvedCompanyId : NEXUS_COMPANY_ID,
    // Renovamos cada 6 horas por seguridad.
    expiresAt: Date.now() + 6 * 60 * 60 * 1000,
  };
  return jwtCache;
}

async function nexusFetch(path, options = {}) {
  const {
    method = 'GET',
    query,
    body,
    withCompanyAuth = false,
    headers: extraHeaders = {},
    timeoutMs = 15_000,
  } = options;

  const url = new URL(`${NEXUS_API_URL}${path.startsWith('/') ? path : `/${path}`}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null || v === '') continue;
      url.searchParams.set(k, Array.isArray(v) ? v.join(',') : String(v));
    }
  }

  const run = async (forceRefreshJwt) => {
    const headers = { Accept: 'application/json', ...extraHeaders };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (withCompanyAuth) {
      const auth = await loginWithCompanyToken(forceRefreshJwt);
      headers.Authorization = `Bearer ${auth.token}`;
    }
    const res = await fetch(url.toString(), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await res.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }
    return { res, data };
  };

  let { res, data } = await run(false);
  if (withCompanyAuth && res.status === 401) {
    ({ res, data } = await run(true));
  }

  if (!res.ok) {
    const rawMsg = data && typeof data === 'object' ? data.message : null;
    const msg = Array.isArray(rawMsg)
      ? rawMsg.join('. ')
      : typeof rawMsg === 'string' && rawMsg
        ? rawMsg
        : `Error ${res.status} al comunicarse con Nexus`;
    const err = new Error(msg);
    err.status = res.status;
    err.body = data;
    throw err;
  }

  return data;
}

/* ------------------------------------------------------------------ */
/* Normalización de DTOs de Nexus al contrato del frontend             */
/* ------------------------------------------------------------------ */

function normalizeProduct(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const images = Array.isArray(raw.images)
    ? raw.images.map((img, idx) => ({
        id: Number(img?.id ?? idx + 1),
        url: String(img?.url ?? ''),
      })).filter((img) => img.url)
    : [];

  const categoryProducts = Array.isArray(raw.CategoryProduct)
    ? raw.CategoryProduct.filter((cp) => cp?.category).map((cp) => ({
        category: {
          id: String(cp.category.id),
          name: String(cp.category.name ?? ''),
          imageUrl: cp.category.imageUrl ?? cp.category.image ?? null,
        },
      }))
    : [];

  const variantGroups = Array.isArray(raw.variantGroups)
    ? raw.variantGroups.map((g) => ({
        id: String(g.id),
        name: String(g.name ?? ''),
        kind: String(g.kind ?? 'BUTTON'),
        options: Array.isArray(g.options)
          ? g.options.map((o) => {
              let imageUrls = [];
              if (Array.isArray(o.imageUrls)) imageUrls = o.imageUrls.map(String);
              else if (o.imageUrl) imageUrls = [String(o.imageUrl)];
              return {
                id: String(o.id),
                name: String(o.name ?? ''),
                price: Number(o.price ?? 0),
                colorHex: o.colorHex ?? null,
                imageUrls,
              };
            })
          : [],
      }))
    : [];

  const variants = Array.isArray(raw.variants)
    ? raw.variants.map((v) => ({
        id: String(v.id),
        name: String(v.name ?? ''),
        sku: String(v.sku ?? raw.sku ?? ''),
        stock: Number(v.stock ?? 0),
        isActive: v.isActive !== false,
        optionLinks: Array.isArray(v.optionLinks)
          ? v.optionLinks.map((l) => ({
              groupId: String(l.groupId),
              optionId: String(l.optionId),
            }))
          : [],
      }))
    : [];

  const hasVariants = Boolean(raw.hasVariants && variants.length > 0 && variantGroups.length > 0);
  const stock = hasVariants
    ? variants.filter((v) => v.isActive).reduce((acc, v) => acc + v.stock, 0)
    : Number(raw.stock ?? 0);

  return {
    id: String(raw.id),
    name: String(raw.name ?? ''),
    sku: String(raw.sku ?? ''),
    codeBars: raw.codeBars ?? null,
    description: raw.description ?? null,
    sellingPrice: Number(raw.sellingPrice ?? raw.price ?? 0),
    stock,
    hasVariants,
    isCombo: Boolean(raw.isCombo),
    comboQuantity: raw.comboQuantity ?? null,
    isFractioned: Boolean(raw.isFractioned),
    allowBulkPackage: Boolean(raw.allowBulkPackage),
    bulkPackageQuantity: raw.bulkPackageQuantity ?? null,
    bulkPackagePrice: raw.bulkPackagePrice !== undefined && raw.bulkPackagePrice !== null
      ? Number(raw.bulkPackagePrice)
      : null,
    unitConversionFactor: Number(raw.unitConversionFactor ?? 1),
    saleUnit: String(raw.saleUnit ?? 'UNIT'),
    stockBaseUnit: String(raw.stockBaseUnit ?? 'UNIT'),
    outstanding: Boolean(raw.outstanding),
    outstandingDescription: raw.outstandingDescription ?? null,
    images,
    brand: raw.brand ? { id: Number(raw.brand.id), name: String(raw.brand.name ?? '') } : null,
    CategoryProduct: categoryProducts,
    variantGroups,
    variants,
  };
}

function buildCategoriesAndBrands(products) {
  const catMap = new Map();
  const brandMap = new Map();

  for (const p of products) {
    if (p.brand && !brandMap.has(p.brand.id)) {
      brandMap.set(p.brand.id, p.brand);
    }
    for (const cp of p.CategoryProduct) {
      if (cp.category && !catMap.has(cp.category.id)) {
        catMap.set(cp.category.id, cp.category);
      }
    }
  }

  return {
    categories: Array.from(catMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
    brands: Array.from(brandMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
  };
}

function normalizeEnabledPaymentMethods(raw) {
  if (Array.isArray(raw) && raw.length > 0) {
    const methods = raw.map(String);
    if (!methods.includes('mercadopago')) methods.push('mercadopago');
    return methods;
  }
  return ['transferencia', 'mercadopago', 'efectivo'];
}

/* ------------------------------------------------------------------ */
/* Carga de catálogo y configuración desde Nexus (con caché en RAM)     */
/* ------------------------------------------------------------------ */

let storeCache = {
  data: null,
  expiresAt: 0,
  inFlight: null,
};

function invalidateStoreCache() {
  storeCache.expiresAt = 0;
}

async function resolveActiveCatalogSlug(companyId) {
  if (NEXUS_CATALOG_SLUG_ENV) return NEXUS_CATALOG_SLUG_ENV;
  try {
    const res = await nexusFetch('/public-catalogs', {
      query: { page: 1, size: 20 },
      withCompanyAuth: true,
    });
    const list = res?.info?.data || res?.data || [];
    const active = list.find((c) => c && c.isActive !== false && Number(c.companyId ?? companyId) === companyId)
      || list.find((c) => c && c.isActive !== false)
      || list[0];
    return active?.slug ? String(active.slug) : null;
  } catch (err) {
    console.warn('[nexus] No se pudo listar public-catalogs:', err.message);
    return null;
  }
}

async function fetchAllCatalogProducts(slug) {
  const first = await nexusFetch(`/public-catalogs/${encodeURIComponent(slug)}`, {
    query: {
      page: 1,
      limit: 100,
      priceListId: NEXUS_PRICE_LIST_ID ?? undefined,
    },
  });
  const allItems = Array.isArray(first?.products) ? [...first.products] : [];
  const totalPages = Number(first?.pagination?.totalPages ?? 1);
  for (let page = 2; page <= totalPages; page++) {
    const next = await nexusFetch(`/public-catalogs/${encodeURIComponent(slug)}`, {
      query: {
        page,
        limit: 100,
        priceListId: NEXUS_PRICE_LIST_ID ?? undefined,
      },
    });
    if (Array.isArray(next?.products)) allItems.push(...next.products);
  }
  return { meta: first, items: allItems };
}

async function fetchCompanyProductsViaToken(companyId) {
  // 1) Intentamos los productos publicados públicos primero, luego el listado completo autenticado con el companyToken.
  try {
    const pub = await nexusFetch(`/products/ecommerce/${companyId}`, {
      query: { page: 1, size: 100 },
    });
    const list = pub?.info?.data || [];
    if (Array.isArray(list) && list.length > 0) {
      const totalPages = Number(pub?.info?.meta?.pages ?? 1);
      const all = [...list];
      for (let p = 2; p <= Math.min(totalPages, 5); p++) {
        const next = await nexusFetch(`/products/ecommerce/${companyId}`, {
          query: { page: p, size: 100 },
        });
        if (Array.isArray(next?.info?.data)) all.push(...next.info.data);
      }
      return all.map(normalizeProduct).filter(Boolean);
    }
  } catch (err) {
    console.warn('[nexus] /products/ecommerce falló, probando /products con companyToken:', err.message);
  }

  const res = await nexusFetch('/products', {
    query: { page: 1, size: 100 },
    withCompanyAuth: true,
  });
  const list = res?.info?.data || [];
  const totalPages = Number(res?.info?.meta?.pages ?? 1);
  const all = Array.isArray(list) ? [...list] : [];
  for (let p = 2; p <= Math.min(totalPages, 5); p++) {
    const next = await nexusFetch('/products', {
      query: { page: p, size: 100 },
      withCompanyAuth: true,
    });
    if (Array.isArray(next?.info?.data)) all.push(...next.info.data);
  }
  return all.map(normalizeProduct).filter(Boolean);
}

async function fetchStoreBootstrap() {
  const auth = await loginWithCompanyToken();
  const companyId = auth.companyId || NEXUS_COMPANY_ID;
  const slug = await resolveActiveCatalogSlug(companyId);

  let catalogMeta = null;
  let catalogItems = [];

  if (slug) {
    try {
      const loaded = await fetchAllCatalogProducts(slug);
      catalogMeta = loaded.meta;
      catalogItems = loaded.items
        .map((item, idx) => ({
          id: Number(item.id ?? idx + 1),
          position: Number(item.position ?? idx),
          productId: item.productId ? String(item.productId) : item.product?.id ? String(item.product.id) : null,
          promotionId: item.promotionId ?? null,
          product: normalizeProduct(item.product),
          promotion: item.promotion ?? null,
        }))
        .filter((item) => item.product !== null || item.promotion !== null);
    } catch (err) {
      console.warn(`[nexus] Error cargando catálogo "${slug}":`, err.message);
    }
  }

  // Si el catálogo no tiene productos cargados o aún no existe catálogo público,
  // traemos los productos de la empresa autenticado con el companyToken.
  const hasCatalogProducts = catalogItems.some((i) => i.product !== null);
  if (!hasCatalogProducts) {
    const directProducts = await fetchCompanyProductsViaToken(companyId);
    catalogItems = directProducts.map((p, idx) => ({
      id: idx + 1,
      position: idx,
      productId: p.id,
      promotionId: null,
      product: p,
      promotion: null,
    }));
  }

  const productsOnly = catalogItems.map((i) => i.product).filter(Boolean);
  const derived = buildCategoriesAndBrands(productsOnly);

  const categories =
    Array.isArray(catalogMeta?.categories) && catalogMeta.categories.length > 0
      ? catalogMeta.categories.map((c) => ({
          id: String(c.id),
          name: String(c.name ?? ''),
          imageUrl: c.imageUrl ?? c.image ?? null,
        }))
      : derived.categories;

  const brands =
    Array.isArray(catalogMeta?.brands) && catalogMeta.brands.length > 0
      ? catalogMeta.brands.map((b) => ({ id: Number(b.id), name: String(b.name ?? '') }))
      : derived.brands;

  const [outstandingRes, discountsRes, shippingRes] = await Promise.all([
    nexusFetch(`/products/ecommerce/${companyId}/outstanding`, { query: { limit: 10 } }).catch(() => null),
    nexusFetch(`/payment/discounts/ecommerce/${companyId}`).catch(() => ({ success: true, info: [] })),
    nexusFetch(`/shipping/public-options/${companyId}`).catch(() => []),
  ]);

  let outstanding = Array.isArray(outstandingRes)
    ? outstandingRes.map(normalizeProduct).filter(Boolean)
    : Array.isArray(outstandingRes?.info?.data)
      ? outstandingRes.info.data.map(normalizeProduct).filter(Boolean)
      : [];

  if (outstanding.length === 0) {
    outstanding = productsOnly.filter((p) => p.outstanding).slice(0, 10);
  }
  if (outstanding.length === 0) {
    outstanding = productsOnly.slice(0, 8);
  }

  const catalog = {
    id: Number(catalogMeta?.id ?? 1),
    slug: catalogMeta?.slug || slug || `company-${companyId}`,
    title: catalogMeta?.title || 'Brunetta',
    companyId,
    priceListId: catalogMeta?.priceListId ?? NEXUS_PRICE_LIST_ID ?? null,
    showPrices: catalogMeta?.showPrices ?? true,
    showStock: catalogMeta?.showStock ?? true,
    deliveryPrice: Number(catalogMeta?.deliveryPrice ?? 0),
    freeShippingThreshold: Number(catalogMeta?.freeShippingThreshold ?? 0),
    pickupAddress: catalogMeta?.pickupAddress ?? catalogMeta?.company?.address ?? 'Colón 1211, Paso de los Libres, Corrientes',
    pickupHours: catalogMeta?.pickupHours ?? '8:30 a 12:30 y 17:00 a 21:00 hs',
    pickupMapsUrl:
      catalogMeta?.pickupMapsUrl ??
      'https://maps.google.com/?q=Col%C3%B3n+1211,+Paso+de+los+Libres,+Corrientes',
    enabledPaymentMethods: normalizeEnabledPaymentMethods(catalogMeta?.enabledPaymentMethods),
    isClubActive: catalogMeta?.isClubActive ?? true,
    categories,
    brands,
    pagination: {
      total: catalogItems.length,
      page: 1,
      limit: Math.max(24, catalogItems.length || 24),
      totalPages: 1,
    },
    products: catalogItems,
  };

  return {
    companyId,
    catalogSlug: catalog.slug,
    hasPublicCatalog: Boolean(catalogMeta?.slug),
    catalog,
    outstanding,
    discounts: discountsRes && typeof discountsRes === 'object' ? discountsRes : { success: true, info: [] },
    shippingOptions: Array.isArray(shippingRes) ? shippingRes : [],
  };
}

async function getStoreBootstrap(force = false) {
  if (!force && storeCache.data && Date.now() < storeCache.expiresAt) {
    return storeCache.data;
  }
  if (!storeCache.inFlight) {
    storeCache.inFlight = fetchStoreBootstrap()
      .then((data) => {
        storeCache.data = data;
        storeCache.expiresAt = Date.now() + CACHE_TTL_MS;
        return data;
      })
      .finally(() => {
        storeCache.inFlight = null;
      });
  }
  return storeCache.inFlight;
}

/* ------------------------------------------------------------------ */
/* Mercado Pago: preferencia vía Nexus o token directo opcional         */
/* ------------------------------------------------------------------ */

function resolveSiteUrl(req) {
  if (PUBLIC_SITE_URL) return PUBLIC_SITE_URL;
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`).split(',')[0].trim();
  return `${proto}://${host}`;
}

async function createMpPreferenceFallback({ order, payload, siteUrl, companyId }) {
  // 1) Intentamos crear la preferencia vía endpoint autenticado de Nexus (usa OAuth MP de la empresa 68)
  try {
    const pref = await nexusFetch('/mercadopago/payment', {
      method: 'POST',
      withCompanyAuth: true,
      body: {
        companyId,
        product: (payload.cart || []).map((item) => ({
          id: item.product?.id,
          name: item.product?.name,
          price: Number(item.product?.price ?? 0),
          quantity: Number(item.qty ?? 1),
          description: item.description || item.product?.name || '',
        })),
        client: {
          name: `${payload.customerData?.name ?? ''} ${payload.customerData?.lastName ?? ''}`.trim(),
          email: payload.customerData?.email,
          phone: payload.customerData?.phone,
        },
        total: Number(order.total ?? 0),
        externalReference: `order-${order.id}`,
        deliveryCost: Number(payload.deliveryCost ?? 0),
      },
    });
    if (pref?.redirectUrl) return pref;
  } catch (err) {
    console.warn('[mp] Fallback /mercadopago/payment de Nexus falló:', err.message);
  }

  // 2) Si hay MERCADOPAGO_ACCESS_TOKEN explícito en el entorno de Brunetta, creamos preferencia Checkout Pro directa.
  if (!MERCADOPAGO_ACCESS_TOKEN) return null;

  const amount = Number(order.total ?? 0);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const successUrl = `${siteUrl}/checkout/success`;
  const mpRes = await fetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${MERCADOPAGO_ACCESS_TOKEN}`,
    },
    body: JSON.stringify({
      items: [
        {
          id: String(order.id),
          title: `Pedido ${order.correlative || order.id} · Brunetta`,
          quantity: 1,
          unit_price: amount,
          currency_id: 'ARS',
        },
      ],
      payer: {
        name: payload.customerData?.name,
        surname: payload.customerData?.lastName,
        email: payload.customerData?.email,
      },
      external_reference: `order-${order.id}`,
      back_urls: {
        success: successUrl,
        failure: successUrl,
        pending: successUrl,
      },
      auto_return: 'approved',
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!mpRes.ok) {
    const mpErr = await mpRes.text().catch(() => '');
    throw new Error(`No se pudo iniciar Mercado Pago (${mpRes.status}): ${mpErr}`);
  }

  const mpData = await mpRes.json();
  const isSandbox = MERCADOPAGO_ACCESS_TOKEN.startsWith('TEST-');
  const redirectUrl = isSandbox ? mpData.sandbox_init_point : mpData.init_point;
  return redirectUrl ? { redirectUrl, status: 200 } : null;
}

/* ------------------------------------------------------------------ */
/* Helpers HTTP del servidor BFF                                       */
/* ------------------------------------------------------------------ */

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 2 * 1024 * 1024) {
      const err = new Error('Payload demasiado grande');
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('JSON inválido');
    err.status = 400;
    throw err;
  }
}

function safeJsonForHtml(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

async function handleBff(req, res, url) {
  const path = url.pathname.slice(4) || '/';
  const method = req.method || 'GET';

  try {
    if (method === 'GET' && path === '/health') {
      return sendJson(res, 200, {
        ok: true,
        companyId: NEXUS_COMPANY_ID,
        hasToken: Boolean(NEXUS_COMPANY_TOKEN),
        catalogSlug: storeCache.data?.catalogSlug || NEXUS_CATALOG_SLUG_ENV || null,
      });
    }

    if (method === 'GET' && path === '/catalog') {
      const boot = await getStoreBootstrap();
      return sendJson(res, 200, boot.catalog);
    }

    if (method === 'GET' && path.startsWith('/products/')) {
      const productId = decodeURIComponent(path.slice('/products/'.length));
      const boot = await getStoreBootstrap();
      const cached = boot.catalog.products
        .map((i) => i.product)
        .find((p) => p && p.id === productId);
      if (cached) return sendJson(res, 200, cached);

      try {
        const raw = await nexusFetch(
          `/products/ecommerce/${boot.companyId}/product/${encodeURIComponent(productId)}`,
        );
        return sendJson(res, 200, normalizeProduct(raw));
      } catch {
        const raw = await nexusFetch(`/products/${encodeURIComponent(productId)}`, {
          withCompanyAuth: true,
        });
        return sendJson(res, 200, normalizeProduct(raw?.info || raw));
      }
    }

    if (method === 'POST' && path === '/coupons/validate') {
      const body = await readJsonBody(req);
      const boot = await getStoreBootstrap().catch(() => ({ companyId: NEXUS_COMPANY_ID }));
      const data = await nexusFetch('/coupon/validate-coupon-public', {
        method: 'POST',
        body: { ...body, companyId: boot.companyId },
      });
      return sendJson(res, 200, data);
    }

    if (method === 'POST' && path === '/orders') {
      const body = await readJsonBody(req);
      const boot = await getStoreBootstrap();
      if (!boot.hasPublicCatalog) {
        return sendJson(res, 422, {
          message:
            'Falta crear o activar un catálogo público en Nexus para esta empresa para procesar pedidos.',
        });
      }

      const payload = {
        ...body,
        catalogSlug: boot.catalogSlug,
      };

      // /sales/public-order es @Public(): enviarlo SIN Bearer JWT para que Nexus lo tome como compra de cliente final.
      const order = await nexusFetch('/sales/public-order', {
        method: 'POST',
        body: payload,
        timeoutMs: 30_000,
      });

      invalidateStoreCache();

      if (
        payload?.customerData?.paymentMethod === 'mercadopago' &&
        !order?.mercadopagoPreference?.redirectUrl
      ) {
        const pref = await createMpPreferenceFallback({
          order,
          payload,
          siteUrl: resolveSiteUrl(req),
          companyId: boot.companyId,
        });
        if (pref?.redirectUrl) {
          order.mercadopagoPreference = pref;
        } else {
          return sendJson(res, 502, {
            message:
              'El pedido se registró, pero Mercado Pago no está configurado en Nexus para generar el link de pago.',
          });
        }
      }

      return sendJson(res, 200, order);
    }

    if (method === 'POST' && path === '/mercadopago/return') {
      const body = await readJsonBody(req);
      let result = null;
      try {
        result = await nexusFetch('/payment/mercadopago/return', {
          method: 'POST',
          body,
        });
      } catch {
        result = await nexusFetch('/sales/mercadopago/return', {
          method: 'POST',
          body,
        });
      }

      const inner = result?.data || {};
      const mpStatus = String(inner.status || '').toLowerCase();
      const success = Boolean(result?.success === true || (result?.status === 200 && mpStatus === 'approved'));
      return sendJson(res, 200, {
        success,
        status: inner.sale?.status || mpStatus || undefined,
        saleId: inner.sale?.id || undefined,
        message: result?.message,
      });
    }

    if (method === 'POST' && path === '/contact') {
      const body = await readJsonBody(req);
      const data = await nexusFetch('/email/contact-ecommerce', {
        method: 'POST',
        body,
      });
      return sendJson(res, 200, data);
    }

    if (method === 'GET' && path.startsWith('/tracking/')) {
      const code = decodeURIComponent(path.slice('/tracking/'.length));
      const verification = url.searchParams.get('verification') || '';
      const data = await nexusFetch(
        `/delivery-routes/public/order-tracking/${encodeURIComponent(code)}`,
        { query: { verification } },
      );
      return sendJson(res, 200, data);
    }

    // Flujo de sesión y Club Amigos (evita llamadas directas del navegador a api-nexus).
    if (path.startsWith('/auth/') || path.startsWith('/club/')) {
      const boot = await getStoreBootstrap();
      const slug = encodeURIComponent(boot.catalogSlug);
      const bearer = req.headers.authorization;
      const extraHeaders = bearer ? { Authorization: bearer } : {};
      const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await readJsonBody(req) : undefined;

      if (method === 'GET' && path === '/auth/customer') {
        const documentNumber = url.searchParams.get('documentNumber') || '';
        const data = await nexusFetch(`/public-catalogs/${slug}/customer`, {
          query: { documentNumber },
        });
        return sendJson(res, 200, data);
      }
      if (method === 'POST' && path === '/auth/register') {
        const data = await nexusFetch(`/public-catalogs/${slug}/auth/register`, { method: 'POST', body });
        return sendJson(res, 200, data);
      }
      if (method === 'POST' && path === '/auth/send-code') {
        const data = await nexusFetch(`/public-catalogs/${slug}/auth/send-code`, { method: 'POST', body });
        return sendJson(res, 200, data);
      }
      if (method === 'POST' && path === '/auth/verify-code') {
        const data = await nexusFetch(`/public-catalogs/${slug}/auth/verify-code`, { method: 'POST', body });
        return sendJson(res, 200, data);
      }
      if (method === 'POST' && path === '/club/auth/google') {
        const data = await nexusFetch(`/club-app/${slug}/auth/google`, { method: 'POST', body });
        return sendJson(res, 200, data);
      }
      if (path === '/club/me' && (method === 'GET' || method === 'PATCH')) {
        const data = await nexusFetch(`/club-app/${slug}/me`, { method, body, headers: extraHeaders });
        return sendJson(res, 200, data);
      }
      if (method === 'POST' && path === '/club/me/join') {
        const data = await nexusFetch(`/club-app/${slug}/me/join`, { method: 'POST', headers: extraHeaders });
        return sendJson(res, 200, data);
      }
      if (method === 'GET' && path === '/club/me/wishlist') {
        const data = await nexusFetch(`/club-app/${slug}/me/wishlist`, {
          query: {
            page: url.searchParams.get('page') || 1,
            limit: url.searchParams.get('limit') || 24,
          },
          headers: extraHeaders,
        });
        return sendJson(res, 200, data);
      }
      if (path.startsWith('/club/me/wishlist/') && (method === 'PUT' || method === 'DELETE')) {
        const pid = encodeURIComponent(path.slice('/club/me/wishlist/'.length));
        const data = await nexusFetch(`/club-app/${slug}/me/wishlist/${pid}`, {
          method,
          headers: extraHeaders,
        });
        return sendJson(res, 200, data ?? { ok: true });
      }
    }

    return sendJson(res, 404, { message: 'Endpoint no encontrado' });
  } catch (err) {
    const status = Number(err?.status) || 500;
    return sendJson(res, status, {
      statusCode: status,
      message: err?.message || 'Error interno en el servidor',
    });
  }
}

/* ------------------------------------------------------------------ */
/* Servidor estático + inyección de bootstrap en index.html            */
/* ------------------------------------------------------------------ */

async function serveStaticOrHtml(req, res, url) {
  const rawPath = decodeURIComponent(url.pathname);
  const safePath = normalize(rawPath).replace(/^(\.\.[/\\])+/, '');
  const candidate = join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);

  if (candidate.startsWith(DIST_DIR) && safePath !== '/' && existsSync(candidate)) {
    const info = await stat(candidate).catch(() => null);
    if (info?.isFile()) {
      const ext = extname(candidate).toLowerCase();
      const isAsset = safePath.startsWith(`${join('/', 'assets')}`) || safePath.startsWith('/assets');
      const content = await readFile(candidate);
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': isAsset ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
      });
      res.end(content);
      return;
    }
  }

  // Fallback SPA: servimos index.html con el estado inicial de Nexus inyectado
  // para que el navegador cargue productos, categorías y descuentos sin peticiones API en Network.
  const indexPath = join(DIST_DIR, 'index.html');
  if (!existsSync(indexPath)) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Falta compilar el frontend (dist/index.html). Ejecutá npm run build.');
    return;
  }

  let html = await readFile(indexPath, 'utf8');
  try {
    const bootstrap = await getStoreBootstrap();
    const scriptTag = `<script id="__BRUNETTA_BOOTSTRAP__" type="application/json">${safeJsonForHtml(bootstrap)}</script>`;
    html = html.replace('</head>', `  ${scriptTag}\n  </head>`);
  } catch (err) {
    console.error('[bootstrap] Error precargando datos de Nexus:', err.message);
  }

  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(html);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/bff' || url.pathname.startsWith('/bff/')) {
    await handleBff(req, res, url);
    return;
  }

  await serveStaticOrHtml(req, res, url);
});

server.listen(PORT, HOST, () => {
  console.log(`[brunetta] Servidor listo en http://${HOST}:${PORT} (companyId=${NEXUS_COMPANY_ID})`);
});
