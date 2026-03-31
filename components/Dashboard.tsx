
import React, { useMemo, useState } from 'react';
import { PresentationRequest } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from 'recharts';
import MapaSolicitacoes from './MapaSolicitacoes';
import { formatToBrasilia } from '../date-utils';

interface DashboardProps {
  title: string;
  requests: PresentationRequest[];
  showRequester?: boolean;
  onSelectRequest: (request: PresentationRequest) => void;
  onClearAll?: () => void;
}

const COLORS = ['#00529b', '#0074d9', '#39cccc', '#3d9970', '#2ecc40', '#ff851b', '#ff4136'];

const Dashboard: React.FC<DashboardProps> = ({ 
  title, 
  requests, 
  showRequester, 
  onSelectRequest, 
  onClearAll 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState('');

  const formatDateTime = (dateStr: string) => {
    return formatToBrasilia(dateStr);
  };

  const years = useMemo(() => {
    const yearsSet = new Set<string>();
    requests.forEach(r => {
      const year = new Date(r.createdAt).getFullYear().toString();
      yearsSet.add(year);
    });
    return Array.from(yearsSet).sort((a, b) => b.localeCompare(a));
  }, [requests]);

  const stats = useMemo(() => {
    if (requests.length === 0) return null;

    const byRegion = requests.reduce((acc, curr) => {
      acc[curr.regional] = (acc[curr.regional] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byProduct = requests.reduce((acc, curr) => {
      const prod = curr.produtos === 'Outro' ? curr.outroProduto || 'Outro' : curr.produtos;
      acc[prod] = (acc[prod] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const unreadCount = requests.filter(r => !r.readBy || r.readBy.length === 0).length;

    return {
      regionData: Object.entries(byRegion).map(([name, value]) => ({ name, value })),
      productData: Object.entries(byProduct).map(([name, value]) => ({ name, value })),
      unreadCount
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    return requests.filter(r => {
      const searchStr = searchTerm.toLowerCase();
      const matchesSearch = 
        r.municipio.toLowerCase().includes(searchStr) ||
        r.userName.toLowerCase().includes(searchStr) ||
        r.id.toLowerCase().includes(searchStr) ||
        r.regional.toLowerCase().includes(searchStr);
      
      const year = new Date(r.createdAt).getFullYear().toString();
      const matchesYear = selectedYear === '' || year === selectedYear;

      return matchesSearch && matchesYear;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [requests, searchTerm, selectedYear]);

  if (requests.length === 0) {
    return (
      <div className="bg-white rounded-[3rem] shadow-sm border p-20 text-center animate-fade-in">
        <div className="w-24 h-24 bg-gray-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6 transform rotate-12">
          <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        </div>
        <h3 className="text-2xl font-black text-gray-800 uppercase tracking-tight">Sem solicitações</h3>
        <p className="text-gray-400 font-bold uppercase text-[10px] tracking-widest mt-2">Aguardando novos registros na base de dados</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 animate-fade-in">
      {/* KPIs Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#00529b] p-8 rounded-[2.5rem] shadow-xl text-white flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
             <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM7 10h2v7H7zm4-3h2v10h-2zm4 6h2v4h-2z"/></svg>
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Demandas Totais</span>
          <div className="mt-4 flex items-end space-x-3">
            <h3 className="text-5xl font-black leading-none">{requests.length}</h3>
            <span className="text-[10px] font-black uppercase bg-white/20 px-2 py-1 rounded-lg backdrop-blur-md mb-1">Total</span>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col justify-between relative overflow-hidden group">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Não Visualizadas</span>
          <div className="mt-4 flex items-end space-x-3">
            <h3 className={`text-5xl font-black leading-none ${(stats?.unreadCount || 0) > 0 ? 'text-blue-600' : 'text-gray-300'}`}>
              {stats?.unreadCount || 0}
            </h3>
            <span className="text-[10px] font-black uppercase bg-gray-50 text-gray-400 px-2 py-1 rounded-lg border border-gray-100 mb-1">Novas</span>
          </div>
          {(stats?.unreadCount || 0) > 0 && (
            <div className="absolute top-4 right-4 w-3 h-3 bg-blue-500 rounded-full animate-ping"></div>
          )}
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col justify-between group">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Cidades</span>
          <div className="mt-4 flex items-end space-x-3">
            <h3 className="text-5xl font-black leading-none text-gray-800">
              {new Set(requests.map(r => r.municipio)).size}
            </h3>
            <span className="text-[10px] font-black uppercase bg-gray-50 text-gray-400 px-2 py-1 rounded-lg border border-gray-100 mb-1">Municípios</span>
          </div>
        </div>
      </div>

      {/* Mapa de Calor e Marcadores */}
      {showRequester && (
        <div className="animate-fade-in">
          <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 ml-1">Distribuição Geográfica de Demandas</h3>
          <MapaSolicitacoes requests={requests} />
        </div>
      )}

      {/* Analytics Charts */}
      {showRequester && stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Volume por Regional</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.regionData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="name" hide />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#999' }} />
                  <Tooltip 
                    cursor={{fill: '#f8fafc'}}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '10px', fontWeight: 'bold' }}
                  />
                  <Bar dataKey="value" fill="#00529b" radius={[4, 4, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Mix de Produtos</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.productData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {stats.productData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '10px', fontWeight: 'bold' }}
                  />
                  <Legend 
                    verticalAlign="bottom" 
                    height={36} 
                    iconType="circle" 
                    wrapperStyle={{ fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase', paddingTop: '20px' }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Filters & Table Section */}
      <div className="bg-white rounded-[2.5rem] shadow-xl border border-gray-100 overflow-hidden">
        <div className="p-8 border-b border-gray-50 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-[#00529b] uppercase tracking-tight">{title}</h2>
            <p className="text-[9px] text-gray-400 font-black uppercase tracking-widest mt-1">Explorando histórico de solicitações</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <select
              className="pl-4 pr-10 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-[10px] font-black uppercase focus:ring-4 focus:ring-[#00529b]/5 outline-none transition-all appearance-none min-w-[120px] text-gray-500"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
            >
              <option value="">Todos os Anos</option>
              {years.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>

            <div className="relative">
              <input
                type="text"
                placeholder="PESQUISAR..."
                className="pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-[10px] font-black uppercase focus:ring-4 focus:ring-[#00529b]/5 outline-none w-full md:w-64 transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <svg className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 transform -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {onClearAll && (
              <button 
                onClick={() => window.confirm('Limpar TODOS os registros?') && onClearAll()}
                className="p-2.5 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition-all"
                title="Limpar Base de Dados"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-8 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">Protocolo / Data</th>
                <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">Município / UF</th>
                {showRequester && (
                  <>
                    <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">Solicitante / Regional</th>
                    <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">Telefone (Exec. Contas)</th>
                  </>
                )}
                <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">Datas Solicitadas</th>
                <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest text-center">Interesse</th>
                <th className="px-8 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredRequests.map((r) => {
                const isUnread = !r.readBy || r.readBy.length === 0;
                return (
                  <tr 
                    key={r.id} 
                    className={`transition-all group ${
                      isUnread 
                        ? 'bg-blue-50/60 hover:bg-blue-100/60' 
                        : 'hover:bg-gray-50/80'
                    }`}
                  >
                    <td className="px-8 py-5">
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          {isUnread && (
                            <div className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(59,130,246,0.8)] border-2 border-white"></div>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-black text-gray-800 tracking-tight">{r.id}</span>
                            {isUnread && (
                              <span className="text-[7px] font-black bg-blue-600 text-white px-1.5 py-0.5 rounded shadow-sm animate-bounce">NOVO</span>
                            )}
                          </div>
                          <div className="text-[9px] text-gray-400 font-bold uppercase mt-0.5">{formatDateTime(r.createdAt)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="text-xs font-bold text-gray-700">{r.municipio}</div>
                      <div className="text-[9px] text-gray-400 font-black uppercase mt-0.5">{r.estado} | {Number(r.habitantes).toLocaleString('pt-BR')} Hab.</div>
                    </td>
                    {showRequester && (
                      <>
                        <td className="px-6 py-5">
                          <div className="text-xs font-bold text-[#00529b]">{r.userName}</div>
                          <div className="text-[9px] text-gray-400 font-black uppercase mt-0.5 truncate max-w-[150px]">{r.regional}</div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="text-xs font-bold text-gray-700">{r.telefone}</div>
                        </td>
                      </>
                    )}
                    <td className="px-6 py-5">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className={`w-1.5 h-1.5 rounded-full ${isUnread ? 'bg-blue-600' : 'bg-blue-400'}`}></span>
                          <span className={`text-[9px] font-bold uppercase ${isUnread ? 'text-blue-800' : 'text-gray-600'}`}>1ª: {formatDateTime(r.agendamento1)}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-gray-300"></span>
                          <span className="text-[9px] font-bold text-gray-400 uppercase">2ª: {formatDateTime(r.agendamento2)}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col items-center">
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border whitespace-nowrap ${
                          isUnread 
                            ? 'bg-blue-600 text-white border-blue-700' 
                            : 'bg-blue-50 text-blue-700 border-blue-100'
                        }`}>
                          {r.produtos === 'Outro' ? r.outroProduto : r.produtos}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <button 
                        onClick={() => onSelectRequest(r)}
                        className={`p-2 rounded-lg transition-all shadow-sm group-hover:scale-110 border ${
                          isUnread 
                            ? 'bg-blue-600 text-white border-blue-700 hover:bg-blue-700' 
                            : 'bg-white text-[#00529b] border-blue-50 hover:bg-[#00529b] hover:text-white'
                        }`}
                        title="Ver Detalhes"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {filteredRequests.length === 0 && (
          <div className="p-12 text-center text-gray-400">
            <p className="text-[10px] font-black uppercase tracking-widest italic">Nenhum resultado para os filtros aplicados</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
