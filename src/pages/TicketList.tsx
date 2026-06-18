import { useCallback, useEffect, useState } from 'react';
import { ticketService } from '../services/ticketService';
import { settingsService } from '../services/settingsService';
import type { Ticket, Settings } from '../types/database';
import { MessageSquare, Printer, ShieldAlert, History } from 'lucide-react';
import { generateTicketPDF } from '../lib/pdfGenerator';
import { decryptData } from '../lib/crypto';
import { toast } from 'sonner';
import { formatCurrency } from '../lib/utils';

/**
 * ESTADOS DE FLUJO DE TRABAJO
 */
const ticketStatuses: Ticket['estado'][] = [
  'Recibido',
  'En Diagnóstico',
  'Esperando Repuesto',
  'Reparado',
  'Entregado'
];

/**
 * CACHE GLOBAL DE SESIÓN (Optimización de Carga)
 * --------------------------------------------
 * Evita peticiones redundantes a la base de datos durante la navegación fluida.
 */
let cachedTickets: Ticket[] | null = null;
let cachedSettings: Settings | null = null;

/**
 * COMPONENTE: Listado de Órdenes (Reparaciones)
 * -------------------------------------------
 * Responsabilidad: Gestión de órdenes con Capa de Integridad Avanzada y Optimización de Carga.
 */
