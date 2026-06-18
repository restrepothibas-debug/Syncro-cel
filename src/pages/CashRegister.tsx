import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { cashFlowService } from '../services/cashFlowService';
import type { CashFlow } from '../types/database';
import { Plus, TrendingUp, TrendingDown, Scale, History, X } from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency } from '../lib/utils';
import { MoneyInput } from '../components/ui/MoneyInput';

type MovementDraft = Omit<CashFlow, 'id' | 'fecha'>;

/**
 * COMPONENTE: Caja Diaria y Flujo Financiero
 * -----------------------------------------
 * Gestiona el registro de ingresos y egresos, calcula el balance operativo
 * y proporciona un historial detallado de transacciones.
 * Estilo: Enterprise Ledger Design.
 * Estándar v1.0 - Software Profesional.
 */
export default function CashRegister() {
  // --- ESTADOS ---
  const [movements, setMovements] = useState<CashFlow[]>([]); // Historial de movimientos
  const [loading, setLoading] = useState(true);              // Estado de carga inicial
  const [isSubmitting, setIsSubmitting] = useState(false);    // Bloqueo de concurrencia
  const [showModal, setShowModal] = useState(false);          // Control del formulario

  // Resumen financiero calculado
  const [summary, setSummary] = useState({
    ingresos: 0,
    egresos: 0,
    balance: 0
  });

  // Borrador de nueva transacción
  const [newMovement, setNewMovement] = useState<MovementDraft>({
    descripcion: '',
    tipo: 'Ingreso',
    monto: 0
  });

  /**
   * FUNCIÓN: Recuperar Datos Financieros
   * Obtiene los movimientos y calcula el balance neto de la sesión.
   */
  const fetchData = useCallback(async () => {
    try {
      const data = await cashFlowService.getMovements();
      setMovements(data);
      
      const ingresos = data.filter(m => m.tipo === 'Ingreso').reduce((acc, curr) => acc + Number(curr.monto), 0);
      const egresos = data.filter(m => m.tipo === 'Egreso').reduce((acc, curr) => acc + Number(curr.monto), 0);
      
      setSummary({
        ingresos,
        egresos,
        balance: ingresos - egresos
      });
    } catch (error) {
      console.error(error);
      toast.error('Error al sincronizar el libro contable');
    } finally {
      setLoading(false);
    }
  }, []);

  // Sincronización inicial y escucha de eventos globales
  useEffect(() => {
    void Promise.resolve().then(fetchData);

    // Escuchar actualizaciones globales (Venta Rápida)
    window.addEventListener('inventoryUpdated', fetchData);
    return () => window.removeEventListener('inventoryUpdated', fetchData);
  }, [fetchData]);

  /**
   * ACCIÓN: Registrar Movimiento
   */
  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      await cashFlowService.createMovement(newMovement);
      setShowModal(false);
      setNewMovement({ descripcion: '', tipo: 'Ingreso', monto: 0 });
      toast.success('Transacción sincronizada con éxito');
      void fetchData();
    } catch {
      toast.error('Fallo en el registro financiero');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div className="text-center py-20 animate-pulse text-slate-500 font-black uppercase tracking-widest">Sincronizando Finanzas...</div>;

  return (
    <div className="space-y-10 animate-fade-in">
      {/* HEADER FINANCIERO */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="h1-enterprise">Flujo de <span className="text-blue-500">Caja</span></h1>
          <p className="text-slate-500 font-medium mt-1 uppercase tracking-widest text-[10px]">Monitoreo de activos y balances en tiempo real</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="btn-primary"
        >
          <Plus size={18} /> Registrar Movimiento
        </button>
      </div>

      {/* TARJETAS DE BALANCE */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          { label: 'Ingresos Totales', value: summary.ingresos, icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/5', border: 'border-emerald-500/20' },
          { label: 'Egresos Totales', value: summary.egresos, icon: TrendingDown, color: 'text-rose-400', bg: 'bg-rose-500/5', border: 'border-rose-500/20' },
          { label: 'Balance Operativo', value: summary.balance, icon: Scale, color: 'text-blue-400', bg: 'bg-blue-500/5', border: 'border-blue-500/20' },
        ].map((item) => (
          <div key={item.label} className={`card ${item.bg} ${item.border} flex items-center justify-between group hover:scale-[1.02] shadow-2xl transition-all`}>
            <div className="space-y-2">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{item.label}</span>
              <p className={`text-3xl font-black ${item.color}`}>{formatCurrency(item.value, '$')}</p>
            </div>
            <div className={`w-14 h-14 rounded-2xl bg-slate-900 flex items-center justify-center ${item.color} shadow-2xl group-hover:rotate-6 transition-all`}>
              <item.icon size={24} />
            </div>
          </div>
        ))}
      </div>

      {/* LEDGER / HISTORIAL */}
      <div className="card border-none bg-slate-900/20">
        <div className="flex items-center gap-3 mb-8 text-white">
          <History size={24} className="text-blue-500" />
          <h2 className="h2-enterprise">Ledger de Actividad</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-800/50 text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">
                <th className="pb-5 px-4">Marca de Tiempo</th>
                <th className="pb-5 px-4">Concepto / Descripción</th>
                <th className="pb-5 px-4">Clasificación</th>
                <th className="pb-5 px-4 text-right">Monto Transado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/30 text-sm">
              {movements.map((mov) => (
                <tr key={mov.id} className="group hover:bg-white/5 transition-all duration-300">
                  <td className="py-6 px-4 text-slate-500 font-mono text-xs">
                    {new Date(mov.fecha!).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}
                  </td>
                  <td className="py-6 px-4 font-bold text-slate-200">{mov.descripcion}</td>
                  <td className="py-6 px-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                      mov.tipo === 'Ingreso' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                    }`}>
                      {mov.tipo}
                    </span>
                  </td>
                  <td className={`py-6 px-4 text-right font-black text-lg ${
                    mov.tipo === 'Ingreso' ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {mov.tipo === 'Ingreso' ? '+' : '-'}{formatCurrency(mov.monto, '$')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DE REGISTRO */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="glass-modal w-full max-w-md animate-in zoom-in-95 duration-300">
            <div className="p-8 border-b border-slate-800/50 flex items-center justify-between bg-slate-900">
              <h2 className="h2-enterprise">Registrar Transacción</h2>
              <button onClick={() => setShowModal(false)} className="p-2 bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-all">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-8 space-y-6 bg-slate-950">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Descripción del Movimiento</label>
                <input 
                  type="text" 
                  required 
                  className="input-field border-2 border-slate-900 focus:border-blue-500/30" 
                  placeholder="Ej. Servicio Técnico - iPhone"
                  value={newMovement.descripcion}
                  onChange={(e) => setNewMovement({...newMovement, descripcion: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Tipo</label>
                  <select 
                    className="input-field cursor-pointer border-2 border-slate-900 focus:border-blue-500/30"
                    value={newMovement.tipo}
                    onChange={(e) => setNewMovement({...newMovement, tipo: e.target.value as CashFlow['tipo']})}
                  >
                    <option value="Ingreso">📈 Ingreso</option>
                    <option value="Egreso">📉 Egreso</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Monto</label>
                  <MoneyInput 
                    value={newMovement.monto} 
                    onChange={(val) => setNewMovement({...newMovement, monto: val})} 
                    className="border-2 border-slate-900 focus:border-blue-500/30 text-blue-400" 
                  />
                </div>
              </div>
              <div className="pt-4">
                <button type="submit" disabled={isSubmitting} className="w-full btn-primary py-5">
                  {isSubmitting ? 'Procesando...' : 'Confirmar Registro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
