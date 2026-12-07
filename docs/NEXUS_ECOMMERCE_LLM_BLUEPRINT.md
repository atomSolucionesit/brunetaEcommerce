# 🛒 NEXUS ECOMMERCE MASTER SPECIFICATION & LLM PROMPT BLUEPRINT

> **INSTRUCCIÓN PARA EL USUARIO**: Copia y pega este documento completo (o adjúntalo como archivo `.md` / contexto de sistema) al LLM o Agente Constructor de Ecommerce cuando vayas a iniciar un nuevo proyecto de tienda online.
>
> **OBJETIVO DEL DOCUMENTO**: Estandarizar al 100% la arquitectura de todos los Ecommerce que se construyan de hoy en adelante para que el **Agente de Ecommerce se encargue exclusivamente del Frontend, UI/UX, Banners, Estilos y Diseño Visual**, mientras que **toda la lógica transaccional, inventario, precios, sesiones, carritos, envíos, cupones, descuentos, billeteras y pedidos se conecte nativamente a Nexus CRM/ERP**.

---

## 🤖 1. SYSTEM PROMPT PARA EL LLM CONSTRUCTOR DEL ECOMMERCE

```markdown
Actúa como un Arquitecto Frontend Senior especializado en Ecommerce Headless.
Tu misión es construir el frontend completo de una tienda online moderna, rápida y orientada a conversión (UI/UX, diseño visual, banners estáticos/locales, animaciones, layout y experiencia de compra).

REGLA DE ORO DE ARQUITECTURA (SEPARACIÓN DE RESPONSABILIDADES):

1. TÚ (El Agente del Ecommerce) eres dueño del 100% de la capa visual: estilos, paleta de colores, tipografías, hero banners, secciones promocionales visuales, grillas, animaciones y páginas estáticas. NO intentes gestionar banners ni estilos desde Nexus.
2. NEXUS (El Backend ERP/CRM) es la única fuente de la verdad (Single Source of Truth) para la gestión operativa y comercial:
   - Catálogo de productos, variantes (talles/colores), combos, productos fraccionados y precios por lista.
   - Categorías, marcas y promociones/kits comerciales.
   - Stock en tiempo real (por producto y por variante).
   - Sesiones de clientes finales (Login passwordless por DNI + OTP email, Google Auth, o sesiones BFF).
   - Carrito persistente en la nube con validación de stock en vivo y detección de carritos abandonados.
   - Fidelización (Club Amigos: puntos, niveles de descuento automático y wishlist).
   - Cupones de descuento por categoría o generales.
   - Descuentos por medio de pago / billeteras y cálculo de opciones de envío / retiro en local.
   - Creación de pedidos, integración nativa con pasarelas (Mercado Pago, MODO, Payway) y seguimiento logístico.
   - Tiempo real vía WebSockets (Socket.io) para actualizaciones instantáneas de catálogo y reseñas.

Nunca inventes mocks permanentes ni bases de datos paralelas para productos, stock o pedidos. Implementa una capa de servicios limpia (`src/services/nexus/`) que consuma exactamente los contratos HTTP y WebSocket especificados en este documento.
```

---

## 🌐 2. CONFIGURACIÓN BASE, ENTORNOS Y SEGURIDAD

### 2.1. Variables de Entorno Requeridas en el Frontend (`.env`)

El proyecto frontend del ecommerce debe parametrizarse con las siguientes variables:

```env
# URL Base de la API de Nexus (SIEMPRE incluye el prefijo /api)
# Local: http://localhost:3001/api
# Producción: https://api-nexus.atomsolucionesit.com.ar/api
VITE_NEXUS_API_URL=https://api-nexus.atomsolucionesit.com.ar/api

# URL del servidor WebSocket de Nexus (SIEMPRE en la raíz, SIN /api)
VITE_NEXUS_SOCKET_URL=https://api-nexus.atomsolucionesit.com.ar

# Identificadores de la tienda en Nexus
VITE_NEXUS_COMPANY_ID=15
VITE_NEXUS_CATALOG_SLUG=cat-15-427fec

# Opcional: Lista de precios específica para este ecommerce
VITE_NEXUS_PRICE_LIST_ID=1

# Opcional: Login con Google (Firebase) si la tienda usa autenticación social
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=...
```

