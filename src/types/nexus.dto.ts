/**
 * DTOs de Nexus (docs/NEXUS_ECOMMERCE_LLM_BLUEPRINT.md).
 * Única fuente de tipos para la API real y para el mock. Prohibido `any`.
 *
 * Los campos que el blueprint no detalla (por ejemplo, la forma exacta de
 * `modoIntention` o del tracking) están marcados como opcionales y con un
 * comentario "a confirmar con Nexus".
 */

/* ------------------------------------------------------------------ */
/* Comunes                                                             */
/* ------------------------------------------------------------------ */

export type Uuid = string;
/** Fecha ISO-8601 tal como la devuelve la API. */
export type IsoDate = string;

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PageQuery {
  page: number;
  /** Máximo 100. Recomendado 24. */
  limit: number;
}

/** Cuerpo de error típico de Nest. */
export interface NexusErrorBody {
  statusCode?: number;
  message?: string | string[];
  error?: string;
}

/* ------------------------------------------------------------------ */
/* Catálogo, productos, categorías y marcas (punto 3)                  */
/* ------------------------------------------------------------------ */

export interface Category {
  id: Uuid;
  name: string;
  imageUrl?: string | null;
}

export interface Brand {
  id: number;
  name: string;
}

export interface ProductImage {
  id: number;
  url: string;
}

export interface CategoryProductLink {
  category: Category;
}

export type VariantGroupKind = 'BUTTON' | 'COLOR' | (string & {});

export interface VariantOption {
  id: Uuid;
  name: string;
  /** Recargo sobre `sellingPrice` al elegir esta opción. */
  price: number;
  colorHex: string | null;
  imageUrls: string[];
}

export interface VariantGroup {
  id: Uuid;
  name: string;
  kind: VariantGroupKind;
  options: VariantOption[];
}

export interface VariantOptionLink {
  groupId: Uuid;
  optionId: Uuid;
}

export interface Variant {
  id: Uuid;
  name: string;
  sku: string;
  stock: number;
  isActive: boolean;
  optionLinks: VariantOptionLink[];
}

export type SaleUnit = 'UNIT' | (string & {});
export type SaleMode = 'FRACTIONED' | 'BULK_PACKAGE';

export interface Product {
  id: Uuid;
  name: string;
  sku: string;
  codeBars: string | null;
  description: string | null;
  sellingPrice: number;
  stock: number;
  hasVariants: boolean;
  isCombo: boolean;
  /** Cantidad de unidades a completar cuando `isCombo` es true. */
  comboQuantity?: number | null;
  isFractioned: boolean;
  allowBulkPackage: boolean;
  bulkPackageQuantity: number | null;
  bulkPackagePrice: number | null;
  unitConversionFactor: number;
  saleUnit: SaleUnit;
  stockBaseUnit: SaleUnit;
  outstanding: boolean;
  outstandingDescription: string | null;
  images: ProductImage[];
  brand: Brand | null;
  CategoryProduct: CategoryProductLink[];
  variantGroups: VariantGroup[];
  variants: Variant[];
}

/* Promociones (punto 4.1) */

export interface PromotionProduct {
  id?: number;
  productId: Uuid;
  quantity: number;
  product?: Pick<Product, 'id' | 'name' | 'sku' | 'sellingPrice' | 'images'>;
}

export interface Promotion {
  id: number;
  name: string;
  description?: string | null;
  /** Precio calculado a partir de sus productos. */
  total: number | null;
  /** Precio fijado a mano; si existe, manda sobre `total`. */
  manualPrice: number | null;
  isActive?: boolean;
  images?: ProductImage[];
  promotionProduct: PromotionProduct[];
}

export interface CatalogItem {
  id: number;
  position: number;
  productId: Uuid | null;
  promotionId: number | null;
  product: Product | null;
  promotion: Promotion | null;
}

export type PaymentMethod =
  'efectivo' | 'transferencia' | 'mercadopago' | 'MODO' | 'payway' | (string & {});

export interface PublicCatalog {
  id: number;
  slug: string;
  title: string;
  companyId: number;
  priceListId: number | null;
  showPrices: boolean;
  showStock: boolean;
  deliveryPrice: number;
  freeShippingThreshold: number;
  pickupAddress: string | null;
  pickupHours: string | null;
  pickupMapsUrl: string | null;
  enabledPaymentMethods: PaymentMethod[];
  isClubActive: boolean;
  categories: Category[];
  brands: Brand[];
  pagination: Pagination;
  products: CatalogItem[];
}

