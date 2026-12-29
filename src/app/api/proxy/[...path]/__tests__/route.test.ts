/** @jest-environment node */
import { clearSessionToken, getSessionToken } from "@/helpers/session-server-helper";
import { isValidToken } from "@/helpers/token-helper";
import { GET, PATCH, POST, PUT } from "../route";

jest.mock("@/helpers/session-server-helper", () => ({
  getSessionToken: jest.fn(),
  clearSessionToken: jest.fn(),
}));

jest.mock("@/helpers/token-helper", () => ({
  isValidToken: jest.fn(),
}));

const mockGetSessionToken = getSessionToken as jest.Mock;
const mockClearSessionToken = clearSessionToken as jest.Mock;
const mockIsValidToken = isValidToken as jest.Mock;
const mockFetch = jest.fn();
const baseUrlOriginal = process.env.NEXT_PUBLIC_BASE_URL;

function contexto(path: string[]) {
  return { params: Promise.resolve({ path }) };
}

function respostaJson(data: unknown, status = 200) {
  return {
    status,
    headers: new Headers({ "content-type": "application/json" }),
    json: async () => data,
  };
}

const executores = { GET, POST, PUT, PATCH };

function chamar(
  metodo: "GET" | "POST" | "PUT" | "PATCH",
  path: string[],
  opcoes: { headers?: Record<string, string>; body?: string; search?: string } = {},
) {
  const request = new Request(
    `http://localhost/api/proxy/${path.join("/")}${opcoes.search ?? ""}`,
    {
      method: metodo,
      headers: opcoes.headers,
      body: opcoes.body,
    },
  );

  return executores[metodo](request, contexto(path));
}

beforeAll(() => {
  global.fetch = mockFetch as unknown as typeof fetch;
});

beforeEach(() => {
  jest.clearAllMocks();
  process.env.NEXT_PUBLIC_BASE_URL = "https://api.exemplo.com";
  mockGetSessionToken.mockResolvedValue("token-sessao");
  mockIsValidToken.mockReturnValue(true);
  mockFetch.mockResolvedValue(respostaJson({ ok: true }));
});

afterAll(() => {
  if (baseUrlOriginal === undefined) delete process.env.NEXT_PUBLIC_BASE_URL;
  else process.env.NEXT_PUBLIC_BASE_URL = baseUrlOriginal;
});

