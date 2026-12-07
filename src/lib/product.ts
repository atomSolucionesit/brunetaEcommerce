import type { PaymentDiscount, PaymentMethod, Product, Variant } from '@/types/nexus.dto';

/** Selección actual de opciones: groupId → optionId. */
export type OptionSelection = Record<string, string>;

export const categoryName = (p: Product): string => p.CategoryProduct[0]?.category.name ?? '';
export const categoryNames = (p: Product): string[] =>
  p.CategoryProduct.map((c) => c.category.name);

export const firstColorHex = (p: Product): string | null =>
  p.variantGroups.flatMap((g) => g.options).find((o) => o.colorHex)?.colorHex ?? null;

export const hasPriceOptions = (p: Product): boolean =>
  p.variantGroups.some((g) => g.options.some((o) => o.price > 0));

/** ¿La variante coincide con todas las opciones elegidas? */
const matches = (variant: Variant, selection: OptionSelection): boolean =>
  Object.entries(selection).every(([groupId, optionId]) =>
    variant.optionLinks.some((l) => l.groupId === groupId && l.optionId === optionId),
  );

/** Resuelve el productVariantId a partir de la selección (todas las opciones elegidas). */
export function resolveVariant(p: Product, selection: OptionSelection): Variant | null {
  if (!p.hasVariants) return null;
  if (p.variantGroups.some((g) => !selection[g.id])) return null;
  return p.variants.find((v) => v.isActive && matches(v, selection)) ?? null;
}

/** Una opción se puede elegir si existe alguna variante activa con stock que la combine con el resto. */
export function isOptionAvailable(
  p: Product,
  selection: OptionSelection,
  groupId: string,
  optionId: string,
): boolean {
  const candidate = { ...selection, [groupId]: optionId };
  return p.variants.some((v) => v.isActive && v.stock > 0 && matches(v, candidate));
}

/** Selección inicial: la primera variante con stock (o la primera de todas). */
export function initialSelection(p: Product): OptionSelection {
  const variant = p.variants.find((v) => v.isActive && v.stock > 0) ?? p.variants[0];
  const selection: OptionSelection = {};
  variant?.optionLinks.forEach((l) => {
    selection[l.groupId] = l.optionId;
  });
  return selection;
}

export function selectedOptions(p: Product, selection: OptionSelection) {
  return p.variantGroups.flatMap((g) => {
    const option = g.options.find((o) => o.id === selection[g.id]);
    return option ? [{ group: g, option }] : [];
  });
}

export const unitPrice = (p: Product, selection: OptionSelection): number =>
  p.sellingPrice + selectedOptions(p, selection).reduce((total, s) => total + s.option.price, 0);

export const selectionLabel = (p: Product, selection: OptionSelection): string =>
  selectedOptions(p, selection)
    .map((s) => `${s.group.name}: ${s.option.name}`)
    .join(' · ');

export const selectionHex = (p: Product, selection: OptionSelection): string | null =>
  selectedOptions(p, selection).find((s) => s.option.colorHex)?.option.colorHex ?? firstColorHex(p);

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Relaciona un descuento de Nexus (por nombre del tipo de pago) con un medio del checkout. */
export function discountForMethod(
  discounts: PaymentDiscount[] | undefined,
  method: PaymentMethod,
): PaymentDiscount | null {
  const key = normalize(method).slice(0, 6);
  return discounts?.find((d) => normalize(d.paymentTypeName).includes(key)) ?? null;
}

export const PAYMENT_LABELS: Record<string, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  mercadopago: 'Mercado Pago',
  MODO: 'MODO',
  payway: 'Tarjeta de crédito o débito',
};
