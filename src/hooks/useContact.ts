import { useMutation } from '@tanstack/react-query';
import { contactService } from '@/services/nexus';
import type { ContactEcommerceRequest } from '@/types/nexus.dto';

/** Formulario de diseño de interiores → POST /email/contact-ecommerce. */
export function useContactEcommerce() {
  return useMutation({
    mutationFn: (body: ContactEcommerceRequest) => contactService.contactEcommerce(body),
  });
}
