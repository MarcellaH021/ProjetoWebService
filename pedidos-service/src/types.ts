export interface CriarPedidoInput {
  produtoId: number;
  quantidade: number;
  clienteEmail: string;
}

export interface Pedido {
  id: number;
  produtoId: number;
  quantidade: number;
  precoUnitario: number;
  total: number;
  clienteEmail: string;
  status: string;
  criadoEm: string;
  notificacaoStatus?: string;
}

export interface ReservaEstoque {
  produtoId: number;
  reservado: number;
  precoUnitario: number;
  estoqueRestante: number;
}
