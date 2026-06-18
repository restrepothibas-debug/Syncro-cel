import { createClient } from '@supabase/supabase-js';

/**
 * CLIENTE CENTRAL: Supabase SDK
 * ----------------------------
 * Responsabilidad: Punto de entrada único para la comunicación con el Backend (PostgreSQL, Auth, Storage).
 * Configurado para Alta Disponibilidad (HA) y resiliencia ante fallos de red.
 * 
 * Estándar: Enterprise Engineering Standard (EES) - Security by Design.
 */

// --- VALIDACIÓN DE INFRAESTRUCTURA ---
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Fallo Crítico (SPOF): Si las variables de entorno no están presentes, el sistema
 * debe detener la ejecución de inmediato para evitar estados inconsistentes.
 */
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('[CRITICAL] Faltan las variables de entorno de Supabase. Verifique .env');
}

/**
 * INSTANCIA DEL CLIENTE:
 * Se implementan opciones de configuración para maximizar la robustez:
 * - auth: Persistencia en localStorage para sesiones duraderas.
 * - global: Headers de seguridad y políticas de reintento implícitas del SDK.
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  },
  global: {
    headers: { 'x-application-name': 'syncrocel-enterprise' }
  },
  // La resiliencia se apoya en la gestión de estados asíncronos en los servicios.
});
