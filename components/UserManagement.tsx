
import React, { useState } from 'react';
import { UserProfile, RegionalType } from '../types';
import { REGIONAIS } from '../constants';
import { StorageService } from '../services/storage';

interface UserManagementProps {
  profiles: UserProfile[];
  onUpdateProfile: (email: string, role: 'ADMIN' | 'GERENTE' | 'SOLICITANTE', regional?: RegionalType) => void;
  onAddUser: (email: string, fullName: string, role?: 'ADMIN' | 'GERENTE' | 'SOLICITANTE', regional?: RegionalType) => void;
  handleDeleteUser: (userId: string) => void;
  onToggleStatus: (email: string) => void;
  currentUserEmail: string;
}

const ToggleSwitch: React.FC<{ active: boolean; onClick: () => void; disabled?: boolean }> = ({ active, onClick, disabled }) => (
  <button
    onClick={(e) => {
      e.stopPropagation();
      if (!disabled) onClick();
    }}
    disabled={disabled}
    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-[#00529b] focus:ring-offset-2 ${
      active ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]' : 'bg-gray-300'
    } ${disabled ? 'opacity-20 cursor-not-allowed' : 'cursor-pointer hover:scale-105 active:scale-95'}`}
  >
    <span
      className={`${
        active ? 'translate-x-6' : 'translate-x-1'
      } inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ease-in-out shadow-md`}
    />
  </button>
);

const UserManagement: React.FC<UserManagementProps> = ({ profiles, onUpdateProfile, onAddUser, handleDeleteUser, onToggleStatus, currentUserEmail }) => {
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'ADMIN' | 'GERENTE' | 'SOLICITANTE'>('SOLICITANTE');
  const [newRegional, setNewRegional] = useState<RegionalType | ''>('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!newName.trim() || !newEmail.trim()) {
      setError('Informe nome e e-mail para cadastrar.');
      return;
    }

    if (!newEmail.toLowerCase().endsWith('@mv.com.br')) {
      setError('Apenas e-mails corporativos @mv.com.br são aceitos.');
      return;
    }

    if (newRole === 'GERENTE' && !newRegional) {
      setError('Gerentes devem possuir uma regional vinculada.');
      return;
    }

    if (profiles.some(p => p.email.toLowerCase() === newEmail.toLowerCase())) {
      setError('Este e-mail já possui um perfil cadastrado.');
      return;
    }

    onAddUser(newEmail.toLowerCase(), newName.trim(), newRole, newRole === 'GERENTE' ? (newRegional as RegionalType) : undefined);
    setNewEmail('');
    setNewName('');
    setNewRole('SOLICITANTE');
    setNewRegional('');
  };

  const handleToggleStatus = (email: string) => {
    onToggleStatus(email);
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'bg-red-50 text-red-600 border-red-100';
      case 'GERENTE': return 'bg-purple-50 text-purple-600 border-purple-100';
      default: return 'bg-blue-50 text-blue-600 border-blue-100';
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Formulário de Cadastro Administrativo */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-8">
        <div className="flex items-center space-x-3 mb-8">
          <div className="bg-[#00529b]/10 p-2 rounded-xl">
            <svg className="w-5 h-5 text-[#00529b]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>
          </div>
          <div>
            <h3 className="text-xs font-black text-[#00529b] uppercase tracking-widest leading-none">Gestão de Colaboradores</h3>
            <p className="text-[9px] text-gray-400 font-bold uppercase mt-1">Controle de acesso e privilégios</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-[9px] font-black text-gray-400 uppercase ml-1">Nome Completo</label>
              <input
                type="text"
                placeholder="Ex: João Silva"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-[#00529b] outline-none text-sm font-bold transition-all"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[9px] font-black text-gray-400 uppercase ml-1">E-mail @mv.com.br</label>
              <input
                type="email"
                placeholder="colaborador@mv.com.br"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-[#00529b] outline-none text-sm font-bold transition-all"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[9px] font-black text-gray-400 uppercase ml-1">Tipo de Perfil</label>
              <select
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-[#00529b] outline-none text-sm font-bold"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as any)}
              >
                <option value="SOLICITANTE">Solicitante</option>
                <option value="GERENTE">Gerente Regional</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full bg-[#00529b] hover:bg-[#003d73] text-white font-black px-6 py-3.5 rounded-xl transition-all shadow-lg text-[10px] uppercase tracking-widest active:scale-95"
              >
                Registrar Acesso
              </button>
            </div>
          </div>

          {newRole === 'GERENTE' && (
            <div className="animate-fade-in lg:w-1/4 space-y-1">
              <label className="text-[9px] font-black text-purple-600 uppercase ml-1">Regional Vinculada</label>
              <select
                required
                className="w-full px-4 py-3 bg-purple-50 border border-purple-100 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none text-sm font-bold text-purple-900"
                value={newRegional}
                onChange={(e) => setNewRegional(e.target.value as RegionalType)}
              >
                <option value="">Selecione...</option>
                {REGIONAIS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-500 px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest text-center animate-shake">
              {error}
            </div>
          )}
        </form>
      </div>

      {/* Tabela de Perfis */}
      <div className="bg-white rounded-[2rem] shadow-xl border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 bg-gray-50/30">
          <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Base de Usuários Ativos e Inativos</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-white">
                <th className="px-8 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">Colaborador</th>
                <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">E-mail Corporativo</th>
                <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">Nível / Regional</th>
                <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest text-center">Status Acesso</th>
                <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {profiles.sort((a, b) => a.fullName.localeCompare(b.fullName)).map((p) => {
                const isActive = p.status !== 'inactive';
                const isSelf = p.email.toLowerCase() === currentUserEmail.toLowerCase();
                
                return (
                  <tr key={p.email} className={`transition-all hover:bg-gray-50/50 ${!isActive ? 'opacity-50 grayscale' : ''}`}>
                    <td className="px-8 py-4">
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-[10px] text-white ${isActive ? 'bg-[#00529b]' : 'bg-gray-400'}`}>
                          {p.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-xs font-black text-gray-800 tracking-tight">{p.fullName}</div>
                          {isSelf && <span className="text-[8px] font-black text-blue-500 uppercase tracking-widest">Você</span>}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-[11px] font-bold text-gray-500">{p.email}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col space-y-1">
                        <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border w-fit ${getRoleBadge(p.role)}`}>
                          {p.role}
                        </span>
                        {p.regional && (
                          <span className="text-[8px] font-bold text-gray-400 uppercase truncate max-w-[150px]">{p.regional}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col items-center space-y-2">
                        <ToggleSwitch 
                          active={isActive} 
                          onClick={() => handleToggleStatus(p.email)} 
                          disabled={isSelf}
                        />
                        <span className={`text-[8px] font-black uppercase tracking-widest ${isActive ? 'text-green-600' : 'text-gray-400'}`}>
                          {isActive ? 'Ativo' : 'Bloqueado'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-center">
                        <button
                          onClick={() => handleDeleteUser(p.id)}
                          disabled={isSelf}
                          className={`p-2 rounded-lg transition-all ${
                            isSelf 
                              ? 'text-gray-200 cursor-not-allowed' 
                              : 'text-red-400 hover:bg-red-50 hover:text-red-600 active:scale-90'
                          }`}
                          title="Excluir Usuário"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {profiles.length === 0 && (
          <div className="p-12 text-center">
            <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest italic">Nenhum perfil registrado na base</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserManagement;
