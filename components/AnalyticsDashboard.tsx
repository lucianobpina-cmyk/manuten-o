
import React from 'react';
import { MaintenanceOrder } from '../types';

interface Props {
  orders: MaintenanceOrder[];
}

const AnalyticsDashboard: React.FC<Props> = ({ orders }) => {
  // Helper para converter string de hora "HH:MM" para número decimal
  const parseHoursToDecimal = (hourStr: string): number => {
    if (hourStr.includes('+')) return 12.5; // Valor simbólico para 12h+
    const parts = hourStr.split(':');
    if (parts.length === 2) {
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      return h + (m / 60);
    }
    return 0;
  };

  const totalHours = orders.reduce((acc, curr) => acc + parseHoursToDecimal(curr.estimatedHours), 0);
  
  const sectorCount = orders.reduce((acc: any, curr) => {
    acc[curr.sector] = (acc[curr.sector] || 0) + 1;
    return acc;
  }, {});

  const topSectors = Object.entries(sectorCount).sort((a: any, b: any) => b[1] - a[1]).slice(0, 5);

  return (
    <div className="p-10 space-y-10">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-xl">
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-2">Total de Ordens</p>
          <p className="text-4xl font-mono font-bold text-orange-500">{orders.length}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-xl">
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-2">Volume de Horas</p>
          <p className="text-4xl font-mono font-bold text-indigo-500">{totalHours.toFixed(1)}h</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-xl">
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-2">Sindicância de Peças</p>
          <p className="text-4xl font-mono font-bold text-green-500">
            {orders.filter(o => o.parts && o.parts.length > 0).length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-xl">
          <h3 className="text-slate-100 font-bold mb-6 flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-orange-500 rounded-full"></span>
            Ordens por Setor
          </h3>
          <div className="space-y-4">
            {topSectors.length > 0 ? topSectors.map(([sector, count]: any) => (
              <div key={sector}>
                <div className="flex justify-between text-xs font-bold mb-2">
                  <span className="text-slate-400">{sector}</span>
                  <span className="text-orange-500">{count} OS</span>
                </div>
                <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div 
                    className="bg-orange-600 h-full rounded-full" 
                    style={{ width: `${(count / orders.length) * 100}%` }}
                  ></div>
                </div>
              </div>
            )) : (
              <p className="text-sm text-slate-600">Sem dados para exibir.</p>
            )}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-xl flex flex-col items-center justify-center text-center">
          <svg className="w-16 h-16 text-indigo-600/30 mb-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" /></svg>
          <h3 className="text-slate-100 font-bold mb-2">Predição Ativa</h3>
          <p className="text-xs text-slate-500 max-w-[250px]">
            O Gemini está processando as descrições dos problemas para identificar falhas recorrentes por setor.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
