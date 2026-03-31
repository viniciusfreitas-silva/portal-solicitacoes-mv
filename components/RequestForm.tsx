
import React, { useState, useEffect, useCallback } from 'react';
import { User, ProductType, RegionalType, SystemMVType, PartnerSolutionType, PresentationRequest } from '../types';
import { REGIONAIS, PRODUTOS, SISTEMAS, ESTADOS, SOLUCOES_PARCEIROS } from '../constants';
import { GoogleGenAI } from "@google/genai";

interface RequestFormProps {
  user: User;
  onSubmit: (request: PresentationRequest) => void;
}

const RequestForm: React.FC<RequestFormProps> = ({ user, onSubmit }) => {
  const [formData, setFormData] = useState({
    municipio: '',
    estado: '',
    habitantes: '',
    possuiSistema: 'Não' as SystemMVType,
    principaisDores: '',
    regional: '' as unknown as RegionalType,
    agendamento1: '',
    agendamento2: '',
    telefone: '',
    produtos: 'ATENÇÃO BÁSICA (SIGSS)' as ProductType,
    outroProduto: '',
    solucoesParceiros: [] as PartnerSolutionType[]
  });

  const [isFetchingPop, setIsFetchingPop] = useState(false);

  // Função para buscar população (agora automática)
  const fetchPopulation = useCallback(async (cidade: string, uf: string) => {
    if (!cidade || cidade.length < 3 || !uf) return;

    setIsFetchingPop(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Qual é a população total exata do município de ${cidade} - ${uf} de acordo com o Censo 2022 do IBGE? 
      Responda APENAS o número puro, sem pontos, vírgulas ou qualquer texto.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });

      const popText = response.text?.trim().replace(/\D/g, '');
      if (popText && popText.length > 0) {
        setFormData(prev => ({ ...prev, habitantes: popText }));
      }
    } catch (error) {
      console.error('Erro ao consultar população automaticamente:', error);
    } finally {
      setIsFetchingPop(false);
    }
  }, []);

  // Efeito de Debounce para busca automática
  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.municipio.length >= 3 && formData.estado) {
        fetchPopulation(formData.municipio, formData.estado);
      }
    }, 800); // Aguarda 800ms após parar de digitar

    return () => clearTimeout(timer);
  }, [formData.municipio, formData.estado, fetchPopulation]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 11) value = value.slice(0, 11);
    
    let formattedValue = '';
    if (value.length > 0) {
      formattedValue = '(' + value.slice(0, 2);
      if (value.length > 2) {
        formattedValue += ') ' + value.slice(2, 7);
        if (value.length > 7) {
          formattedValue += '-' + value.slice(7, 11);
        }
      }
    }
    setFormData(prev => ({ ...prev, telefone: formattedValue }));
  };

  const handleCheckboxChange = (solucao: PartnerSolutionType) => {
    setFormData(prev => {
      const current = prev.solucoesParceiros;
      const updated = current.includes(solucao)
        ? current.filter(s => s !== solucao)
        : [...current, solucao];
      return { ...prev, solucoesParceiros: updated };
    });
  };

  const generateMVId = () => {
    const year = new Date().getFullYear();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `MV-${year}-${random}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.regional) {
      alert('Por favor, selecione a Regional / Vertical / Parceiro para prosseguir.');
      return;
    }

    const phoneDigits = formData.telefone.replace(/\D/g, '');
    if (phoneDigits.length < 11) {
      alert('Por favor, informe um telefone válido com DDD e 9 dígitos (Ex: (11) 99999-9999).');
      return;
    }

    const request: PresentationRequest = {
      ...formData,
      id: generateMVId(),
      userId: user.email,
      userName: user.fullName || user.email,
      agendamento1: formData.agendamento1 ? `${formData.agendamento1}Z` : '',
      agendamento2: formData.agendamento2 ? `${formData.agendamento2}Z` : '',
      createdAt: new Date().toISOString()
    };

    onSubmit(request);
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden animate-fade-in">
      <div className="bg-[#00529b] px-8 py-6 flex items-center justify-between">
        <div>
          <h2 className="text-white font-black text-xl uppercase tracking-tight">Nova Solicitação</h2>
          <p className="text-blue-100 text-[10px] font-black uppercase tracking-widest mt-1">Vertical Saúde Pública</p>
        </div>
        <div className="hidden sm:block bg-white/10 px-4 py-2 rounded-xl border border-white/20">
          <span className="text-white text-[10px] font-black uppercase tracking-widest">Preenchimento Inteligente Ativo</span>
        </div>
      </div>
      
      <form onSubmit={handleSubmit} className="p-8 md:p-12 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
          
          <div className="md:col-span-2 space-y-4">
            <h3 className="text-xs font-black text-[#00529b] uppercase tracking-[0.2em] border-b pb-2">1. Dados do Solicitante</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Solicitante Responsável</label>
                <input
                  type="text"
                  readOnly
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-3.5 text-gray-500 font-bold text-sm outline-none cursor-not-allowed shadow-inner"
                  value={user.fullName || user.email}
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Regional / Vertical / Parceiro *</label>
                <select
                  name="regional"
                  required
                  className="w-full border border-gray-200 bg-white rounded-2xl px-5 py-3.5 focus:ring-2 focus:ring-[#00529b] outline-none text-sm font-bold text-gray-700 shadow-sm transition-all"
                  value={formData.regional as string}
                  onChange={handleChange}
                >
                  <option value="">Escolha a Regional / Parceiro...</option>
                  {REGIONAIS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Telefone para Contato (do Executivo de Contas) *</label>
                <input
                  type="text"
                  name="telefone"
                  required
                  placeholder="(DD) 99999-9999"
                  className="w-full border border-gray-200 bg-white rounded-2xl px-5 py-3.5 focus:ring-2 focus:ring-[#00529b] outline-none text-sm font-bold text-gray-700 shadow-sm transition-all"
                  value={formData.telefone}
                  onChange={handlePhoneChange}
                />
              </div>
            </div>
          </div>

          <div className="md:col-span-2 space-y-4">
            <h3 className="text-xs font-black text-[#00529b] uppercase tracking-[0.2em] border-b pb-2">2. Localidade e Cliente</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Município *</label>
                <input
                  name="municipio"
                  required
                  type="text"
                  className="w-full border border-gray-200 rounded-2xl px-5 py-3.5 focus:ring-2 focus:ring-[#00529b] outline-none text-sm font-bold text-gray-700 shadow-sm"
                  value={formData.municipio}
                  onChange={handleChange}
                  placeholder="Ex: Recife"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Estado *</label>
                <select
                  name="estado"
                  required
                  className="w-full border border-gray-200 rounded-2xl px-5 py-3.5 focus:ring-2 focus:ring-[#00529b] outline-none text-sm font-bold text-gray-700 shadow-sm bg-white"
                  value={formData.estado}
                  onChange={handleChange}
                >
                  <option value="">UF</option>
                  {ESTADOS.map(uf => <option key={uf} value={uf}>{uf}</option>)}
                </select>
              </div>

              <div className="relative">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Habitantes (Auto) *</label>
                <div className="relative">
                  <input
                    name="habitantes"
                    required
                    type="number"
                    readOnly={isFetchingPop}
                    placeholder={isFetchingPop ? "Consultando..." : "Total de habitantes"}
                    className={`w-full border border-gray-200 rounded-2xl px-5 py-3.5 focus:ring-2 focus:ring-[#00529b] outline-none text-sm font-bold text-gray-700 shadow-sm transition-all ${isFetchingPop ? 'bg-blue-50 border-blue-200' : ''}`}
                    value={formData.habitantes}
                    onChange={handleChange}
                  />
                  {isFetchingPop && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2">
                      <svg className="animate-spin h-4 w-4 text-[#00529b]" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                      </svg>
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-3">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Já possui sistema MV?</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {SISTEMAS.map(s => (
                    <label key={s} className={`flex items-center p-4 border rounded-2xl cursor-pointer transition-all ${formData.possuiSistema === s ? 'bg-blue-50 border-[#00529b] shadow-md ring-1 ring-[#00529b]' : 'hover:bg-gray-50 border-gray-100'}`}>
                      <input
                        type="radio"
                        name="possuiSistema"
                        className="hidden"
                        value={s}
                        checked={formData.possuiSistema === s}
                        onChange={handleChange}
                      />
                      <span className={`text-[10px] font-black uppercase text-center w-full leading-tight ${formData.possuiSistema === s ? 'text-[#00529b]' : 'text-gray-400'}`}>
                        {s}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-2 space-y-4">
            <h3 className="text-xs font-black text-[#00529b] uppercase tracking-[0.2em] border-b pb-2">3. Escopo Comercial</h3>
            <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Principais dores do cliente *</label>
                <textarea
                  name="principaisDores"
                  required
                  rows={4}
                  className="w-full border border-gray-200 rounded-3xl px-6 py-4 focus:ring-2 focus:ring-[#00529b] outline-none text-sm font-medium text-gray-700 shadow-sm resize-none bg-gray-50/50 italic"
                  value={formData.principaisDores}
                  onChange={handleChange}
                  placeholder="Quais problemas o cliente espera que a MV resolva?"
                ></textarea>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">qual produto da saúde pública você busca apresentação?</label>
                  <div className="space-y-2">
                    {PRODUTOS.map(prod => (
                      <label key={prod} className={`flex items-center px-4 py-3 border rounded-xl cursor-pointer transition-all ${formData.produtos === prod ? 'bg-[#00529b] border-[#00529b] text-white shadow-lg' : 'bg-white border-gray-100 text-gray-600 hover:border-gray-200'}`}>
                        <input
                          type="radio"
                          name="produtos"
                          className="hidden"
                          value={prod}
                          checked={formData.produtos === prod}
                          onChange={handleChange}
                        />
                        <span className="text-[10px] font-black uppercase tracking-tight">{prod}</span>
                      </label>
                    ))}
                  </div>
                  {formData.produtos === 'Outro' && (
                    <input
                      type="text"
                      name="outroProduto"
                      required
                      placeholder="Qual produto?"
                      className="w-full mt-3 border border-gray-200 rounded-xl px-4 py-2 text-sm font-bold text-gray-700 outline-none focus:ring-2 focus:ring-[#00529b]"
                      value={formData.outroProduto}
                      onChange={handleChange}
                    />
                  )}
                </div>

                <div className="space-y-6">
                   <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">Soluções Adicionais (Parceiros)</label>
                    <div className="space-y-2">
                      {SOLUCOES_PARCEIROS.map(sol => (
                        <label key={sol} className={`flex items-center px-4 py-3 border rounded-xl cursor-pointer transition-all ${formData.solucoesParceiros.includes(sol) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white border-gray-100 text-gray-600 hover:border-gray-200'}`}>
                          <input
                            type="checkbox"
                            className="hidden"
                            checked={formData.solucoesParceiros.includes(sol)}
                            onChange={() => handleCheckboxChange(sol)}
                          />
                          <span className="text-[10px] font-black uppercase tracking-tight">{sol}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">Datas Sugeridas</label>
                    <div className="grid grid-cols-1 gap-4">
                      <input
                        name="agendamento1"
                        required
                        type="datetime-local"
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-xs font-bold text-gray-700 outline-none focus:ring-2 focus:ring-[#00529b]"
                        value={formData.agendamento1}
                        onChange={handleChange}
                      />
                      <input
                        name="agendamento2"
                        required
                        type="datetime-local"
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-xs font-bold text-gray-700 outline-none focus:ring-2 focus:ring-[#00529b]"
                        value={formData.agendamento2}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-10 border-t flex flex-col sm:flex-row items-center justify-between gap-6">
          <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest italic">* Preenchimento obrigatório</p>
          <button
            type="submit"
            className="w-full sm:w-auto bg-[#00529b] hover:bg-[#003d73] text-white font-black px-12 py-4 rounded-2xl transition-all shadow-xl active:scale-95 flex items-center justify-center space-x-3 uppercase tracking-widest text-xs"
          >
            <span>Enviar Solicitação</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
          </button>
        </div>
      </form>
    </div>
  );
};

export default RequestForm;
