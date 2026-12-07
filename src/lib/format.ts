const ars = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });

/** Precio en pesos con el formato del prototipo: "$ 1.290.000". */
export const formatPrice = (value: number): string => `$ ${ars.format(Math.round(value))}`;
