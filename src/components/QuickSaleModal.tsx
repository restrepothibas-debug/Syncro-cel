import React, { useState, useEffect } from 'react';
import { X, Search, ShoppingBag, Loader2, Package } from 'lucide-react';
import { inventoryService } from '../services/inventoryService';
import type { InventoryItem } from '../types/database';
import { formatCurrency } from '../lib/utils';
import { toast } from 'sonner';

/**
 * PROPIEDADES DEL COMPONENTE: QuickSaleModal
 * ----------------------------------------
 * @param {boolean} isOpen - Controla la visibilidad del modal.
 * @param {function} onClose - Función para cerrar el modal.
 * @param {function} onSaleComplete - Callback tras una venta exitosa.
 */
interface QuickSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaleComplete?: () => void;
}

/**
 * COMPONENTE: Venta Rápida (Quick Sale)
 * ------------------------------------
 * Responsabilidad: Proporcionar una interfaz ágil para la venta de accesorios
 * o repuestos sin necesidad de crear una orden de servicio.
 * 
 * Estándar: Enterprise UI v4.5.
 */
export const QuickSaleModal: React.FC<QuickSaleModalProps> = ({ isOpen, onClose, onSaleComplete }) => {
  // --- ESTADOS DE DATOS ---
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  
  // --- ESTADOS DE UI ---
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * FUNCIÓN: Recuperar productos del catálogo maestro.
   * Optimización v4.6: Filtrado en servidor para mejorar latencia (Server-side GT 0).
   */
  const fetchProducts = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const data = await inventoryService.getAvailableInventory();
      setItems(data);
    } catch (error) {
      console.error('Error sincronizando inventario POS:', error);
      toast.error('No se pudo cargar el inventario');
    } finally {
      setLoading(false);
    }
  };

  /**
   * EFECTO: Carga inicial de productos disponibles.
   * Filtra solo aquellos con stock mayor a cero para agilizar la venta.
   */
  useEffect(() => {
    const init = async () => {
      if (isOpen) {
        await fetchProducts();
      }
    };
    void init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  /**
   * LÓGICA: Filtrado de productos en tiempo real.
   */
  const filteredItems = items.filter(item => 
    item.nombre.toLowerCase().includes(search.toLowerCase()) || 
    item.modelo_compatible.toLowerCase().includes(search.toLowerCase())
  );

  /**
   * ACCIÓN: Ejecutar Venta
   * ---------------------
   * 1. Valida la transacción.
   * 2. Llama al servicio de inventario (descuento + caja).
   * 3. Notifica y actualiza la UI.
   */
  const handleSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || isSubmitting) return;

    if (quantity > selectedItem.stock_actual) {
      toast.error('Stock insuficiente');
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading('Procesando transacción financiera...');

    try {
      // Invocación del servicio profesional de venta
      await inventoryService.sellItem(selectedItem.id, quantity, selectedItem.precio_venta);
      
      toast.success('Venta registrada con éxito', { id: toastId });
      
      // Limpieza y cierre
      setSelectedItem(null);
      setQuantity(1);
      setSearch('');
      if (onSaleComplete) onSaleComplete();
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error en la venta';
      toast.error(message, { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[150] flex items-center justify-center p-4">
      <div className="glass-modal w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">
        {/* CABECERA */}
        <div className="p-6 border-b border-slate-800/50 flex items-center justify-between bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 text-emerald-500 rounded-xl">
              <ShoppingBag size={24} />
            </div>
            <div>
              <h2 className="text-xl font-black text-white uppercase italic tracking-tight">Venta <span className="text-emerald-500">Rápida</span></h2>
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Módulo POS / Salida Directa</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {/* BUSCADOR Y LISTA */}
          <div className="w-full md:w-3/5 p-6 border-r border-slate-800/50 flex flex-col gap-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input 
                type="text" 
                placeholder="Buscar accesorio o repuesto..." 
                className="input-field pl-12 py-4 text-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-10 opacity-50">
                  <Loader2 className="animate-spin text-blue-500 mb-2" size={32} />
                  <p className="text-[10px] font-black uppercase tracking-[0.2em]">Sincronizando...</p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-slate-600">
                  <Package size={32} className="mb-2 opacity-20" />
                  <p className="text-[10px] font-black uppercase tracking-[0.2em]">No hay stock disponible</p>
                </div>
              ) : (
                filteredItems.map(item => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    className={`w-full p-4 rounded-2xl border transition-all text-left flex justify-between items-center group ${
                      selectedItem?.id === item.id 
                        ? 'bg-blue-600 border-blue-400 shadow-lg shadow-blue-600/20' 
                        : 'bg-slate-900/50 border-slate-800 hover:border-slate-700 hover:bg-slate-800/50'
                    }`}
                  >
                    <div>
                      <p className={`font-bold text-sm ${selectedItem?.id === item.id ? 'text-white' : 'text-slate-200'}`}>{item.nombre}</p>
                      <p className={`text-[10px] font-medium ${selectedItem?.id === item.id ? 'text-blue-100' : 'text-slate-500'}`}>{item.modelo_compatible}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-black text-sm ${selectedItem?.id === item.id ? 'text-white' : 'text-emerald-400'}`}>{formatCurrency(item.precio_venta, 'COP')}</p>
                      <p className={`text-[9px] font-bold uppercase ${selectedItem?.id === item.id ? 'text-blue-200' : 'text-slate-600'}`}>Stock: {item.stock_actual}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* PANEL DE PAGO / CONFIRMACIÓN */}
          <div className="w-full md:w-2/5 p-6 bg-slate-950/50 flex flex-col justify-between">
            {selectedItem ? (
              <form onSubmit={handleSale} className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                <div className="space-y-4">
                  <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800">
                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Producto Seleccionado</span>
                    <p className="text-sm font-bold text-white mt-1 leading-tight">{selectedItem.nombre}</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Cantidad</label>
                    <div className="flex items-center gap-4">
                      <button 
                        type="button"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="p-3 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 text-white font-bold"
                      >-</button>
                      <input 
                        type="number" 
                        min="1" 
                        max={selectedItem.stock_actual}
                        value={quantity}
                        onChange={(e) => setQuantity(Number(e.target.value))}
                        className="input-field text-center font-black text-lg py-3 flex-1"
                      />
                      <button 
                        type="button"
                        onClick={() => setQuantity(Math.min(selectedItem.stock_actual, quantity + 1))}
                        className="p-3 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 text-white font-bold"
                      >+</button>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-5 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl text-center">
                    <span className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em]">Total a Pagar</span>
                    <p className="text-3xl font-black text-emerald-400 mt-1">{formatCurrency(selectedItem.precio_venta * quantity, 'COP')}</p>
                  </div>

                  <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full btn-primary py-5 bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-3"
                  >
                    {isSubmitting ? (
                      <Loader2 className="animate-spin" size={20} />
                    ) : (
                      <>
                        <ShoppingBag size={20} />
                        <span>Confirmar Venta</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-30">
                <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center">
                  <ShoppingBag size={32} />
                </div>
                <p className="text-[10px] font-black uppercase tracking-widest max-w-[150px]">Selecciona un producto para procesar el pago</p>
              </div>
            )}
            
            <p className="text-[8px] text-slate-600 font-bold uppercase tracking-widest text-center mt-6">
              Sistema de Auditoría SmartFix Pro v4.5
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
