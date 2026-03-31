
import React, { useEffect, useState, useRef } from 'react';
import { PresentationRequest } from '../types';
import { GoogleGenAI } from "@google/genai";
import { StorageService } from '../services/storage';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { formatToBrasilia } from '../date-utils';

interface RequestSuccessProps {
  request: PresentationRequest;
  onClose: () => void;
}

interface NotificationStatus {
  email: string;
  role: string;
  status: 'pending' | 'sending' | 'sent';
}

const RequestSuccess: React.FC<RequestSuccessProps> = ({ request, onClose }) => {
  const [aiMessage, setAiMessage] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [progress, setProgress] = useState(0);
  const [notifications, setNotifications] = useState<NotificationStatus[]>([]);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const initialized = useRef(false);
  const pdfTemplateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const runFlow = async () => {
      // 1. Preparar lista de notificações (Apenas Solicitante e Administradores)
      const allProfiles = await StorageService.getAllProfiles();
      const profiles = Object.values(allProfiles);
      
      // Destinatários: Apenas o Solicitante + Admins (Removemos os Gerentes Regionais conforme solicitado)
      const adminEmails = profiles.filter(p => p.role === 'ADMIN').map(p => p.email);
      
      const uniqueRecipients = Array.from(new Set([request.userId, ...adminEmails]));
      
      const initialNotifications: NotificationStatus[] = uniqueRecipients.map(email => {
        const profile = profiles.find(p => p.email === email);
        let roleLabel = 'Solicitante';
        if (profile?.role === 'ADMIN') roleLabel = 'Gestão Central';
        
        return {
          email,
          role: roleLabel,
          status: 'pending'
        };
      });
      setNotifications(initialNotifications);

      // 2. Gerar Conteúdo com Gemini
      const firstName = request.userName.split(' ')[0];
      const fallbackMessage = `Solicitação de apresentação para ${request.municipio}/${request.estado} recebida com sucesso. Protocolo: ${request.id}.`;
      
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompt = `Gere um E-MAIL PROFISSIONAL de confirmação para uma solicitação comercial.
        Destinatário: ${firstName}
        Município/UF: ${request.municipio}/${request.estado}
        Protocolo: ${request.id}
        Regional: ${request.regional}
        Produto: ${request.produtos === 'Outro' ? request.outroProduto : request.produtos}
        Opções de Agendamento:
        1ª Opção: ${formatToBrasilia(request.agendamento1)}
        2ª Opção: ${formatToBrasilia(request.agendamento2)}
        
        Regras:
        1. Gere um Assunto Curto e um Corpo de E-mail.
        2. Tom: Corporativo MV, formal e eficiente.
        3. Formato da resposta: JSON com chaves "subject" e "body".
        4. Assine como: Agente Mercado e Cliente - MV Saúde Pública.`;
        
        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: prompt,
          config: { responseMimeType: "application/json" }
        });
        
        const data = JSON.parse(response.text || '{}');
        setAiMessage(data.body || fallbackMessage);
        setEmailSubject(data.subject || `Confirmação de Solicitação MV: ${request.id}`);
      } catch (error) {
        setAiMessage(fallbackMessage);
        setEmailSubject(`Protocolo MV: ${request.id}`);
      }

      // 3. Simular Disparos Automáticos
      for (let i = 0; i < initialNotifications.length; i++) {
        setNotifications(prev => prev.map((n, idx) => idx === i ? { ...n, status: 'sending' } : n));
        await new Promise(r => setTimeout(r, 600));
        setNotifications(prev => prev.map((n, idx) => idx === i ? { ...n, status: 'sent' } : n));
        setProgress(Math.round(((i + 1) / initialNotifications.length) * 100));
      }
    };

    runFlow();
  }, [request]);

  const handleDownloadPDF = async () => {
    if (!pdfTemplateRef.current) return;
    setIsGeneratingPDF(true);
    try {
      await new Promise(r => setTimeout(r, 500));
      const canvas = await html2canvas(pdfTemplateRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Protocolo_MV_${request.municipio}.pdf`);
    } catch (error) {
      alert('Erro ao gerar PDF.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in pb-12 space-y-6">
      <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
        <div className="bg-[#00529b] p-10 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <svg className="w-32 h-32 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
          </div>
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-md">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Protocolo Registrado</h2>
          <p className="text-blue-100 text-[10px] font-bold mt-1 tracking-[0.2em] uppercase opacity-80">Notificação Gerencial Enviada</p>
        </div>

        <div className="p-8 md:p-10 grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="space-y-6">
            <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 shadow-inner min-h-[150px] flex items-center">
              {aiMessage ? (
                <p className="text-gray-700 text-sm leading-relaxed font-medium italic">
                  "{aiMessage.substring(0, 200)}..."
                </p>
              ) : (
                <div className="flex items-center space-x-3 text-gray-400">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg>
                  <span className="text-xs font-black uppercase tracking-widest">Processando e-mail...</span>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <button
                onClick={handleDownloadPDF}
                disabled={isGeneratingPDF}
                className="w-full bg-white border-2 border-gray-100 hover:border-[#00529b] text-gray-700 hover:text-[#00529b] font-black py-4 rounded-2xl transition-all uppercase tracking-widest text-[10px] flex items-center justify-center space-x-3 disabled:opacity-50"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                <span>{isGeneratingPDF ? 'Processando PDF...' : 'Baixar Protocolo PDF'}</span>
              </button>
              
              <button
                onClick={onClose}
                className="w-full bg-[#00529b] hover:bg-[#003d73] text-white font-black py-4 rounded-2xl transition-all uppercase tracking-widest text-[10px] shadow-lg"
              >
                Finalizar
              </button>
            </div>
          </div>

          <div className="bg-gray-50/50 rounded-2xl border p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-black text-[#00529b] uppercase tracking-widest">Fluxo de Stakeholders</h3>
              <span className="text-[10px] font-black text-blue-400">{progress}%</span>
            </div>

            <div className="space-y-3">
              {notifications.map((notif, idx) => (
                <div key={idx} className="bg-white p-3 rounded-xl border border-gray-100 flex items-center justify-between shadow-sm">
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${notif.status === 'sent' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                      {notif.status === 'sent' ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                      )}
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-[9px] font-black text-gray-800 leading-none truncate w-32">{notif.email}</p>
                      <p className="text-[8px] font-bold text-gray-400 uppercase mt-1">{notif.role}</p>
                    </div>
                  </div>
                  <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-md ${notif.status === 'sent' ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-400'}`}>
                    {notif.status === 'sent' ? 'OK' : '...'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="fixed -left-[9999px] top-0">
        <div ref={pdfTemplateRef} className="w-[210mm] min-h-[297mm] p-20 bg-white text-gray-800">
          <div className="border-b-2 border-gray-100 pb-8 mb-12 flex items-center justify-between">
            <div className="bg-[#00529b] text-white font-black text-3xl px-3 py-1 rounded-lg">MV</div>
            <div className="text-right">
              <h1 className="text-lg font-bold uppercase text-[#00529b]">Solicitação de Apresentação</h1>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Protocolo: {request.id}</p>
            </div>
          </div>
          <div className="space-y-10">
            <div className="bg-gray-50 p-10 rounded-2xl border border-gray-100">
              <h2 className="text-sm font-black text-[#00529b] uppercase mb-4">{emailSubject}</h2>
              <p className="text-base font-medium text-gray-700 leading-relaxed whitespace-pre-line">{aiMessage}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RequestSuccess;
