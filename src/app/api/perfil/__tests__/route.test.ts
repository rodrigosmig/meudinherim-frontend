/** @jest-environment node */
import jwt from "jsonwebtoken";

import { getSessionToken, setSessionToken } from "@/helpers/session-server-helper";
import { PUT } from "../route";

jest.mock("@/helpers/session-server-helper", () => ({
  getSessionToken: jest.fn(),
  setSessionToken: jest.fn(),
}));

const SEGREDO_VALIDO = Buffer.alloc(48, 7).toString("base64");
const segredoOriginal = process.env.JWT_SECRET_KEY;
const baseUrlOriginal = process.env.NEXT_PUBLIC_BASE_URL;
const mockGetSessionToken = getSessionToken as jest.Mock;
const mockSetSessionToken = setSessionToken as jest.Mock;
const mockFetch = jest.fn();

const usuarioAtualizado = {
  id: "1",
  nome: "Ana Nova",
  email: "ana@exemplo.com",
  ativaNotificacao: true,
  avatar: "",
};

function criarToken(expiraEmSegundos: number) {
  return jwt.sign(
    {
      user: {
        id: "1",
        nome: "Ana",
        email: "ana@exemplo.com",
        ativaNotificacao: false,
        avatar: "",
      },
      sub: "ana@exemplo.com",
    },
    Buffer.from(SEGREDO_VALIDO, "base64"),
    { algorithm: "HS256", expiresIn: expiraEmSegundos },
  );
}

beforeAll(() => {
  global.fetch = mockFetch as unknown as typeof fetch;
});

beforeEach(() => {
  jest.clearAllMocks();
  process.env.JWT_SECRET_KEY = SEGREDO_VALIDO;
  process.env.NEXT_PUBLIC_BASE_URL = "http://api.test";
});

afterAll(() => {
  if (segredoOriginal === undefined) delete process.env.JWT_SECRET_KEY;
  else process.env.JWT_SECRET_KEY = segredoOriginal;
  if (baseUrlOriginal === undefined) delete process.env.NEXT_PUBLIC_BASE_URL;
  else process.env.NEXT_PUBLIC_BASE_URL = baseUrlOriginal;
});

describe("PUT /api/perfil", () => {
  it("reemite o cookie de sessão com validade de 1 hora", async () => {
    const tokenAntigo = criarToken(300);
    const decodedAntigo = jwt.decode(tokenAntigo) as jwt.JwtPayload;
    mockGetSessionToken.mockResolvedValue(tokenAntigo);
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ data: { usuario: usuarioAtualizado } }),
    });

    const response = await PUT(
      new Request("http://localhost/api/perfil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: "Ana Nova",
          email: "ana@exemplo.com",
          ativaNotificacao: true,
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mockSetSessionToken).toHaveBeenCalledTimes(1);
    const novoToken = mockSetSessionToken.mock.calls[0][0] as string;
    const decodedNovo = jwt.verify(
      novoToken,
      Buffer.from(SEGREDO_VALIDO, "base64"),
    ) as jwt.JwtPayload;

    expect(decodedNovo.exp! - decodedNovo.iat!).toBe(3600);
    expect(decodedNovo.exp!).toBeGreaterThan(decodedAntigo.exp!);
    expect(decodedNovo.user).toMatchObject(usuarioAtualizado);
    expect(decodedNovo.sub).toBe("ana@exemplo.com");
  });

  it("retorna 401 quando o token da sessão é inválido", async () => {
    mockGetSessionToken.mockResolvedValue("token-invalido");

    const response = await PUT(
      new Request("http://localhost/api/perfil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
    );

    expect(response.status).toBe(401);
    expect(mockSetSessionToken).not.toHaveBeenCalled();
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
