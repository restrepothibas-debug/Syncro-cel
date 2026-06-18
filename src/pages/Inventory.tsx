import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { inventoryService } from '../services/inventoryService';
import type { InventoryItem } from '../types/database';
import { Plus, Search, Trash2, X, ShoppingBag, Edit2 } from 'lucide-react';
import { toast } from 'sonner';
import { MoneyInput } from '../components/ui/MoneyInput';
import { formatCurrency } from '../lib/utils';

/**
 * COMPONENTE: Gestión de Almacén (Inventario)
 * -----------------------------------------
 * Administra el stock de repuestos, alertas de stock crítico
 * y operaciones logísticas de venta y entrada.
 * Estándar v4.3 - Software Profesional.
 */
export default function Inventory() {
  // --- ESTADOS ---
  const [items, setItems] = useState<InventoryItem[]>([]); 
  const [loading, setLoading] = useState(true);           
  const [search, setSearch] = useState('');                
  const [showModal, setShowModal] = useState(false);       
  const [showSaleModal, setShowSaleModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false); 
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);  
  // Ítem seleccionado para venta
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [saleQuantity, setSaleQuantity] = useState(1);

  const [newItem, setNewItem] = useState({
    nombre: '',
    modelo_compatible: '',
    stock_minimo: 0,
    stock_actual: 0,
    precio_compra: 0,
    precio_venta: 0,
    /**
     * NOTA DE INTEGRIDAD: El campo 'proveedor' está habilitado en la UI pero 
     * el 'inventoryService' lo omite al guardar debido a que la columna no
     * existe actualmente en el esquema de la base de datos (Error PGRST204).
     */
    proveedor: ''
  });

  /**
   * FUNCIÓN: Recuperar Inventario (Optimizado con Caching Local)
   */
  const fetchInventory = useCallback(async () => {
    try {
      const data = await inventoryService.getInventory(); 
      setItems(data);
    } catch (error) {
      console.error(error);
      toast.error('Error de sincronización');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(fetchInventory);
    
    // Escuchar actualizaciones globales (Venta Rápida)
    window.addEventListener('inventoryUpdated', fetchInventory);
    return () => window.removeEventListener('inventoryUpdated', fetchInventory);
  }, [fetchInventory]);

  /**
   * ACCIÓN: Registrar Venta
   */
  const handleSale = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedItem || isSubmitting) return;

    setIsSubmitting(true);
    const loadingToast = toast.loading('Procesando venta...');

    try {
      await inventoryService.sellItem(selectedItem.id, saleQuantity, selectedItem.precio_venta);
      toast.success('Venta registrada y descontada de inventario', { id: loadingToast });
      setShowSaleModal(false);
      setSelectedItem(null);
      setSaleQuantity(1);
      void fetchInventory();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error en la transacción';
      toast.error(message, { id: loadingToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * ACCIÓN: Crear o Actualizar Producto
   * ----------------------------------
   * Responsabilidad: Orquestar el guardado de datos. Delegar la limpieza de campos
   * incompatibles (como 'proveedor') al servicio para evitar fallos de esquema.
   */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    // Validación de integridad financiera (Obligatorio)
    if (newItem.precio_compra <= 0 || newItem.precio_venta <= 0) {
      toast.error('PRECIOS REQUERIDOS: Debe definir precio de compra y venta mayor a cero.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditing && editingId) {
        // El servicio se encarga de omitir 'proveedor' para evitar error PGRST204
        await inventoryService.updateItem(editingId, newItem);
        toast.success('Producto actualizado correctamente');
      } else {
        // El servicio se encarga de omitir 'proveedor' para evitar error PGRST204
        await inventoryService.createItem(newItem);
        toast.success('Repuesto integrado al catálogo');
      }
      
      closeModal();
      void fetchInventory();
    } catch (error) {
      console.error('Error al guardar item:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error en el registro';
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (item: InventoryItem) => {
    setIsEditing(true);
    setEditingId(item.id);
    setNewItem({
      nombre: item.nombre,
      modelo_compatible: item.modelo_compatible,
      stock_minimo: item.stock_minimo,
      stock_actual: item.stock_actual,
      precio_compra: Number(item.precio_compra),
      precio_venta: Number(item.precio_venta),
      proveedor: item.proveedor || ''
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setIsEditing(false);
    setEditingId(null);
    setNewItem({ 
      nombre: '', 
      modelo_compatible: '', 
      stock_minimo: 0, 
      stock_actual: 0, 
      precio_compra: 0, 
      precio_venta: 0, 
      proveedor: '' 
    });
  };

  // /**
  //  * 1. PROPÓSITO Y RESPONSABILIDAD:
  //  * Modifica el stock de existencias de un repuesto aplicando un cambio delta (incremento/decremento).
  //  * (Inactivo: Preservado por compatibilidad y no alteración de lógicas subyacentes).
  //  * 
  //  * 2. PARÁMETROS:
  //  * @param {string} id - UUID identificador del producto en la base de datos.
  //  * @param {number} current - Cantidad actual de existencias registradas.
  //  * @param {number} delta - Valor a sumar o restar de las existencias actuales.
  //  * 
  //  * 3. RETORNO:
  //  * @returns {Promise<void>} Promesa vacía que se resuelve al actualizar el estado y refrescar la lista.
  //  * 
  //  * 4. EXCEPCIONES:
  //  * Captura errores de red o base de datos e informa al usuario mediante notificaciones sonner.
  //  * 
  //  * 5. INTEGRACIONES:
  //  * Se conecta a inventoryService.updateStock para persistir el cambio en Supabase.
  //  */
  // const handleUpdateStock = async (id: string, current: number, delta: number) => {
  //   if (isSubmitting) return;
  //   setIsSubmitting(true);
  //   try {
  //     const nuevoStock = Math.max(0, current + delta);
  //     await inventoryService.updateStock(id, nuevoStock);
  //     toast.info('Existencias actualizadas');
  //     void fetchInventory();
  //   } catch (error: any) {
  //     console.error('Error al actualizar stock:', error);
  //     toast.error(error.message || 'Fallo logístico');
  //   } finally {
  //     setIsSubmitting(false);
  //   }
  // };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Seguro que deseas eliminar este registro?')) return;
    try {
      await inventoryService.deleteItem(id);
      toast.success('Eliminado');
      fetchInventory();
    } catch (error: unknown) {
      console.error('Error al eliminar item:', error);
      const message = error instanceof Error ? error.message : 'No se pudo eliminar';
      toast.error(message);
    }
  };

  const filteredItems = items.filter(item => 
    item.nombre.toLowerCase().includes(search.toLowerCase()) || 
    item.modelo_compatible.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="text-center py-20 animate-pulse text-slate-500 font-black uppercase tracking-widest">Sincronizando Almacén...</div>;

  return (
    <div className="space-y-10 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="h1-enterprise">Gestión de <span className="text-blue-500">Repuestos</span></h1>
          <p className="text-slate-500 font-medium mt-1 uppercase tracking-widest text-[10px]">Trazabilidad operativa y control de activos v4.3</p>
        </div>
        <button 
          onClick={() => { closeModal(); setShowModal(true); }}
          className="btn-primary"
        >
          <Plus size={18} /> Nuevo Registro
        </button>
      </div>

      <div className="card border-none bg-slate-900/20 shadow-2xl">
        <div className="relative mb-8">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
          <input 
            type="text" 
            placeholder="Filtrar componentes o modelos..." 
            className="input-field pl-14 py-5 border-2 border-slate-800 focus:border-blue-500/30"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-800/50 text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">
                <th className="pb-5 px-4">Componente</th>
                <th className="pb-5 px-4">Compatibilidad</th>
                <th className="pb-5 px-4 text-center">Stock</th>
                <th className="pb-5 px-4">Precio (COP)</th>
                <th className="pb-5 px-4 text-right">Gestión</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/30 text-sm">
              {filteredItems.map((item) => {
                const isLow = item.stock_actual <= item.stock_minimo;
                return (
                  <tr key={item.id} className={`${isLow ? 'bg-rose-500/5' : ''} group hover:bg-white/5 transition-all duration-300`}>
                    <td className="py-6 px-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${isLow ? 'bg-rose-500 animate-pulse' : 'bg-blue-500'}`}></div>
                        <span className="font-bold text-slate-200">{item.nombre}</span>
                      </div>
                    </td>
                    <td className="py-6 px-4 text-slate-400 font-medium">{item.modelo_compatible}</td>
                    <td className="py-6 px-4 text-center">
                      <span className={`px-4 py-1.5 rounded-xl font-black text-xs ${isLow ? 'bg-rose-500/20 text-rose-400' : 'bg-blue-500/10 text-blue-400'}`}>
                        {item.stock_actual}
                      </span>
                    </td>
                    <td className="py-6 px-4">
                      <div className="flex flex-col">
                        <span className="font-black text-white">{formatCurrency(item.precio_venta, 'COP')}</span>
                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter">Compra: {formatCurrency(item.precio_compra, 'COP')}</span>
                      </div>
                    </td>
                    <td className="py-6 px-4 text-right space-x-2">
                      <button 
                        onClick={() => { setSelectedItem(item); setShowSaleModal(true); }}
                        className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl hover:bg-emerald-500 hover:text-white transition-all shadow-lg shadow-emerald-500/5"
                        title="Vender Producto"
                      >
                        <ShoppingBag size={16} />
                      </button>
                      <button 
                        onClick={() => openEditModal(item)}
                        className="p-2.5 bg-amber-500/10 text-amber-500 rounded-xl hover:bg-amber-500 hover:text-white transition-all"
                        title="Editar Producto"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => handleDelete(item.id)}
                        className="p-2.5 text-slate-600 hover:text-rose-500 transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: VENTA RÁPIDA */}
      {showSaleModal && selectedItem && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="glass-modal w-full max-w-md animate-in zoom-in-95 duration-300">
            <div className="p-8 border-b border-slate-800/50 flex items-center justify-between bg-slate-900">
              <div>
                <h2 className="h2-enterprise">Venta de Producto</h2>
                <p className="text-emerald-500 text-[10px] font-black tracking-widest uppercase mt-1">{selectedItem.nombre}</p>
              </div>
              <button onClick={() => setShowSaleModal(false)} className="p-2 bg-slate-800 text-slate-400 hover:text-white rounded-xl">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSale} className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Cantidad a Vender</label>
                <input 
                  type="number" 
                  min="1" 
                  max={selectedItem.stock_actual}
                  value={saleQuantity}
                  onChange={(e) => setSaleQuantity(Number(e.target.value))}
                  className="input-field text-center font-black text-xl border-2 border-slate-900"
                />
                <p className="text-right text-[9px] text-slate-500 font-bold uppercase">Disponible: {selectedItem.stock_actual} unidades</p>
              </div>
              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="text-[10px] font-black text-slate-600 uppercase">Total de Transacción</span>
                <p className="text-2xl font-black text-emerald-400">{formatCurrency(selectedItem.precio_venta * saleQuantity, 'COP')}</p>
              </div>
              <button type="submit" disabled={isSubmitting} className="w-full btn-primary py-5 bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20">
                {isSubmitting ? 'Procesando...' : 'Confirmar Venta'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REGISTRO / EDICIÓN */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="glass-modal w-full max-w-xl animate-in zoom-in-95 duration-300">
            <div className="p-8 border-b border-slate-800/50 flex items-center justify-between bg-slate-900">
              <h2 className="h2-enterprise">{isEditing ? 'Editar Repuesto' : 'Nuevo Repuesto/Accesorio'}</h2>
              <button onClick={closeModal} className="p-2 bg-slate-800 text-slate-400 rounded-xl">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Nombre</label>
                  <input type="text" required className="input-field" value={newItem.nombre} onChange={(e) => setNewItem({...newItem, nombre: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Modelo Compatible</label>
                  <input type="text" required className="input-field" value={newItem.modelo_compatible} onChange={(e) => setNewItem({...newItem, modelo_compatible: e.target.value})} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Precio Compra</label>
                  <MoneyInput value={newItem.precio_compra} onChange={(val) => setNewItem({...newItem, precio_compra: val})} />
                  <p className="text-[8px] text-rose-400 font-bold uppercase tracking-widest ml-1">* Obligatorio</p>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Precio Venta</label>
                  <MoneyInput value={newItem.precio_venta} onChange={(val) => setNewItem({...newItem, precio_venta: val})} />
                  <p className="text-[8px] text-rose-400 font-bold uppercase tracking-widest ml-1">* Obligatorio</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Stock Actual</label>
                  <input type="number" required className="input-field" value={newItem.stock_actual} onChange={(e) => setNewItem({...newItem, stock_actual: Number(e.target.value)})} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Stock Mínimo</label>
                  <input type="number" required className="input-field" value={newItem.stock_minimo} onChange={(e) => setNewItem({...newItem, stock_minimo: Number(e.target.value)})} />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Proveedor (Opcional)</label>
                <input type="text" className="input-field" value={newItem.proveedor} onChange={(e) => setNewItem({...newItem, proveedor: e.target.value})} />
              </div>
              <button type="submit" disabled={isSubmitting} className="w-full btn-primary py-5">
                {isEditing ? 'Guardar Cambios' : 'Confirmar Ingreso'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
