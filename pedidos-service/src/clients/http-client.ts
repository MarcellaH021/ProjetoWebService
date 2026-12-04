export class TimeoutError extends Error {
  constructor() {
    super("Tempo limite da requisição excedido");
    this.name = "TimeoutError";
  }
}

export async function fetchComTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 2000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new TimeoutError();
    }

    throw error;
  } finally {
    clearTimeout(timer);
  }
}
