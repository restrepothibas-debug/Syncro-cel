import { supabase } from '../lib/supabase';
import type { Ticket } from '../types/database';

/**
 * SERVICIO: Gestión de Tickets (Órdenes de Trabajo)
 * -----------------------------------------------
 * Responsabilidad: Centralizar todas las interacciones con la tabla 'tickets' en Supabase.
 * Este servicio gestiona el ciclo de vida completo de una orden de reparación, desde su
 * recepción hasta su entrega, incluyendo la generación de métricas operativas.
 * 
 * Estándar: Enterprise Engineering Standard (EES).
 */
export const ticketService = {
  /**
   * Recupera la lista completa de tickets registrados en el sistema.
   * 
   * @async
   * @function getTickets
   * @returns {Promise<Array<Ticket & { profiles: { nombre: string } }>>} Lista de tickets con el nombre del técnico asociado.
   * @throws {Error} Error de red o fallo en la consulta de Supabase.
   * @integration Contrato: SELECT * FROM tickets JOIN profiles ON tickets.tecnico_id = profiles.id
   */
  async getTickets() {
    const { data, error } = await supabase
      .from('tickets')
      .select('*, profiles(nombre)')
      .order('creado_en', { ascending: false });

    if (error) throw error;
    return data;
  },

  /**
   * Registra una nueva orden de servicio en la base de datos.
   * 
   * @async
   * @function createTicket
   * @param {Omit<Ticket, 'id' | 'creado_en'>} ticket - Objeto con los datos del ticket (excluyendo campos autogenerados).
   * @returns {Promise<Ticket>} El objeto ticket creado con su ID asignado.
   * @throws {Error} Si los datos no cumplen con las restricciones de integridad (ej. IMEI faltante).
   * @integration Contrato: INSERT INTO tickets VALUES (...) RETURNING *
   */
  async createTicket(ticket: Omit<Ticket, 'id' | 'creado_en'>) {
    const { data, error } = await supabase
      .from('tickets')
      .insert([ticket])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Actualiza exclusivamente el estado de una orden (Workflow de reparación).
   * 
   * @async
   * @function updateTicketStatus
   * @param {string} id - Identificador UUID único del ticket.
   * @param {Ticket['estado']} estado - Nuevo estado ('Recibido', 'En Diagnóstico', etc.).
   * @returns {Promise<Ticket>} El ticket actualizado.
   * @throws {Error} Si el ID no existe o falla la comunicación.
   * @integration Contrato: UPDATE tickets SET estado = ? WHERE id = ?
   */
  async updateTicketStatus(id: string, estado: Ticket['estado']) {
    const { data, error } = await supabase
      .from('tickets')
      .update({ estado })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Realiza una actualización parcial de cualquier atributo del ticket.
   * 
   * @async
   * @function updateTicket
   * @param {string} id - UUID del ticket.
   * @param {Partial<Ticket>} updates - Objeto con los campos a modificar.
   * @returns {Promise<Ticket>} El ticket con los cambios aplicados.
   * @throws {Error} Errores de validación de esquema.
   */
  async updateTicket(id: string, updates: Partial<Ticket>) {
    const { data, error } = await supabase
      .from('tickets')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Calcula indicadores clave de rendimiento (KPIs) para el Dashboard.
   * Realiza un conteo lógico sobre el estado de las reparaciones y saldos monetarios.
   * 
   * @async
   * @function getMetrics
   * @returns {Promise<{ activeRepairs: number, readyRepairs: number, totalTickets: number }>}
   *          Métricas de reparaciones activas, listas para entrega y volumen total.
   * @throws {Error} Si falla la lectura masiva de tickets.
   * @logic Filtra en memoria los resultados para mayor flexibilidad en los criterios de estado.
   */
  async getMetrics() {
    const { data: tickets, error } = await supabase
      .from('tickets')
      .select('estado, presupuesto, abono');

    if (error) throw error;

    // Lógica de filtrado: Se consideran activas todas las que no han sido entregadas.
    const activeRepairs = (tickets || []).filter(t => t.estado !== 'Entregado').length;
    const readyRepairs = (tickets || []).filter(t => t.estado === 'Reparado').length;
    
    return {
      activeRepairs,
      readyRepairs,
      totalTickets: (tickets || []).length
    };
    },

    /**
    * Obtiene el desglose cuantitativo de órdenes por estado.
    * Proporciona la base de datos para gráficas de distribución operativa.
    * 
    * @async
    * @function getStatusDistribution
    * @returns {Promise<Array<{ name: string, value: number, color: string }>>} Datos formateados para Recharts.
    */
    async getStatusDistribution() {
    const { data, error } = await supabase
      .from('tickets')
      .select('estado');

    if (error) throw error;

    const colors: Record<string, string> = {
      'Recibido': '#6366f1',           // Indigo
      'En Diagnóstico': '#f59e0b',     // Amber
      'Esperando Repuesto': '#ec4899', // Pink
      'Reparado': '#10b981',           // Emerald
      'Entregado': '#64748b'           // Slate
    };

    const stats: Record<string, number> = {
      'Recibido': 0,
      'En Diagnóstico': 0,
      'Esperando Repuesto': 0,
      'Reparado': 0,
      'Entregado': 0
    };

    (data || []).forEach(t => {
      if (stats[t.estado] !== undefined) stats[t.estado]++;
    });

    return Object.entries(stats).map(([name, value]) => ({
      name,
      value,
      color: colors[name] || '#3b82f6'
    }));
    },

    /**
    * Recupera las órdenes finalizadas que están pendientes de ser retiradas por el cliente.
    ...
   * @async
   * @function getUpcomingDeliveries
   * @returns {Promise<Ticket[]>} Lista de los últimos 5 tickets en estado 'Reparado'.
   * @throws {Error} Error de conexión.
   */
  async getUpcomingDeliveries() {
    const { data, error } = await supabase
      .from('tickets')
      .select('*')
      .eq('estado', 'Reparado')
      .order('creado_en', { ascending: false })
      .limit(5);

    if (error) throw error;
    return data;
  }
};