export default function TicketList() {
  const [tickets, setTickets] = useState<Ticket[]>(cachedTickets || []);
  const [settings, setSettings] = useState<Settings | null>(cachedSettings);
  const [loading, setLoading] = useState(!cachedTickets);

  /**
   * ACCIÓN: Sincronización e Integridad (Optimizado v4.2)
   */
  const fetchData = useCallback(async (force = false) => {
    if (!force && cachedTickets && cachedSettings) {
      setLoading(false);
      return;
    }

    try {
      const [ticketsData, settingsData] = await Promise.all([
        ticketService.getTickets(),
        settingsService.getSettings()
      ]);

      // --- FILTRO DE INTEGRIDAD AVANZADO ---
      const cleanTickets: Ticket[] = [];
      const seenIMEIs = new Map<string, number>();

      const sortedTickets = [...ticketsData].sort((a, b) => 
        new Date(b.creado_en || 0).getTime() - new Date(a.creado_en || 0).getTime()
      );

      sortedTickets.forEach((ticket) => {
        const ticketTime = new Date(ticket.creado_en || 0).getTime();
        const businessKey = `${ticket.imei_serial}_${ticket.cliente_nombre}`.toLowerCase();
        const lastSeenTime = seenIMEIs.get(businessKey);
        
        if (lastSeenTime && Math.abs(lastSeenTime - ticketTime) < 120000) return;

        seenIMEIs.set(businessKey, ticketTime);
        cleanTickets.push(ticket);
      });
      
      // Actualizar Cache Global
      cachedTickets = cleanTickets;
      cachedSettings = settingsData;

      setTickets(cleanTickets);
      setSettings(settingsData);
    } catch (error) {
      console.error('CRITICAL: Sync Failure:', error);
      toast.error('Error de sincronización');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => fetchData());
  }, [fetchData]);

  const handleStatusChange = async (id: string, newStatus: Ticket['estado']) => {
    try {
      await ticketService.updateTicketStatus(id, newStatus);
      toast.success(`Estado: ${newStatus}`);
      fetchData(true); // Forzar recarga tras cambio
    } catch {
      toast.error('Fallo en la actualización');
    }
  };

  const handlePrint = async (ticket: Ticket) => {
    if (!settings) {
      toast.error('Falta configuración.');
      return;
    }

    const loadingToast = toast.loading('Procesando PDF...');
    try {
      const decryptedValor = await decryptData(ticket.valor_bloqueo || '');
      generateTicketPDF({ ...ticket, valor_bloqueo: decryptedValor }, settings);
      toast.success('Documento listo', { id: loadingToast });
    } catch {
      toast.error('Error en PDF', { id: loadingToast });
    }
  };

  if (loading && tickets.length === 0) return (
    <div className="flex flex-col items-center justify-center py-40 gap-4">
      <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
      <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">Sincronizando Central...</p>
    </div>
  );

  return (
    <div className="space-y-10 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="h1-enterprise">Sesión de <span className="text-blue-500">Reparaciones</span></h1>
          <p className="text-slate-500 font-medium mt-1 uppercase tracking-widest text-[10px]">Control de activos y trazabilidad operativa v4.2</p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => fetchData(true)}
            className="p-3 bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 hover:text-blue-400 transition-all"
            title="Refrescar Central"
          >
            <History size={18} />
          </button>
          <div className="flex items-center gap-2 px-4 py-2 bg-blue-500/5 border border-blue-500/10 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Integridad Activa</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6 md:gap-8 pb-20">
        {tickets.length === 0 ? (
          <div className="col-span-full py-20 flex flex-col items-center justify-center bg-slate-900/20 rounded-[3rem] border-2 border-dashed border-slate-800">
            <ShieldAlert size={48} className="text-slate-700 mb-4" />
            <p className="text-slate-500 font-black uppercase tracking-widest text-xs">No hay órdenes pendientes en el sistema.</p>
          </div>
        ) : (
          tickets.map((ticket) => (
            <div key={ticket.id} className="group relative bg-slate-900/40 rounded-[2.5rem] border border-slate-800/50 hover:border-blue-500/30 hover:bg-slate-900/60 transition-all duration-500 overflow-hidden flex flex-col justify-between shadow-2xl">
              <div className="p-8 space-y-6">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-blue-500 block tracking-widest uppercase">Orden #{ticket.id.slice(0, 8)}</span>
                    <h4 className="text-xl font-bold text-white tracking-tight">{ticket.marca_modelo}</h4>
                  </div>
                  <div className={`text-[9px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest border ${
                    ticket.estado === 'Entregado' 
                      ? 'bg-slate-800 text-slate-400 border-slate-700' 
                      : 'bg-blue-500/10 text-blue-400 border-blue-500/20 animate-pulse'
                  }`}>
                    {ticket.estado}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-slate-800/30 rounded-2xl border border-slate-800/50 space-y-2">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-black text-slate-500 uppercase tracking-tighter">Cliente</span>
                      <span className="font-bold text-slate-200">{ticket.cliente_nombre}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="font-black text-slate-500 uppercase tracking-tighter">IMEI</span>
                      <span className="font-mono text-blue-400">{ticket.imei_serial}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="font-black text-slate-500 uppercase tracking-tighter">Falla</span>
                      <span className="font-bold text-slate-300 truncate ml-4 text-right">{ticket.falla_reportada}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-blue-500/5 rounded-2xl border border-blue-500/10">
                    <span className="text-[10px] font-black text-slate-400 uppercase">Presupuesto</span>
                    <span className="text-lg font-black text-white">{formatCurrency(ticket.presupuesto, 'COP')}</span>
                  </div>
                </div>
              </div>

              <div className="p-8 pt-0 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Estado de Reparación</label>
                  <select 
                    value={ticket.estado} 
                    onChange={(e) => handleStatusChange(ticket.id, e.target.value as Ticket['estado'])}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl text-[10px] font-black p-3 focus:ring-2 focus:ring-blue-500/40 outline-none transition-all cursor-pointer uppercase tracking-widest"
                  >
                    {ticketStatuses.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-3">
                  <a 
                    href={`https://wa.me/${ticket.cliente_telefono.replace(/\+/g, '')}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-emerald-500/10 text-emerald-400 rounded-xl hover:bg-emerald-500 hover:text-white transition-all text-[9px] font-black uppercase tracking-[0.2em] border border-emerald-500/20"
                  >
                    <MessageSquare size={12} /> WhatsApp
                  </a>
                  <button 
                    onClick={() => handlePrint(ticket)}
                    className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-blue-500/10 text-blue-400 rounded-xl hover:bg-blue-500 hover:text-white transition-all text-[9px] font-black uppercase tracking-[0.2em] border border-blue-500/20"
                  >
                    <Printer size={12} /> PDF
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
