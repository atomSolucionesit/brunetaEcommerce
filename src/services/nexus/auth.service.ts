import { env } from '@/config/env';
import type {
  ClubMe,
  CustomerLookup,
  CustomerOrder,
  CustomerProfile,
  GoogleAuthResponse,
  MyReviewRequest,
  PaginatedList,
  ProductReview,
  RegisterCustomerRequest,
  SendCodeRequest,
  SendCodeResponse,
  UpdateMeRequest,
  Uuid,
  VerifyCodeRequest,
  VerifyCodeResponse,
  WishlistItem,
} from '@/types/nexus.dto';
import { clampLimit, nexusRequest } from './client';
import { mockAuthService } from './mock/handlers';

/**
 * Sesiones de cliente y Club Amigos (blueprint, punto 5).
 * Flujo A: DNI + código por email contra el slug del catálogo → `sessionToken` cms1.
 * Flujo B: sesión opaca `nxs_` creada por un BFF (acá solo se consume).
 */
export interface AuthService {
  lookupCustomer(slug: string, documentNumber: string): Promise<CustomerLookup>;
  registerCustomer(slug: string, body: RegisterCustomerRequest): Promise<SendCodeResponse>;
  sendAuthCode(slug: string, body: SendCodeRequest): Promise<SendCodeResponse>;
  verifyAuthCode(slug: string, body: VerifyCodeRequest): Promise<VerifyCodeResponse>;
  loginWithGoogle(slug: string, idToken: string): Promise<GoogleAuthResponse>;
  getMe(slug: string, sessionToken: string): Promise<ClubMe>;
  updateMe(slug: string, sessionToken: string, body: UpdateMeRequest): Promise<ClubMe>;
  joinClub(slug: string, sessionToken: string): Promise<ClubMe>;
  getWishlist(
    slug: string,
    sessionToken: string,
    page?: { page: number; limit: number },
  ): Promise<PaginatedList<WishlistItem>>;
  addToWishlist(slug: string, sessionToken: string, productId: Uuid): Promise<void>;
  removeFromWishlist(slug: string, sessionToken: string, productId: Uuid): Promise<void>;
  getReviews(
    slug: string,
    productId: Uuid,
    page?: { page: number; limit: number },
  ): Promise<PaginatedList<ProductReview>>;
  putMyReview(
    slug: string,
    sessionToken: string,
    productId: Uuid,
    body: MyReviewRequest,
  ): Promise<ProductReview>;
  /** Flujo B: GET /webhooks/sync/:companyId/me */
  getCustomerProfile(companyId: number, customerSession: string): Promise<CustomerProfile>;
  /** Flujo B: GET /webhooks/sync/:companyId/me/orders */
  getCustomerOrders(
    companyId: number,
    customerSession: string,
    page?: { page: number; limit: number },
  ): Promise<PaginatedList<CustomerOrder>>;
}

const pc = (slug: string) => (env.bffMode ? '' : `/public-catalogs/${encodeURIComponent(slug)}`);
const club = (slug: string) => (env.bffMode ? '/club' : `/club-app/${encodeURIComponent(slug)}`);

const httpAuthService: AuthService = {
  lookupCustomer: (slug, documentNumber) =>
    nexusRequest<CustomerLookup>(`${pc(slug)}/customer`, { query: { documentNumber } }),

  registerCustomer: (slug, body) =>
    nexusRequest<SendCodeResponse>(`${pc(slug)}/auth/register`, { method: 'POST', body }),

  sendAuthCode: (slug, body) =>
    nexusRequest<SendCodeResponse>(`${pc(slug)}/auth/send-code`, { method: 'POST', body }),

  verifyAuthCode: (slug, body) =>
    nexusRequest<VerifyCodeResponse>(`${pc(slug)}/auth/verify-code`, { method: 'POST', body }),

  loginWithGoogle: (slug, idToken) =>
    nexusRequest<GoogleAuthResponse>(`${club(slug)}/auth/google`, {
      method: 'POST',
      body: { idToken },
    }),

  getMe: (slug, sessionToken) => nexusRequest<ClubMe>(`${club(slug)}/me`, { sessionToken }),

  updateMe: (slug, sessionToken, body) =>
    nexusRequest<ClubMe>(`${club(slug)}/me`, { method: 'PATCH', body, sessionToken }),

  joinClub: (slug, sessionToken) =>
    nexusRequest<ClubMe>(`${club(slug)}/me/join`, { method: 'POST', sessionToken }),

  getWishlist: (slug, sessionToken, page = { page: 1, limit: 24 }) =>
    nexusRequest<PaginatedList<WishlistItem>>(`${club(slug)}/me/wishlist`, {
      sessionToken,
      query: { page: page.page, limit: clampLimit(page.limit) },
    }),

  addToWishlist: (slug, sessionToken, productId) =>
    nexusRequest<void>(`${club(slug)}/me/wishlist/${encodeURIComponent(productId)}`, {
      method: 'PUT',
      sessionToken,
    }),

  removeFromWishlist: (slug, sessionToken, productId) =>
    nexusRequest<void>(`${club(slug)}/me/wishlist/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
      sessionToken,
    }),

  getReviews: (slug, productId, page = { page: 1, limit: 24 }) =>
    nexusRequest<PaginatedList<ProductReview>>(
      `${club(slug)}/wines/${encodeURIComponent(productId)}/reviews`,
      { query: { page: page.page, limit: clampLimit(page.limit) } },
    ),

  putMyReview: (slug, sessionToken, productId, body) =>
    nexusRequest<ProductReview>(`${club(slug)}/wines/${encodeURIComponent(productId)}/my-review`, {
      method: 'PUT',
      body,
      sessionToken,
    }),

  getCustomerProfile: (companyId, customerSession) =>
    nexusRequest<CustomerProfile>(`/webhooks/sync/${companyId}/me`, { customerSession }),

  getCustomerOrders: (companyId, customerSession, page = { page: 1, limit: 20 }) =>
    nexusRequest<PaginatedList<CustomerOrder>>(`/webhooks/sync/${companyId}/me/orders`, {
      customerSession,
      query: { page: page.page, limit: clampLimit(page.limit, 20) },
    }),
};

export const authService: AuthService = env.mock ? mockAuthService : httpAuthService;
