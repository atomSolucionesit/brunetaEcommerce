# Prompt inicial para Claude Code

Pegá esto en Claude Code, abierto en la carpeta del proyecto:

---

Vas a desarrollar la tienda web de Brunetta. Antes de escribir código, leé `CLAUDE.md`, `docs/NEXUS_ECOMMERCE_LLM_BLUEPRINT.md` y `referencia/prototipo.html` completos.

El prototipo es la referencia exacta de diseño y UX. Ya tiene una capa `nexus` con mock y datos con la misma forma que la API de Nexus: usala como guía para los tipos y servicios.

Trabajá en estas etapas. Hacé solo la Etapa 1 y frená para que la revise.

**Etapa 1 · Base del proyecto**

- Proyecto React + Vite + TypeScript estricto + Tailwind, con ESLint y Prettier.
- Tokens de color y tipografías del `CLAUDE.md` en `tailwind.config`.
- Estructura de carpetas del punto 10 del blueprint, más `src/services/nexus/mock/`.
- `src/config/env.ts` validando las variables y `.env.example` como pide el blueprint, más `VITE_NEXUS_MOCK=true`.
- `src/types/nexus.dto.ts` con todos los DTOs del blueprint: PublicCatalog, Product, VariantGroup, Variant, Promotion, PaymentDiscount, ShippingOption, CouponValidation, AuthUser, PublicOrderPayload, PublicOrderResponse, etc.
- `client.ts` y los servicios del punto 10 con las firmas del blueprint. Cada servicio usa la API real o el mock según `VITE_NEXUS_MOCK`. Pasar los datos de ejemplo del prototipo al mock.
- Layout general: barra de beneficios, header y footer, iguales al prototipo.

**Etapa 2 · Inicio**

- Escena del living a pantalla completa que se amuebla con el scroll (sticky + progreso de scroll), armada por capas: cada capa acepta una imagen PNG recortada (`src`) o cae al dibujo SVG del prototipo.
- Sección "Comprá por ambiente" con scroll horizontal fijado y fallback nativo.
- "Lo más elegido" con productos destacados.

**Etapa 3 · Tienda y ficha de producto**

- Catálogo con búsqueda, categorías, marcas, orden y paginación (`limit` 24, máximo 100).
- Ficha de producto (ruta `/producto/:id` y vista rápida) con selector de variantes que resuelve `productVariantId`, stock por variante y bloqueo de combinaciones sin stock.
- Favoritos.

**Etapa 4 · Carrito y checkout**

- Carrito en Zustand persistido, con sincronización con Nexus cuando haya sesión `nxs_`.
- Retiro en local o envío (`freeShippingThreshold`), medios de pago desde `enabledPaymentMethods`, descuentos por medio de pago, cupones y Club Amigos.
- Total con la fórmula del punto 10.4.
- `POST /api/sales/public-order`, redirección a Mercado Pago, ruta `/checkout/success` que llama a `/api/sales/mercadopago/return`, y QR de MODO si corresponde.

**Etapa 5 · Cuenta, servicios y tiempo real**

- Ingreso con DNI + código por email (Flujo A) y perfil del Club Amigos.
- Formulario de diseño de interiores a `POST /api/email/contact-ecommerce`.
- Página `/seguimiento` de pedidos.
- Socket.io (`join-club-catalog`) invalidando el catálogo ante `club-catalog-updated`.

**Etapa 6 · Cierre**

- SEO básico (títulos, meta y Open Graph por página), accesibilidad, `vercel.json` con CSP para Nexus (https y wss).
- Recorrer el checklist del punto 11 del blueprint y reportar cada punto.

---
