import { pedidosRepository } from "../data/pedidos";
import { AppError } from "../errors/AppError";
import { CriarPedidoInput, Pedido } from "../types";
import { reservarProduto } from "../clients/catalogo.client";

function formatarPedido(pedido: any): Pedido {
  return {
    id: pedido.id,
    produtoId: pedido.produtoId,
    quantidade: pedido.quantidade,
    precoUnitario: Number(pedido.precoUnitario),
    total: Number(pedido.total),
    clienteEmail: pedido.clienteEmail,
    status: pedido.status,
    criadoEm: pedido.criadoEm.toISOString()
  };
}

export async function criarPedido(input: CriarPedidoInput): Promise<Pedido> {
  const { produtoId, quantidade, clienteEmail } = input ?? ({} as CriarPedidoInput);

  const emailValido =
    typeof clienteEmail === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clienteEmail);

  if (
    !Number.isInteger(produtoId) || produtoId <= 0 ||
    !Number.isInteger(quantidade) || quantidade <= 0 ||
    !emailValido
  ) {
    throw new AppError(
      "Dados do pedido são inválidos",
      400,
      "DADOS_PEDIDO_INVALIDOS"
    );
  }

  // O pedido só será criado depois que o Catálogo confirmar a reserva.
  const reserva = await reservarProduto(produtoId, quantidade);

  const precoUnitario = Number(reserva.precoUnitario);
  const total = precoUnitario * quantidade;

  const novoPedido = await pedidosRepository.criar({
    produtoId,
    quantidade,
    clienteEmail,
    precoUnitario,
    total
  });

  return formatarPedido(novoPedido);
}

export async function listarPedidos(): Promise<Pedido[]> {
  const pedidos = await pedidosRepository.listar();
  return pedidos.map(formatarPedido);
}

export async function buscarPedidoPorId(id: number): Promise<Pedido | null> {
  const pedido = await pedidosRepository.buscarPorId(id);
  return pedido ? formatarPedido(pedido) : null;
}
