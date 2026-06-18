import { useEffect, useState } from 'react';
import { ticketService } from '../services/ticketService';
import { cashFlowService } from '../services/cashFlowService';
import { 
  Wrench, 
  CheckCircle, 
  TrendingUp, 
  Activity, 
  ShieldCheck, 
  ShoppingBag,
  BarChart3,
  Briefcase
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';
import { formatCurrency } from '../lib/utils';

interface RevenuePoint {
  date: string;
  income: number;
}

/**
 * COMPONENTE: Dashboard Principal (Analítica Avanzada)
 * --------------------------------------------------
 * Centro de mando del taller que combina métricas operativas en tiempo real
 * y visualizaciones financieras de alto impacto.
 * 
 * Estilo: Premium Dark Enterprise v4.6.
 */
export default function Dashboard() {
  // --- ESTADOS DE DATOS ---
  const [metrics, setMetrics] = useState({
    activeRepairs: 0,
    readyRepairs: 0,
    totalTickets: 0
  });
  const [revenueData, setRevenueData] = useState<RevenuePoint[]>([]);
  const [loading, setLoading] = useState(true);

  /**
   * EFECTO: Sincronización de Inteligencia de Negocio
   */
  useEffect(() => {
    const loadDashboardData = async () => {
      setLoading(true);
      try {
        const [m, r] = await Promise.all([
          ticketService.getMetrics(),
          cashFlowService.getDailyRevenue()
        ]);
        setMetrics(m);
        setRevenueData(r);
      } catch (error) {
        console.error('Error cargando analíticas:', error);
      } finally {
        setLoading(false);
      }
    };
    
    void loadDashboardData();
  }, []);

  /**
   * ACCIÓN: Abrir Modal de Venta Rápida
   */
  const triggerQuickSale = () => {
    window.dispatchEvent(new CustomEvent('openQuickSale'));
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 gap-4 opacity-50 animate-pulse">
        <Activity size={48} className="text-blue-500" />
        <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-500">Compilando Inteligencia...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 md:space-y-10 pb-10 animate-fade-in">
      
      {/* 1. SECCIÓN HERO: PANEL DE CONTROL RÁPIDO */}
      <div className="relative overflow-hidden bg-slate-900/40 border border-slate-800/50 rounded-[2.5rem] p-8 md:p-12 shadow-2xl">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/5 rounded-full blur-[120px] -mr-40 -mt-40"></div>
        
        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-2 w-2 rounded-full bg-blue-500 animate-pulse"></span>
              <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.4em]">Panel Central de Operaciones</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tighter uppercase italic leading-none">
              SmartFix <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">Intelligence</span>
            </h1>
            <p className="text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
              Monitoreo en tiempo real de reparaciones e ingresos con estándares de grado industrial.
            </p>
            
            <div className="flex flex-wrap gap-4 pt-4">
              <button 
                onClick={triggerQuickSale}
                className="btn-primary bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20 px-8 py-4 text-xs"
              >
                <ShoppingBag size={18} /> Venta Rápida
              </button>
              <button 
                onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'tickets' }))}
                className="bg-slate-800 text-white px-8 py-4 rounded-2xl font-black text-xs hover:bg-slate-700 transition-all flex items-center gap-2 uppercase tracking-widest"
              >
                <Briefcase size={18} /> Ver Órdenes
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 w-full lg:w-auto">
            <div className="p-6 rounded-[2rem] bg-slate-950/50 border border-slate-800/50 backdrop-blur-xl text-center md:text-left">
              <ShieldCheck className="text-blue-400 mb-3 mx-auto md:mx-0" size={24} />
              <p className="text-2xl font-black text-white">AES-256</p>
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Seguridad Datos</p>
            </div>
            <div className="p-6 rounded-[2rem] bg-slate-950/50 border border-slate-800/50 backdrop-blur-xl text-center md:text-left">
              <Activity className="text-emerald-400 mb-3 mx-auto md:mx-0" size={24} />
              <p className="text-2xl font-black text-white">99.9%</p>
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Sincronización</p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. ANÁLISIS DE INGRESOS (FULL WIDTH) */}
      <div className="card bg-slate-900/20 border-slate-800/50 p-8 space-y-6 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-2xl">
              <TrendingUp size={24} />
            </div>
            <div>
              <h3 className="text-lg font-black text-white uppercase italic tracking-tight">Tendencia de Ingresos</h3>
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Análisis de flujo de caja - Últimos 7 días</p>
            </div>
          </div>
          <div className="bg-slate-950/50 px-6 py-4 rounded-2xl border border-slate-800/50 text-right">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Total Periodo</p>
            <p className="text-2xl font-black text-emerald-400">
              {formatCurrency(revenueData.reduce((acc, curr) => acc + curr.income, 0), 'COP')}
            </p>
          </div>
        </div>

        <div className="h-[350px] w-full mt-6">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueData}>
              <defs>
                <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis 
                dataKey="date" 
                stroke="#64748b" 
                fontSize={10} 
                fontWeight="bold" 
                tickLine={false} 
                axisLine={false}
                dy={10}
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={10} 
                fontWeight="bold" 
                tickLine={false} 
                axisLine={false}
                tickFormatter={(val) => `$${val / 1000}k`}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '16px', border: '1px solid #334155', fontSize: '12px', padding: '12px' }}
                itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
                cursor={{ stroke: '#334155', strokeWidth: 2 }}
              />
              <Area 
                type="monotone" 
                dataKey="income" 
                stroke="#10b981" 
                strokeWidth={4}
                fillOpacity={1} 
                fill="url(#colorIncome)" 
                animationDuration={2000}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. MÉTRICAS OPERATIVAS (GRID INFERIOR) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        {[
          { label: 'Reparaciones Activas', value: metrics.activeRepairs, icon: Wrench, color: 'text-blue-400', bg: 'bg-blue-500/5', desc: 'Equipos en proceso técnico' },
          { label: 'Listos para Entrega', value: metrics.readyRepairs, icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/5', desc: 'Pendientes por retirar' },
          { label: 'Volumen Total', value: metrics.totalTickets, icon: BarChart3, color: 'text-indigo-400', bg: 'bg-indigo-500/5', desc: 'Histórico acumulado' }
        ].map((item, idx) => (
          <div key={idx} className={`p-8 rounded-[2rem] border border-slate-800/50 ${item.bg} flex items-center justify-between group hover:border-slate-700 transition-all duration-500 shadow-xl`}>
            <div className="space-y-1">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{item.label}</span>
              <p className="text-4xl font-black text-white tracking-tighter">{item.value}</p>
              <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">{item.desc}</p>
            </div>
            <div className={`w-16 h-16 rounded-2xl bg-slate-950 flex items-center justify-center ${item.color} shadow-2xl border border-slate-800/50`}>
              <item.icon size={32} />
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
