import { prisma } from "../lib/prisma";

export const produtosRepository = {
  listar() {
    return prisma.produto.findMany({
      orderBy: { id: "asc" }
    });
  },

  buscarPorId(id: number) {
    return prisma.produto.findUnique({
      where: { id }
    });
  },

  criar(data: { nome: string; preco: number; estoque: number }) {
    return prisma.produto.create({
      data
    });
  },

  async reservar(id: number, quantidade: number) {
    const produto = await prisma.produto.findUnique({
      where: { id }
    });

    if (!produto) {
      return null;
    }

    if (produto.estoque < quantidade) {
      return { estoqueInsuficiente: true as const };
    }

    const atualizado = await prisma.produto.update({
      where: { id },
      data: { estoque: { decrement: quantidade } }
    });

    return {
      produto: atualizado,
      estoqueInsuficiente: false as const
    };
  }
};
