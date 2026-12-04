import { Request, Response } from "express";
import { notificacoesRepository } from "../repositories/notificacoes.repository";

export async function criar(req: Request, res: Response) {
  const { pedidoId, destino, mensagem } = req.body ?? {};

  if (
    !Number.isInteger(pedidoId) || pedidoId <= 0 ||
    typeof destino !== "string" || destino.trim() === "" ||
    typeof mensagem !== "string" || mensagem.trim() === ""
  ) {
    return res.status(400).json({
      mensagem: "Dados da notificação são inválidos",
      codigo: "DADOS_NOTIFICACAO_INVALIDOS"
    });
  }

  try {
    const notificacao = await notificacoesRepository.criar({
      pedidoId,
      destino: destino.trim(),
      mensagem: mensagem.trim()
    });

    const correlationId = req.header("x-correlation-id") ?? null;

    console.log(JSON.stringify({
      service: "notificacoes",
      correlationId,
      action: "registrar_notificacao",
      pedidoId,
      status: "sucesso"
    }));

    return res.status(201).json(notificacao);
  } catch (error) {
    console.error(JSON.stringify({
      service: "notificacoes",
      correlationId: req.header("x-correlation-id") ?? null,
      action: "registrar_notificacao",
      pedidoId,
      status: "erro"
    }));
    throw error;
  }
}

export async function listar(_req: Request, res: Response) {
  const notificacoes = await notificacoesRepository.listar();
  return res.status(200).json(notificacoes);
}

export async function buscarPorId(req: Request, res: Response) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      mensagem: "ID da notificação inválido",
      codigo: "ID_INVALIDO"
    });
  }

  const notificacao = await notificacoesRepository.buscarPorId(id);

  if (!notificacao) {
    return res.status(404).json({
      mensagem: "Notificação não encontrada",
      codigo: "NOTIFICACAO_NAO_ENCONTRADA"
    });
  }

  return res.status(200).json(notificacao);
}