> ⚠️ **TRAMPA CRÍTICA DE URLS**:
>
> - Todos los endpoints HTTP llevan el prefijo `/api` (ej. `https://api-nexus.atomsolucionesit.com.ar/api/public-catalogs/...`).
> - **Socket.io vive en la raíz (`/`) sin `/api`**. Si conectas Socket.io a `/api`, lo interpretará como un namespace inválido y jamás conectará.

### 2.2. Reglas Estrictas de Seguridad

1. **PROHIBIDO exponer secretos en el navegador**: El `company.token` y el `webhookSecret` (`x-nexus-secret`) son secretos **Server-to-Server**. Jamás deben incluirse en variables `VITE_*` o `NEXT_PUBLIC_*` que se compilen en el bundle del navegador.
2. **CORS y CSP**:
   - El dominio productivo del ecommerce debe agregarse en la variable `ADDITIONAL_ALLOWED_ORIGINS` de la API de Nexus.
   - Si el ecommerce define cabeceras `Content-Security-Policy` (ej. en `vercel.json`), debe habilitar `connect-src` hacia `https://api-nexus.atomsolucionesit.com.ar` y `wss://api-nexus.atomsolucionesit.com.ar`.
3. **Tokens de Cliente en el Navegador**:
   - Para flujos de **Catálogo Público / Club Amigos**: usar el `sessionToken` (`cms1.<payload>.<hmac>`) enviado en el header `Authorization: Bearer <sessionToken>`.
   - Para flujos de **Sincronización de Carrito Persistente y Perfil Ecommerce**: usar el token opaco `nxs_<base64url>` enviado en el header `x-customer-session: nxs_...`.

---

## 📦 3. CATÁLOGO, PRODUCTOS, CATEGORÍAS, MARCAS Y STOCK

Nexus ofrece dos modalidades complementarias para alimentar el catálogo del ecommerce. **Se recomienda usar el Endpoint de Catálogo Público por `slug` como fuente principal**, ya que devuelve en una sola llamada la configuración comercial de la tienda, categorías activas, marcas, promociones y productos con los precios ya calculados según la lista de precios asignada.

### 3.1. Catálogo Maestro curado desde Nexus (Recomendado)

- **Endpoint**: `GET /api/public-catalogs/:slug` (`@Public()`)
- **Query Params soportados**:
  - `page` (number, default `1`)
  - `limit` (number, **máximo 100** por paginación segura)
  - `search` (string: búsqueda inteligente multi-palabra con tolerancia a errores de tipeo / fuzzy proximity)
  - `categoryId` (string UUID de la categoría)
  - `brandId` (number ID de la marca)
  - `providerId` (number ID del proveedor)
  - `priceListId` (number opcional: sobreescribe la lista de precios por defecto del catálogo)

#### Estructura de Respuesta de `GET /api/public-catalogs/:slug`:

```json
{
  "id": 2,
  "slug": "cat-15-427fec",
  "title": "Tienda Oficial",
  "companyId": 15,
  "priceListId": 1,
  "showPrices": true,
  "showStock": true,
  "deliveryPrice": 3500,
  "freeShippingThreshold": 50000,
  "pickupAddress": "Av. Siempre Viva 742",
  "pickupHours": "Lun a Vie de 9 a 18 hs",
  "pickupMapsUrl": "https://maps.google.com/...",
  "enabledPaymentMethods": ["efectivo", "transferencia", "mercadopago", "MODO"],
  "isClubActive": true,
  "categories": [{ "id": "uuid-cat-1", "name": "Vinos Tintos", "imageUrl": "https://..." }],
  "brands": [{ "id": 10, "name": "Bodega Norton" }],
  "pagination": {
    "total": 145,
    "page": 1,
    "limit": 24,
    "totalPages": 7
  },
  "products": [
    {
      "id": 101,
      "position": 0,
      "productId": "uuid-prod-1",
      "promotionId": null,
      "product": {
        "id": "uuid-prod-1",
        "name": "Malbec Reserva",
        "sku": "VIN-001",
        "codeBars": "7790001234567",
        "description": "Nota de cata...",
        "sellingPrice": 12500,
        "stock": 48,
        "hasVariants": true,
        "isCombo": false,
        "isFractioned": false,
        "allowBulkPackage": false,
        "bulkPackageQuantity": null,
        "bulkPackagePrice": null,
        "unitConversionFactor": 1,
        "saleUnit": "UNIT",
        "stockBaseUnit": "UNIT",
        "outstanding": true,
        "outstandingDescription": "Destacado del mes",
        "images": [{ "id": 1, "url": "https://..." }],
        "brand": { "id": 10, "name": "Bodega Norton" },
        "CategoryProduct": [{ "category": { "id": "uuid-cat-1", "name": "Vinos Tintos" } }],
        "variantGroups": [
          {
            "id": "uuid-group-1",
            "name": "Tamaño",
            "kind": "BUTTON",
            "options": [
              { "id": "uuid-opt-1", "name": "750ml", "price": 0, "colorHex": null, "imageUrls": [] }
            ]
          }
        ],
        "variants": [
          {
            "id": "uuid-var-1",
            "name": "750ml",
            "sku": "VIN-001-750",
            "stock": 48,
            "isActive": true,
            "optionLinks": [{ "groupId": "uuid-group-1", "optionId": "uuid-opt-1" }]
          }
        ]
      },
      "promotion": null
    }
  ]
}
```

