# Cómo arrancar

1. Descomprimí esta carpeta donde guardás tus proyectos (por ejemplo `C:\proyectos\brunetta-web`).
2. Abrí la terminal en esa carpeta y ejecutá `claude`.
3. Copiá el texto entre las líneas de `PROMPT_INICIAL.md` y pegalo.
4. Claude Code hace la Etapa 1 y frena. Revisás con `npm run dev` y le decís "seguí con la Etapa 2", y así hasta la 6.

Contenido:

- `CLAUDE.md`: reglas fijas del proyecto. Claude Code lo lee solo en cada sesión.
- `PROMPT_INICIAL.md`: el pedido inicial dividido en etapas.
- `docs/NEXUS_ECOMMERCE_LLM_BLUEPRINT.md`: contratos de Nexus.
- `referencia/prototipo.html`: el diseño aprobado (abrilo con doble clic).
- `public/logo.png`: logo con fondo transparente.

Para conectar con Nexus de verdad: completá `.env` con `VITE_NEXUS_COMPANY_ID` y `VITE_NEXUS_CATALOG_SLUG` de Brunetta y poné `VITE_NEXUS_MOCK=false`.