describe("proxy /api/proxy/[...path]", () => {
  it("rejeita segmentos .. e . com 403", async () => {
    for (const path of [
      ["v1", "contas", ".."],
      ["v1", "contas", "."],
    ]) {
      const response = await chamar("GET", path);

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({
        message: "Recurso não permitido.",
      });
    }
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("rejeita segmento vazio ou barra dupla com 403", async () => {
    const response1 = await chamar("GET", ["v1", "contas", ""]);
    const response2 = await chamar("GET", ["v1", "", "contas"]);

    expect([response1.status, response2.status]).toEqual([403, 403]);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("rejeita separadores e encoding no segmento com 403", async () => {
    for (const segmento of ["a/b", "a\\b", "a\0b", "a b", "a.b", "%252f"]) {
      const response = await chamar("GET", ["v1", "contas", segmento]);

      expect(response.status).toBe(403);
    }
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("rejeita path traversal ..%2f..%2fadmin com 403", async () => {
    const response = await chamar("GET", ["v1", "contas", "..%2f..%2fadmin"]);

    expect(response.status).toBe(403);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("rejeita path traversal %2e%2e%2f..%2fadmin com 403", async () => {
    const response = await chamar("GET", [
      "v1",
      "contas",
      "%2e%2e%2f..%2fadmin",
    ]);

    expect(response.status).toBe(403);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("retorna 403 para recurso fora da allowlist", async () => {
    const response1 = await chamar("GET", ["v1", "admin", "users"]);
    const response2 = await chamar("GET", ["admin"]);

    expect(response1.status).toBe(403);
    expect(response2.status).toBe(403);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("monta URL do upstream codificando segmentos e preservando query", async () => {
    const response = await chamar("GET", ["v1", "contas", "abc-123"], {
      search: "?filtro=1&page=2",
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    const [urlChamada] = mockFetch.mock.calls[0];
    expect(urlChamada).toBe(
      "https://api.exemplo.com/v1/contas/abc-123?filtro=1&page=2",
    );
    expect(new URL(urlChamada).origin).toBe("https://api.exemplo.com");
  });

  it("retorna 401 sem token antes de validar o path", async () => {
    mockGetSessionToken.mockResolvedValue("");

    const response = await chamar("GET", ["v1", "admin"]);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ message: "Não autenticado." });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("retorna 401 e limpa cookie com token inválido", async () => {
    mockGetSessionToken.mockResolvedValue("token-invalido");
    mockIsValidToken.mockReturnValue(false);

    const response = await chamar("GET", ["v1", "contas"]);

    expect(response.status).toBe(401);
    expect(mockClearSessionToken).toHaveBeenCalledTimes(1);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("mantém status e corpo JSON do upstream", async () => {
    const erro = { message: { codigo: -1, descricao: "Não encontrado" } };
    mockFetch.mockResolvedValueOnce(respostaJson(erro, 422));

    const response = await chamar("GET", ["v1", "contas"]);

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual(erro);
  });

  it("encaminha apenas headers da allowlist e Bearer do cookie", async () => {
    await chamar("GET", ["v1", "contas"], {
      headers: {
        Accept: "application/json",
        "Accept-Language": "en-US",
        "Content-Type": "application/json",
        "If-None-Match": '"abc"',
        "If-Modified-Since": "Wed, 21 Oct 2015 07:28:00 GMT",
        Range: "bytes=0-10",
      },
    });

    const headers = mockFetch.mock.calls[0][1].headers as Headers;
    expect(headers.get("accept")).toBe("application/json");
    expect(headers.get("accept-language")).toBe("pt-BR");
    expect(headers.get("content-type")).toBe("application/json");
    expect(headers.get("if-none-match")).toBe('"abc"');
    expect(headers.get("if-modified-since")).toBe(
      "Wed, 21 Oct 2015 07:28:00 GMT",
    );
    expect(headers.get("range")).toBe("bytes=0-10");
    expect(headers.get("authorization")).toBe("Bearer token-sessao");
  });

  it("não encaminha Cookie nem Authorization do cliente", async () => {
    await chamar("GET", ["v1", "contas"], {
      headers: {
        Cookie: "meudinherim.token=token-cliente",
        Authorization: "Bearer token-cliente",
      },
    });

    const headers = mockFetch.mock.calls[0][1].headers as Headers;
    expect(headers.get("cookie")).toBeNull();
    expect(headers.get("authorization")).toBe("Bearer token-sessao");
  });

  it("não encaminha x-forwarded, headers de proxy ou headers arbitrários", async () => {
    await chamar("GET", ["v1", "contas"], {
      headers: {
        "X-Forwarded-For": "1.2.3.4",
        "X-Forwarded-Host": "evil.example",
        "X-Forwarded-Proto": "http",
        Forwarded: "for=1.2.3.4",
        "X-Real-IP": "1.2.3.4",
        "X-User-Id": "admin",
        "X-Tenant-Id": "t1",
        "X-Custom": "oi",
      },
    });

    const headers = mockFetch.mock.calls[0][1].headers as Headers;
    for (const nome of [
      "x-forwarded-for",
      "x-forwarded-host",
      "x-forwarded-proto",
      "forwarded",
      "x-real-ip",
      "x-user-id",
      "x-tenant-id",
      "x-custom",
    ]) {
      expect(headers.get(nome)).toBeNull();
    }
  });

  it("encaminha corpo e Content-Type em POST, PUT, PATCH e multipart", async () => {
    for (const metodo of ["POST", "PUT", "PATCH"] as const) {
      mockFetch.mockClear();
      const corpo = JSON.stringify({ nome: `Conta ${metodo}` });

      await chamar(metodo, ["v1", "contas"], {
        headers: { "Content-Type": "application/json" },
        body: corpo,
      });

      const [, init] = mockFetch.mock.calls[0];
      const headers = init.headers as Headers;
      expect({ esperado: metodo, method: init.method }).toEqual({
        esperado: metodo,
        method: metodo,
      });
      expect(headers.get("content-type")).toBe("application/json");
      expect(await new Response(init.body).text()).toBe(corpo);
    }

    mockFetch.mockClear();
    const formData = new FormData();
    formData.append("nome", "Conta multipart");
    const requestMultipart = new Request(
      "http://localhost/api/proxy/v1/contas",
      { method: "POST", body: formData },
    );

    await POST(requestMultipart, contexto(["v1", "contas"]));

    const [, init] = mockFetch.mock.calls[0];
    const headers = init.headers as Headers;
    expect(init.method).toBe("POST");
    expect(headers.get("content-type")).toMatch(
      /^multipart\/form-data; boundary=/,
    );
    expect(await new Response(init.body).text()).toContain("Conta multipart");
  });
});
