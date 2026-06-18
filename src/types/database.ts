/**
 * CONTRATOS DE BASE DE DATOS (TypeScript Types)
 * -------------------------------------------
 * Este archivo define la estructura de datos que espeja exactamente el esquema de Supabase.
 * Cada interfaz actúa como un contrato de integridad para las operaciones CRUD.
 * 
 * Estándar: Enterprise Engineering Standard (EES).
 */

/**
 * Roles permitidos en el sistema.
 * 'admin': Acceso total a finanzas y configuración.
 * 'tecnico': Acceso a gestión de tickets e inventario.
 */
export type UserRole = 'admin' | 'tecnico';

/**
 * Perfil extendido del usuario (Tabla: profiles).
 */
export interface Profile {
  id: string;        // UUID vinculado a auth.users.id
  nombre: string;    // Nombre completo del operador
  rol: UserRole;     // Nivel de acceso
  creado_en?: string;
}

/**
 * Ítem de catálogo de repuestos (Tabla: inventory).
 */
export interface InventoryItem {
  id: string;
  nombre: string;             // Ej: "Pantalla iPhone 11"
  modelo_compatible: string;  // Lista de modelos compatibles
  stock_minimo: number;       // Umbral para alertas de stock
  stock_actual: number;       // Existencia física
  precio_compra: number;      // Costo de adquisición
  precio_venta: number;       // Precio al público
  proveedor?: string;
  creado_en?: string;
}

/**
 * Orden de Trabajo / Ticket (Tabla: tickets).
 * Centraliza la información técnica y comercial de una reparación.
 */
export interface Ticket {
  id: string;
  cliente_nombre: string;
  cliente_telefono: string;
  tipo_dispositivo: string;   // Ej: Smartphone, Tablet
  marca_modelo: string;
  imei_serial: string;        // Identificador único del hardware
  color_detalles: string;     // Estado estético inicial
  falla_reportada: string;    // Descripción del cliente
  presupuesto: number;        // Costo total pactado
  abono: number;              // Pago parcial inicial
  /** Estados del workflow */
  estado: 'Recibido' | 'En Diagnóstico' | 'Esperando Repuesto' | 'Reparado' | 'Entregado';
  tecnico_id: string;         // UUID del técnico asignado
  tipo_bloqueo: string;       // Patrón, PIN, Ninguno
  valor_bloqueo: string;      // El patrón/PIN literal (si aplica)
  checklist: Record<string, string>; // Estado de botones, cámaras, etc.
  firma_url: string;          // Enlace al bucket de firmas en Supabase Storage
  creado_en?: string;
}

/**
 * Movimiento Financiero (Tabla: cash_flow).
 */
export interface CashFlow {
  id: string;
  descripcion: string;        // Motivo del movimiento
  tipo: 'Ingreso' | 'Egreso';
  monto: number;
  ticket_id?: string;         // Relación opcional con una orden
  fecha?: string;
}

/**
 * Configuración Global del Taller (Tabla: settings).
 * Contiene los datos que se imprimen en los PDFs y tickets.
 */
export interface Settings {
  id: string;
  nombre_taller: string;
  identificador_fiscal: string; // NIT/RUT/RUC
  telefono_soporte: string;
  direccion: string;
  moneda: string;              // Símbolo monetario ($, €, etc)
  logo_url: string;
  slogan: string;
  terminos_garantia: string;   // Texto legal para el PDF
  terminos_abandono: string;   // Cláusula de retiro de equipos
}