### 3.2. Endpoints Directos de Productos Publicados (Por `companyId`)

Si el ecommerce desea consultar todos los productos con `published: true` de la empresa sin depender de un catálogo específico:

1. **Listado general con filtros**:
   - `GET /api/product/ecommerce/:companyId?page=1&size=24&search=&categoryIds=uuid1,uuid2&minPrice=1000&maxPrice=50000&orderKey=sellingPrice&orderBy=asc`
2. **Detalle de un producto individual (Ficha de Producto / PDP)**:
   - `GET /api/product/ecommerce/:companyId/product/:productId`
3. **Productos Destacados (Para carruseles de Home / "Destacados")**:
   - `GET /api/product/ecommerce/:companyId/outstanding?limit=10`
4. **Productos por Categoría**:
   - `GET /api/product/ecommerce/:companyId/category/:categoryId?page=1&size=24`

### 3.3. Reglas de Negocio de Productos y Stock que el Frontend DEBE Respetar

- **Productos con Variantes (`hasVariants: true` y `isCombo: false`)**:
  - El usuario **debe** elegir una combinación de opciones (`variantGroups`) que resuelva a un `productVariantId` de `product.variants`.
  - El stock disponible es `variant.stock` (no el global) y el SKU es `variant.sku`.
- **Productos tipo Combo (`isCombo: true` y `hasVariants: true`)**:
  - El cliente debe armar el combo seleccionando variantes hasta completar `product.comboQuantity`.
  - Al comprar, se envía el array `comboSelections: [{ productVariantId: "uuid", quantity: 2 }]`.
- **Productos Fraccionables / Venta por Bulto (`isFractioned: true`)**:
  - Admiten cantidades decimales o dos modos de venta (`saleMode: 'FRACTIONED' | 'BULK_PACKAGE'`).
  - Si `allowBulkPackage: true`, el usuario puede alternar entre comprar por unidad fraccionada (`sellingPrice`) o por pack cerrado (`bulkPackagePrice` por cada `bulkPackageQuantity`).

---

## 🎁 4. PROMOCIONES, CUPONES Y DESCUENTOS POR MEDIO DE PAGO

### 4.1. Promociones y Kits Comerciales

Además de las promociones incluidas dentro del array `products` del `PublicCatalog` (cuando `item.promotion !== null`), el ecommerce puede consultar todas las promociones activas de la empresa:

- **Listar promociones**: `GET /api/promotions/ecommerce/:companyId` (`@Public()`)
- **Detalle de promoción**: `GET /api/promotions/ecommerce/:companyId/promotion/:promotionId` (`@Public()`)
- Cada promoción incluye su precio final (`total` o `manualPrice`) y los productos que la componen (`promotionProduct`).

### 4.2. Validación de Cupones de Descuento en el Checkout

Antes de enviar el pedido, cuando el usuario ingresa un código de cupón en el carrito o checkout:

- **Endpoint**: `POST /api/coupon/validate-coupon-public` (`@Public()`)
- **Body**:

```json
{
  "companyId": 15,
  "codigoDescuento": "BIENVENIDA10",
  "productos": [
    {
      "cantidad": 2,
      "precio": 12500,
      "categoria": "Vinos Tintos",
      "categorias": ["Vinos Tintos", "Reserva"]
    }
  ]
}
```

- **Respuesta**:

```json
{
  "isValid": true,
  "message": "Cupón aplicado exitosamente",
  "total": 22500,
  "descuento": 2500,
  "type": "percentage",
  "value": 10
}
```

