/**
 * Mock de Nexus para desarrollo (VITE_NEXUS_MOCK=true). Implementa las mismas
 * interfaces que los servicios HTTP, así se apaga con la variable sin tocar
 * componentes. Nada de esto genera ventas ni datos reales.
 */
import type { AuthService } from '../auth.service';
import type { CartService } from '../cart.service';
import type { CatalogService } from '../catalog.service';
import type { CheckoutService } from '../checkout.service';
import type { ContactService } from '../contact.service';
import type { TrackingService } from '../tracking.service';
import { NexusApiError, clampLimit } from '../client';
import type { AuthUser, ClubMe, PaginatedList, Product, RemoteCart } from '@/types/nexus.dto';
import {
  MOCK_CATALOG_ITEMS,
  MOCK_CATALOG_META,
  MOCK_PAYMENT_DISCOUNTS,
  MOCK_PRODUCTS,
  MOCK_SHIPPING_OPTIONS,
} from './data';

const LATENCY_MS = 120;

/** Devuelve una copia (como si viniera por red) con una demora corta. */
const reply = <T>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), LATENCY_MS));

const fail = (status: number, message: string): Promise<never> =>
  new Promise((_, reject) =>
    setTimeout(
      () => reject(new NexusApiError(status, message, { statusCode: status, message })),
      LATENCY_MS,
    ),
  );

const normalize = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const haystack = (p: Product): string =>
  normalize(
    [p.name, p.description ?? '', ...p.CategoryProduct.map((c) => c.category.name)].join(' '),
  );

function paginate<T>(items: T[], page: number, limit: number): PaginatedList<T> {
  const safeLimit = clampLimit(limit);
  const safePage = Math.max(1, page);
  return {
    data: items.slice((safePage - 1) * safeLimit, safePage * safeLimit),
    pagination: {
      total: items.length,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(items.length / safeLimit)),
    },
  };
}

const findProduct = (id: string): Product | undefined => MOCK_PRODUCTS.find((p) => p.id === id);

/* ------------------------------------------------------------------ */

export const mockCatalogService: CatalogService = {
  getPublicCatalog(slug, query = {}) {
    const words = normalize(query.search ?? '')
      .split(/\s+/)
      .filter(Boolean);
    const filtered = MOCK_CATALOG_ITEMS.filter(({ product: p }) => {
      if (!p) return false;
      if (query.categoryId && !p.CategoryProduct.some((c) => c.category.id === query.categoryId))
        return false;
      if (query.brandId && p.brand?.id !== query.brandId) return false;
      const text = haystack(p);
      return words.every((w) => text.includes(w));
    });
    const { data, pagination } = paginate(filtered, query.page ?? 1, query.limit ?? 24);
    return reply({ ...MOCK_CATALOG_META, slug, pagination, products: data });
  },

  getProductDetail(_companyId, productId) {
    const product = findProduct(productId);
    return product ? reply(product) : fail(404, 'Producto no encontrado');
  },

  getOutstandingProducts(_companyId, limit = 10) {
    return reply(MOCK_PRODUCTS.filter((p) => p.outstanding).slice(0, clampLimit(limit, 10)));
  },

  getPublishedProducts(_companyId, query) {
    const words = normalize(query.search ?? '')
      .split(/\s+/)
      .filter(Boolean);
    let list = MOCK_PRODUCTS.filter((p) => {
      if (
        query.categoryIds?.length &&
        !p.CategoryProduct.some((c) => query.categoryIds?.includes(c.category.id))
      )
        return false;
      if (query.minPrice !== undefined && p.sellingPrice < query.minPrice) return false;
      if (query.maxPrice !== undefined && p.sellingPrice > query.maxPrice) return false;
      const text = haystack(p);
      return words.every((w) => text.includes(w));
    });
    if (query.orderKey === 'sellingPrice') {
      const dir = query.orderBy === 'desc' ? -1 : 1;
      list = [...list].sort((a, b) => (a.sellingPrice - b.sellingPrice) * dir);
    }
    return reply(paginate(list, query.page, query.size));
  },

  getProductsByCategory(_companyId, categoryId, query) {
    const list = MOCK_PRODUCTS.filter((p) =>
      p.CategoryProduct.some((c) => c.category.id === categoryId),
    );
    return reply(paginate(list, query.page, query.size));
  },

  getPromotions: () => reply([]),
  getPromotionDetail: () => fail(404, 'Promoción no encontrada'),
};

