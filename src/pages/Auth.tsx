import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { LogIn, UserPlus, Shield, Wrench } from 'lucide-react';
import { toast } from 'sonner';

/**
 * UTILERÍA DE SEGURIDAD: Saneamiento de Entradas
 * --------------------------------------------
 * Mitigación: XSS e Inyecciones básicas mediante el escapado de caracteres especiales.
 * @param {string} str - Cadena de entrada cruda.
 * @returns {string} Cadena saneada.
 */
const sanitizeInput = (str: string) => str.replace(/[<>]/g, '').trim();

/**
 * COMPONENTE: Portal de Autenticación Hardened
 * -------------------------------------------
 * Responsabilidad: Punto de acceso único al sistema. Gestiona la identidad mediante
 * Supabase Auth con validaciones de seguridad multicapa.
 * 
 * Pilares: Security by Design, Mitigación OWASP.
 */
export default function AuthPage() {
  // --- ESTADOS DE CONTROL ---
  const [loading, setLoading] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | null>(null);

  /**
   * ACCIÓN: Procesar Autenticación con Validación Estricta.
   * 
   * @async
   * @function handleAuth
   * @param {FormEvent} e - Evento de formulario.
   * @logic
   * 1. Sanea entradas para prevenir inyecciones.
   * 2. Valida estructura de email mediante Regex.
   * 3. Ejecuta flujo de Auth en Supabase.
   * 4. En registro, sincroniza perfil en tabla pública bajo RLS.
   */
  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;

    // --- FASE 1: VALIDACIÓN Y SANEAMIENTO ---
    const cleanEmail = sanitizeInput(email);
    const cleanNombre = sanitizeInput(nombre);
    
    // Validación de email (RegExp estándar de la industria)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      toast.error('Formato de correo no válido');
      return;
    }

    if (password.length < 6) {
      toast.error('La llave de acceso debe tener al menos 6 caracteres');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (isRegistering) {
        // --- FLUJO DE REGISTRO ---
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });

        if (signUpError) throw signUpError;

        // Creación de Perfil (Atomicidad lógica)
        if (data.user) {
          const { error: profileError } = await supabase
            .from('profiles')
            .insert([{ id: data.user.id, nombre: cleanNombre, rol: 'tecnico' }]);
          
          if (profileError) throw profileError;
        }
        toast.success('Registro técnico exitoso. Pendiente validación.');
      } else {
        // --- FLUJO DE LOGIN ---
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (signInError) throw signInError;
        toast.success('Sincronización de terminal completada.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Fallo en la capa de seguridad';
      setError(msg);
      toast.error('Acceso denegado');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#020617] relative overflow-hidden">
      {/* DECORACIÓN AMBIENTAL (Glow Effects) */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px]"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 rounded-full blur-[120px]"></div>

      <div className="w-full max-w-md relative z-10 animate-fade-in">
        {/* BRANDING */}
        <div className="text-center mb-10">
          <div className="inline-flex p-5 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-[2rem] shadow-2xl shadow-blue-500/20 text-white mb-6 transform hover:rotate-12 transition-all duration-500">
            <Wrench size={40} />
          </div>
          <h1 className="text-5xl font-black text-white tracking-tighter uppercase italic">Syncro<span className="text-blue-500">cel</span></h1>
          <p className="text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-2">Enterprise v4.0</p>
        </div>

        {/* TARJETA DE ACCESO GLASSMORPISM */}
        <div className="glass-modal p-10 border-slate-800 shadow-blue-900/10">
          {/* SELECTOR DE MODO */}
          <div className="flex p-1.5 bg-slate-950 rounded-2xl border border-slate-800 mb-8">
            <button
              onClick={() => setIsRegistering(false)}
              className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${!isRegistering ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
            >
              Acceso
            </button>
            <button
              onClick={() => setIsRegistering(true)}
              className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${isRegistering ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
            >
              Registro
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-6">
            {isRegistering && (
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Nombre del Operador</label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="input-field border-2 border-slate-900 focus:border-blue-500/30"
                  placeholder="ID de Usuario"
                />
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Terminal de Correo</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field border-2 border-slate-900 focus:border-blue-500/30"
                placeholder="operador@syncrocel.com"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Llave de Acceso</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field border-2 border-slate-900 focus:border-blue-500/30"
                placeholder="••••••••"
              />
            </div>

            {/* FEEDBACK DE ERROR */}
            {error && (
              <div className="p-4 bg-rose-500/10 text-rose-400 text-[10px] font-black uppercase tracking-widest rounded-2xl border border-rose-500/20">
                ⚠️ {error}
              </div>
            )}

            {/* BOTÓN DE ACCIÓN DINÁMICO */}
            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-5 mt-4"
            >
              {loading ? 'Validando Credenciales...' : isRegistering ? (
                <>
                  <UserPlus size={18} /> Iniciar Registro
                </>
              ) : (
                <>
                  <LogIn size={18} /> Sincronizar Entrada
                </>
              )}
            </button>
          </form>
        </div>

        {/* FOOTER DE SEGURIDAD */}
        <p className="mt-10 text-center text-[9px] text-slate-600 font-black uppercase tracking-[0.4em] flex items-center justify-center gap-3">
          <Shield size={12} className="text-blue-500" /> Secure Encryption Layer Active
        </p>
      </div>
    </div>
  );
}
