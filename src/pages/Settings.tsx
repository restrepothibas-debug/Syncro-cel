import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { settingsService } from '../services/settingsService';
import { Save, Store, FileText, Globe } from 'lucide-react';

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    nombre_taller: 'SmartFix Pro',
    identificador_fiscal: '',
    telefono_soporte: '',
    direccion: '',
    moneda: 'COP',
    logo_url: '',
    slogan: '¡Soporte Técnico Especializado!',
    terminos_garantia: '1. El taller no se responsabiliza por pérdidas de datos...',
    terminos_abandono: '2. Transcurridos 90 días naturales, los equipos no retirados...'
  });

  const fetchSettings = useCallback(async () => {
    try {
      const data = await settingsService.getSettings();
      if (data) {
        setFormData({
          nombre_taller: data.nombre_taller,
          identificador_fiscal: data.identificador_fiscal || '',
          telefono_soporte: data.telefono_soporte || '',
          direccion: data.direccion || '',
          moneda: data.moneda || '$',
          logo_url: data.logo_url || '',
          slogan: data.slogan || '',
          terminos_garantia: data.terminos_garantia || '',
          terminos_abandono: data.terminos_abandono || ''
        });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(fetchSettings);
  }, [fetchSettings]);

  /**
   * 1. PROPÓSITO Y RESPONSABILIDAD:
   * Procesa el envío del formulario de configuración del taller, actualiza la base de datos
   * mediante settingsService y emite un evento personalizado para mantener la interfaz actualizada en tiempo real.
   * 
   * 2. PARÁMETROS:
   * @param {FormEvent} e - Evento nativo de envío del formulario.
   * 
   * 3. RETORNO:
   * @returns {Promise<void>} Promesa vacía que se completa al finalizar la operación.
   * 
   * 4. EXCEPCIONES:
   * Alerta al usuario en caso de error durante la persistencia en base de datos.
   * 
   * 5. INTEGRACIONES:
   * Invoca a settingsService.updateSettings para persistencia en Supabase y despacha
   * el evento 'settingsUpdated' en el objeto global window.
   */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await settingsService.updateSettings(formData);
      alert('Configuración guardada correctamente');
      window.dispatchEvent(new CustomEvent('settingsUpdated'));
    } catch {
      alert('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (loading) return <div className="text-center py-10">Cargando ajustes...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Configuración del Taller</h2>
        <p className="text-sm text-slate-500 font-medium">Personaliza la identidad de tu negocio y los términos legales.</p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-6">
          <div className="card space-y-4">
            <h3 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-2">
              <Store size={18} className="text-blue-600" /> Identidad Corporativa
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Nombre del Taller</label>
                <input type="text" name="nombre_taller" value={formData.nombre_taller} onChange={handleChange} required className="input-field" />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Identificador Fiscal (RUC/RFC)</label>
                <input type="text" name="identificador_fiscal" value={formData.identificador_fiscal} onChange={handleChange} className="input-field" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Teléfono de Soporte</label>
                <input type="text" name="telefono_soporte" value={formData.telefono_soporte} onChange={handleChange} className="input-field" />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Dirección Física</label>
                <input type="text" name="direccion" value={formData.direccion} onChange={handleChange} className="input-field" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Moneda</label>
                <input type="text" name="moneda" value={formData.moneda} onChange={handleChange} className="input-field" maxLength={5} />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">URL del Logo</label>
                <input type="text" name="logo_url" value={formData.logo_url} onChange={handleChange} placeholder="https://..." className="input-field" />
              </div>
            </div>
          </div>

          <div className="card space-y-4">
            <h3 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-2">
              <FileText size={18} className="text-indigo-600" /> Términos y Garantías (PDF)
            </h3>
            
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Slogan del Taller</label>
              <input type="text" name="slogan" value={formData.slogan} onChange={handleChange} className="input-field" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Términos de Garantía</label>
                <textarea name="terminos_garantia" value={formData.terminos_garantia} onChange={handleChange} rows={4} className="input-field text-xs" />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Términos de Abandono</label>
                <textarea name="terminos_abandono" value={formData.terminos_abandono} onChange={handleChange} rows={4} className="input-field text-xs" />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card space-y-4">
            <h3 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-2">
              <Globe size={18} className="text-emerald-600" /> Presencia Online
            </h3>
            <p className="text-xs text-slate-500 font-medium">Define los enlaces rápidos que aparecerán en el sistema.</p>
            {/* Aquí se pueden agregar campos para IG, FB, etc. */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest text-center">Configuración simplificada</p>
            </div>
          </div>

          <button type="submit" disabled={saving} className="w-full btn-primary py-4">
            {saving ? 'Guardando...' : <><Save size={18} /> Guardar Cambios</>}
          </button>
        </div>
      </form>
    </div>
  );
}
