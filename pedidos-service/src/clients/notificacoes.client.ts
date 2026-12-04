import dotenv from "dotenv";
import { fetchComTimeout } from "./http-client";

dotenv.config();

const NOTIFICATION_URL = process.env.NOTIFICATION_URL;
const HTTP_TIMEOUT_MS = Number(process.env.HTTP_TIMEOUT_MS) || 2000;

if (!NOTIFICATION_URL) {
  throw new Error("NOTIFICATION_URL não configurada");
}

export async function enviarNotificacao(
  pedidoId: number,
  destino: string,
  correlationId: string
): Promise<boolean> {
  const resposta = await fetchComTimeout(
    `${NOTIFICATION_URL}/notificacoes`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-correlation-id": correlationId
      },
      body: JSON.stringify({
        pedidoId,
        destino,
        mensagem: `Pedido ${pedidoId} confirmado`
      })
    },
    HTTP_TIMEOUT_MS
  );

  return resposta.ok;
}
