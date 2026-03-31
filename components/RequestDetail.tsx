
import React, { useRef, useState } from 'react';
import { PresentationRequest } from '../types';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { formatToBrasilia } from '../date-utils';

interface RequestDetailProps {
  request: PresentationRequest;
  onBack: () => void;
}

const RequestDetail: React.FC<RequestDetailProps> = ({ request, onBack }) => {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  const formatDate = (dateStr: string) => {
    return formatToBrasilia(dateStr);
  };

  const handleDownloadPDF = async () => {
    if (!reportRef.current) return;
    setIsGeneratingPDF(true);

    try {
      // Pequeno delay para garantir que o DOM está pronto
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const canvas = await html2canvas(reportRef.current, {
        scale: 2, // Aumenta a qualidade
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Solicitacao_MV_${request.municipio.replace(/\s+/g, '_')}.pdf`);
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      alert('Ocorreu um erro ao gerar o PDF. Por favor, tente novamente.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-6 print:m-0 print:p-0">
      {/* Botões de Ação Superiores */}
      <div className="flex items-center justify-between print:hidden mb-4">
        <button
          onClick={onBack}
          className="flex items-center space-x-2 text-gray-600 hover:text-[#00529b] transition-colors font-semibold"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span>Voltar ao Painel</span>
        </button>
        <button
          onClick={handleDownloadPDF}
          disabled={isGeneratingPDF}
          className={`bg-[#00529b] text-white px-6 py-2.5 rounded-xl font-bold flex items-center space-x-2 hover:bg-[#003d73] shadow-lg active:scale-95 transition-all ${isGeneratingPDF ? 'opacity-70 cursor-not-allowed' : ''}`}
        >
          {isGeneratingPDF ? (
            <>
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Gerando PDF...</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5l2 2h5a2 2 0 012 2v11a2 2 0 01-2 2H7" />
              </svg>
              <span>Baixar Solicitação (PDF)</span>
            </>
          )}
        </button>
      </div>

      {/* Relatório Detalhado - Área capturada pelo Ref */}
      <div ref={reportRef} className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden print:shadow-none print:border-none">
        {/* Cabeçalho Profissional */}
        <div className="bg-gray-50 px-8 py-8 border-b flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="bg-[#00529b] text-white font-black text-3xl px-3 py-1.5 rounded-lg">MV</div>
            <div>
              <h1 className="text-xl font-bold text-gray-800 uppercase tracking-tight">Relatório de Solicitação Comercial</h1>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Protocolo: {request.id}</p>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-[10px] text-gray-400 font-black uppercase">Data de Registro</p>
            <p className="text-sm font-bold text-gray-700">{formatDate(request.createdAt)}</p>
          </div>
        </div>

        {/* Conteúdo do Relatório */}
        <div className="p-8 md:p-12 space-y-12">
          
          {/* Grid de Informações Básicas */}
          <section className="space-y-6">
            <h3 className="text-xs font-black text-blue-900/40 uppercase tracking-[0.2em] border-b pb-2">Informações do Solicitante</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <DetailBox label="Solicitante Responsável" value={request.userName} subValue={request.userId} />
              <DetailBox label="Telefone para Contato (do Executivo de Contas)" value={request.telefone} />
              <DetailBox label="Regional / Parceiro" value={request.regional} />
            </div>
          </section>

          <section className="space-y-6">
            <h3 className="text-xs font-black text-blue-900/40 uppercase tracking-[0.2em] border-b pb-2">Dados do Cliente (Município)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <DetailBox label="Município / UF" value={`${request.municipio} - ${request.estado}`} />
              <DetailBox label="Estimativa de População" value={`${Number(request.habitantes).toLocaleString('pt-BR')} habitantes`} />
              <DetailBox label="Utiliza Sistema MV Atualmente?" value={request.possuiSistema} highlight={request.possuiSistema !== 'Não'} />
            </div>
          </section>

          <section className="space-y-6">
            <h3 className="text-xs font-black text-blue-900/40 uppercase tracking-[0.2em] border-b pb-2">Escopo da Apresentação</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <DetailBox label="Produto Principal Solicitado" value={request.produtos === 'Outro' ? request.outroProduto! : request.produtos} highlight />
              <DetailBox label="Soluções de Parceiros" value={request.solucoesParceiros.join(', ') || 'Nenhuma solução de parceiro solicitada'} />
              <div className="md:col-span-2">
                <p className="text-[10px] font-black text-gray-400 uppercase mb-2">Janelas Sugeridas para Agendamento</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl">
                    <p className="text-[9px] font-bold text-blue-600 uppercase">1ª Opção de Preferência</p>
                    <p className="text-sm font-black text-blue-900">{formatDate(request.agendamento1)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 border border-gray-100 rounded-xl">
                    <p className="text-[9px] font-bold text-gray-500 uppercase">2ª Opção de Reserva</p>
                    <p className="text-sm font-black text-gray-700">{formatDate(request.agendamento2)}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-xs font-black text-blue-900/40 uppercase tracking-[0.2em] border-b pb-2">Justificativa e Dores</h3>
            <div className="bg-[#fcfdfe] p-6 rounded-2xl border border-blue-50 shadow-inner">
              <p className="text-[10px] font-black text-gray-400 uppercase mb-3">Principais Dores do Cliente Identificadas</p>
              <div className="text-sm text-gray-700 leading-relaxed italic whitespace-pre-wrap">
                "{request.principaisDores}"
              </div>
            </div>
          </section>
        </div>

        {/* Rodapé Interno */}
        <div className="bg-gray-50 px-8 py-6 text-center border-t border-gray-100">
          <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">MV Informática - Unidade Setor Público | Documento Gerado via Portal Comercial</p>
        </div>
      </div>
    </div>
  );
};

const DetailBox: React.FC<{ label: string; value: string; subValue?: string; highlight?: boolean }> = ({ label, value, subValue, highlight }) => (
  <div className="space-y-1">
    <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">{label}</p>
    <p className={`text-base font-bold ${highlight ? 'text-[#00529b]' : 'text-gray-800'}`}>{value}</p>
    {subValue && <p className="text-xs text-gray-500 font-medium">{subValue}</p>}
  </div>
);

export default RequestDetail;
