export interface CriarNotificacaoInput {
  pedidoId: number;
  destino: string;
  mensagem: string;
}

export interface Notificacao {
  id: number;
  pedidoId: number;
  destino: string;
  mensagem: string;
  status: string;
  criadoEm: string;
}
