import { supabase } from '../lib/supabase';
import type { CashFlow } from '../types/database';

/**
 * SERVICIO: Gestión de Flujo de Caja (Finanzas)
 * -------------------------------------------
 * Responsabilidad: Registrar y auditar todos los movimientos financieros del taller.
 * Gestiona ingresos (pagos de tickets, ventas) y egresos (compra de repuestos, gastos).
 * 
 * Estándar: Enterprise Engineering Standard (EES).
 */
export const cashFlowService = {
  /**
   * Obtiene el historial cronológico de movimientos de caja.
   * 
   * @async
   * @function getMovements
   * @returns {Promise<CashFlow[]>} Lista de movimientos ordenados por fecha descendente.
   * @throws {Error} Error al consultar el libro mayor de caja.
   * @integration Contrato: SELECT * FROM cash_flow ORDER BY fecha DESC
   */
  async getMovements() {
    const { data, error } = await supabase
      .from('cash_flow')
      .select('*')
      .order('fecha', { ascending: false });

    if (error) throw error;
    return data;
  },

  /**
   * Registra un nuevo movimiento financiero (Ingreso o Egreso).
   * 
   * @async
   * @function createMovement
   * @param {Omit<CashFlow, 'id' | 'fecha'>} movement - Datos del movimiento (sin ID ni fecha autogenerada).
   * @returns {Promise<CashFlow>} Movimiento registrado.
   * @throws {Error} Errores de integridad financiera o comunicación.
   */
  async createMovement(movement: Omit<CashFlow, 'id' | 'fecha'>) {
    const { data, error } = await supabase
      .from('cash_flow')
      .insert([movement])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Calcula el balance consolidado del taller.
   * Sumariza ingresos y egresos totales para determinar la liquidez actual.
   * 
   * @async
   * @function getSummary
   * @returns {Promise<{ ingresos: number, egresos: number, balance: number }>} Resumen financiero detallado.
   * @throws {Error} Si falla el cálculo de agregados.
   * @logic Utiliza reduce() para procesamiento en cliente, permitiendo auditoría de tipos precisa.
   */
  async getSummary() {
    const { data, error } = await supabase
      .from('cash_flow')
      .select('tipo, monto');

    if (error) throw error;

    const summary = (data || []).reduce(
      (acc, mov) => {
        if (mov.tipo === 'Ingreso') acc.ingresos += Number(mov.monto);
        else acc.egresos += Number(mov.monto);
        return acc;
      },
      { ingresos: 0, egresos: 0 }
    );

    return {
      ...summary,
      balance: summary.ingresos - summary.egresos
    };
  },

  /**
   * Obtiene la serie de tiempo de ingresos diarios para los últimos 7 días.
   * Utilizada para alimentar visualizaciones de tendencias en el Dashboard.
   * 
   * @async
   * @function getDailyRevenue
   * @returns {Promise<Array<{ date: string, income: number }>>} Array de objetos con fecha y total diario.
   * @logic 
   * 1. Calcula la ventana de tiempo (7 días).
   * 2. Filtra ingresos en la ventana.
   * 3. Agrupa y suma por fecha calendario.
   */
  async getDailyRevenue() {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const { data, error } = await supabase
      .from('cash_flow')
      .select('fecha, monto')
      .eq('tipo', 'Ingreso')
      .gte('fecha', sevenDaysAgo.toISOString())
      .order('fecha', { ascending: true });

    if (error) throw error;

    const dailyData: Record<string, number> = {};
    
    // Inicializar los últimos 7 días con 0 para evitar huecos en la gráfica
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
      dailyData[dateStr] = 0;
    }

    (data || []).forEach(mov => {
      const dateStr = new Date(mov.fecha).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
      if (dailyData[dateStr] !== undefined) {
        dailyData[dateStr] += Number(mov.monto);
      }
    });

    return Object.entries(dailyData)
      .map(([date, income]) => ({ date, income }))
      .reverse(); // Ordenar cronológicamente
  }
};
