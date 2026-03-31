import React, { useState, useEffect } from 'react';
import 'leaflet/dist/leaflet.css';
import emailjs from '@emailjs/browser';
import { User, PresentationRequest, RegionalType, UserProfile } from './types';
import { StorageService } from './services/storage';
import { ADMIN_EMAILS, REGIONAIS } from './constants';
import { formatDateOnlyBrasilia, formatTimeOnlyBrasilia, formatToBrasilia } from './date-utils';
import Layout from './components/Layout';
import RequestForm from './components/RequestForm';
import Dashboard from './components/Dashboard';
import UserManagement from './components/UserManagement';
import RequestSuccess from './components/RequestSuccess';
import RequestDetail from './components/RequestDetail';

const NavButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 text-xs font-black uppercase tracking-widest transition-all rounded-xl ${
      active 
        ? 'bg-[#00529b] text-white shadow-md' 
        : 'text-gray-400 hover:text-gray-600'
    }`}
  >
    {children}
  </button>
);

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(StorageService.getUser());
  const [requests, setRequests] = useState<PresentationRequest[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [view, setView] = useState<string>(''); 
  const [lastRequest, setLastRequest] = useState<PresentationRequest | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<PresentationRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Login States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginName, setLoginName] = useState('');
  const [loginRole, setLoginRole] = useState<'SOLICITANTE' | 'GERENTE' | 'ADMIN'>('SOLICITANTE');
  const [loginRegional, setLoginRegional] = useState<RegionalType | ''>('');
  const [loginError, setLoginError] = useState('');
  const [isProfileRecognized, setIsProfileRecognized] = useState(false);

  // Validação de e-mail em tempo real (@mv.com.br)
  const isMVEmail = loginEmail.toLowerCase().trim().endsWith('@mv.com.br');

  // Fetch data on mount
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [fetchedRequests, fetchedProfiles] = await Promise.all([
          StorageService.getRequests(),
          StorageService.getAllProfiles()
        ]);
        setRequests(fetchedRequests);
        setUsers(Object.values(fetchedProfiles));
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // Reconhecimento de perfil existente para facilitar o login
  useEffect(() => {
    const emailLower = loginEmail.toLowerCase().trim();
    if (emailLower.endsWith('@mv.com.br')) {
      const checkProfile = async () => {
        const existingProfile = await StorageService.getProfile(emailLower);
        if (existingProfile) {
          setLoginName(existingProfile.fullName);
          setLoginRole(existingProfile.role);
          if (existingProfile.regional) setLoginRegional(existingProfile.regional);
          setIsProfileRecognized(true);
        } else {
          setIsProfileRecognized(false);
        }
      };
      checkProfile();
    } else {
      setIsProfileRecognized(false);
    }
  }, [loginEmail]);

  // Controle de Visualização Baseado em Perfil
  useEffect(() => {
    if (user) {
      if (user.role === 'ADMIN' || user.role === 'GERENTE') {
        if (!['dashboard', 'users', 'request-detail'].includes(view)) {
          setView('dashboard');
        }
      } else {
        if (!['form', 'user-dashboard', 'request-success', 'request-detail'].includes(view)) {
          setView('form');
        }
      }
    }
  }, [user, view]);

  // Refresh data when view changes
  useEffect(() => {
    if (!user) return;

    const refreshData = async () => {
      if (view === 'user-dashboard') {
        const myRequests = await StorageService.getRequests(user.email);
        setRequests(myRequests);
      } else if (view === 'dashboard') {
        const allRequests = await StorageService.getRequests();
        setRequests(allRequests);
      }
    };

    refreshData();
  }, [view, user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const email = loginEmail.toLowerCase().trim();
    
    // REQUISITO: Aceitar apenas e-mails @mv.com.br
    if (!email.endsWith('@mv.com.br')) {
      setLoginError('Acesso restrito: Utilize apenas seu e-mail corporativo @mv.com.br');
      return;
    }

    if (!loginName.trim()) {
      setLoginError('Por favor, informe seu nome completo.');
      return;
    }

    if (loginRole === 'GERENTE' && !loginRegional) {
      setLoginError('Gerentes Regionais devem selecionar sua regional de atuação.');
      return;
    }

    const existingProfile = await StorageService.getProfile(email);
    
    // Verificação de Status: Se a conta estiver inativa, nega o acesso
    if (existingProfile && existingProfile.status === 'inactive') {
      setLoginError('Esta conta foi desativada pela administração. Entre em contato para reativar.');
      return;
    }

    // Validação de privilégios Administrativos
    if (loginRole === 'ADMIN') {
      const isAuthorizedAdmin = existingProfile?.role === 'ADMIN' || ADMIN_EMAILS.includes(email);
      if (!isAuthorizedAdmin) {
        setLoginError('Este e-mail não possui permissões de Administrador.');
        return;
      }
    }

    const loggedUser: User = { 
      id: email,
      email, 
      fullName: loginName.trim(), 
      role: loginRole,
      regional: loginRole === 'GERENTE' ? (loginRegional as RegionalType) : undefined,
      status: existingProfile?.status || 'active'
    };
    
    StorageService.setUser(loggedUser);
    await StorageService.saveProfile(email, loggedUser.fullName!, loginRole, loggedUser.regional);
    const allProfiles = await StorageService.getAllProfiles();
    setUsers(Object.values(allProfiles));
    setUser(loggedUser);
  };

  const handleLogout = () => {
    StorageService.setUser(null);
    setUser(null);
    setLoginEmail('');
    setLoginName('');
    setLoginRole('SOLICITANTE');
    setLoginRegional('');
    setView('');
  };

  const handleSaveRequest = async (request: PresentationRequest) => {
    await StorageService.saveRequest(request);
    const updatedRequests = await StorageService.getRequests();
    setRequests(updatedRequests);
    setLastRequest(request);
    setView('request-success');
    sendEmailNotification(request);
  };

  const sendEmailNotification = async (data: PresentationRequest) => {
    // Coletar e-mails: Solicitante + Todos os ADMINs
    const profiles = await StorageService.getAllProfiles();
    const adminEmails = Object.values(profiles)
      .filter(p => p.role === 'ADMIN' && p.status === 'active')
      .map(p => p.email);
    
    const recipients = Array.from(new Set([data.userId, ...adminEmails]));
    const recipientsString = recipients.join(', ');

    console.log('Iniciando tentativa de envio para:', recipientsString);
    console.log('Dados do Estado/Regional:', data.estado, data.regional);

    const templateParams = {
      solicitante: data.userName,
      municipio: data.municipio,
      estado: data.estado,
      regional: data.regional,
      telefone: data.telefone,
      // Novas chaves corrigidas conforme solicitado:
      data_1: formatDateOnlyBrasilia(data.agendamento1),
      hora_1: data.horario1 || formatTimeOnlyBrasilia(data.agendamento1),
      data_2: formatDateOnlyBrasilia(data.agendamento2),
      hora_2: data.horario2 || formatTimeOnlyBrasilia(data.agendamento2),
      dores: data.dores || data.principaisDores || 'Não informadas',
      produto: data.produtos === 'Outro' ? data.outroProduto : data.produtos,
      // String com e-mails separados por vírgula
      to_email: recipientsString
    };

    emailjs.send(
      'service_tfqyoi3',
      'template_xxwu96c',
      templateParams,
      'nxVrGC5z8S_Vi-rAv'
    ).then(
      (response) => {
        alert(`SUCESSO: E-mail enviado para: ${recipientsString}! Status: ` + response.status);
        console.log('Sucesso:', response);
      },
      (err) => {
        alert('ERRO NO EMAILJS: ' + JSON.stringify(err));
        console.error('Falha detalhada:', err);
      }
    );
  };

  const handleSelectRequest = async (request: PresentationRequest) => {
    setSelectedRequest(request);
    if (user?.role === 'ADMIN' || user?.role === 'GERENTE') {
      await StorageService.markRequestAsRead(request.id, user.email);
      const updatedRequests = await StorageService.getRequests();
      setRequests(updatedRequests);
    }
    setView('request-detail');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-[#00529b] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest animate-pulse">Carregando Portal...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Layout user={null} onLogout={() => {}} totalRequests={requests.length}>
        <div className="max-w-xl mx-auto mt-12 animate-fade-in px-4">
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl border border-gray-100 relative overflow-hidden">
            {/* Decoração Visual */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#00529b]/5 rounded-bl-[100%]"></div>
            
            <div className="text-center mb-10 relative z-10">
              <div className="inline-block bg-[#00529b] text-white font-black text-4xl px-6 py-2 rounded-2xl mb-4 shadow-xl">MV</div>
              <h2 className="text-2xl font-black text-gray-800 uppercase tracking-tight">Portal de Demandas</h2>
              <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.3em] mt-2">Vertical Saúde Pública</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6 relative z-10">
              <div className="space-y-2">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">E-mail Corporativo</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder="nome.sobrenome@mv.com.br"
                    className={`w-full px-6 py-4 bg-gray-50 border rounded-2xl focus:ring-4 outline-none transition-all text-sm font-bold shadow-inner ${
                      isMVEmail 
                        ? 'border-green-200 focus:ring-green-500/10 focus:border-green-500' 
                        : 'border-gray-200 focus:ring-[#00529b]/10 focus:border-[#00529b]'
                    }`}
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                  />
                  {isMVEmail && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-green-500 animate-fade-in">
                       <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                    </div>
                  )}
                </div>
              </div>

              {isMVEmail && (
                <div className="space-y-6 animate-fade-in">
                  <div className="space-y-2">
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nome Completo</label>
                    <input
                      type="text"
                      required
                      placeholder="Como deseja ser chamado?"
                      className="w-full px-6 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-[#00529b]/10 focus:border-[#00529b] outline-none transition-all text-sm font-bold shadow-sm"
                      value={loginName}
                      onChange={(e) => setLoginName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-4">
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Nível de Acesso</label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => setLoginRole('SOLICITANTE')}
                        className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all ${loginRole === 'SOLICITANTE' ? 'bg-blue-50 border-[#00529b] shadow-lg ring-1 ring-[#00529b]' : 'bg-white border-gray-100 hover:border-gray-200'}`}
                      >
                         <span className={`text-[10px] font-black uppercase tracking-tight ${loginRole === 'SOLICITANTE' ? 'text-[#00529b]' : 'text-gray-400'}`}>Solicitante</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setLoginRole('GERENTE')}
                        className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all ${loginRole === 'GERENTE' ? 'bg-purple-50 border-purple-600 shadow-lg ring-1 ring-purple-600' : 'bg-white border-gray-100 hover:border-gray-200'}`}
                      >
                        <span className={`text-[10px] font-black uppercase tracking-tight ${loginRole === 'GERENTE' ? 'text-purple-600' : 'text-gray-400'}`}>Gerente</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setLoginRole('ADMIN')}
                        className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all ${loginRole === 'ADMIN' ? 'bg-red-50 border-red-600 shadow-lg ring-1 ring-red-600' : 'bg-white border-gray-100 hover:border-gray-200'}`}
                      >
                        <span className={`text-[10px] font-black uppercase tracking-tight ${loginRole === 'ADMIN' ? 'text-red-600' : 'text-gray-400'}`}>Admin</span>
                      </button>
                    </div>
                  </div>

                  {loginRole === 'GERENTE' && (
                    <div className="space-y-2 animate-fade-in">
                      <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Regional de Atuação</label>
                      <select
                        required
                        className="w-full px-6 py-4 bg-purple-50 border border-purple-200 rounded-2xl focus:ring-4 outline-none transition-all text-sm font-bold text-purple-900"
                        value={loginRegional}
                        onChange={(e) => setLoginRegional(e.target.value as RegionalType)}
                      >
                        <option value="">Selecione...</option>
                        {REGIONAIS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                  )}

                  {loginError && (
                    <div className="bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest text-center animate-shake">
                      {loginError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full bg-[#00529b] hover:bg-[#003d73] text-white font-black py-5 rounded-2xl shadow-xl transition-all uppercase tracking-widest text-xs active:scale-95"
                  >
                    {isProfileRecognized ? 'Acessar Portal' : 'Criar Conta e Acessar'}
                  </button>
                </div>
              )}

              {!isMVEmail && loginEmail.length > 5 && (
                <p className="text-[10px] font-black text-red-400 text-center uppercase tracking-[0.2em] animate-pulse">
                  Acesso Restrito ao Domínio @mv.com.br
                </p>
              )}
            </form>
          </div>
          <p className="text-center text-[10px] text-gray-400 font-black uppercase tracking-[0.4em] mt-12">
            MV Informática &copy; {new Date().getFullYear()}
          </p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout user={user} onLogout={handleLogout} totalRequests={requests.length}>
      <div className="space-y-8">
        <nav className="flex items-center space-x-2 bg-white p-1.5 rounded-2xl border shadow-sm w-fit print:hidden">
          {(user.role === 'ADMIN' || user.role === 'GERENTE') ? (
            <>
              <NavButton active={view === 'dashboard'} onClick={() => setView('dashboard')}>Visão de Gestão</NavButton>
              {user.role === 'ADMIN' && (
                <NavButton active={view === 'users'} onClick={() => setView('users')}>Colaboradores</NavButton>
              )}
            </>
          ) : (
            <>
              <NavButton active={view === 'form'} onClick={() => setView('form')}>Nova Demanda</NavButton>
              <NavButton active={view === 'user-dashboard'} onClick={() => setView('user-dashboard')}>Minhas Demandas</NavButton>
            </>
          )}
        </nav>

        <div className="animate-fade-in">
          {view === 'form' && <RequestForm user={user} onSubmit={handleSaveRequest} />}
          {view === 'user-dashboard' && <Dashboard title="Minhas Solicitações" requests={requests} onSelectRequest={handleSelectRequest} />}
          {view === 'dashboard' && (
            <Dashboard 
              title={user.role === 'GERENTE' ? `Regional: ${user.regional}` : "Gestão Comercial Global"} 
              requests={user.role === 'GERENTE' ? requests.filter(r => r.regional === user.regional) : requests} 
              showRequester 
              onSelectRequest={handleSelectRequest} 
              onClearAll={user.role === 'ADMIN' ? async () => { await StorageService.clearAllRequests(); setRequests([]); } : undefined} 
            />
          )}
          {view === 'users' && user.role === 'ADMIN' && (
            <UserManagement 
              profiles={users} 
              currentUserEmail={user.email} 
              onUpdateProfile={async (email, role, regional) => { 
                await StorageService.updateProfileRole(email, role, regional); 
                const allProfiles = await StorageService.getAllProfiles();
                setUsers(Object.values(allProfiles));
                const allRequests = await StorageService.getRequests();
                setRequests(allRequests); 
              }} 
              onAddUser={async (email, fullName, role, regional) => {
                await StorageService.saveProfile(email, fullName, role, regional);
                const allProfiles = await StorageService.getAllProfiles();
                setUsers(Object.values(allProfiles));
              }} 
              handleDeleteUser={async (userId) => { 
                console.log('Tentando excluir usuário:', userId);
                await StorageService.deleteProfile(userId); // userId is email here
                const allProfiles = await StorageService.getAllProfiles();
                setUsers(Object.values(allProfiles));
                const allRequests = await StorageService.getRequests();
                setRequests(allRequests); 
              }}
              onToggleStatus={async (email) => {
                await StorageService.toggleProfileStatus(email);
                const allProfiles = await StorageService.getAllProfiles();
                setUsers(Object.values(allProfiles));
              }}
            />
          )}
          {view === 'request-success' && lastRequest && <RequestSuccess request={lastRequest} onClose={() => setView('user-dashboard')} />}
          {view === 'request-detail' && selectedRequest && <RequestDetail request={selectedRequest} onBack={() => setView(user.role !== 'SOLICITANTE' ? 'dashboard' : 'user-dashboard')} />}
        </div>
      </div>
    </Layout>
  );
};

export default App;