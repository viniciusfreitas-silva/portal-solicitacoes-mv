
/**
 * Utilitários para lidar com datas garantindo que o valor exibido seja idêntico ao digitado.
 * Utilizamos UTC para evitar que o navegador aplique offsets locais ou de Brasília.
 */

export const DISPLAY_TIMEZONE = 'UTC';

/**
 * Prepara uma string de data para ser interpretada como UTC.
 * Se a string vier de um input datetime-local (YYYY-MM-DDTHH:mm), 
 * anexamos 'Z' para forçar a interpretação como UTC.
 */
const prepareDateStr = (dateStr: string | undefined | null) => {
  if (!dateStr) return null;
  
  // Se for uma string de data/hora sem indicação de fuso (comum em datetime-local)
  if (dateStr.includes('T') && !dateStr.includes('Z') && !dateStr.includes('+') && !dateStr.includes('-')) {
    return `${dateStr}:00Z`;
  }
  
  // Se for apenas data YYYY-MM-DD
  if (dateStr.length === 10 && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return `${dateStr}T00:00:00Z`;
  }

  return dateStr;
};

/**
 * Formata uma string de data para o padrão brasileiro usando UTC
 */
export const formatToBrasilia = (dateStr: string | undefined | null) => {
  const finalDateStr = prepareDateStr(dateStr);
  if (!finalDateStr) return 'Não informado';
  
  try {
    const date = new Date(finalDateStr);
    
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: DISPLAY_TIMEZONE,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  } catch (e) {
    console.error('Erro ao formatar data:', e);
    return 'Data inválida';
  }
};

/**
 * Formata apenas a data (sem hora) usando UTC
 */
export const formatDateOnlyBrasilia = (dateStr: string | undefined | null) => {
  const finalDateStr = prepareDateStr(dateStr);
  if (!finalDateStr) return 'Não informada';
  
  try {
    const date = new Date(finalDateStr);
    
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: DISPLAY_TIMEZONE,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(date);
  } catch (e) {
    return 'Data inválida';
  }
};

/**
 * Formata apenas a hora usando UTC
 */
export const formatTimeOnlyBrasilia = (dateStr: string | undefined | null) => {
  const finalDateStr = prepareDateStr(dateStr);
  if (!finalDateStr) return 'Não informado';
  
  try {
    const date = new Date(finalDateStr);
    
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: DISPLAY_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  } catch (e) {
    return 'Não informado';
  }
};
