import React, { useState } from 'react';
import { formatCurrency, parseCurrency, cn } from '../../lib/utils';

interface MoneyInputProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
  placeholder?: string;
  name?: string;
}

/**
 * COMPONENTE: MoneyInput (Estándar Enterprise)
 * -------------------------------------------
 * Maneja la entrada de dinero con formato COP (puntos de miles).
 * Soluciona el error del "0 persistente" y garantiza legibilidad.
 */
export const MoneyInput: React.FC<MoneyInputProps> = ({ 
  value, 
  onChange, 
  className, 
  placeholder,
  name 
}) => {
  // Estado local para manejar el valor visual formateado
  const [displayValue, setDisplayValue] = useState(formatCurrency(value));
  const [prevValue, setPrevValue] = useState(value);

  // Sincronizar el valor visual si el valor externo cambia (y no coincide con el actual)
  if (value !== prevValue) {
    setPrevValue(value);
    const formattedExternal = formatCurrency(value);
    if (displayValue !== formattedExternal && (value !== 0 || displayValue !== '')) {
      setDisplayValue(formattedExternal);
    }
  }

  /**
   * MANEJADOR: Cambio de Input
   * Limpia el texto, lo convierte a número y emite el cambio.
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    const numericValue = parseCurrency(rawValue);
    
    // Actualizar visualmente de inmediato
    setDisplayValue(formatCurrency(numericValue));
    
    // Emitir el valor numérico puro para la lógica de negocio
    onChange(numericValue);
  };

  /**
   * MANEJADOR: Foco (UX Optimization)
   * Si el valor es 0, lo vacía para que el usuario no tenga que borrarlo.
   */
  const handleFocus = () => {
    if (value === 0) {
      setDisplayValue('');
    }
  };

  /**
   * MANEJADOR: Pérdida de Foco
   * Si el campo queda vacío, restaura el 0 formateado.
   */
  const handleBlur = () => {
    if (displayValue === '') {
      setDisplayValue(formatCurrency(0));
      onChange(0);
    }
  };

  return (
    <div className="relative group">
      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-xs group-focus-within:text-blue-500 transition-colors">
        $
      </span>
      <input
        type="text"
        name={name}
        value={displayValue}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder={placeholder}
        className={cn(
          "input-field pl-8 font-black tracking-tight",
          className
        )}
      />
    </div>
  );
};
