import {
  montarUrlUpstream,
  resolverRecursoBase,
  validarSegmentosPath,
} from "@/helpers/proxy-path-helper";
import { getApiBaseUrl } from "@/helpers/route-helpers";
import {
  clearSessionToken,
  getSessionToken,
} from "@/helpers/session-server-helper";
import { isValidToken } from "@/helpers/token-helper";
import { NextResponse } from "next/server";

// Allowlist of top-level resources allowed to be proxied. Keep this list
// conservative — add only the upstream resources your app needs.
const ALLOWED_RESOURCES = new Set([
  "auth",
  "contas",
  "faturas",
  "cartoes",
  "contas-a-pagar",
  "contas-a-receber",
  "tags",
  "relatorios",
  "categorias",
  "usuarios",
  "notificacoes",
  "dados-configuracao",
  "dashboard",
  "orcamentos",
  "cobrancas",
  "conexoes",
  "perfil",
]);

const ALLOWED_REQUEST_HEADERS = [
  "accept",
  "accept-language",
  "content-type",
  "if-none-match",
  "if-modified-since",
  "range",
];

async function proxy(request: Request, path: string[]) {
  const token = await getSessionToken();
  const tokenIsValid = isValidToken(token);

  if (!token || !tokenIsValid) {
    if (token && !tokenIsValid) {
      try {
        await clearSessionToken();
      } catch (err) {
        console.warn("Erro ao limpar a sessão:", err);
      }
    }

    return NextResponse.json({ message: "Não autenticado." }, { status: 401 });
  }

  const url = new URL(request.url);

  if (!validarSegmentosPath(path)) {
    return NextResponse.json(
      { message: "Recurso não permitido." },
      { status: 403 },
    );
  }

  const base = resolverRecursoBase(path);

  if (!base || !ALLOWED_RESOURCES.has(base)) {
    return NextResponse.json(
      { message: "Recurso não permitido." },
      { status: 403 },
    );
  }

  const baseUrl = getApiBaseUrl();
  let upstreamUrl: string;
  try {
    upstreamUrl = montarUrlUpstream(baseUrl, path, url.search);
  } catch {
    return NextResponse.json(
      { message: "Recurso não permitido." },
      { status: 403 },
    );
  }

  const headers = new Headers();
  for (const nome of ALLOWED_REQUEST_HEADERS) {
    const valor = request.headers.get(nome);
    if (valor !== null) {
      headers.set(nome, valor);
    }
  }
  headers.set("Authorization", `Bearer ${token}`);
  headers.set("Accept-Language", "pt-BR");

  const method = request.method.toUpperCase();
  const hasBody =
    !["GET", "HEAD"].includes(method) && request.body !== null;

  const response = await fetch(upstreamUrl, {
    method,
    headers,
    body: hasBody ? request.body : undefined,
    duplex: hasBody ? "half" : undefined,
    cache: "no-store",
  } as RequestInit);
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  }

  const text = await response.text();
  return new NextResponse(text, {
    status: response.status,
    headers: {
      "content-type": contentType || "text/plain",
    },
  });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  return proxy(request, path);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  return proxy(request, path);
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  return proxy(request, path);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  return proxy(request, path);
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  return proxy(request, path);
}
