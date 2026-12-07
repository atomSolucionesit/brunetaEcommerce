/**
 * Datos de ejemplo pasados del prototipo (referencia/prototipo.html), con la
 * misma forma que devuelve Nexus. SOLO desarrollo (VITE_NEXUS_MOCK=true).
 *
 * Las imágenes usan la convención `art:<dibujo>?w=<madera>`: no son URLs reales,
 * le indican al componente de imagen qué dibujo de respaldo del prototipo pintar.
 */
import type {
  Brand,
  CatalogItem,
  Category,
  PaymentDiscount,
  Product,
  PublicCatalog,
  ShippingOption,
  VariantGroupKind,
} from '@/types/nexus.dto';

export const MOCK_COMPANY_ID = 15;

export const MOCK_CATEGORIES: Category[] = [
  { id: 'c-living', name: 'Living' },
  { id: 'c-comedor', name: 'Comedor' },
  { id: 'c-dormitorio', name: 'Dormitorio' },
  { id: 'c-office', name: 'Home office' },
  { id: 'c-deco', name: 'Deco' },
];

export const MOCK_BRANDS: Brand[] = [
  { id: 1, name: 'Taller Brunetta' },
  { id: 2, name: 'Línea Litoral' },
];

/** Colores de tela del prototipo. */
const T = {
  arena: '#D9C2A3',
  piedra: '#B9B3AA',
  salvia: '#8E9B74',
  choco: '#6B4A35',
  lino: '#E6DACA',
} as const;

interface BaseInput {
  n: number;
  name: string;
  category: number;
  brand: number;
  price: number;
  art: string;
  description: string;
  stock?: number;
  outstanding?: string;
}

function pick<T>(list: readonly T[], index: number): T {
  const item = list[index];
  if (item === undefined) throw new Error(`Índice fuera de rango en datos mock: ${index}`);
  return item;
}

function baseProduct(input: BaseInput): Product {
  return {
    id: `p${input.n}`,
    name: input.name,
    sku: `BRU-${String(input.n).padStart(3, '0')}`,
    codeBars: null,
    description: input.description,
    sellingPrice: input.price,
    stock: input.stock ?? 0,
    hasVariants: false,
    isCombo: false,
    isFractioned: false,
    allowBulkPackage: false,
    bulkPackageQuantity: null,
    bulkPackagePrice: null,
    unitConversionFactor: 1,
    saleUnit: 'UNIT',
    stockBaseUnit: 'UNIT',
    outstanding: Boolean(input.outstanding),
    outstandingDescription: input.outstanding ?? null,
    images: [{ id: input.n, url: `art:${input.art}` }],
    brand: pick(MOCK_BRANDS, input.brand),
    CategoryProduct: [{ category: pick(MOCK_CATEGORIES, input.category) }],
    variantGroups: [],
    variants: [],
  };
}

/**
 * Agrega un grupo de variantes. Para COLOR cada opción es [nombre, hex, stock, recargo?];
 * para BUTTON es [nombre, recargo, stock].
 */
type ColorOption = [name: string, hex: string, stock: number, price?: number];
type ButtonOption = [name: string, price: number, stock: number];

function withVariants(
  product: Product,
  groupName: string,
  kind: VariantGroupKind,
  list: (ColorOption | ButtonOption)[],
): Product {
  const groupId = `${product.id}-g`;
  const options = list.map((o, i) => {
    const isColor = kind === 'COLOR';
    return {
      id: `${product.id}-o${i}`,
      name: o[0],
      price: isColor ? ((o as ColorOption)[3] ?? 0) : (o as ButtonOption)[1],
      colorHex: isColor ? (o as ColorOption)[1] : null,
      imageUrls: [],
    };
  });
  const variants = list.map((o, i) => ({
    id: `${product.id}-v${i}`,
    name: o[0],
    sku: `${product.sku}-${i + 1}`,
    stock: o[2],
    isActive: true,
    optionLinks: [{ groupId, optionId: pick(options, i).id }],
  }));
  return {
    ...product,
    hasVariants: true,
    variantGroups: [{ id: groupId, name: groupName, kind, options }],
    variants,
    stock: variants.reduce((total, v) => total + v.stock, 0),
  };
}

