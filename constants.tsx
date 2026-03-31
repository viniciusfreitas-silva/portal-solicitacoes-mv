
import { RegionalType, ProductType, SystemMVType, PartnerSolutionType } from './types';

export const ADMIN_EMAILS = ['admin@mv.com.br', 'gestao@mv.com.br', 'vinicius.freitas@mv.com.br'];

export const REGIONAIS: RegionalType[] = [
  'REGIONAL CENTRO OESTE',
  'REGIONAL ESPIRITO SANTO',
  'REGIONAL MINAS GERAIS',
  'REGIONAL NORDESTE',
  'REGIONAL NORTE',
  'REGIONAL RIO DE JANEIRO',
  'REGIONAL SÃO PAULO',
  'REGIONAL SUL',
  'PARCEIRO - DUOG',
  'PARCEIRO - NOX',
  'PARCEIRO - THEMA',
  'PARCEIRO - OPPORTUNA CONSILIO',
  'PARCEIRO - ONEMED'
];

export const PRODUTOS: ProductType[] = [
  'ATENÇÃO BÁSICA (SIGSS)',
  'ATENÇÃO BÁSICA e SECUNDÁRIA (SIGSS)',
  'ATENÇÃO BÁSICA, SECUNDÁRIA e REGULAÇÃO (SSP)',
  'APLICATIVO ACE e ACS',
  'SOMENTE REGULADOR AMBULATORIAL (CMCE)',
  'SOMENTE REGULADOR HOSPITALAR (RAH e APAC)',
  'Outro'
];

export const SISTEMAS: SystemMVType[] = [
  'Não',
  'Sim, SIGSS',
  'Sim, SOUL',
  'Sim, SSP (SOUL, CMCE, REGULADOR, APAC e ETC)'
];

export const SOLUCOES_PARCEIROS: PartnerSolutionType[] = [
  'SAMU',
  'Mensageria Whatsapp',
  'Assistência Social'
];

export const ESTADOS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];