export interface PublicCatalogQuery extends Partial<PageQuery> {
  search?: string;
  categoryId?: Uuid;
  brandId?: number;
  providerId?: number;
  priceListId?: number;
}

/** Listado por empresa: GET /product/ecommerce/:companyId (punto 3.2). */
export interface PublishedProductsQuery {
  page: number;
  size: number;
  search?: string;
  categoryIds?: Uuid[];
  minPrice?: number;
  maxPrice?: number;
  orderKey?: 'sellingPrice' | 'name' | (string & {});
  orderBy?: 'asc' | 'desc';
}

/** Respuesta paginada genérica (forma a confirmar con Nexus). */
export interface PaginatedList<T> {
  data: T[];
  pagination: Pagination;
}

/* ------------------------------------------------------------------ */
/* Cupones y descuentos por medio de pago (punto 4)                    */
/* ------------------------------------------------------------------ */

export interface CouponProductInput {
  cantidad: number;
  precio: number;
  categoria: string;
  categorias: string[];
}

export interface CouponValidationRequest {
  companyId: number;
  codigoDescuento: string;
  productos: CouponProductInput[];
}

export interface CouponValidation {
  isValid: boolean;
  message: string;
  total?: number;
  descuento?: number;
  type?: 'percentage' | 'fixed' | (string & {});
  value?: number;
}

export interface PaymentDiscount {
  id: number;
  paymentTypeId: number;
  paymentTypeName: string;
  percentage: number;
  description: string;
  isActive: boolean;
  isEcommerceEnabled: boolean;
}

export interface PaymentDiscountsResponse {
  success: boolean;
  info: PaymentDiscount[];
}

/* ------------------------------------------------------------------ */
/* Sesiones y Club Amigos (punto 5)                                    */
/* ------------------------------------------------------------------ */

export interface ClubLevel {
  id: number;
  name: string;
  discountPercent: number;
  pointsRequired: number;
}

export interface AuthUser {
  id: number;
  name: string;
  lastName: string;
  documentNumber: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  clubPoints: number;
  isClubMember: boolean;
  clubLevel: ClubLevel | null;
  clubQr?: string | null;
}

/** GET /public-catalogs/:slug/customer?documentNumber= (forma a confirmar con Nexus). */
export interface CustomerLookup {
  exists: boolean;
  email?: string | null;
}

export interface RegisterCustomerRequest {
  documentNumber: string;
  name: string;
  lastName: string;
  email: string;
  phone?: string;
  address?: string;
}

export interface SendCodeRequest {
  documentNumber: string;
}

export interface SendCodeResponse {
  message: string;
  /** Email enmascarado, por ejemplo `jua***@mail.com`. */
  email: string;
}

export interface VerifyCodeRequest {
  documentNumber: string;
  code: string;
}

export interface VerifyCodeResponse {
  message: string;
  /** Token `cms1.<payload>.<hmac>` para `Authorization: Bearer`. */
  sessionToken: string;
  user: AuthUser;
}

export interface GoogleAuthRequest {
  idToken: string;
}

export interface GoogleAuthResponse {
  sessionToken: string;
  created: boolean;
  me: ClubMe;
}

/** GET /club-app/:slug/me */
export interface ClubMe extends AuthUser {
  /** Próximo nivel del club (a confirmar con Nexus). */
  nextLevel?: ClubLevel | null;
}

export interface UpdateMeRequest {
  name?: string;
  lastName?: string;
  phone?: string;
}

export interface WishlistItem {
  productId: Uuid;
  product?: Product;
  createdAt?: IsoDate;
}

export interface ProductReview {
  id: number;
  productId: Uuid;
  rating: number;
  comment: string | null;
  customerName?: string;
  createdAt?: IsoDate;
}

export interface MyReviewRequest {
  rating: 1 | 2 | 3 | 4 | 5;
  comment?: string;
}

/* Flujo B: sesión opaca nxs_ (BFF) */

export interface CustomerProfile {
  id: number;
  name: string;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  documentNumber?: string | null;
}

export interface CustomerOrderDetail {
  productId?: Uuid | null;
  productVariantId?: Uuid | null;
  name: string;
  quantity: number;
  price: number;
}

export interface CustomerOrder {
  correlative: string;
  date: IsoDate;
  status: OrderStatus;
  total: number;
  shippingCost: number;
  details: CustomerOrderDetail[];
}

/* ------------------------------------------------------------------ */
/* Carrito en la nube (punto 6)                                        */
/* ------------------------------------------------------------------ */

export interface CartSyncItem {
  sku: string;
  variantSku?: string | null;
  name: string;
  variant?: string | null;
  quantity: number;
  price: number;
}

