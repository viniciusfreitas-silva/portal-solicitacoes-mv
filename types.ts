
export interface User {
  id: string;
  email: string;
  fullName?: string;
  role: 'ADMIN' | 'GERENTE' | 'SOLICITANTE';
  regional?: RegionalType;
  status?: 'active' | 'inactive';
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'GERENTE' | 'SOLICITANTE';
  regional?: RegionalType;
  status: 'active' | 'inactive';
}

export type SystemMVType = 'Não' | 'Sim, SIGSS' | 'Sim, SOUL' | 'Sim, SSP (SOUL, CMCE, REGULADOR, APAC e ETC)';

export type RegionalType = 
  | 'REGIONAL CENTRO OESTE'
  | 'REGIONAL ESPIRITO SANTO'
  | 'REGIONAL MINAS GERAIS'
  | 'REGIONAL NORDESTE'
  | 'REGIONAL NORTE'
  | 'REGIONAL RIO DE JANEIRO'
  | 'REGIONAL SÃO PAULO'
  | 'REGIONAL SUL'
  | 'PARCEIRO - DUOG'
  | 'PARCEIRO - NOX'
  | 'PARCEIRO - THEMA'
  | 'PARCEIRO - OPPORTUNA CONSILIO'
  | 'PARCEIRO - ONEMED';

export type ProductType = 
  | 'ATENÇÃO BÁSICA (SIGSS)'
  | 'ATENÇÃO BÁSICA e SECUNDÁRIA (SIGSS)'
  | 'ATENÇÃO BÁSICA, SECUNDÁRIA e REGULAÇÃO (SSP)'
  | 'APLICATIVO ACE e ACS'
  | 'SOMENTE REGULADOR AMBULATORIAL (CMCE)'
  | 'SOMENTE REGULADOR HOSPITALAR (RAH e APAC)'
  | 'Outro';

export type PartnerSolutionType = 'SAMU' | 'Mensageria Whatsapp' | 'Assistência Social';

export interface PresentationRequest {
  id: string;
  userId: string;
  userName: string;
  municipio: string;
  estado: string;
  habitantes: string;
  possuiSistema: SystemMVType;
  principaisDores: string;
  regional: RegionalType;
  agendamento1: string;
  agendamento2: string;
  produtos: ProductType;
  outroProduto?: string;
  solucoesParceiros: PartnerSolutionType[];
  telefone: string;
  horario1?: string;
  horario2?: string;
  dores?: string;
  createdAt: string;
  readBy?: string[]; // E-mails dos administradores/gerentes que já leram
}
