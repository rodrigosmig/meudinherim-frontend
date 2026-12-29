export const DEFAULT_ERROR_MESSAGE =
  "Ocorreu um erro inesperado. Por favor, tente novamente mais tarde.";

export const AUTH_COOKIE_NAME = "meudinherim.token";
export const AUTH_PUBLIC_ROUTES = [
  "/login",
  "/cadastrar-usuario",
  "/recuperar-senha",
  "/validar-codigo",
  "/confirmar-email",
  "/reenviar-email-confirmacao",
  "/resetar-senha",
];

export const AUTH_REDIRECT_WHEN_AUTHENTICATED = "/";
export const AUTH_REDIRECT_WHEN_UNAUTHENTICATED = "/login";

export function getApiBaseUrl() {
  const valor = process.env.NEXT_PUBLIC_BASE_URL?.trim();

  if (!valor) {
    throw new Error("NEXT_PUBLIC_BASE_URL não configurada.");
  }

  let url: URL;
  try {
    url = new URL(valor);
  } catch {
    throw new Error("NEXT_PUBLIC_BASE_URL inválida.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_BASE_URL inválida: use http ou https.");
  }

  const emProducao = process.env.NODE_ENV === "production";
  const emBuildProducao = process.env.NEXT_PHASE === "phase-production-build";

  if (emProducao && !emBuildProducao && url.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_BASE_URL deve usar https em produção.");
  }

  return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
}
