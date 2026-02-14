
import React, { useState } from 'react';
import { MaintenanceOrder } from '../types';

interface Props {
  orders: MaintenanceOrder[];
  onUpdate: (order: MaintenanceOrder) => void;
  onEdit: (order: MaintenanceOrder) => void;
}

type StatusFilter = 'all' | 'pending' | 'completed';

interface PreviewMedia {
  type: 'photo' | 'video';
  url: string;
}

const MaintenanceHistory: React.FC<Props> = ({ orders, onUpdate, onEdit }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [previewMedia, setPreviewMedia] = useState<PreviewMedia | null>(null);

  const toggleStatus = (order: MaintenanceOrder) => {
    const newStatus = order.status === 'completed' ? 'pending' : 'completed';
    onUpdate({ ...order, status: newStatus });
  };

  const shareViaWhatsApp = async (order: MaintenanceOrder) => {
    const dateStr = new Date(order.timestamp).toLocaleString('pt-BR');
    const partsList = order.parts.length > 0 
      ? order.parts.map(p => `   • ${p.description} (Cód: ${p.code})`).join('\n') 
      : '   (Nenhuma peça solicitada)';

    const message = 
      `*📋 RELATÓRIO TÉCNICO DE MANUTENÇÃO*\n` +
      `_${dateStr}_\n\n` +
      `*📍 IDENTIFICAÇÃO*\n` +
      `• Equipamento: ${order.equipment}\n` +
      `• Setor: ${order.sector}\n\n` +
      `*🛠️ DIAGNÓSTICO*\n` +
      `"${order.problem}"\n\n` +
      `*👷 RECURSOS*\n` +
      `• Técnico: ${order.labor}\n` +
      `• Período: ${order.period}\n` +
      `• Previsão: ${order.estimatedHours}\n\n` +
      `*📦 PEÇAS E MATERIAIS*\n` +
      `${partsList}\n\n` +
      `_Enviado via Monitor Industrial Gemini_`;

    if (navigator.share) {
      try {
        const files: File[] = [];
        for (let i = 0; i < order.photos.length; i++) {
          try {
            const res = await fetch(order.photos[i]);
            const blob = await res.blob();
            files.push(new File([blob], `foto_${i + 1}.jpg`, { type: 'image/jpeg' }));
          } catch (e) {
            console.error("Erro ao processar foto:", e);
          }
        }

        const shareData: ShareData = {
          title: `Relatório Técnico - ${order.equipment}`,
          text: message,
          files: files.length > 0 ? files : undefined
        };

        if (navigator.canShare && navigator.canShare(shareData)) {
          await navigator.share(shareData);
          return; 
        }
      } catch (err) {
        console.warn("Compartilhamento nativo falhou:", err);
      }
    }

    const encodedText = encodeURIComponent(message);
    window.open(`https://wa.me/?text=${encodedText}`, '_blank');
  };

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.sector.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         o.equipment.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 md:p-10 space-y-8 relative">
      <div className="max-w-4xl mx-auto sticky top-0 z-10 pt-2 pb-6 bg-slate-950/90 backdrop-blur-md space-y-4">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <svg className="w-5 h-5 text-slate-500 group-focus-within:text-orange-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input 
            type="text" 
            placeholder="Buscar por setor ou equipamento..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 focus:border-orange-500/50 rounded-2xl pl-12 pr-6 py-4 outline-none transition-all shadow-xl placeholder:text-slate-600 text-slate-200"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          <button 
            onClick={() => setStatusFilter('all')}
            className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
              statusFilter === 'all' 
                ? 'bg-orange-600/10 border-orange-600/50 text-orange-400' 
                : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
          >
            Todos
          </button>
          <button 
            onClick={() => setStatusFilter('pending')}
            className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
              statusFilter === 'pending' 
                ? 'bg-yellow-600/10 border-yellow-600/50 text-yellow-500' 
                : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
          >
            Pendentes
          </button>
          <button 
            onClick={() => setStatusFilter('completed')}
            className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
              statusFilter === 'completed' 
                ? 'bg-green-600/10 border-green-600/50 text-green-500' 
                : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
          >
            Concluídos
          </button>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="h-[50vh] flex flex-col items-center justify-center text-slate-600">
          <svg className="w-16 h-16 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="text-lg font-medium">Nenhum registro encontrado para este filtro.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 max-w-4xl mx-auto">
          {filteredOrders.map((order) => (
            <div key={order.id} className="bg-slate-900 border border-slate-800 rounded-[2rem] overflow-hidden hover:border-orange-500/20 transition-all group shadow-2xl">
              <div className="p-8 pb-0 flex flex-wrap justify-between items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase border tracking-widest ${
                      order.status === 'completed' 
                        ? 'bg-green-600/10 text-green-400 border-green-600/20' 
                        : 'bg-yellow-600/10 text-yellow-400 border-yellow-600/20'
                    }`}>
                      {order.status === 'completed' ? 'Concluída' : 'Pendente'}
                    </span>
                    <h3 className="text-2xl font-black text-slate-100 group-hover:text-orange-500 transition-colors">{order.equipment}</h3>
                  </div>
                  <div className="flex items-center gap-2 text-slate-400 font-bold uppercase tracking-tighter text-xs">
                    <svg className="w-4 h-4 text-orange-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                    {order.sector}
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => shareViaWhatsApp(order)}
                    className="flex items-center gap-2 bg-[#25D366] hover:bg-[#1EBE57] text-white px-5 py-3 rounded-xl transition-all font-black text-[10px] uppercase tracking-widest active:scale-95 shadow-lg shadow-[#25D366]/20"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 448 512"><path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-5.5-2.8-23.4-8.6-44.6-27.4-16.4-14.7-27.6-32.8-30.8-38.3-3.2-5.6-.3-8.6 2.5-11.4 2.5-2.5 5.5-6.5 8.3-9.7 2.8-3.3 3.7-5.5 5.5-9.2 1.9-3.7 1-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 13.3 5.7 23.6 9.2 31.7 11.7 13.3 4.2 25.4 3.6 35.1 2.2 10.8-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/></svg>
                    WhatsApp {order.photos.length > 0 ? `+${order.photos.length}` : ''}
                  </button>
                  <div className="text-right">
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em] mb-0.5">Data de Registro</p>
                    <p className="text-xs text-slate-300 font-mono font-bold">{new Date(order.timestamp).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>

              <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-10">
                <div className="space-y-6">
                  <div>
                    <h4 className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em] mb-3 flex items-center gap-2">
                      <span className="w-1 h-3 bg-orange-600 rounded-full"></span>
                      Diagnóstico Técnico
                    </h4>
                    <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/40 p-5 rounded-2xl border border-slate-800/40 shadow-inner italic">
                      "{order.problem}"
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-950/20 p-4 rounded-2xl border border-slate-800/40">
                       <p className="text-[9px] text-slate-500 font-black uppercase mb-1">Técnico</p>
                       <p className="text-xs font-bold text-slate-300 truncate">{order.labor}</p>
                    </div>
                    <div className="bg-slate-950/20 p-4 rounded-2xl border border-slate-800/40">
                       <p className="text-[9px] text-slate-500 font-black uppercase mb-1">Previsão</p>
                       <p className="text-xs font-bold text-slate-300">{order.estimatedHours}</p>
                    </div>
                  </div>

                  <div className="bg-slate-950/30 p-5 rounded-2xl border border-slate-800/40">
                    <h4 className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em] mb-4">Peças Solicitadas</h4>
                    <div className="space-y-2">
                      {order.parts.map((p, i) => (
                        <div key={i} className="text-[11px] text-slate-300 flex justify-between items-center bg-slate-900/40 px-3 py-2 rounded-lg border border-slate-800/30">
                          <span className="font-medium">{p.description}</span>
                          <span className="font-mono text-orange-500 font-black px-2 py-0.5 bg-orange-500/10 rounded">{p.code}</span>
                        </div>
                      ))}
                      {order.parts.length === 0 && <span className="text-xs text-slate-600 italic px-1">Sem requisição de peças</span>}
                    </div>
                  </div>
                </div>

                <div className="space-y-8">
                  {order.photos.length > 0 && (
                    <div>
                      <h4 className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                        <span className="w-1 h-3 bg-indigo-600 rounded-full"></span>
                        Evidências Fotográficas
                      </h4>
                      <div className="grid grid-cols-3 gap-4">
                        {order.photos.map((src, i) => (
                          <div key={i} className="aspect-square rounded-2xl overflow-hidden border-2 border-slate-800/50 group/photo relative shadow-lg">
                            <img 
                              src={src} 
                              className="w-full h-full object-cover transition-transform duration-500 group-hover/photo:scale-125 cursor-pointer" 
                              alt="Evidência" 
                              onClick={() => setPreviewMedia({ type: 'photo', url: src })}
                            />
                            <div className="absolute inset-0 bg-orange-600/10 opacity-0 group-hover/photo:opacity-100 transition-opacity pointer-events-none flex items-center justify-center">
                              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {order.videos && order.videos.length > 0 && (
                    <div>
                      <h4 className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                        <span className="w-1 h-3 bg-indigo-600 rounded-full"></span>
                        Registro em Vídeo
                      </h4>
                      <div className="aspect-video rounded-3xl overflow-hidden border-2 border-slate-800 bg-black shadow-2xl relative group/video">
                        <video src={order.videos[0]} className="w-full h-full object-contain" />
                        <div 
                          className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/video:opacity-100 transition-opacity cursor-pointer z-10"
                          onClick={() => setPreviewMedia({ type: 'video', url: order.videos[0] })}
                        >
                          <div className="bg-indigo-600 p-4 rounded-full shadow-2xl transform scale-75 group-hover/video:scale-100 transition-transform">
                            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                          </div>
                        </div>
                        <div className="absolute top-3 left-3 bg-indigo-600 text-[8px] font-black px-2 py-0.5 rounded text-white uppercase tracking-widest shadow-lg">MOV</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="bg-slate-950/40 px-8 py-4 border-t border-slate-800/50 flex justify-between items-center">
                 <div className="flex gap-4">
                    <button 
                      onClick={() => toggleStatus(order)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all font-black text-[10px] uppercase tracking-widest border ${
                        order.status === 'completed'
                          ? 'bg-yellow-600/10 text-yellow-500 border-yellow-600/20 hover:bg-yellow-600 hover:text-white'
                          : 'bg-green-600/10 text-green-500 border-green-600/20 hover:bg-green-600 hover:text-white'
                      }`}
                    >
                      {order.status === 'completed' ? (
                        <>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                          Reabrir OS
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                          Concluir OS
                        </>
                      )}
                    </button>
                    
                    <button 
                      onClick={() => onEdit(order)}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-indigo-600 text-slate-400 hover:text-white transition-all font-black text-[10px] uppercase tracking-widest border border-slate-700 hover:border-indigo-500"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      Editar Dados
                    </button>
                 </div>
                 <span className="text-[9px] text-slate-600 font-black uppercase tracking-[0.3em] hidden sm:block">Sistema de Registro Unificado Industrial</span>
                 <div className="flex gap-2">
                   <span className={`w-2 h-2 rounded-full ${order.status === 'completed' ? 'bg-green-500' : 'bg-yellow-500 animate-pulse'}`}></span>
                   <span className="w-2 h-2 rounded-full bg-slate-700"></span>
                   <span className="w-2 h-2 rounded-full bg-slate-700"></span>
                 </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {previewMedia && (
        <div 
          className="fixed inset-0 z-[200] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-4 md:p-10 animate-in fade-in duration-300"
          onClick={() => setPreviewMedia(null)}
        >
          <button 
            className="absolute top-6 right-6 p-4 bg-slate-800/50 hover:bg-red-600 text-white rounded-full transition-colors shadow-2xl z-[210]"
            onClick={() => setPreviewMedia(null)}
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
          
          <div 
            className="relative w-full max-w-6xl max-h-[90vh] flex items-center justify-center animate-in zoom-in-95 duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            {previewMedia.type === 'photo' ? (
              <img src={previewMedia.url} className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl border border-slate-800" alt="Fullscreen View" />
            ) : (
              <video src={previewMedia.url} controls autoPlay className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl bg-black border border-slate-800" />
            )}
            
            <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-3">
               <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] bg-slate-900 px-4 py-2 rounded-full border border-slate-800">Visualização de Evidência Industrial</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaintenanceHistory;
