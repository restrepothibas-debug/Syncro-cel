import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types/database';
import type { User } from '@supabase/supabase-js';

/**
 * HOOK: useAuth (Gestión de Identidad y Sesión)
 * -------------------------------------------
 * Responsabilidad: Proporcionar un estado reactivo global sobre el usuario autenticado
 * y su perfil extendido (roles, permisos). Centraliza la escucha de eventos de Supabase Auth.
 * 
 * Estándar: Enterprise Engineering Standard (EES).
 * 
 * @returns {Object} 
 *  - user: Datos de la sesión de Supabase (email, id, metadatos).
 *  - profile: Perfil de la base de datos (nombre, rol).
 *  - loading: Flag de sincronización inicial.
 */
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  /**
   * Sincroniza los datos extendidos del usuario desde la tabla 'profiles'.
   * 
   * @async
   * @function fetchProfile
   * @param {string} userId - UUID del usuario autenticado.
   * @returns {Promise<void>} Actualiza el estado local 'profile'.
   * @throws {Error} Si el perfil no existe o hay restricción de RLS.
   */
  const fetchProfile = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
      // En caso de error, el perfil queda nulo para forzar re-autenticación o avisar al sistema.
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Ciclo de Vida: Inicialización y Suscripción.
   * 1. Recupera la sesión persistente (cookies/localstorage).
   * 2. Suscribe al canal de eventos (SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED).
   */
  useEffect(() => {
    // Fase 1: Obtener sesión actual de forma asíncrona
    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      
      if (currentUser) {
        fetchProfile(currentUser.id);
      } else {
        setLoading(false);
      }
    });

    // Fase 2: Escuchar cambios en la autenticación en tiempo real
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      
      if (currentUser) {
        fetchProfile(currentUser.id);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    // Limpieza de suscripción para evitar memory leaks
    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  return { user, profile, loading };
}