export const MOCK_PRODUCTS: Product[] = [
  withVariants(
    baseProduct({
      n: 1,
      name: 'Sofá Lino 3 cuerpos',
      category: 0,
      brand: 0,
      price: 1290000,
      art: 'sofa?w=8A5A3B',
      description:
        'Estructura de eucalipto y almohadones de espuma de alta densidad con funda removible. 210 × 90 × 85 cm.',
      outstanding: 'El más vendido',
    }),
    'Tela',
    'COLOR',
    [
      ['Arena', T.arena, 3],
      ['Gris piedra', T.piedra, 0],
      ['Salvia', T.salvia, 2],
    ],
  ),
  withVariants(
    baseProduct({
      n: 2,
      name: 'Sillón Nube',
      category: 0,
      brand: 0,
      price: 640000,
      art: 'armchair?w=8A5A3B',
      description:
        'Sillón individual de respaldo envolvente, patas de madera maciza. 82 × 80 × 78 cm.',
      outstanding: 'Nuevo',
    }),
    'Tela',
    'COLOR',
    [
      ['Salvia', T.salvia, 4],
      ['Chocolate', T.choco, 1],
      ['Arena', T.arena, 0],
    ],
  ),
  baseProduct({
    n: 3,
    name: 'Mesa ratona Guayubira',
    category: 0,
    brand: 1,
    price: 285000,
    art: 'coffee?w=B07D52',
    description: 'Mesa redonda en guayubira con estante inferior. Ø 90 × 42 cm.',
    stock: 7,
  }),
  withVariants(
    baseProduct({
      n: 4,
      name: 'Mesa de comedor Petiribí',
      category: 1,
      brand: 0,
      price: 980000,
      art: 'table?w=8A5A3B',
      description: 'Tapa de petiribí macizo de 4 cm con terminación al aceite.',
      outstanding: 'Hecha en el taller',
    }),
    'Medida',
    'BUTTON',
    [
      ['160 × 90 cm', 0, 2],
      ['200 × 95 cm', 180000, 1],
    ],
  ),
  withVariants(
    baseProduct({
      n: 5,
      name: 'Silla Paraná',
      category: 1,
      brand: 1,
      price: 105000,
      art: 'chair?w=B07D52',
      description: 'Silla de madera con asiento tapizado. Se vende por unidad.',
    }),
    'Asiento',
    'COLOR',
    [
      ['Lino crudo', T.lino, 12],
      ['Chocolate', T.choco, 8],
    ],
  ),
  withVariants(
    baseProduct({
      n: 6,
      name: 'Respaldo Sauce 2 plazas',
      category: 2,
      brand: 0,
      price: 420000,
      art: 'bed?w=B07D52',
      description: 'Respaldo tapizado con estructura de pino. Para colchón de 140 × 190 cm.',
    }),
    'Tela',
    'COLOR',
    [
      ['Arena', T.arena, 2],
      ['Salvia', T.salvia, 3],
      ['Gris piedra', T.piedra, 0],
    ],
  ),
  baseProduct({
    n: 7,
    name: 'Mesa de luz Duna',
    category: 2,
    brand: 1,
    price: 165000,
    art: 'nightstand?w=C49A6C',
    description: 'Dos cajones con correderas metálicas. 50 × 40 × 58 cm.',
    stock: 9,
    outstanding: 'Combina con todo',
  }),
  baseProduct({
    n: 8,
    name: 'Escritorio Tablón',
    category: 3,
    brand: 1,
    price: 395000,
    art: 'desk?w=C49A6C',
    description: 'Escritorio con cajonera lateral. 140 × 60 × 75 cm.',
    stock: 4,
  }),
  baseProduct({
    n: 9,
    name: 'Biblioteca Escalera',
    category: 3,
    brand: 0,
    price: 350000,
    art: 'shelf?w=8A5A3B',
    description: 'Biblioteca de apoyo con cuatro estantes. 70 × 38 × 180 cm.',
    stock: 1,
  }),
  withVariants(
    baseProduct({
      n: 10,
      name: 'Lámpara de pie Junco',
      category: 4,
      brand: 1,
      price: 145000,
      art: 'lamp',
      description: 'Pie metálico negro y pantalla de tela. 160 cm de alto.',
    }),
    'Pantalla',
    'COLOR',
    [
      ['Lino crudo', T.lino, 6],
      ['Salvia', T.salvia, 0],
    ],
  ),
  withVariants(
    baseProduct({
      n: 11,
      name: 'Espejo Arco',
      category: 4,
      brand: 0,
      price: 190000,
      art: 'mirror?w=C49A6C',
      description: 'Espejo con marco de madera maciza.',
      outstanding: 'Agranda cualquier ambiente',
    }),
    'Medida',
    'BUTTON',
    [
      ['60 × 160 cm', 0, 3],
      ['80 × 180 cm', 40000, 2],
    ],
  ),
  baseProduct({
    n: 12,
    name: 'Maceta tejida con planta',
    category: 4,
    brand: 1,
    price: 58000,
    art: 'plant',
    description: 'Canasto de fibra natural con planta de interior.',
    stock: 15,
  }),
];

export const MOCK_CATALOG_ITEMS: CatalogItem[] = MOCK_PRODUCTS.map((product, i) => ({
  id: 100 + i,
  position: i,
  productId: product.id,
  promotionId: null,
  product,
  promotion: null,
}));

/** Configuración comercial del catálogo (sin `pagination` ni `products`, que arma el handler). */
export const MOCK_CATALOG_META: Omit<PublicCatalog, 'pagination' | 'products' | 'slug'> = {
  id: 2,
  title: 'Brunetta',
  companyId: MOCK_COMPANY_ID,
  priceListId: 1,
  showPrices: true,
  showStock: true,
  deliveryPrice: 25000,
  freeShippingThreshold: 800000,
  pickupAddress: 'Colón 1211, Paso de los Libres, Corrientes',
  pickupHours: '8:30 a 12:30 y 17:00 a 21:00 hs',
  pickupMapsUrl: 'https://maps.google.com/?q=Col%C3%B3n+1211,+Paso+de+los+Libres,+Corrientes',
  enabledPaymentMethods: ['efectivo', 'transferencia', 'mercadopago'],
  isClubActive: true,
  categories: MOCK_CATEGORIES,
  brands: MOCK_BRANDS,
};

export const MOCK_PAYMENT_DISCOUNTS: PaymentDiscount[] = [
  {
    id: 3,
    paymentTypeId: 2,
    paymentTypeName: 'Transferencia',
    percentage: 10,
    description: '10% OFF pagando por transferencia',
    isActive: true,
    isEcommerceEnabled: true,
  },
];

export const MOCK_SHIPPING_OPTIONS: ShippingOption[] = [
  {
    id: 1,
    name: 'Envío a domicilio',
    description: 'Paso de los Libres y alrededores',
    price: MOCK_CATALOG_META.deliveryPrice,
    estimatedDays: 3,
    freeShippingThreshold: MOCK_CATALOG_META.freeShippingThreshold,
    isActive: true,
  },
];
