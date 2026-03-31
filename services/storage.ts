
import { PresentationRequest, User, UserProfile, RegionalType } from '../types';
import { ADMIN_EMAILS } from '../constants';
import { supabase } from './supabase';

const KEYS = {
  USER: 'mv_auth_user'
};

export const StorageService = {
  // Session management (still using localStorage for persistence of the logged-in user)
  getUser: (): User | null => {
    const data = localStorage.getItem(KEYS.USER);
    return data ? JSON.parse(data) : null;
  },

  setUser: (user: User | null) => {
    if (user) {
      const userWithId = { ...user, id: user.id || user.email };
      localStorage.setItem(KEYS.USER, JSON.stringify(userWithId));
    } else {
      localStorage.removeItem(KEYS.USER);
    }
  },

  // Profiles (Supabase)
  saveProfile: async (email: string, fullName: string, role?: 'ADMIN' | 'GERENTE' | 'SOLICITANTE', regional?: RegionalType) => {
    const { data: existing } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', email)
      .single();
    
    let finalRole: 'ADMIN' | 'GERENTE' | 'SOLICITANTE' = role || (existing?.role as any) || (ADMIN_EMAILS.includes(email.toLowerCase()) ? 'ADMIN' : 'SOLICITANTE');
    
    const profileData = { 
      id: email,
      email, 
      fullName: fullName, 
      role: finalRole,
      regional: regional || existing?.regional,
      status: existing?.status || 'active'
    };

    const { error } = await supabase
      .from('profiles')
      .upsert(profileData);

    if (error) {
      console.error('Error saving profile:', error);
      alert('Erro ao salvar perfil: ' + error.message);
    }
  },

  updateProfileRole: async (email: string, role: 'ADMIN' | 'GERENTE' | 'SOLICITANTE', regional?: RegionalType) => {
    const updateData: any = { role };
    if (regional) updateData.regional = regional;

    const { error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('email', email);

    if (error) {
      console.error('Error updating profile role:', error);
      alert('Erro ao atualizar cargo: ' + error.message);
    }
  },

  toggleProfileStatus: async (email: string) => {
    const { data: profile } = await supabase
      .from('profiles')
      .select('status')
      .eq('email', email)
      .single();

    if (profile) {
      const newStatus = profile.status === 'active' ? 'inactive' : 'active';
      const { error } = await supabase
        .from('profiles')
        .update({ status: newStatus })
        .eq('email', email);
      
      if (error) {
        console.error('Error toggling profile status:', error);
        alert('Erro ao alterar status: ' + error.message);
      }
    }
  },

  deleteProfile: async (email: string) => {
    const { error } = await supabase
      .from('profiles')
      .delete()
      .eq('email', email);
    
    if (error) {
      console.error('Error deleting profile:', error);
      alert('Erro ao excluir perfil: ' + error.message);
    }
  },

  getProfile: async (email: string): Promise<UserProfile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', email)
      .single();
    
    if (error && error.code !== 'PGRST116') {
      console.error('Error getting profile:', error);
    }
    
    return data || null;
  },

  getAllProfiles: async (): Promise<Record<string, UserProfile>> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*');
    
    if (error) {
      console.error('Error getting all profiles:', error);
      return {};
    }

    const profiles: Record<string, UserProfile> = {};
    data.forEach(p => {
      profiles[p.email] = p;
    });
    return profiles;
  },

  // Requests (Supabase)
  getRequests: async (userEmail?: string): Promise<PresentationRequest[]> => {
    let query = supabase
      .from('solicitacoes')
      .select('*');
    
    if (userEmail) {
      query = query.eq('userId', userEmail);
    }

    const { data, error } = await query.order('createdAt', { ascending: false });
    
    if (error) {
      console.error('Error getting requests:', error);
      return [];
    }

    return (data || []).map(item => ({
      id: item.protocolo || 'MV-UNKNOWN',
      userId: item.userId || item.userName || 'unknown',
      userName: item.userName || 'Usuário Desconhecido',
      municipio: item.municipio || '',
      estado: item.estado || '',
      habitantes: item.habitantes || '0',
      possuiSistema: item.possuiSistema || 'Não',
      principaisDores: item.principaisDores || '',
      regional: item.regional || 'REGIONAL NORTE',
      agendamento1: item.agendamento_1 || '',
      agendamento2: item.agendamento_2 || '',
      produtos: Array.isArray(item.produtos) ? item.produtos[0] : (item.produtos || 'Outro'),
      outroProduto: item.outro_produto || '',
      solucoesParceiros: item.solucoes_parceiros || [],
      telefone: item.telefone || '',
      createdAt: item.createdAt || new Date().toISOString(),
      readBy: item.readBy || []
    }));
  },

  saveRequest: async (request: PresentationRequest) => {
    const { data, error } = await supabase
      .from('solicitacoes')
      .insert([{
        protocolo: request.id,
        userId: request.userId,
        userName: request.userName,
        municipio: request.municipio,
        estado: request.estado,
        habitantes: request.habitantes,
        possuiSistema: request.possuiSistema,
        principaisDores: request.principaisDores,
        regional: request.regional,
        agendamento_1: request.agendamento1 || null,
        agendamento_2: request.agendamento2 || null,
        produtos: [request.produtos],
        outro_produto: request.outroProduto || '',
        solucoes_parceiros: request.solucoesParceiros || [],
        telefone: request.telefone,
        createdAt: request.createdAt
      }])
      .select();
    
    if (error) {
      console.error('Erro no Supabase:', error);
      alert('Erro no Supabase: ' + error.message);
    } else {
      console.log('Dados salvos com sucesso:', data);
    }
  },

  deleteRequest: async (requestId: string) => {
    const { error } = await supabase
      .from('solicitacoes')
      .delete()
      .eq('protocolo', requestId);
    
    if (error) {
      console.error('Error deleting request:', error);
      alert('Erro ao excluir solicitação: ' + error.message);
    }
  },

  clearAllRequests: async () => {
    const { error } = await supabase
      .from('solicitacoes')
      .delete()
      .neq('protocolo', '0'); // Delete all
    
    if (error) {
      console.error('Error clearing requests:', error);
      alert('Erro ao limpar solicitações: ' + error.message);
    }
  },

  markRequestAsRead: async (requestId: string, userEmail: string) => {
    const { data: request } = await supabase
      .from('solicitacoes')
      .select('readBy')
      .eq('protocolo', requestId)
      .single();

    if (request) {
      const readBy = request.readBy || [];
      if (!readBy.includes(userEmail)) {
        const { error } = await supabase
          .from('solicitacoes')
          .update({ readBy: [...readBy, userEmail] })
          .eq('protocolo', requestId);
        
        if (error) {
          console.error('Error marking request as read:', error);
          alert('Erro ao marcar como lido: ' + error.message);
        }
      }
    }
  }
};