> **Nota**: Esta llamada solo pre-valida y muestra el desglose en la UI (`consume` es `false`). Al confirmar la orden en `/api/sales/public-order`, se envía `couponCode: "BIENVENIDA10"` y el backend de Nexus lo vuelve a validar de forma segura y descuenta 1 uso del límite del cupón.

### 4.3. Descuentos por Medio de Pago (Transferencia, Efectivo, etc.)

El administrador puede configurar en Nexus descuentos automáticos según cómo pague el cliente habilitados para ecommerce (`isEcommerceEnabled: true`):

- **Endpoint**: `GET /api/payment/discounts/ecommerce/:companyId` (`@Public()`)
- **Respuesta**:

```json
{
  "success": true,
  "info": [
    {
      "id": 3,
      "paymentTypeId": 2,
      "paymentTypeName": "Transferencia Bancaria",
      "percentage": 15,
      "description": "15% OFF abonando por transferencia",
      "isActive": true,
      "isEcommerceEnabled": true
    }
  ]
}
```

---

## 👤 5. SESIONES DE CLIENTE, AUTENTICACIÓN Y CLUB AMIGOS

Nexus provee **dos flujos de sesión pública** según la arquitectura del ecommerce:

### Flujo A: Login Directo desde el Navegador (Passwordless DNI + OTP Email o Google)

Ideal para **SPAs (React + Vite) o PWAs** sin backend propio. Todo se resuelve contra el `slug` del catálogo:

1. **Consultar si el DNI existe**:
   - `GET /api/public-catalogs/:slug/customer?documentNumber=35123456`
2. **Registrar cliente nuevo (si no existe)**:
   - `POST /api/public-catalogs/:slug/auth/register`
   - Body: `{ "documentNumber": "35123456", "name": "Juan", "lastName": "Pérez", "email": "juan@mail.com", "phone": "1122334455", "address": "Calle 123" }`
   - Crea el `Customer` en Nexus, lo une automáticamente al Club Amigos (si está activo) y le envía el código OTP de 6 dígitos por email.
3. **Enviar código OTP a cliente existente**:
   - `POST /api/public-catalogs/:slug/auth/send-code`
   - Body: `{ "documentNumber": "35123456" }`
   - Respuesta: `{ "message": "Código enviado correctamente", "email": "jua***@mail.com" }`
4. **Verificar código OTP y obtener sesión**:
   - `POST /api/public-catalogs/:slug/auth/verify-code`
   - Body: `{ "documentNumber": "35123456", "code": "482910" }`
   - **Respuesta**:
     ```json
     {
       "message": "Inicio de sesión exitoso",
       "sessionToken": "cms1.eyJjdXN0b21lcklkIjox...",
       "user": {
         "id": 450,
         "name": "Juan",
         "lastName": "Pérez",
         "documentNumber": "35123456",
         "email": "juan@mail.com",
         "phone": "1122334455",
         "address": "Calle 123",
         "clubPoints": 120,
         "isClubMember": true,
         "clubLevel": {
           "id": 1,
           "name": "Socio Plata",
           "discountPercent": 10,
           "pointsRequired": 100
         },
         "clubQr": "CLUB-QR-A1B2C3D4E5F6"
       }
     }
     ```
5. **Alternativa Login en 1-Clic con Google (Firebase)**:
   - `POST /api/club-app/:slug/auth/google`
   - Body: `{ "idToken": "<Firebase_ID_Token>" }`
   - Respuesta: `{ "sessionToken": "cms1...", "created": false, "me": { ... } }`

#### Endpoints de Socio Autenticado (`Authorization: Bearer <sessionToken>`)

Con el `sessionToken` (`cms1...`), el cliente tiene acceso en `/api/club-app/:slug/*` a:

- `GET /api/club-app/:slug/me`: Perfil completo, puntos del club, nivel de descuento (`discountPercent`), próximo nivel y QR digital.
- `PATCH /api/club-app/:slug/me`: Actualizar `name`, `lastName` o `phone`.
- `POST /api/club-app/:slug/me/join`: Unirse al Club Amigos si aún no era socio.
- `GET /api/club-app/:slug/me/wishlist`: Ver lista paginada de favoritos ("Quiero probar").
- `PUT /api/club-app/:slug/me/wishlist/:productId` y `DELETE /api/club-app/:slug/me/wishlist/:productId`: Agregar o quitar producto de la wishlist.
- `GET /api/club-app/:slug/wines/:productId/reviews` y `PUT /api/club-app/:slug/wines/:productId/my-review`: Leer y publicar reseñas verificadas (`rating` 1 a 5 y `comment`).

