import { useState, useEffect } from 'react';
import { Shield, Smartphone, Search, Globe, History, CheckCircle, AlertTriangle, Info, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

/**
 * INTERFAZ: Registro de Auditoría IMEI
 * Define la estructura de los datos guardados en el historial local.
 */
interface IMEICheck {
  imei: string;
  timestamp: string;
  isValid: boolean;
}

/**
 * COMPONENTE: Analizador Forense de IMEI
 * -------------------------------------
 * Proporciona herramientas para validar la integridad de identificadores IMEI
 * mediante el algoritmo de Luhn y consultas en bases de datos globales.
 * Implementa persistencia local (Offline-First).
 */
export default function IMEIChecker() {
  // --- ESTADOS LOCALES ---
  const [imei, setImei] = useState('');                    // Valor de entrada actual
  const [history, setHistory] = useState<IMEICheck[]>(() => {
    const saved = localStorage.getItem('imei_history');
    return saved ? JSON.parse(saved) : [];
  }); // Historial de consultas recientes
  const [isChecking, setIsChecking] = useState(false);     // Estado de animación de validación

  /**
   * EFECTO: Carga de Historial (Pilar: Rendimiento / Cache)
   * Nota: La carga inicial ahora se maneja en el inicializador del estado.
   */
  useEffect(() => {
    // Sincronización secundaria si fuera necesaria, por ahora el inicializador es suficiente.
  }, []);

  /**
   * LÓGICA: Algoritmo de Luhn (Módulo 10)
   * Estándar industrial para validación de checksum en identificadores.
   */
  const isValidIMEI = (val: string) => {
    if (!/^\d{15}$/.test(val)) return false;
    let sum = 0;
    for (let i = 0; i < 15; i++) {
      let d = parseInt(val[i]);
      if (i % 2 !== 0) {
        d *= 2;
        if (d > 9) d -= 9;
      }
      sum += d;
    }
    return sum % 10 === 0;
  };

  /**
   * ACCIÓN: Iniciar Auditoría Matemática
   * Procesa el IMEI, actualiza el historial y notifica al usuario.
   */
  const handleCheck = () => {
    if (imei.length < 15) {
      toast.error('El IMEI debe tener exactamente 15 dígitos');
      return;
    }

    setIsChecking(true);
    
    // Simulación de procesamiento de seguridad (Delay táctico para UX)
    setTimeout(() => {
      const valid = isValidIMEI(imei);
      const newCheck = {
        imei,
        timestamp: new Date().toISOString(),
        isValid: valid
      };

      // Actualizar historial local (Límite de 10 registros para optimizar memoria)
      const updatedHistory = [newCheck, ...history].slice(0, 10);
      setHistory(updatedHistory);
      localStorage.setItem('imei_history', JSON.stringify(updatedHistory));
      
      if (valid) {
        toast.success('Validación matemática exitosa');
      } else {
        toast.error('IMEI matemáticamente inválido (CheckSum Error)');
      }
      
      setIsChecking(false);
    }, 800);
  };

  /**
   * ACCIÓN: Consulta GSMA / Global
   * Redirige a bases de datos de reportes internacionales.
   */
  const openGlobalCheck = (val: string) => {
    window.open(`https://www.google.com/search?q=IMEI+blacklist+check+${val}`, '_blank');
  };

  return (
    <div className="space-y-12 animate-fade-in pb-20">
      {/* SECCIÓN DE CABECERA INDUSTRIAL */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="h1-enterprise">Módulo de <span className="text-blue-500">Verificación</span></h1>
          <p className="text-slate-500 font-medium mt-1 uppercase tracking-widest text-[10px]">Herramienta de Diagnóstico Forense de IMEI</p>
        </div>
        <div className="flex items-center gap-4 bg-slate-900/50 p-4 rounded-[2rem] border border-slate-800/50 backdrop-blur-md">
           <Zap size={20} className="text-amber-400" />
           <div>
              <p className="text-[10px] font-black text-white uppercase tracking-tighter leading-tight">Sincronización</p>
              <p className="text-[9px] text-slate-500 uppercase tracking-widest">Global Database</p>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* PANEL PRINCIPAL: ANALIZADOR */}
        <div className="lg:col-span-2 space-y-8">
          <div className="card relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
            
            <div className="relative z-10 space-y-8">
              <div className="flex items-center gap-4">
                 <div className="p-4 bg-blue-600/10 rounded-2xl text-blue-500 border border-blue-500/20">
                    <Shield size={32} />
                 </div>
                 <div>
                    <h2 className="h2-enterprise">Analizador de Identidad</h2>
                    <p className="text-slate-500 text-xs font-medium">Ingrese el IMEI de 15 dígitos para iniciar la auditoría.</p>
                 </div>
              </div>

              {/* INPUT DE DATOS DE ALTO CONTRASTE (Legibilidad Estándar) */}
              <div className="space-y-4">
                <div className="relative">
                  <Smartphone className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500" size={24} />
                  <input 
                    type="text" 
                    maxLength={15}
                    value={imei}
                    onChange={(e) => setImei(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-slate-950 border-2 border-slate-800 rounded-[2rem] pl-16 pr-8 py-6 text-xl md:text-2xl font-black tracking-[0.3em] text-blue-400 placeholder:text-slate-900 focus:border-blue-500/50 outline-none transition-all shadow-2xl"
                    placeholder="000000000000000"
                  />
                  {/* Feedback visual instantáneo */}
                  {imei.length === 15 && (
                    <motion.div 
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute right-6 top-1/2 -translate-y-1/2"
                    >
                      {isValidIMEI(imei) ? (
                        <CheckCircle size={32} className="text-emerald-500" />
                      ) : (
                        <AlertTriangle size={32} className="text-rose-500" />
                      )}
                    </motion.div>
                  )}
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={handleCheck}
                    disabled={isChecking || imei.length < 15}
                    className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white font-black py-6 rounded-[2rem] shadow-xl shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center gap-3 uppercase text-[10px] tracking-[0.2em]"
                  >
                    {isChecking ? 'Ejecutando Algoritmo...' : <><Zap size={18} /> Iniciar Validación</>}
                  </button>
                  <button 
                    onClick={() => openGlobalCheck(imei)}
                    disabled={imei.length < 15}
                    className="px-8 bg-slate-900 border border-slate-800 text-white rounded-[2rem] hover:bg-slate-800 transition-all flex items-center justify-center disabled:opacity-50"
                    title="Consulta Externa"
                  >
                    <Globe size={24} />
                  </button>
                </div>
              </div>

              {/* INFORMACIÓN TÉCNICA DE SOPORTE */}
              <div className="bg-slate-950/50 p-6 rounded-3xl border border-slate-800/50 flex items-start gap-4">
                 <Info className="text-blue-500 shrink-0 mt-1" size={20} />
                 <div className="space-y-1">
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Protocolo de Seguridad</p>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">
                      El sistema utiliza el Algoritmo de Luhn (Módulo 10) para verificar la integridad del identificador. 
                      Para reportes de robo o pérdida, utilice la consulta global en bases de datos GSMA.
                    </p>
                 </div>
              </div>
            </div>
          </div>
        </div>

        {/* BARRA LATERAL: HISTORIAL DE CONSULTAS */}
        <div className="space-y-8">
          <div className="card h-full flex flex-col">
            <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-2">
                  <History className="text-blue-500" size={18} />
                  <h2 className="h2-enterprise !text-sm">Historial</h2>
               </div>
               <button 
                onClick={() => { setHistory([]); localStorage.removeItem('imei_history'); }}
                className="text-[9px] font-black text-slate-600 hover:text-rose-500 uppercase tracking-widest transition-colors"
               >
                 Limpiar
               </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto max-h-[400px] pr-2 custom-scrollbar">
              <AnimatePresence>
                {history.length === 0 ? (
                  <div className="text-center py-20">
                     <Search className="mx-auto text-slate-900 mb-4" size={40} />
                     <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Sin registros</p>
                  </div>
                ) : (
                  history.map((check, idx) => (
                    <motion.div 
                      key={check.timestamp}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: idx * 0.1 }}
                      className="p-4 bg-slate-950/50 border border-slate-800 rounded-2xl flex items-center justify-between group hover:border-blue-500/30 transition-all shadow-inner"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-black text-slate-200 font-mono tracking-widest">{check.imei}</p>
                        <p className="text-[9px] font-bold text-slate-600 uppercase tracking-tighter">
                          {new Date(check.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                      <div className={`p-1.5 rounded-lg ${check.isValid ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                        {check.isValid ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
