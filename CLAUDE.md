# Brunetta · Tienda web

Ecommerce de Brunetta (almacén de muebles y deco, Colón 1211, Paso de los Libres, Corrientes). Desarrollo: ATOM Soluciones IT.

## Fuentes de verdad

- **Diseño y UX:** `referencia/prototipo.html` (abrir en el navegador). Replicar layout, tipografías, colores, textos y comportamientos. No inventar estética nueva.
- **Backend:** `docs/NEXUS_ECOMMERCE_LLM_BLUEPRINT.md`. Es obligatorio: contratos HTTP/WebSocket, reglas de seguridad, estructura de carpetas (punto 10) y checklist (punto 11).

## Stack

React 18 + Vite + TypeScript estricto + Tailwind CSS. React Router, TanStack Query (caché e invalidación), Zustand (carrito persistido en localStorage), socket.io-client. Deploy en Vercel.

## Reglas

- Este agente se ocupa del frontend. Productos, precios, stock, variantes, envíos, medios de pago, cupones, club, sesiones y pedidos salen de Nexus. Nada de bases paralelas.
- Las vistas nunca hacen fetch: componentes → hooks (`src/hooks`) → servicios (`src/services/nexus`).
- Cero `any`. Todos los DTOs en `src/types/nexus.dto.ts`.
- Ningún secreto (`company.token`, `x-nexus-secret`) en variables `VITE_*`.
- HTTP con prefijo `/api`; Socket.io en la raíz, sin `/api`.
- Mock solo para desarrollo, detrás de `VITE_NEXUS_MOCK=true`, en `src/services/nexus/mock/`, con los mismos tipos que la API real. Se apaga con la variable, sin tocar componentes.
- Imágenes de producto: siempre `product.images[].url`. Si no hay imagen, mostrar el dibujo de respaldo del prototipo.

## Diseño

- Fondo claro siempre. Tokens: papel `#FBF8F3`, crema `#F4E8DA`, arena `#E8D6C0`, marrón `#553923`, marrón 2 `#7D6553`, línea `#E6D9C8`, salvia `#6E7D57`, salvia oscuro `#55633F`.
- Tipografías: Libre Caslon Display (títulos) y Albert Sans (texto y UI).
- Botones rectos (radio 3px), líneas finas, sin gradientes, sin emojis, sin letra manuscrita, sin contadores de slides tipo 01/05.
- El logo es `public/logo.png` (PNG transparente). Se usa como máscara CSS para pintarlo de marrón o crema.
- Respetar `prefers-reduced-motion`: sin animaciones de scroll, ambientes con scroll horizontal nativo.
- Mobile first: probar en 360, 390, 768 y 1280 px. Nada debe generar scroll horizontal.

## Forma de trabajo

- Trabajar por etapas (ver `PROMPT_INICIAL.md`). Al terminar cada etapa: correr `npm run build` y `npm run lint`, resumir qué se hizo y frenar hasta que Joaquín confirme.
- No instalar dependencias fuera del stack ni ejecutar deploys sin preguntar.
- Respuestas y comentarios de código en español.
