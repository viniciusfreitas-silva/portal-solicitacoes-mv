import React from 'react';
import { User } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  user: User | null;
  onLogout: () => void;
  totalRequests?: number;
}

const Layout: React.FC<LayoutProps> = ({ children, user, onLogout, totalRequests = 0 }) => {
  const getRoleBadge = (role: string) => {
    switch(role) {
      case 'ADMIN': return 'bg-red-500';
      case 'GERENTE': return 'bg-purple-600';
      default: return 'bg-blue-600';
    }
  };

  const getRoleName = (role: string) => {
    switch(role) {
      case 'ADMIN': return 'Administrador';
      case 'GERENTE': return 'Gerente Regional';
      default: return 'Solicitante';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="bg-[#00529b] text-white shadow-lg sticky top-0 z-50 print:hidden">
        <div className="container mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="bg-white p-2 rounded-2xl shadow-md transform -rotate-3 hover:rotate-0 transition-transform cursor-pointer">
              <span className="text-[#00529b] font-black text-2xl tracking-tighter">MV</span>
            </div>
            <div className="flex flex-col">
              <h1 className="text-base font-black uppercase tracking-tight leading-none">Portal de Demandas</h1>
              <p className="text-[9px] font-bold uppercase tracking-[0.3em] mt-1 text-blue-200">Vertical Saúde Pública</p>
            </div>
          </div>

          <div className="flex items-center space-x-6">
            {/* Contador Global Estratégico */}
            <div className="hidden md:flex items-center space-x-3 bg-white/10 px-4 py-2 rounded-2xl border border-white/20 backdrop-blur-sm">
              <div className="relative">
                <div className="w-2 h-2 rounded-full bg-green-400"></div>
                <div className="absolute inset-0 w-2 h-2 rounded-full bg-green-400 animate-ping"></div>
              </div>
              <div className="flex flex-col">
                <span className="text-[8px] font-black uppercase tracking-widest text-blue-100 opacity-70">Total Demandas</span>
                <span className="text-sm font-black leading-none">{totalRequests.toLocaleString('pt-BR')}</span>
              </div>
            </div>

            {user && (
              <div className="flex items-center space-x-4 pl-6 border-l border-white/10">
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-black uppercase tracking-tight">{user.fullName || user.email}</p>
                  <div className="flex items-center justify-end space-x-2 mt-1">
                    <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded shadow-sm ${getRoleBadge(user.role)}`}>
                      {getRoleName(user.role)}
                    </span>
                    {user.regional && (
                      <span className="text-[8px] font-black uppercase text-blue-200 opacity-60">
                        {user.regional}
                      </span>
                    )}
                  </div>
                </div>
                
                <button
                  onClick={onLogout}
                  className="p-2.5 bg-white/10 hover:bg-red-500 rounded-xl transition-all group shadow-sm border border-white/5"
                  title="Sair do Sistema"
                >
                  <svg className="w-5 h-5 text-white group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-grow container mx-auto px-4 py-8 relative">
        {children}
      </main>

      <footer className="bg-white border-t border-gray-100 py-8 print:hidden">
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <span className="bg-[#00529b] text-white font-black text-xs px-2 py-1 rounded">MV</span>
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Tecnologia que Salva Vidas</span>
          </div>
          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest text-center">
            &copy; {new Date().getFullYear()} MV Informática - Vertical Saúde Pública - Acesso Restrito
          </p>
          <div className="flex space-x-4 grayscale opacity-50">
             {/* Logo placeholders/icons can go here */}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;