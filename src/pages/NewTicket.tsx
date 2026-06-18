import { useState, useRef, useMemo, type ChangeEvent, type FormEvent } from 'react';
import { ticketService } from '../services/ticketService';
import type { User } from '@supabase/supabase-js';
import PatternLock from '../components/PatternLock';
import { Save, ShieldCheck, Globe } from 'lucide-react';
import { encryptData } from '../lib/crypto';
import { toast } from 'sonner';
import { MoneyInput } from '../components/ui/MoneyInput';
import type { Ticket } from '../types/database';

interface NewTicketProps {
  user: User;
  onSuccess: () => void;
}

/**
 * COMPONENTE: Registro de Nueva Orden (Ticket)
 * -------------------------------------------
 * Responsabilidad: Gestiona el formulario de entrada de equipos, validación de IMEI,
 * y cifrado de seguridad de acceso. 
 * 
 * IMPLEMENTACIÓN DE IDEMPOTENCIA (Anti-Duplicidad):
 * 1. Genera un ID único (UUID) al montar el componente.
 * 2. Utiliza este ID para la inserción en base de datos.
 * 3. PostgreSQL rechazará cualquier duplicado gracias a la restricción de Primary Key.
 * 
 * Estándares: Enterprise Engineering Standard (EES), Seguridad AES-GCM (v1.0).
 */
