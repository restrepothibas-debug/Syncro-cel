import { useState, useEffect, lazy, Suspense } from 'react';
import { useAuth } from './hooks/useAuth';
import { 
  LogOut, 
  Wrench, 
  LayoutDashboard, 
  ClipboardList, 
  PlusCircle, 
  Settings as SettingsIcon, 
  Box, 
  Banknote as CashIcon, 
  Menu, 
  ChevronRight, 
  Shield,
  ShoppingBag
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { Toaster, toast } from 'sonner';
import { ProtectedRoute } from './components/ProtectedRoute';
import { QuickSaleModal } from './components/QuickSaleModal';
import type { Profile } from './types/database';
import { settingsService } from './services/settingsService';

/**
 * ARCHIVO PRINCIPAL DE LA APLICACIÓN (ENTRY POINT)
 * -----------------------------------------------
 * Este componente gestiona el layout global, la navegación por pestañas,
 * la autenticación y la carga perezosa (Lazy Loading) de módulos.
 * Cumple con los Estándares Globales de Arquitectura v1.0.
 */

// Lazy loading de módulos para optimizar el bundle inicial (Pilar: Rendimiento)
const AuthPage = lazy(() => import('./pages/Auth'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const TicketList = lazy(() => import('./pages/TicketList'));
const NewTicket = lazy(() => import('./pages/NewTicket'));
const Inventory = lazy(() => import('./pages/Inventory'));
const CashRegister = lazy(() => import('./pages/CashRegister'));
const IMEIChecker = lazy(() => import('./pages/IMEIChecker'));
const Settings = lazy(() => import('./pages/Settings'));

/**
 * Definición de los identificadores de pestañas para el sistema de navegación.
 */
type Tab = 'dashboard' | 'tickets' | 'new-ticket' | 'inventory' | 'cash-register' | 'imei-checker' | 'customers' | 'settings';

/**
 * COMPONENTE INTERNO: SidebarContent
 * ---------------------------------
 * Renderiza la navegación lateral y el perfil de usuario.
 * Se declara fuera de App para evitar re-montajes costosos.
 */
interface SidebarContentProps {
  profile: Profile;
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  onQuickSale: () => void;
  onLogout: () => void;
  workshopName: string;
}

const SidebarContent = ({ profile, activeTab, onTabChange, onQuickSale, onLogout, workshopName }: SidebarContentProps) => {
  const navItemClass = (tab: Tab) => `
    group relative w-full flex items-center space-x-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all duration-300
    ${activeTab === tab 
      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'}
  `;

  return (
    <div className="flex flex-col h-full bg-[#020617] md:bg-transparent">
      <div className="p-8">
        <div className="flex items-center space-x-3 mb-10 text-white">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-2xl shadow-blue-500/40">
            <Wrench size={24} />
          </div>
          <div>
            <h2 className="font-black text-lg leading-tight tracking-tight uppercase text-transparent bg-clip-text bg-gradient-to-r from-slate-100 to-slate-300 truncate max-w-[170px]" title={workshopName}>
              {workshopName}
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-wider text-blue-400">
                SYNCROCEL
              </span>
              <span className="w-1 h-1 rounded-full bg-emerald-500"></span>
              <span className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">v4.0</span>
            </div>
          </div>
        </div>

        <nav className="space-y-2">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'tickets', label: 'Reparaciones', icon: ClipboardList },
            { id: 'new-ticket', label: 'Nueva Orden', icon: PlusCircle, color: 'text-emerald-400' },
            { id: 'quick-sale', label: 'Venta Rápida', icon: ShoppingBag, color: 'text-rose-400', action: onQuickSale },
            { id: 'imei-checker', label: 'Verificador IMEI', icon: Shield, color: 'text-blue-400' },
            { id: 'inventory', label: 'Almacén', icon: Box },
          ].map((item) => (
            <button 
              key={item.id} 
              onClick={item.action ? item.action : () => onTabChange(item.id as Tab)} 
              className={navItemClass(item.id as Tab)}
            >
              {item.icon && <item.icon size={20} className={activeTab === item.id ? 'text-white' : (item.color || 'text-slate-400 group-hover:text-blue-400')} />}
              <span className="flex-1 text-left">{item.label}</span>
              {activeTab === item.id && <motion.div layoutId="nav-pill" className="absolute right-3 w-1.5 h-1.5 rounded-full bg-white" />}
            </button>
          ))}

          {profile.rol === 'admin' && (
            <div className="pt-6 space-y-2">
              <p className="px-4 text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] mb-3">Administración</p>
              {[
                { id: 'cash-register', label: 'Caja Diaria', icon: CashIcon, color: 'text-amber-400' },
                { id: 'settings', label: 'Configuración', icon: SettingsIcon },
              ].map((item) => (
                <button key={item.id} onClick={() => onTabChange(item.id as Tab)} className={navItemClass(item.id as Tab)}>
                  <item.icon size={20} className={activeTab === item.id ? 'text-white' : (item.color || 'text-slate-400 group-hover:text-blue-400')} />
                  <span className="flex-1 text-left">{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </nav>
      </div>

      <div className="mt-auto p-6">
        <div className="bg-slate-900/50 rounded-3xl p-4 border border-slate-800/50 backdrop-blur-sm">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white font-black text-sm">
              {profile.nombre.substring(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{profile.nombre}</p>
              <p className="text-[10px] text-slate-500 font-medium capitalize">{profile.rol}</p>
            </div>
          </div>
          <button 
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-rose-400 hover:bg-rose-400/5 transition-all"
          >
            <LogOut size={14} /> Salir del Sistema
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Componente funcional App
 * Gestiona el estado de la UI y renderiza la vista correspondiente.
 */
function App() {
  // Hook de autenticación personalizada para manejar sesión y perfil de Supabase
  const { user, profile, loading } = useAuth();
  
  // Estado local para la pestaña activa en el dashboard
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  
  // Estado para el control del menú hamburguesa en dispositivos móviles
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Estado para el Modal de Venta Rápida (Requerimiento de Negocio v4.5)
  const [isQuickSaleOpen, setIsQuickSaleOpen] = useState(false);

  // Estado para el nombre del negocio (taller) cargado de base de datos
  const [workshopName, setWorkshopName] = useState<string>('SmartFix Pro');

  /**
   * 1. PROPÓSITO Y RESPONSABILIDAD:
   * Recupera de forma asíncrona la configuración del taller (nombre) desde la base de datos.
   * 
   * 2. PARÁMETROS:
   * Ninguno.
   * 
   * 3. RETORNO:
   * @returns {Promise<void>} Promesa vacía que se resuelve al guardar la configuración en el estado.
   * 
   * 4. EXCEPCIONES:
   * Registra en consola cualquier fallo de red o permisos al leer de Supabase.
   * 
   * 5. INTEGRACIONES:
   * Consume settingsService.getSettings() para sincronizar con la tabla 'settings'.
   */
  const loadWorkshopName = async () => {
    try {
      const settings = await settingsService.getSettings();
      if (settings?.nombre_taller) {
        setWorkshopName(settings.nombre_taller);
      }
    } catch (error) {
      console.error('Error al cargar configuración del taller:', error);
    }
  };

  /**
   * EFECTO GLOBAL: Carga inicial de datos de configuración del taller
   */
  useEffect(() => {
    const init = async () => {
      if (user) {
        await loadWorkshopName();
      }
    };
    void init();
  }, [user]);

  /**
   * EFECTO GLOBAL: Listeners de navegación y acciones
   * Permite que componentes hijos soliciten cambios de pestaña o apertura de modales.
   */
  useEffect(() => {
    const handleTabEvent = (e: Event) => {
      const customEvent = e as CustomEvent<Tab>;
      if (customEvent.detail) setActiveTab(customEvent.detail);
    };
    
    const handleQuickSaleEvent = () => {
      setIsQuickSaleOpen(true);
    };

    const handleSettingsUpdate = () => {
      void loadWorkshopName();
    };

    window.addEventListener('changeTab', handleTabEvent);
    window.addEventListener('openQuickSale', handleQuickSaleEvent);
    window.addEventListener('settingsUpdated', handleSettingsUpdate);
    
    return () => {
      window.removeEventListener('changeTab', handleTabEvent);
      window.removeEventListener('openQuickSale', handleQuickSaleEvent);
      window.removeEventListener('settingsUpdated', handleSettingsUpdate);
    };
  }, []);

  /**
   * PANTALLA DE CARGA INICIAL
   */
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#020617]">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
          className="text-blue-500"
        >
          <Wrench size={48} />
        </motion.div>
      </div>
    );
  }

  /**
   * CONTROL DE ACCESO: Si no hay usuario, mostrar login
   */
  if (!user || !profile) {
    return (
      <Suspense fallback={<div className="bg-[#020617] min-h-screen" />}>
        <AuthPage />
      </Suspense>
    );
  }

  /**
   * FUNCIÓN: Cerrar Sesión
   */
  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success('Sesión cerrada correctamente');
  };

  /**
   * FUNCIÓN: Cambio de Pestaña
   */
  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="bg-[#020617] min-h-screen text-slate-200 flex overflow-hidden font-sans antialiased">
      <Toaster position="top-right" expand={false} richColors theme="dark" />
      
      {/* BACKGROUND EFFECTS */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 rounded-full blur-[120px]"></div>
      </div>

      {/* MOBILE HEADER */}
      <div className="md:hidden fixed top-0 left-0 right-0 p-4 z-40 bg-[#020617]/80 backdrop-blur-md border-b border-slate-800 flex items-center justify-between text-white animate-fade-in">
        <div className="flex items-center gap-3 min-w-0">
          <Wrench size={20} className="text-blue-500 flex-shrink-0" />
          <div className="flex flex-col min-w-0">
            <span className="font-black text-sm tracking-tight truncate uppercase">{workshopName}</span>
            <span className="text-[8px] font-bold text-blue-400 tracking-widest uppercase leading-none">SYNCROCEL</span>
          </div>
        </div>
        <button onClick={() => setIsMobileMenuOpen(true)} className="p-2 bg-slate-900 rounded-xl border border-slate-800 flex-shrink-0">
          <Menu size={20} />
        </button>
      </div>

      {/* SIDEBAR */}
      <aside className="hidden md:flex w-80 flex-col sticky top-0 h-screen z-30">
        <SidebarContent 
          profile={profile} 
          activeTab={activeTab} 
          onTabChange={handleTabChange} 
          onQuickSale={() => setIsQuickSaleOpen(true)}
          onLogout={handleLogout}
          workshopName={workshopName}
        />
      </aside>

      {/* MODAL DE VENTA RÁPIDA (POS) */}
      <QuickSaleModal 
        isOpen={isQuickSaleOpen} 
        onClose={() => setIsQuickSaleOpen(false)} 
        onSaleComplete={() => {
          // Si estamos en la pestaña de inventario o caja, avisar que hubo cambios
          // mediante un evento si fuera necesario, o simplemente confiar en useEffects locales.
          window.dispatchEvent(new CustomEvent('inventoryUpdated'));
        }}
      />

      {/* MOBILE OVERLAY */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 md:hidden"
          >
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
              className="w-80 h-full shadow-2xl"
            >
              <SidebarContent 
                profile={profile} 
                activeTab={activeTab} 
                onTabChange={handleTabChange} 
                onQuickSale={() => setIsQuickSaleOpen(true)}
                onLogout={handleLogout}
                workshopName={workshopName}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN VIEWPORT */}
      <main className="flex-1 relative overflow-y-auto px-4 py-24 md:p-12 lg:p-16 scroll-smooth">
        <div className="max-w-6xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <div className="flex items-center gap-2 mb-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">
                <span>System</span>
                <ChevronRight size={10} />
                <span className="text-blue-400">{activeTab}</span>
              </div>
              
              <Suspense fallback={
                <div className="flex flex-col items-center justify-center py-40 gap-4">
                   <motion.div 
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="p-4 bg-blue-500/10 rounded-full text-blue-500"
                   >
                     <Wrench size={32} className="animate-spin-slow" />
                   </motion.div>
                   <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">Cargando Módulo...</p>
                </div>
              }>
                {activeTab === 'dashboard' && <Dashboard />}
                {activeTab === 'tickets' && <TicketList />}
                {activeTab === 'new-ticket' && <NewTicket user={user} onSuccess={() => setActiveTab('tickets')} />}
                {activeTab === 'inventory' && <Inventory />}
                {activeTab === 'cash-register' && (
                  <ProtectedRoute role={profile.rol} requiredRole="admin">
                    <CashRegister />
                  </ProtectedRoute>
                )}
                {activeTab === 'imei-checker' && <IMEIChecker />}
                {activeTab === 'settings' && (
                  <ProtectedRoute role={profile.rol} requiredRole="admin">
                    <Settings />
                  </ProtectedRoute>
                )}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

export default App;