---

### Flujo B: Sesiones BFF + Carrito Persistente en la Nube (`/api/webhooks/sync/:companyId/*`)

Si el ecommerce cuenta con rutas de servidor (ej. Next.js Route Handlers, Remix, Astro, Node BFF o Serverless Functions en Vercel):

1. **Crear Sesión desde el Servidor del Ecommerce (Server-to-Server)**:
   - `POST /api/webhooks/sync/:companyId/sessions`
   - Header: `x-nexus-secret: <WEBHOOK_SECRET_DE_LA_EMPRESA>` (¡Solo desde el backend del ecommerce!).
   - Body: `{ "email": "juan@mail.com", "phone": "1122334455", "name": "Juan", "lastName": "Pérez", "ttlDays": 30 }`
   - Respuesta: `{ "success": true, "token": "nxs_...", "expiresAt": "...", "customer": { "id": 450, ... } }`
2. **Consumir Perfil e Historial de Pedidos desde el Frontend**:
   - enviando el header `x-customer-session: nxs_...`:
   - `GET /api/webhooks/sync/:companyId/me` → Datos del cliente.
   - `GET /api/webhooks/sync/:companyId/me/orders?page=1&limit=20` → Historial paginado de compras del cliente en Nexus (`correlative`, `date`, `status`, `total`, `shippingCost`, `details`).

---

## 🛒 6. CARRITO DE COMPRAS Y SINCRONIZACIÓN DE STOCK EN VIVO

El frontend debe mantener un estado reactivo del carrito (en `localStorage` + Context/Zustand) y, cuando el cliente tiene sesión `nxs_...`, sincronizarlo con Nexus para:

1. Validar stock real de cada ítem/variante en el servidor.
2. Permitir que el cliente retome su carrito en cualquier dispositivo.
3. Alimentar el motor de **Recuperación de Carritos Abandonados** en el CRM de Nexus.

### Endpoints de Carrito (`/api/webhooks/sync/:companyId/me/cart`)

- **Obtener carrito activo con disponibilidad de stock**:
  - `GET /api/webhooks/sync/:companyId/me/cart` (Header: `x-customer-session: nxs_...`)
- **Guardar / Actualizar carrito**:
  - `PUT /api/webhooks/sync/:companyId/me/cart` (Header: `x-customer-session: nxs_...`)
  - Body:
    ```json
    {
      "source": "CUSTOM_ORDER",
      "externalCartId": "cart-uuid-local",
      "items": [
        {
          "sku": "VIN-001",
          "variantSku": "VIN-001-750",
          "name": "Malbec Reserva",
          "variant": "750ml",
          "quantity": 2,
          "price": 12500
        }
      ]
    }
    ```
  - **Respuesta enriquecida por Nexus**:
    Cada línea vuelve con `linked: true/false`, `productId`, `productVariantId`, `availableStock` (número real en depósito) e `inStock: true/false` (`availableStock >= quantity`).
- **Vaciar carrito**:
  - `DELETE /api/webhooks/sync/:companyId/me/cart`

---

## 🚚 7. ENVÍOS, LOGÍSTICA Y RETIRO EN LOCAL

### 7.1. Opciones de Envío Configuradas en Nexus

El ecommerce debe consultar las opciones y tarifas de envío activas para la empresa:

- **Endpoint**: `GET /api/shipping/public-options/:companyId` (`@Public()`)
- **Respuesta**: Lista de `PublicShippingOption` activas ordenadas por precio ascendente (`id`, `name`, `description`, `price`, `estimatedDays`, `freeShippingThreshold`, `isActive`).
- Además, el objeto `PublicCatalog` (`GET /api/public-catalogs/:slug`) provee:
  - `deliveryPrice`: Costo base de envío a domicilio.
  - `freeShippingThreshold`: Monto a partir del cual el envío es gratis (`0`).
  - `pickupAddress`, `pickupHours`, `pickupMapsUrl`: Datos para mostrar la opción de **"Retiro en Local" (`deliveryType: 'pickup'`)**.

### 7.2. Geografía (Países, Provincias y Ciudades)