export interface CartSyncRequest {
  source: 'CUSTOM_ORDER' | (string & {});
  externalCartId: string;
  items: CartSyncItem[];
}

export interface CartSyncLine extends CartSyncItem {
  linked: boolean;
  productId: Uuid | null;
  productVariantId: Uuid | null;
  availableStock: number;
  inStock: boolean;
}

export interface RemoteCart {
  externalCartId?: string | null;
  items: CartSyncLine[];
  updatedAt?: IsoDate;
}

/* ------------------------------------------------------------------ */
/* Envíos, geografía y seguimiento (punto 7)                           */
/* ------------------------------------------------------------------ */

export interface ShippingOption {
  id: number;
  name: string;
  description: string | null;
  price: number;
  estimatedDays: number | null;
  freeShippingThreshold: number | null;
  isActive: boolean;
}

export interface Country {
  id: number;
  name: string;
}

export interface StateProvince {
  id: number;
  name: string;
  countryId?: number;
}

export interface City {
  id: number;
  name: string;
  stateId?: number;
}

export type TrackingStatus = 'PENDING' | 'READY_FOR_PICKUP' | 'IN_TRANSIT' | 'DELIVERED';

/** GET /delivery-routes/public/order-tracking/:code (forma a confirmar con Nexus). */
export interface OrderTracking {
  code: string;
  status: TrackingStatus;
  correlative?: string;
  updatedAt?: IsoDate;
  history?: { status: TrackingStatus; date: IsoDate }[];
}

/* ------------------------------------------------------------------ */
/* Checkout y billeteras (punto 8)                                     */
/* ------------------------------------------------------------------ */

export type DeliveryType = 'pickup' | 'delivery';

export type OrderStatus = 'SHIPPING_PENDING' | 'PAID' | (string & {});

/** Dirección que va serializada como string JSON en `customerData.address`. */
export interface DeliveryAddress {
  street: string;
  city: string;
  state: string;
  zipCode?: string;
}

export interface PublicOrderCustomerData {
  name: string;
  lastName: string;
  email: string;
  phone: string;
  documentNumber: string;
  deliveryType: DeliveryType;
  shippingMethodName: string;
  /** `JSON.stringify(DeliveryAddress)` o cadena vacía si es retiro. */
  address: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface PublicOrderCartItem {
  product: { id: Uuid; name: string; price: number };
  qty: number;
  productVariantId: Uuid | null;
  promotionId: number | null;
  description?: string;
  saleMode?: SaleMode;
  comboSelections?: { productVariantId: Uuid; quantity: number }[];
}

export interface PublicOrderPayload {
  catalogSlug: string;
  couponCode?: string;
  deliveryCost: number;
  customerData: PublicOrderCustomerData;
  cart: PublicOrderCartItem[];
}

export interface MercadoPagoPreference {
  redirectUrl: string;
  status: number;
}

/** Intención de pago MODO (QR / deeplink). Forma a confirmar con Nexus. */
export interface ModoIntention {
  qr?: string;
  deeplink?: string;
  id?: string;
  expirationDate?: IsoDate;
}

export interface PublicOrderResponse {
  id: Uuid;
  saleId: Uuid;
  correlative: string;
  status: OrderStatus;
  total: number;
  subTotal: number;
  discountTotal: number;
  paymentChargeId: number | null;
  mercadopagoPreference: MercadoPagoPreference | null;
  modoIntention: ModoIntention | null;
  info?: {
    total: number;
    company: { id: number; name: string };
  };
}

export interface MercadoPagoReturnPayload {
  collection_id?: string;
  collection_status?: string;
  payment_id?: string;
  status?: string;
  external_reference?: string;
}

/** Respuesta de /sales/mercadopago/return (forma a confirmar con Nexus). */
export interface MercadoPagoReturnResponse {
  success: boolean;
  status?: OrderStatus;
  saleId?: Uuid;
  message?: string;
}

export interface PaywayPublicConfig {
  enabled: boolean;
  publicKey?: string;
  siteId?: string;
}

/* ------------------------------------------------------------------ */
/* Contacto y tiempo real (punto 9)                                    */
/* ------------------------------------------------------------------ */

export interface ContactEcommerceRequest {
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
}

export interface ContactEcommerceResponse {
  ok?: boolean;
  message?: string;
}

export interface JoinClubCatalogPayload {
  slug: string;
}

export interface ClubCatalogUpdatedEvent {
  catalogId: number;
}

export interface ClubReviewChangedEvent {
  productId: Uuid;
  avgRating: number;
  votes: number;
}
