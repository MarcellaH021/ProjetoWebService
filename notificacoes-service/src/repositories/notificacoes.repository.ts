import { prisma } from "../lib/prisma";

export const notificacoesRepository = {
  criar(data: {
    pedidoId: number;
    destino: string;
    mensagem: string;
  }) {
    return prisma.notificacao.create({
      data
    });
  },

  listar() {
    return prisma.notificacao.findMany({
      orderBy: { id: "asc" }
    });
  },

  buscarPorId(id: number) {
    return prisma.notificacao.findUnique({
      where: { id }
    });
  }
};
