import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * FORMATEADOR DE MONEDA UNIVERSAL (EES Standard)
 * --------------------------------------------
 * Responsabilidad: Convierte valores numéricos en representaciones visuales
 * profesionales con separadores de miles siguiendo el estándar 'es-CO'.
 * 
 * @param {number | string} value - Valor numérico a formatear.
 * @param {string} symbol - Símbolo de moneda (ej: '$', 'COP').
 * @returns {string} Valor formateado (ej: "$ 20.000").
 */
export const formatCurrency = (value: number | string, symbol: string = ''): string => {
  const num = typeof value === 'string' ? parseFloat(value.replace(/[^\d.-]/g, '')) : value;
  if (isNaN(num)) return symbol ? `${symbol.toUpperCase()} 0` : '0';
  
  const formattedNumber = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);

  const cleanSymbol = symbol.toUpperCase();
  return cleanSymbol ? `${cleanSymbol} ${formattedNumber}` : formattedNumber;
};

/**
 * PARSER DE MONEDA
 * ----------------
 * Limpia el string formateado para obtener el valor numérico puro.
 */
export const parseCurrency = (value: string): number => {
  const cleanValue = value.replace(/[^\d]/g, '');
  return cleanValue === '' ? 0 : parseInt(cleanValue, 10);
};