Para los selectores de dirección de entrega en el checkout:

- `GET /api/companies/public-country` (`@Public()`)
- `GET /api/companies/public-states/:countryId` (`@Public()`)
- `GET /api/companies/public-cities/:stateId` (`@Public()`)

### 7.3. Tracking Público de Pedidos

Para que el comprador consulte el estado de su envío:

- **Endpoint**: `GET /api/delivery-routes/public/order-tracking/:code?verification=<DNI_O_CUIT>` (`@Public()`)
- Permite crear una página `/seguimiento` en el ecommerce donde el cliente ingresa su código de seguimiento y su DNI/CUIT para ver en qué etapa logística se encuentra su pedido (`PENDING`, `READY_FOR_PICKUP`, `IN_TRANSIT`, `DELIVERED`).

---

## 💳 8. CHECKOUT, CREACIÓN DE PEDIDOS Y BILLETERAS (MERCADO PAGO / MODO / PAYWAY)

### 8.1. Creación Nativa del Pedido desde el Frontend (Flujo Principal Recomendado)

Cuando el cliente confirma su compra en el checkout, el frontend llama directamente a:

- **Endpoint**: `POST /api/sales/public-order` (`@Public()`)

#### Qué hace Nexus automáticamente en esta única llamada:

1. Busca o crea al `Customer` en la empresa (por DNI, email o teléfono) y actualiza su dirección/GPS.
2. Valida los precios contra el servidor (lista de precios del catálogo o `sellingPrice` oficial), evitando cualquier manipulación de precios en el navegador.
3. Si el cliente es miembro de **Club Amigos**, calcula y aplica automáticamente el `%` de descuento de su nivel (`ClubLevel.discountPercent`).
4. Si viene `couponCode`, valida el cupón, calcula el descuento sobre las categorías aplicables y consume `1` uso del cupón.
5. Verifica y descuenta el stock real del producto, variante, promoción o producto fraccionado, registrando el movimiento en el **Kardex (`stock_movements`)** y sincronizando el stock con Mercado Libre y Tiendanube si la empresa los tiene conectados.
6. Crea la venta (`Sale`) con correlativo `ECO-XXXX`, estado `SHIPPING_PENDING` y origen `CATALOGO`.
7. Crea automáticamente el envío (`Shipment`) en estado `PENDING` (para preparación de pedidos / picking en logística) o `READY_FOR_PICKUP` si eligió retiro en local.
8. Crea el registro financiero (`PaymentCharge` y `Payment`).
9. **Si `paymentMethod === 'mercadopago'`**: genera en el acto la Preferencia de Mercado Pago con las credenciales OAuth/Marketplace de la empresa y devuelve `mercadopagoPreference.redirectUrl` (`init_point`).
10. **Si `paymentMethod === 'MODO'`**: genera en el acto la intención de pago MODO y devuelve `modoIntention` (QR / deeplink).
11. Emite alerta en tiempo real por WebSocket al panel de Nexus, envía notificación push y manda el **email de confirmación de compra** al cliente.

#### Payload de `POST /api/sales/public-order`:

```json
{
  "catalogSlug": "cat-15-427fec",
  "couponCode": "BIENVENIDA10",
  "deliveryCost": 3500,
  "customerData": {
    "name": "Juan",
    "lastName": "Pérez",
    "email": "juan@mail.com",
    "phone": "1122334455",
    "documentNumber": "35123456",
    "deliveryType": "delivery",
    "shippingMethodName": "Envío Estándar a Domicilio",
    "address": "{\"street\":\"Av. Corrientes 1234\",\"city\":\"CABA\",\"state\":\"Buenos Aires\",\"zipCode\":\"1043\"}",
    "paymentMethod": "mercadopago",
    "notes": "Timbre 4B, dejar en recepción"
  },
  "cart": [
    {
      "product": {
        "id": "uuid-prod-1",
        "name": "Malbec Reserva",
        "price": 12500
      },
      "qty": 2,
      "productVariantId": "uuid-var-1",
      "promotionId": null,
      "description": "Tamaño: 750ml",
      "saleMode": "FRACTIONED"
    }
  ]
}
```

#### Respuesta de `POST /api/sales/public-order`:

```json
{
  "id": "uuid-sale-1",
  "saleId": "uuid-sale-1",
  "correlative": "ECO-0001-00000421",
  "status": "SHIPPING_PENDING",
  "total": 23500,
  "subTotal": 25000,
  "discountTotal": 5000,
  "paymentChargeId": 890,
  "mercadopagoPreference": {
    "redirectUrl": "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=...",
    "status": 200
  },
  "modoIntention": null,
  "info": {
    "total": 23500,
    "company": { "id": 15, "name": "Distribuidora" }
  }
}
```

### 8.2. Retorno y Confirmación de Billeteras

- **Mercado Pago**:
  1. Si `mercadopagoPreference?.redirectUrl` está presente en la respuesta del pedido, redirigir al usuario (`window.location.href = result.mercadopagoPreference.redirectUrl`).
  2. Cuando Mercado Pago redirige de vuelta al ecommerce (`/checkout/success?collection_id=...&collection_status=approved&external_reference=order-<saleId>`), el frontend debe enviar los query params a:
     - `POST /api/sales/mercadopago/return` (o `POST /api/payment/mercadopago/return`) (`@Public()`)
     - Body: `{ "collection_id": "...", "collection_status": "approved", "payment_id": "...", "status": "approved", "external_reference": "order-uuid-sale-1" }`
  3. Nexus verifica el pago directamente contra la API de Mercado Pago con el token de la empresa, marca la venta como `PAID` (`PaymentCharge` `COMPLETED`), evita duplicados con bloqueo transaccional y además cuenta con un job de reconciliación automática cada 60 segundos por si el comprador cierra el navegador antes del redirect.
- **Payway (Tarjetas de Crédito / Débito)**:
  - Para obtener la configuración pública habilitada de la empresa: `GET /api/payway/public-config?companyId=15` (`@Public()`).

---

## ⚡ 9. TIEMPO REAL (WEBSOCKETS) Y CONTACTO / LEADS CRM

### 9.1. Sincronización en Tiempo Real con Socket.io

El ecommerce debe conectarse por WebSocket a `VITE_NEXUS_SOCKET_URL` (raíz, sin `/api`) y unirse a la sala pública del catálogo:

```typescript
import { io } from 'socket.io-client';

const socket = io(import.meta.env.VITE_NEXUS_SOCKET_URL, {
  transports: ['websocket', 'polling'],
});

socket.on('connect', () => {
  socket.emit('join-club-catalog', { slug: import.meta.env.VITE_NEXUS_CATALOG_SLUG });
});

// 1. Cuando el administrador actualiza precios, productos o configuración del catálogo en Nexus:
socket.on('club-catalog-updated', (payload: { catalogId: number }) => {
  // Invalidar caché (React Query / SWR) y refrescar GET /api/public-catalogs/:slug
});

// 2. Cuando un cliente publica o edita una valoración de producto:
socket.on(
  'club-review-changed',
  (payload: { productId: string; avgRating: number; votes: number }) => {
    // Actualizar estrellas y contador de votos del producto en vivo
  },
);
```

### 9.2. Formularios de Contacto y Captación de Leads

Cualquier formulario de "Contacto", " Mayoristas" o "Newsletter" del ecommerce debe impactar en Nexus:

- **Formulario de contacto ecommerce**:
  - `POST /api/email/contact-ecommerce` (`@Public()`)
  - Body: `{ "name": "María", "email": "maria@mail.com", "phone": "1144556677", "service": "Consulta Ecommerce", "message": "Hola, quiero consultar por..." }`

---

## 🏗️ 10. ARQUITECTURA DE CÓDIGO EXIGIDA AL LLM DEL ECOMMERCE

Para que todos los ecommerce construidos sigan exactamente el mismo estándar modular y mantenible, el LLM debe estructurar el proyecto frontend con la siguiente separación de capas:

```text
src/
├── config/
│   └── env.ts                  # Lectura y validación de VITE_NEXUS_API_URL, COMPANY_ID, CATALOG_SLUG
├── types/
│   └── nexus.dto.ts            # Interfaces TypeScript estrictas (Prohibido usar 'any')
├── services/
│   └── nexus/
│       ├── client.ts           # Wrapper HTTP (fetch/axios) que inyecta Bearer sessionToken o x-customer-session
│       ├── catalog.service.ts  # getPublicCatalog, getProductDetail, getOutstandingProducts, getPromotions
│       ├── auth.service.ts     # sendAuthCode, verifyAuthCode, registerCustomer, loginWithGoogle, getMe
│       ├── cart.service.ts     # Sincronización local + nube (/webhooks/sync/:companyId/me/cart)
│       ├── checkout.service.ts # validateCouponPublic, getShippingOptions, getPaymentDiscounts, createPublicOrder, confirmMpReturn
│       └── realtime.service.ts # Hook useNexusRealtime (Socket.io join-club-catalog)
├── hooks/                      # Custom Hooks de React (las vistas JAMÁS hacen fetch directo)
│   ├── useCatalog.ts
│   ├── useProduct.ts
│   ├── useCustomerAuth.ts
│   ├── useCart.ts
│   └── useCheckout.ts
└── components/ & pages/        # 100% UI, Banners, Estilos, Animaciones (Responsabilidad exclusiva del Agente Ecommerce)
```

