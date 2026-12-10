import { env } from '@/config/env';
import type { ContactEcommerceRequest, ContactEcommerceResponse } from '@/types/nexus.dto';
import { nexusRequest } from './client';
import { mockContactService } from './mock/handlers';

/** Formularios de contacto y leads (blueprint, punto 9.2). */
export interface ContactService {
  /** POST /email/contact-ecommerce */
  contactEcommerce(body: ContactEcommerceRequest): Promise<ContactEcommerceResponse>;
}

const httpContactService: ContactService = {
  contactEcommerce: (body) =>
    nexusRequest<ContactEcommerceResponse>(
      env.bffMode ? '/contact' : '/email/contact-ecommerce',
      { method: 'POST', body },
    ),
};

export const contactService: ContactService = env.mock ? mockContactService : httpContactService;
