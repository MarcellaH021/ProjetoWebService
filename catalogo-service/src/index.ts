import express, { Request, Response, NextFunction } from "express";
import dotenv from "dotenv";
import { produtosRepository } from "./repositories/produtos.repository";
import { prisma } from "./lib/prisma";
import { AppError } from "./errors/AppError";

dotenv.config();

const app = express();
app.use(express.json());

app.use((req: Request, res: Response, next: NextFunction) => {
  const correlationId = req.header("x-correlation-id");

  if (correlationId) {
    res.setHeader("x-correlation-id", correlationId);
  }

  next();
});

const PORT = Number(process.env.PORT) || 3001;

// Dados temporários: serão perdidos quando o serviço for reiniciado.
const produtoResposta = (produto: any) => ({
  ...produto,
  preco: Number(produto.preco)
});

// GET /produtos — lista todos os produtos.
app.get("/produtos", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const produtos = await produtosRepository.listar();
    return res.status(200).json(produtos.map(produtoResposta));
  } catch (error) {
    return next(error);
  }
});

// GET /produtos/:id — busca um produto pelo ID.
app.get("/produtos/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensagem: "ID do produto inválido",
        codigo: "ID_INVALIDO"
      });
    }

    const produto = await produtosRepository.buscarPorId(id);

    if (!produto) {
      return res.status(404).json({
        mensagem: "Produto não encontrado",
        codigo: "PRODUTO_NAO_ENCONTRADO"
      });
    }

    return res.status(200).json(produtoResposta(produto));
  } catch (error) {
    return next(error);
  }
});

// POST /produtos — cadastra um produto.
app.post("/produtos", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { nome, preco, estoque } = req.body ?? {};

    if (
      typeof nome !== "string" ||
      nome.trim() === "" ||
      typeof preco !== "number" ||
      !Number.isFinite(preco) ||
      preco <= 0 ||
      !Number.isInteger(estoque) ||
      estoque < 0
    ) {
      return res.status(400).json({
        mensagem: "Dados do produto são inválidos",
        codigo: "DADOS_INVALIDOS"
      });
    }

    const novoProduto = await produtosRepository.criar({
      nome: nome.trim(),
      preco,
      estoque
    });

    return res.status(201).json(produtoResposta(novoProduto));
  } catch (error) {
    return next(error);
  }
});

// POST /produtos/:id/reservas — reduz o estoque se houver quantidade disponível.
app.post("/produtos/:id/reservas", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const { quantidade } = req.body ?? {};

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensagem: "ID do produto inválido",
        codigo: "ID_INVALIDO"
      });
    }

    if (!Number.isInteger(quantidade) || quantidade <= 0) {
      return res.status(400).json({
        mensagem: "Quantidade deve ser um número inteiro maior que zero",
        codigo: "QUANTIDADE_INVALIDA"
      });
    }

    const resultado = await produtosRepository.reservar(id, quantidade);

    if (!resultado) {
      return res.status(404).json({
        mensagem: "Produto não encontrado",
        codigo: "PRODUTO_NAO_ENCONTRADO"
      });
    }

    if ("estoqueInsuficiente" in resultado && resultado.estoqueInsuficiente) {
      console.log(JSON.stringify({
        service: "catalogo",
        correlationId: req.header("x-correlation-id") ?? null,
        action: "reservar_estoque",
        produtoId: id,
        quantidade,
        status: "estoque_insuficiente"
      }));

      return res.status(409).json({
        mensagem: "Estoque insuficiente",
        codigo: "ESTOQUE_INSUFICIENTE"
      });
    }

    const produto = resultado.produto;

    console.log(JSON.stringify({
      service: "catalogo",
      correlationId: req.header("x-correlation-id") ?? null,
      action: "reservar_estoque",
      produtoId: id,
      quantidade,
      status: "sucesso"
    }));

  //Parte 2: devolve o preço oficial para Pedidos calcular o total.
    return res.status(200).json({
      produtoId: produto.id,
      reservado: quantidade,
      precoUnitario: Number(produto.preco),
      estoqueRestante: produto.estoque
    });
  } catch (error) {
    return next(error);
  }
});



// Resposta para JSON malformado.
app.use((err: unknown, _req: Request, res: Response, _next: express.NextFunction) => {
  if (err instanceof SyntaxError) {
    return res.status(400).json({
      mensagem: "JSON inválido",
      codigo: "JSON_INVALIDO"
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      mensagem: err.message,
      codigo: err.code
    });
  }

  console.error("Erro não tratado:", err);
  return res.status(500).json({
    mensagem: "Erro interno do servidor",
    codigo: "ERRO_INTERNO"
  });
});

async function iniciar() {
  try {
    await prisma.$connect();
    app.listen(PORT, () => {
      console.log(`Catálogo/Estoque rodando em http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Não foi possível conectar ao banco de dados:", error);
    process.exit(1);
  }
}

iniciar();
