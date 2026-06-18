import type { ReactNode } from 'react';
import type { UserRole } from '../types/database';
import { ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';

interface ProtectedRouteProps {
  role: UserRole | undefined;
  requiredRole: UserRole;
  children: ReactNode;
}

/**
 * COMPONENTE: ProtectedRoute (Control de Acceso Basado en Roles)
 * -----------------------------------------------------------
 * Responsabilidad: Interceptar el renderizado de componentes que requieren 
 * privilegios elevados (ej. 'admin').
 * 
 * Estándar: Enterprise Engineering Standard (EES) - Security by Design.
 * 
 * @param {UserRole} role - Rol actual del usuario desde el perfil.
 * @param {UserRole} requiredRole - Rol necesario para visualizar el contenido.
 * @param {ReactNode} children - Componente a renderizar si se cumple el acceso.
 */
export function ProtectedRoute({ role, requiredRole, children }: ProtectedRouteProps) {
  // Validación de Privilegios: 
  // Si el usuario es 'admin', tiene acceso total (bypass).
  // Si no es admin y se requiere admin, se bloquea el acceso.
  const hasAccess = role === 'admin' || role === requiredRole;

  if (!hasAccess) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center py-24 text-center space-y-6"
      >
        <div className="p-6 bg-rose-500/10 rounded-full text-rose-500 shadow-2xl shadow-rose-500/20">
          <ShieldAlert size={64} />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Acceso Restringido</h2>
          <p className="text-slate-500 text-sm max-w-xs mx-auto font-medium">
            Esta terminal requiere una llave de acceso de nivel <b className="text-rose-400 uppercase">{requiredRole}</b>. 
            Su intento ha sido registrado.
          </p>
        </div>
      </motion.div>
    );
  }

  return <>{children}</>;
}