/* ------------------------------------------------------------------ */

const demoUser = (documentNumber: string): AuthUser => ({
  id: 450,
  name: 'Cliente',
  lastName: 'Demo',
  documentNumber,
  email: 'cliente@mail.com',
  phone: null,
  address: null,
  clubPoints: 120,
  isClubMember: true,
  clubLevel: { id: 1, name: 'Socio', discountPercent: 5, pointsRequired: 100 },
  clubQr: 'CLUB-QR-DEMO',
});

let mockMe: ClubMe | null = null;
const mockWishlist = new Set<string>();

const requireSession = (token: string): ClubMe | null => (token && mockMe ? mockMe : null);

export const mockAuthService: AuthService = {
  lookupCustomer: () => reply({ exists: true, email: 'jua***@mail.com' }),

  registerCustomer: (_slug, body) =>
    reply({
      message: 'Código enviado correctamente',
      email: body.email.replace(/^(.{3}).*@/, '$1***@'),
    }),

  sendAuthCode: () => reply({ message: 'Código enviado correctamente', email: 'jua***@mail.com' }),

  verifyAuthCode(_slug, { documentNumber, code }) {
    if (!/^\d{6}$/.test(code)) return fail(400, 'El código tiene 6 dígitos');
    const user = demoUser(documentNumber);
    mockMe = {
      ...user,
      nextLevel: { id: 2, name: 'Socio Plata', discountPercent: 10, pointsRequired: 500 },
    };
    return reply({ message: 'Inicio de sesión exitoso', sessionToken: 'cms1.demo', user });
  },

  loginWithGoogle() {
    mockMe = { ...demoUser('00000000'), nextLevel: null };
    return reply({ sessionToken: 'cms1.demo', created: false, me: mockMe });
  },

  getMe(_slug, token) {
    const me = requireSession(token);
    return me ? reply(me) : fail(401, 'Sesión vencida');
  },

  updateMe(_slug, token, body) {
    const me = requireSession(token);
    if (!me) return fail(401, 'Sesión vencida');
    mockMe = { ...me, ...body };
    return reply(mockMe);
  },

  joinClub(_slug, token) {
    const me = requireSession(token);
    if (!me) return fail(401, 'Sesión vencida');
    mockMe = { ...me, isClubMember: true };
    return reply(mockMe);
  },

  getWishlist(_slug, token, page = { page: 1, limit: 24 }) {
    if (!requireSession(token)) return fail(401, 'Sesión vencida');
    const items = [...mockWishlist].map((productId) => ({
      productId,
      product: findProduct(productId),
    }));
    return reply(paginate(items, page.page, page.limit));
  },

  addToWishlist(_slug, token, productId) {
    if (!requireSession(token)) return fail(401, 'Sesión vencida');
    mockWishlist.add(productId);
    return reply(undefined);
  },

  removeFromWishlist(_slug, token, productId) {
    if (!requireSession(token)) return fail(401, 'Sesión vencida');
    mockWishlist.delete(productId);
    return reply(undefined);
  },

  getReviews: (_slug, _productId, page = { page: 1, limit: 24 }) =>
    reply(paginate([], page.page, page.limit)),

  putMyReview(_slug, token, productId, body) {
    if (!requireSession(token)) return fail(401, 'Sesión vencida');
    return reply({ id: 1, productId, rating: body.rating, comment: body.comment ?? null });
  },

  getCustomerProfile: () => fail(401, 'Sin sesión nxs_ en modo mock'),
  getCustomerOrders: () => fail(401, 'Sin sesión nxs_ en modo mock'),
};

/* ------------------------------------------------------------------ */

let mockRemoteCart: RemoteCart = { externalCartId: null, items: [] };

