import express, { Request, Response, NextFunction } from "express";
import dotenv from "dotenv";
import { prisma } from "./lib/prisma";
import * as notificacoesController from "./controllers/notificacoes.controller";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = Number(process.env.PORT) || 3002;

// Serviço preparado para o Encontro 3.
app.post("/notificacoes", async (req, res, next) => {
  try {
    return await notificacoesController.criar(req, res);
  } catch (error) {
    return next(error);
  }
});

app.get("/notificacoes", async (_req, res, next) => {
  try {
    return await notificacoesController.listar(_req, res);
  } catch (error) {
    return next(error);
  }
});

app.get("/notificacoes/:id", async (req, res, next) => {
  try {
    return await notificacoesController.buscarPorId(req, res);
  } catch (error) {
    return next(error);
  }
});

// Resposta para JSON malformado.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError) {
    return res.status(400).json({
      mensagem: "JSON inválido",
      codigo: "JSON_INVALIDO"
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
      console.log(`Notificações rodando em http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Não foi possível conectar ao banco de dados:", error);
    process.exit(1);
  }
}

iniciar();