### Reglas de Calidad de Código para el Agente del Ecommerce:

1. **Cero `any`**: Todos los DTOs de respuesta de Nexus deben estar tipados en `src/types/nexus.dto.ts`.
2. **Paginación siempre acotada**: Toda petición a listados (`getPublicCatalog`, `getPublishedProducts`, `reviews`) debe enviar `page` y `limit` (máximo `100`, recomendado `24` por página).
3. **Desacoplamiento Visual / Operativo**:
   - Los banners principales (Hero), carruseles promocionales de diseño, paletas de colores, fuentes y layout general se definen y administran en el código/configuración del propio Ecommerce.
   - Los precios, el stock, las variantes, los descuentos de Club Amigos, los cupones, los costos de envío y los medios de pago habilitados (`enabledPaymentMethods`) se renderizan dinámicamente según lo que responda Nexus.
4. **Resiliencia en Checkout**:
   - Antes de habilitar el botón "Confirmar y Pagar", verificar que para todo producto con `hasVariants: true` se haya seleccionado un `productVariantId` con `stock > 0`.
   - Calcular el resumen de compra en tiempo real:
     $$\text{Total Estimado} = \max(0, \text{Subtotal} - \text{Descuento Club} - \text{Descuento Cupón} - \text{Descuento Medio de Pago}) + \text{Costo de Envío}$$
   - Respetar el umbral de envío gratis (`freeShippingThreshold`): si el subtotal neto supera ese monto y el método es envío estándar, mostrar **"Envío Gratis (\$0)"**.

---

## ✅ 11. CHECKLIST DE VERIFICACIÓN ANTES DE DAR POR TERMINADO EL ECOMMERCE

El LLM que construya el ecommerce debe verificar cada uno de estos puntos antes de entregar el proyecto:

- [ ] **Variables de entorno**: `.env.example` creado con `VITE_NEXUS_API_URL` (terminado en `/api`), `VITE_NEXUS_SOCKET_URL` (sin `/api`), `VITE_NEXUS_COMPANY_ID` y `VITE_NEXUS_CATALOG_SLUG`.
- [ ] **Seguridad**: Ningún secreto de empresa (`company.token` ni `x-nexus-secret`) está expuesto en el código cliente.
- [ ] **Catálogo y Filtros**: Conectado a `GET /api/public-catalogs/:slug` con soporte de búsqueda, filtro por categorías (`categories`), filtro por marcas (`brands`) y paginación.
- [ ] **Variantes y Formatos**: El selector de variantes en la ficha de producto resuelve correctamente `productVariantId` y bloquea combinaciones sin stock.
- [ ] **Autenticación y Fidelización**: Implementado el login sin contraseña por DNI + código OTP por email (`/auth/send-code` y `/auth/verify-code`) y lectura de nivel de descuento de Club Amigos.
- [ ] **Cupones y Descuentos de Pago**: Conectado el validador de cupones (`POST /api/coupon/validate-coupon-public`) y los descuentos por medio de pago (`GET /api/payment/discounts/ecommerce/:companyId`).
- [ ] **Envíos y Retiro en Local**: Mostradas las opciones de `GET /api/shipping/public-options/:companyId` y la opción de retiro en sucursal (`pickupAddress` / `pickupHours`).
- [ ] **Checkout y Billeteras**: Conectado a `POST /api/sales/public-order` con redirección automática a `mercadopagoPreference.redirectUrl` o renderizado de QR `modoIntention`, más la ruta de retorno `POST /api/sales/mercadopago/return`.
- [ ] **Tiempo Real**: Socket.io conectado a la sala `join-club-catalog` refrescando el catálogo ante el evento `club-catalog-updated`.
