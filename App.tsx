
import React, { useState, useEffect } from 'react';
import { WorkspaceTab, MaintenanceOrder } from './types.ts';
import MaintenanceForm from './components/MaintenanceForm.tsx';
import MaintenanceHistory from './components/MaintenanceHistory.tsx';
import AnalyticsDashboard from './components/AnalyticsDashboard.tsx';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(WorkspaceTab.MAINTENANCE);
  const [orders, setOrders] = useState<MaintenanceOrder[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<MaintenanceOrder | null>(null);

  // Carregar dados salvos
  useEffect(() => {
    const saved = localStorage.getItem('industrial-orders');
    if (saved) {
      try {
        const parsed = JSON.parse(saved).map((o: any) => ({
          ...o,
          timestamp: new Date(o.timestamp)
        }));
        setOrders(parsed);
      } catch (e) {
        console.error("Erro ao carregar ordens:", e);
      }
    }
  }, []);

  const saveOrder = (newOrder: MaintenanceOrder) => {
    const updated = [newOrder, ...orders];
    setOrders(updated);
    localStorage.setItem('industrial-orders', JSON.stringify(updated));
  };

  const updateOrder = (updatedOrder: MaintenanceOrder) => {
    const updated = orders.map(o => o.id === updatedOrder.id ? updatedOrder : o);
    setOrders(updated);
    localStorage.setItem('industrial-orders', JSON.stringify(updated));
    setEditingOrder(null);
  };

  const handleEditClick = (order: MaintenanceOrder) => {
    setEditingOrder(order);
    setActiveTab(WorkspaceTab.MAINTENANCE);
  };

  const handleCancelEdit = () => {
    setEditingOrder(null);
    setActiveTab(WorkspaceTab.HISTORY);
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden relative">
      {/* Backdrop para fechar o menu ao clicar fora */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar Industrial Retrátil (Drawer) */}
      <nav 
        className={`fixed top-0 left-0 h-full w-72 bg-slate-900 border-r border-slate-800 flex flex-col p-4 z-50 transition-transform duration-300 ease-in-out shadow-2xl ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between mb-10 px-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center font-bold text-2xl shadow-lg shadow-orange-600/20 shrink-0 text-white">M</div>
            <div className="overflow-hidden whitespace-nowrap">
              <span className="font-bold text-lg block leading-none">Industrial</span>
              <span className="text-xs text-slate-500 font-mono text-ellipsis uppercase">Gemini v2.5</span>
            </div>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(false)}
            className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="space-y-3 flex-1">
          {Object.values(WorkspaceTab).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                if (tab !== WorkspaceTab.MAINTENANCE) setEditingOrder(null);
                setIsSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 rounded-2xl transition-all duration-200 p-4 ${
                activeTab === tab 
                ? 'bg-orange-600/10 text-orange-400 border border-orange-600/30 shadow-lg shadow-orange-600/5' 
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
              }`}
            >
              <TabIcon type={tab} />
              <span className="font-semibold whitespace-nowrap overflow-hidden text-ellipsis">{tab}</span>
            </button>
          ))}
        </div>

        <div className="mt-auto p-4 bg-slate-800/30 rounded-2xl border border-slate-700/30 overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 font-bold uppercase">Status Operacional</span>
            <span className="w-2 h-2 bg-green-500 rounded-full shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
          </div>
          <p className="text-[10px] text-slate-400 leading-tight">
            Monitoramento em tempo real ativo.
          </p>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-slate-950 overflow-hidden">
        <header className="h-20 border-b border-slate-800 flex items-center justify-between px-6 md:px-10 bg-slate-900/30 backdrop-blur-xl shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-3 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl transition-all shadow-lg active:scale-95 group"
            >
              <svg className="w-6 h-6 group-hover:text-orange-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-3">
              <TabIcon type={activeTab} />
              <span className="hidden sm:inline">{editingOrder ? 'Editando OS' : activeTab}</span>
              <span className="sm:hidden">{editingOrder ? 'Edit' : activeTab.split(' ')[0]}</span>
            </h2>
          </div>
          
          <div className="flex items-center gap-4">
             <div className="text-right mr-4 hidden sm:block">
                <p className="text-xs text-slate-500 font-bold uppercase tracking-tighter">Ordens de Serviço</p>
                <p className="text-lg font-mono font-bold text-orange-500 leading-none">{orders.length}</p>
             </div>
             <div className="h-10 w-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center shadow-inner">
                <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
             </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          {activeTab === WorkspaceTab.MAINTENANCE && (
            <MaintenanceForm 
              onSave={saveOrder} 
              onUpdate={updateOrder} 
              editingOrder={editingOrder} 
              onCancel={handleCancelEdit}
            />
          )}
          {activeTab === WorkspaceTab.HISTORY && (
            <MaintenanceHistory 
              orders={orders} 
              onUpdate={updateOrder} 
              onEdit={handleEditClick}
            />
          )}
          {activeTab === WorkspaceTab.ANALYTICS && <AnalyticsDashboard orders={orders} />}
        </div>
      </main>
    </div>
  );
};

const TabIcon: React.FC<{ type: WorkspaceTab }> = ({ type }) => {
  switch (type) {
    case WorkspaceTab.MAINTENANCE:
      return <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
    case WorkspaceTab.HISTORY:
      return <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>;
    case WorkspaceTab.ANALYTICS:
      return <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>;
    default:
      return null;
  }
};

export default App;