function stockForSku(sku: string, variantSku?: string | null) {
  for (const p of MOCK_PRODUCTS) {
    const variant = variantSku ? p.variants.find((v) => v.sku === variantSku) : undefined;
    if (variant) return { productId: p.id, productVariantId: variant.id, stock: variant.stock };
    if (p.sku === sku && !variantSku)
      return { productId: p.id, productVariantId: null, stock: p.stock };
  }
  return null;
}

export const mockCartService: CartService = {
  getRemoteCart: () => reply(mockRemoteCart),

  saveRemoteCart(_companyId, _session, body) {
    mockRemoteCart = {
      externalCartId: body.externalCartId,
      updatedAt: new Date().toISOString(),
      items: body.items.map((item) => {
        const found = stockForSku(item.sku, item.variantSku);
        const availableStock = found?.stock ?? 0;
        return {
          ...item,
          linked: Boolean(found),
          productId: found?.productId ?? null,
          productVariantId: found?.productVariantId ?? null,
          availableStock,
          inStock: availableStock >= item.quantity,
        };
      }),
    };
    return reply(mockRemoteCart);
  },

  clearRemoteCart() {
    mockRemoteCart = { externalCartId: null, items: [] };
    return reply(undefined);
  },
};

/* ------------------------------------------------------------------ */

export const mockCheckoutService: CheckoutService = {
  validateCouponPublic({ codigoDescuento, productos }) {
    const sub = productos.reduce((total, p) => total + p.cantidad * p.precio, 0);
    if (normalize(codigoDescuento) === 'bienvenida10') {
      return reply({
        isValid: true,
        message: 'Cupón aplicado',
        total: sub * 0.9,
        descuento: sub * 0.1,
        type: 'percentage',
        value: 10,
      });
    }
    return reply({ isValid: false, message: 'El cupón no existe o venció' });
  },

  getShippingOptions: () => reply(MOCK_SHIPPING_OPTIONS),

  getPaymentDiscounts: () => reply({ success: true, info: MOCK_PAYMENT_DISCOUNTS }),

  createPublicOrder(payload) {
    const subTotal = payload.cart.reduce((total, l) => total + l.product.price * l.qty, 0);
    const id = `demo-${Date.now()}`;
    return reply({
      id,
      saleId: id,
      correlative: `ECO-0001-${String(Date.now()).slice(-8)}`,
      status: 'SHIPPING_PENDING',
      total: subTotal + payload.deliveryCost,
      subTotal,
      discountTotal: 0,
      paymentChargeId: null,
      // En la tienda real acá vendría el init_point de Mercado Pago.
      mercadopagoPreference:
        payload.customerData.paymentMethod === 'mercadopago'
          ? {
              redirectUrl: `/checkout/success?collection_status=approved&external_reference=order-${id}`,
              status: 200,
            }
          : null,
      modoIntention: null,
    });
  },

  confirmMpReturn: (payload) =>
    reply({
      success: payload.collection_status === 'approved' || payload.status === 'approved',
      status: 'PAID',
      saleId: payload.external_reference?.replace(/^order-/, ''),
    }),

  getCountries: () => reply([{ id: 1, name: 'Argentina' }]),
  getStates: () => reply([{ id: 1, name: 'Corrientes', countryId: 1 }]),
  getCities: () => reply([{ id: 1, name: 'Paso de los Libres', stateId: 1 }]),
  getPaywayConfig: () => reply({ enabled: false }),
};

/* ------------------------------------------------------------------ */

export const mockTrackingService: TrackingService = {
  getOrderTracking(code, verification) {
    if (!code.trim() || !/^\d{7,11}$/.test(verification))
      return fail(404, 'No encontramos un pedido con esos datos');
    return reply({
      code,
      status: 'IN_TRANSIT',
      correlative: 'ECO-0001-00000421',
      updatedAt: new Date().toISOString(),
      history: [
        { status: 'PENDING', date: new Date(Date.now() - 86_400_000).toISOString() },
        { status: 'IN_TRANSIT', date: new Date().toISOString() },
      ],
    });
  },
};

export const mockContactService: ContactService = {
  contactEcommerce: () => reply({ ok: true, message: 'Consulta recibida (mock: no se envió)' }),
};