export default function NewTicket({ user, onSuccess }: NewTicketProps) {
  // --- CAPA DE IDEMPOTENCIA ---
  // Generamos un ID único para esta instancia del formulario. Si el usuario hace doble clic,
  // ambos intentos usarán el mismo ID y la base de datos detendrá el segundo.
  const idempotencyId = useMemo(() => crypto.randomUUID(), []);

  // --- ESTADOS DE CONTROL ---
  const [loading, setLoading] = useState(false);           // Estado de procesamiento para feedback visual
  const isSubmittingRef = useRef(false);                  // BLOQUEO SÍNCRONO: Protección de nivel 1 contra clics rápidos
  const [lockType, setLockType] = useState<'pattern' | 'pin'>('pattern'); // Tipo de bloqueo
  const [lockValue, setLockValue] = useState('');          // Valor del PIN o patrón
  
  // --- DATOS DEL FORMULARIO ---
  const [formData, setFormData] = useState({
    cliente_nombre: '',
    cliente_telefono: '',
    tipo_dispositivo: 'Celular',
    marca_modelo: '',
    imei_serial: '',
    color_detalles: '',
    falla_reportada: '',
    presupuesto: 0,
    abono: 0,
  });

  // --- PROTOCOLO DE INSPECCIÓN ---
  const [checklist, setChecklist] = useState({
    pantalla: 'Bueno',
    camaras: 'Bueno',
    bateria: 'Bueno',
    sonido: 'Bueno',
    botones: 'Bueno',
    señal: 'Bueno',
  });

  /**
   * LÓGICA: Algoritmo de Luhn
   * Valida la integridad de los 15 dígitos del IMEI.
   */
  const isValidIMEI = (imei: string) => {
    if (!/^\d{15}$/.test(imei)) return false;
    let sum = 0;
    for (let i = 0; i < 15; i++) {
      let d = parseInt(imei[i]);
      if (i % 2 !== 0) {
        d *= 2;
        if (d > 9) d -= 9;
      }
      sum += d;
    }
    return sum % 10 === 0;
  };

  /**
   * ACCIÓN: Consulta Global
   */
  const handleExternalCheck = () => {
    if (formData.imei_serial) {
      window.open(`https://www.google.com/search?q=IMEI+check+${formData.imei_serial}`, '_blank');
    } else {
      toast.error('Por favor ingrese un IMEI primero');
    }
  };

  /**
   * MANEJADORES DE ENTRADA
   */
  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'presupuesto' || name === 'abono' ? Number(value) : value
    }));
  };

  const handleMoneyChange = (name: string, value: number) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleChecklistChange = (name: string, value: string) => {
    setChecklist(prev => ({ ...prev, [name]: value }));
  };

  /**
   * ACCIÓN PRINCIPAL: Guardar Orden (Protegida)
   * ------------------------------------------
   * @async
   * @function handleSubmit
   */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    // 1. Verificación de seguridad de envío
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setLoading(true);
    
    const loadingToast = toast.loading('Sincronizando expediente con la central...');
    
    try {
      // 2. Cifrado de seguridad asíncrono
      const encryptedLockValue = await encryptData(lockValue);

      // 3. Persistencia con ID determinista (Idempotencia)
      const ticket = await ticketService.createTicket({
        id: idempotencyId,
        ...formData,
        tecnico_id: user.id,
        estado: 'Recibido',
        tipo_bloqueo: lockType,
        valor_bloqueo: encryptedLockValue,
        checklist,
        firma_url: '', 
        presupuesto: Number(formData.presupuesto),
        abono: Number(formData.abono),
      } as Ticket);

      toast.success(`Orden #${ticket.id.slice(0, 8)} generada correctamente`, { id: loadingToast });

      // 4. Notificación WhatsApp
      const message = `*ORDEN DE SERVICIO - SYNCROCEL*%0A%0A` +
        `*ID:* ${ticket.id.slice(0, 8)}%0A` +
        `*Cliente:* ${ticket.cliente_nombre}%0A` +
        `*Equipo:* ${ticket.marca_modelo}%0A` +
        `*Falla:* ${ticket.falla_reportada}%0A` +
        `*Presupuesto:* $${ticket.presupuesto}%0A%0A` +
        `Gracias por su confianza.`;
      
      const whatsappUrl = `https://wa.me/${formData.cliente_telefono.replace(/\+/g, '')}?text=${message}`;
      window.open(whatsappUrl, '_blank');
      
      // 5. Finalización de flujo
      onSuccess();
    } catch (error: unknown) {
      console.error('ERROR CRÍTICO EN CREACIÓN:', error);
      
      // Manejo de error de duplicado por PK (PostgreSQL)
      const errObj = error as { code?: string };
      if (errObj && errObj.code === '23505') {
        toast.error('Esta orden ya fue procesada previamente.', { id: loadingToast });
        onSuccess(); // Redirigir de todos modos ya que la orden existe
      } else {
        toast.error('Fallo en la comunicación con la central técnica', { id: loadingToast });
        isSubmittingRef.current = false;
        setLoading(false);
      }
    }
  };

  return (
    <div className="animate-fade-in space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="h1-enterprise">Nueva <span className="text-blue-500">Orden</span></h1>
          <p className="text-slate-500 font-medium mt-1 uppercase tracking-widest text-[10px]">Apertura de expediente técnico con protección de integridad v4.2</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-20">
        <div className="lg:col-span-2 space-y-8">
          <div className="card border-slate-800/50 bg-slate-900/20">
            <h2 className="h2-enterprise mb-8 flex items-center gap-3">
               Información del Cliente y Equipo
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Nombre Completo *</label>
                <input type="text" name="cliente_nombre" required value={formData.cliente_nombre} onChange={handleInputChange} className="input-field" placeholder="Identidad del cliente" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">WhatsApp / Contacto *</label>
                <input type="tel" name="cliente_telefono" required value={formData.cliente_telefono} onChange={handleInputChange} className="input-field" placeholder="+51..." />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Tipo de Activo</label>
                <select name="tipo_dispositivo" value={formData.tipo_dispositivo} onChange={handleInputChange} className="input-field cursor-pointer">
                  <option value="Celular">📱 Celular / Smartphone</option>
                  <option value="Tablet">📟 Tablet / iPad</option>
                  <option value="Laptop">💻 Laptop / MacBook</option>
                </select>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Identificador Único (IMEI/SN) *</label>
                  {formData.imei_serial.length >= 15 && (
                    <span className={`text-[9px] font-black uppercase tracking-widest ${isValidIMEI(formData.imei_serial) ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {isValidIMEI(formData.imei_serial) ? 'IMEI Válido' : 'Inválido'}
                    </span>
                  )}
                </div>
                <div className="relative group">
                  <input 
                    type="text" 
                    name="imei_serial" 
                    required 
                    value={formData.imei_serial} 
                    onChange={handleInputChange} 
                    className={`input-field pr-24 ${formData.imei_serial.length > 0 && !isValidIMEI(formData.imei_serial) ? 'border-rose-500/50' : 'border-blue-500/20'}`}
                    placeholder="Ingrese 15 dígitos" 
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
                    <button 
                      type="button"
                      onClick={handleExternalCheck}
                      className="p-2 bg-blue-600/10 text-blue-400 hover:bg-blue-600 hover:text-white rounded-xl transition-all shadow-sm"
                      title="Consultar Global"
                    >
                      <Globe size={14} />
                    </button>
                    {isValidIMEI(formData.imei_serial) && (
                      <ShieldCheck size={18} className="text-emerald-500 mr-1" />
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Marca y Modelo Específico *</label>
                <input type="text" name="marca_modelo" required value={formData.marca_modelo} onChange={handleInputChange} className="input-field" placeholder="Ej. Samsung S23 Ultra" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Estado Estético / Color</label>
                <input type="text" name="color_detalles" value={formData.color_detalles} onChange={handleInputChange} className="input-field" placeholder="Ej. Gris Espacial" />
              </div>
            </div>

            <div className="mt-8 space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Diagnóstico Preliminar *</label>
              <textarea name="falla_reportada" required value={formData.falla_reportada} onChange={handleInputChange} rows={4} className="input-field" placeholder="Describa el fallo..." />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Cotización Estimada</label>
                <MoneyInput 
                  value={formData.presupuesto} 
                  onChange={(val) => handleMoneyChange('presupuesto', val)} 
                  className="bg-blue-500/5 border-blue-500/10 text-blue-400 font-black text-xl" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Abono de Seguridad</label>
                <MoneyInput 
                  value={formData.abono} 
                  onChange={(val) => handleMoneyChange('abono', val)} 
                  className="bg-emerald-500/5 border-emerald-500/10 text-emerald-400 font-black text-xl" 
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="card border-slate-800/50 bg-slate-900/20">
            <h2 className="h2-enterprise !text-lg mb-6">Control de Acceso</h2>
            <div className="flex p-1.5 bg-slate-950 rounded-2xl border border-slate-800">
              <button type="button" onClick={() => setLockType('pattern')} className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${lockType === 'pattern' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>Patrón</button>
              <button type="button" onClick={() => setLockType('pin')} className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${lockType === 'pin' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>PIN</button>
            </div>
            <div className="mt-6">
              {lockType === 'pattern' ? (
                <PatternLock onPatternChange={setLockValue} />
              ) : (
                <input type="text" value={lockValue} onChange={(e) => setLockValue(e.target.value)} className="input-field text-center font-mono text-xl tracking-[0.5em]" placeholder="****" />
              )}
            </div>
          </div>

          <div className="card border-slate-800/50 bg-slate-900/20">
            <h2 className="h2-enterprise !text-lg mb-6">Protocolo de Inspección</h2>
            <div className="space-y-4">
              {Object.entries(checklist).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between bg-slate-950/50 p-4 rounded-2xl border border-slate-800/50">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{key}</span>
                  <select 
                    value={value} 
                    onChange={(e) => handleChecklistChange(key, e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-xl text-[10px] font-black p-2 text-blue-400 outline-none cursor-pointer uppercase"
                  >
                    <option value="Bueno">Funcional</option>
                    <option value="Dañado">Falla</option>
                    <option value="Sin Testear">N/A</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading} 
            className="w-full btn-primary py-6 text-sm shadow-blue-500/20 relative overflow-hidden group"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                Sincronizando...
              </span>
            ) : (
              <span className="flex items-center gap-2 group-hover:scale-105 transition-transform">
                <Save size={20} /> Finalizar Recepción
              </span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
