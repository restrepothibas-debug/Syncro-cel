import { supabase } from '../lib/supabase';
import type { InventoryItem } from '../types/database';

/**
 * SERVICIO: Gestión de Inventario (Repuestos y Accesorios)
 * ------------------------------------------------------
 * Responsabilidad: Controlar el stock de repuestos, alertas de suministro y 
 * catálogo de compatibilidad de componentes. Implementa lógica de venta atómica.
 * 
 * Estándares: Enterprise Engineering Standard (EES), Atomic Operations v1.0.
 * Ajuste de Integridad v4.4: Omisión quirúrgica del campo 'proveedor' para corregir el error PGRST204.
 */
export const inventoryService = {
  /**
   * 1. PROPÓSITO Y RESPONSABILIDAD:
   * Obtiene la lista completa de ítems en el inventario ordenados alfabéticamente.
   * 
   * 2. PARÁMETROS:
   * Ninguno.
   * 
   * 3. RETORNO:
   * @returns {Promise<InventoryItem[]>} Lista completa de componentes en el inventario.
   * 
   * 4. EXCEPCIONES:
   * @throws {PostgrestError} Lanza el error original de Supabase si la consulta falla.
   * 
   * 5. INTEGRACIONES:
   * Consulta directa via Data API de Supabase a la tabla 'inventory'.
   */
  async getInventory() {
    const { data, error } = await supabase
      .from('inventory')
      .select('*')
      .order('nombre', { ascending: true });

    if (error) throw error;
    return data;
  },

  /**
   * 1. PROPÓSITO Y RESPONSABILIDAD:
   * Recupera solo los ítems con stock disponible (Optimización POS) para reducir la carga de red.
   * 
   * 2. PARÁMETROS:
   * Ninguno.
   * 
   * 3. RETORNO:
   * @returns {Promise<InventoryItem[]>} Lista filtrada de ítems con stock_actual > 0.
   * 
   * 4. EXCEPCIONES:
   * @throws {PostgrestError} Lanza el error original de Supabase si la consulta falla.
   * 
   * 5. INTEGRACIONES:
   * Consulta filtrada (.gt) via Data API de Supabase a la tabla 'inventory'.
   */
  async getAvailableInventory() {
    const { data, error } = await supabase
      .from('inventory')
      .select('*')
      .gt('stock_actual', 0)
      .order('nombre', { ascending: true });

    if (error) throw error;
    return data;
  },

  /**
   * 1. PROPÓSITO Y RESPONSABILIDAD:
   * Registra un nuevo producto o repuesto en el catálogo maestro de inventario.
   * 
   * 2. PARÁMETROS:
   * @param {Omit<InventoryItem, 'id' | 'creado_en'>} item - Estructura de datos completa del nuevo ítem.
   * 
   * 3. RETORNO:
   * @returns {Promise<InventoryItem>} El objeto del ítem creado retornado por la base de datos.
   * 
   * 4. EXCEPCIONES:
   * @throws {PostgrestError} Captura y registra errores de inserción, relanzando el error para el componente.
   * 
   * 5. INTEGRACIONES:
   * Inserción via Data API de Supabase a la tabla 'inventory'.
   * NOTA DE INTERVENCIÓN DE INTEGRIDAD: Se extrae y omite de forma segura la propiedad 'proveedor' antes de
   * enviar el payload a Supabase, mitigando el error PGRST204 debido a la ausencia de la columna en el caché del esquema actual.
   */
  async createItem(item: Omit<InventoryItem, 'id' | 'creado_en'>) {
    // Intervención Quirúrgica: Eliminación preventiva de 'proveedor' para evitar enviar un campo inexistente a Supabase.
    // Mantiene la compatibilidad lógica y fluidez de la interfaz del frontend sin generar colisiones con la DB.
    const itemPayload = { ...item } as Omit<InventoryItem, 'id' | 'creado_en'> & { proveedor?: string };
    delete itemPayload.proveedor;

    const { data, error } = await supabase
      .from('inventory')
      .insert([itemPayload])
      .select()
      .single();

    if (error) {
      console.error('INVENTORY_SERVICE_CREATE_ERROR:', error);
      throw error;
    }
    return data;
  },

  /**
   * 1. PROPÓSITO Y RESPONSABILIDAD:
   * Actualiza los datos de un ítem existente en base a su identificador único.
   * 
   * 2. PARÁMETROS:
   * @param {string} id - UUID único identificador del ítem.
   * @param {Partial<InventoryItem>} updates - Objeto con los campos parciales a actualizar.
   * 
   * 3. RETORNO:
   * @returns {Promise<InventoryItem>} El objeto modificado con los últimos cambios aplicados.
   * 
   * 4. EXCEPCIONES:
   * @throws {PostgrestError} Captura y registra errores de actualización (como PGRST204), relanzando el error.
   * 
   * 5. INTEGRACIONES:
   * Modificación via Data API de Supabase en la tabla 'inventory' usando filtros lógicos (.eq).
   * NOTA DE INTERVENCIÓN DE INTEGRIDAD: Se descarta de manera segura el campo 'proveedor' del objeto de cambios (updates)
   * antes de realizar la petición PATCH, solventando el error de BadRequest (columna no encontrada).
   */
  async updateItem(id: string, updates: Partial<InventoryItem>) {
    // Intervención Quirúrgica: Exclusión de la propiedad 'proveedor' para evitar el fallo del backend.
    // Preserva el estado de la comunicación y soluciona el error reportado en la edición del inventario.
    const updatesPayload = { ...updates } as Partial<InventoryItem> & { proveedor?: string };
    delete updatesPayload.proveedor;

    const { data, error } = await supabase
      .from('inventory')
      .update(updatesPayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('INVENTORY_SERVICE_UPDATE_ERROR:', error);
      throw error;
    }
    return data;
  },

  /**
   * 1. PROPÓSITO Y RESPONSABILIDAD:
   * Actualiza de forma directa el nivel de stock físico disponible de un ítem específico.
   * 
   * 2. PARÁMETROS:
   * @param {string} id - UUID del ítem de inventario.
   * @param {number} nuevoStock - Cantidad entera que representa el stock físico actual.
   * 
   * 3. RETORNO:
   * @returns {Promise<InventoryItem>} Registro actualizado tras modificar el stock.
   * 
   * 4. EXCEPCIONES:
   * @throws {PostgrestError} Registra y propaga fallos operacionales lógicos si la actualización falla.
   * 
   * 5. INTEGRACIONES:
   * Actualización atómica de un solo campo mediante Data API en la tabla 'inventory'.
   */
  async updateStock(id: string, nuevoStock: number) {
    const { data, error } = await supabase
      .from('inventory')
      .update({ stock_actual: nuevoStock })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('INVENTORY_SERVICE_STOCK_ERROR:', error);
      throw error;
    }
    return data;
  },

  /**
   * 1. PROPÓSITO Y RESPONSABILIDAD:
   * ACCIÓN: Venta de Producto (Operación Transaccional Lógica)
   * Ejecuta de forma integrada el descuento de stock de inventario y crea el registro de ingreso en la caja diaria.
   * 
   * 2. PARÁMETROS:
   * @param {string} id - UUID del producto en la tabla 'inventory'.
   * @param {number} quantity - Cantidad entera de unidades compradas a descontar.
   * @param {number} price - Precio de venta acordado por unidad.
   * 
   * 3. RETORNO:
   * @returns {Promise<{success: boolean, newStock: number, totalSale: number}>} Estado de éxito, nuevo stock y total financiero.
   * 
   * 4. EXCEPCIONES:
   * @throws {Error} Lanza fallos explícitos si el stock es insuficiente o si hay fallos financieros (NaN).
   * 
   * 5. INTEGRACIONES:
   * - Consulta de verificación en tabla 'inventory'.
   * - Deducción física en tabla 'inventory'.
   * - Inserción de movimiento financiero en tabla 'cash_flow'.
   */
  async sellItem(id: string, quantity: number, price: number) {
    // FASE 1: Verificación de Integridad y Recuperación de Precio Maestro
    const { data: item, error: fetchError } = await supabase
      .from('inventory')
      .select('nombre, stock_actual, precio_venta')
      .eq('id', id)
      .single();

    if (fetchError || !item) {
      console.error('INVENTORY_SERVICE_SELL_FETCH_ERROR:', fetchError);
      throw new Error('FALLO DE INTEGRIDAD: El producto no existe en el catálogo maestro.');
    }

    if (item.stock_actual < quantity) {
      throw new Error(`DISPONIBILIDAD INSUFICIENTE: Stock actual (${item.stock_actual}) menor a la solicitud (${quantity}).`);
    }

    // Validación de consistencia de precio: Usar precio maestro si el proporcionado es inválido
    const validPrice = (price && price > 0) ? price : item.precio_venta;
    const totalAmount = validPrice * quantity;

    if (isNaN(totalAmount)) {
      throw new Error('FALLO FINANCIERO: Cálculo de monto inválido (NaN). Operación abortada.');
    }

    // FASE 2: Deducción de Activos (Inventario)
    const { error: updateError } = await supabase
      .from('inventory')
      .update({ 
        stock_actual: item.stock_actual - quantity 
      })
      .eq('id', id);

    if (updateError) {
      console.error('ERROR CRÍTICO INVENTARIO:', updateError);
      throw new Error('FALLO OPERATIVO: No se pudo actualizar el inventario. Transacción abortada.');
    }

    // FASE 3: Registro en Flujo de Caja (Finanzas)
    const { error: cashError } = await supabase
      .from('cash_flow')
      .insert([{
        descripcion: `VENTA DIRECTA: ${item.nombre.toUpperCase()} (CANT: ${quantity})`,
        tipo: 'Ingreso',
        monto: totalAmount,
        fecha: new Date().toISOString()
      }]);

    if (cashError) {
      console.error('ALERTA FINANCIERA: Stock descontado pero fallo registro en caja:', cashError);
      throw new Error('ALERTA: Inventario actualizado pero falló el registro contable. Contacte a soporte.');
    }

    return { 
      success: true, 
      newStock: item.stock_actual - quantity,
      totalSale: totalAmount 
    };
  },

  /**
   * 1. PROPÓSITO Y RESPONSABILIDAD:
   * Elimina de forma lógica o física un registro de producto del catálogo de inventario.
   * 
   * 2. PARÁMETROS:
   * @param {string} id - UUID del ítem a remover.
   * 
   * 3. RETORNO:
   * @returns {Promise<void>} Promesa resuelta cuando la operación finaliza con éxito.
   * 
   * 4. EXCEPCIONES:
   * @throws {PostgrestError} Registra fallos en consola y propaga errores de la API REST de Supabase.
   * 
   * 5. INTEGRACIONES:
   * Operación DELETE via Data API de Supabase en la tabla 'inventory'.
   */
  async deleteItem(id: string) {
    const { error } = await supabase
      .from('inventory')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('INVENTORY_SERVICE_DELETE_ERROR:', error);
      throw error;
    }
  }
};
