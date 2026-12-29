export type PerfilUsuario = 'ADMIN' | 'SECRETARIA' | 'USUARIO';
export type TipoOrigem = 'CULTO' | 'GI' | 'EVENTO' | 'BALCAO_CONEXAO';
export type TipoDecisao = 'CONVERSAO' | 'RECONCILIACAO';
export type StatusAtendimento =
  | 'AGUARDANDO_CONTATO'
  | 'AGUARDANDO_ENTREGA'
  | 'AGUARDANDO_RESPOSTA'
  | 'EM_ATENDIMENTO'
  | 'CONCLUIDO'
  | 'ENCERRADO';
export type StatusPrimeiroEnvio = 'PENDENTE' | 'EM_ENVIO' | 'ACEITO' | 'ENVIADO' | 'ENTREGUE' | 'LIDO' | 'FALHA';
export type StatusTriagem =
  | 'PENDENTE'
  | 'VINCULADO'
  | 'DADOS_INSUFICIENTES'
  | 'NUMERO_INCORRETO'
  | 'TELEFONE_EM_USO'
  | 'DECISAO_AUSENTE'
  | 'DECISAO_INVALIDA';

export const TIPOS_ORIGEM: Record<TipoOrigem, string> = {
  CULTO: 'Culto',
  GI: 'GI',
  EVENTO: 'Evento',
  BALCAO_CONEXAO: 'Balcão conexão',
};

export const TIPOS_DECISAO: Record<TipoDecisao, string> = {
  CONVERSAO: 'Conversão',
  RECONCILIACAO: 'Reconciliação',
};

export const STATUS_ATENDIMENTO: Record<StatusAtendimento, string> = {
  AGUARDANDO_CONTATO: 'Aguardando contato',
  AGUARDANDO_ENTREGA: 'Aguardando entrega',
  AGUARDANDO_RESPOSTA: 'Aguardando resposta',
  EM_ATENDIMENTO: 'Em atendimento',
  CONCLUIDO: 'Concluído',
  ENCERRADO: 'Encerrado',
};

export const STATUS_PRIMEIRO_ENVIO: Record<StatusPrimeiroEnvio, string> = {
  PENDENTE: 'Pendente',
  EM_ENVIO: 'Em envio',
  ACEITO: 'Aceito',
  ENVIADO: 'Enviado',
  ENTREGUE: 'Entregue',
  LIDO: 'Lido',
  FALHA: 'Falha',
};

export const STATUS_TRIAGEM: Record<StatusTriagem, string> = {
  PENDENTE: 'Pendente',
  VINCULADO: 'Vinculado',
  DADOS_INSUFICIENTES: 'Dados insuficientes',
  NUMERO_INCORRETO: 'Número incorreto',
  TELEFONE_EM_USO: 'Telefone em uso',
  DECISAO_AUSENTE: 'Decisão ausente',
  DECISAO_INVALIDA: 'Decisão inválida',
};

export const PERFIS: Record<PerfilUsuario, string> = {
  ADMIN: 'Administrador',
  SECRETARIA: 'Secretaria',
  USUARIO: 'Usuário',
};

export function rotulo<T extends string>(mapa: Record<T, string>, chave: T | string | null | undefined): string {
  if (!chave) return '—';
  return (mapa as Record<string, string>)[chave] ?? chave;
}

export interface Pagina<T> {
  content: T[];
  page: { size: number; number: number; totalElements: number; totalPages: number };
}

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  criadoEm: string;
}

export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  usuario: Usuario;
}

export interface NovoUsuario {
  nome: string;
  email: string;
  senha: string;
  perfil: PerfilUsuario;
}

export interface Origem {
  id: string;
  nome: string;
  tipo: TipoOrigem;
  ativa: boolean;
}

export interface FormularioPublico {
  nome: string;
  telefone: string;
  origemId: string;
  tipoDecisao: TipoDecisao;
}

export interface FormularioAtendimento {
  id: string;
  dataOriginal: string | null;
  importadoEm: string;
  tipoDecisao: TipoDecisao | null;
  statusTriagem: StatusTriagem;
  recorrente: boolean;
  origem: Origem | null;
}

export interface Atendimento {
  id: string;
  contatoId: string;
  nome: string;
  telefone: string;
  status: StatusAtendimento;
  statusPrimeiroEnvio: StatusPrimeiroEnvio;
  descricaoFalhaSimplificada: string | null;
  orientacaoFalha: string | null;
  criadoEm: string;
  atualizadoEm: string;
  aceitoEm: string | null;
  primeiroEnvioEm: string | null;
  primeiraEntregaEm: string | null;
  primeiraLeituraEm: string | null;
  primeiraRespostaEm: string | null;
  encerradoEm: string | null;
  motivoFinalizacao: string | null;
  iniciadoManualmente: boolean;
  iniciadoManualmenteEm: string | null;
  iniciadoManualmentePor: string | null;
  iniciadoManualmenteMotivo: string | null;
  finalizadoPor: string | null;
  formularios: FormularioAtendimento[];
}

export interface FiltrosAtendimentos {
  nome?: string;
  telefone?: string;
  status?: string;
  statusPrimeiroEnvio?: string;
  tipo?: string;
  origemId?: string;
  inicio?: string;
  fim?: string;
}

export interface Contato {
  id: string;
  nome: string;
  telefone: string;
  autorizacaoContato: boolean;
  origemCadastro: 'FORMULARIO' | 'IMPORTACAO' | 'MANUAL' | 'LEGADO';
  criadoEm: string;
  atualizadoEm: string;
}

export interface AtualizarContato {
  nome: string;
  telefone: string;
  autorizacaoContato: boolean;
}

export interface TentativaPrimeiroDisparo {
  id: string;
  atendimentoId: string;
  status: StatusPrimeiroEnvio;
  descricaoFalhaSimplificada: string | null;
  orientacaoFalha: string | null;
  iniciadoEm: string | null;
  concluidoEm: string | null;
  falhouEm: string | null;
}

export interface Formulario {
  id: string;
  dadosOriginais: Record<string, unknown> | null;
  dadosCorrigidos: Record<string, unknown> | null;
  statusTriagem: StatusTriagem;
  contatoId: string | null;
  importadoEm: string;
  dataOriginal: string | null;
  origemId: string | null;
  tipoDecisao: TipoDecisao | null;
  autorizacaoContato: boolean;
  recorrente: boolean;
  atendimentoId: string | null;
  atendimentoAtivoId: string | null;
}

export interface CorrigirFormulario {
  nome: string;
  telefone: string;
  origemId: string;
  tipoDecisao: TipoDecisao;
  autorizacaoContato: boolean | null;
}

export interface ImportacaoFormulario {
  [campo: string]: unknown;
}

export interface ProblemaApi {
  title?: string;
  detail?: string;
  status?: number;
  erros?: Record<string, string>;
}
