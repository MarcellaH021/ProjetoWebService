import dotenv from "dotenv";
import { AppError } from "../errors/AppError";
import { ReservaEstoque } from "../types";
import { fetchComTimeout, TimeoutError } from "./http-client";

dotenv.config();

const CATALOG_URL = process.env.CATALOG_URL;
const HTTP_TIMEOUT_MS = Number(process.env.HTTP_TIMEOUT_MS) || 2000;

if (!CATALOG_URL) {
  throw new Error("CATALOG_URL não configurada");
}

export async function reservarProduto(
  produtoId: number,
  quantidade: number,
  correlationId: string
): Promise<ReservaEstoque> {
  let resposta: Response;

  try {
    resposta = await fetchComTimeout(
      `${CATALOG_URL}/produtos/${produtoId}/reservas`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-correlation-id": correlationId
        },
        body: JSON.stringify({ quantidade })
      },
      HTTP_TIMEOUT_MS
    );
  } catch (error) {
    if (error instanceof TimeoutError) {
      throw new AppError(
        "Catálogo demorou para responder",
        504,
        "CATALOGO_TIMEOUT"
      );
    }

    throw new AppError(
      "Catálogo indisponível",
      502,
      "CATALOGO_INDISPONIVEL"
    );
  }

  let dados: any;

  try {
    dados = await resposta.json();
  } catch {
    throw new AppError(
      "Resposta inválida do Catálogo",
      502,
      "RESPOSTA_CATALOGO_INVALIDA"
    );
  }

  if (!resposta.ok) {
    if (resposta.status === 400) {
      throw new AppError(
        dados.mensagem ?? "Quantidade inválida",
        400,
        dados.codigo ?? "QUANTIDADE_INVALIDA"
      );
    }

    if (resposta.status === 404) {
      throw new AppError(
        "Produto não encontrado",
        404,
        "PRODUTO_NAO_ENCONTRADO"
      );
    }

    if (resposta.status === 409) {
      throw new AppError(
        "Estoque insuficiente",
        409,
        "ESTOQUE_INSUFICIENTE"
      );
    }

    // Erros 5xx ou outros status inesperados do serviço dependente.
    throw new AppError(
      "Catálogo indisponível",
      502,
      "CATALOGO_INDISPONIVEL"
    );
  }

  if (
    typeof dados.produtoId !== "number" ||
    typeof dados.reservado !== "number" ||
    typeof dados.precoUnitario !== "number" ||
    typeof dados.estoqueRestante !== "number"
  ) {
    throw new AppError(
      "Resposta inválida do Catálogo",
      502,
      "RESPOSTA_CATALOGO_INVALIDA"
    );
  }

  return dados as ReservaEstoque;
}
