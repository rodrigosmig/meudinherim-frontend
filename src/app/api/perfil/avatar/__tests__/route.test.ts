/** @jest-environment node */
import jwt from "jsonwebtoken";

import { getSessionToken, setSessionToken } from "@/helpers/session-server-helper";
import { POST } from "../route";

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

function criarToken() {
  return jwt.sign(
    {
      user: {
        id: "1",
        nome: "Ana",
        email: "ana@exemplo.com",
        ativaNotificacao: true,
        avatar: "",
      },
      sub: "ana@exemplo.com",
    },
    Buffer.from(SEGREDO_VALIDO, "base64"),
    { algorithm: "HS256", expiresIn: "10m" },
  );
}

function criarRequestAvatar() {
  const formData = new FormData();
  formData.append("file", new Blob(["conteudo"], { type: "image/png" }), "avatar.png");
  return new Request("http://localhost/api/perfil/avatar", {
    method: "POST",
    body: formData,
  });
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

describe("POST /api/perfil/avatar", () => {
  it("reemite o cookie do avatar com validade de 1 hora", async () => {
    const urlAvatar = "https://s3.exemplo.com/avatar.png";
    mockGetSessionToken.mockResolvedValue(criarToken());
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ data: { urlAvatar } }),
    });

    const response = await POST(criarRequestAvatar());

    expect(response.status).toBe(200);
    expect(mockSetSessionToken).toHaveBeenCalledTimes(1);
    const novoToken = mockSetSessionToken.mock.calls[0][0] as string;
    const decoded = jwt.verify(
      novoToken,
      Buffer.from(SEGREDO_VALIDO, "base64"),
    ) as jwt.JwtPayload;

    expect(decoded.exp! - decoded.iat!).toBe(3600);
    expect(decoded.user).toMatchObject({
      id: "1",
      nome: "Ana",
      email: "ana@exemplo.com",
      avatar: urlAvatar,
    });
    expect(decoded.sub).toBe("ana@exemplo.com");
  });

  it("retorna 401 quando o token da sessão é inválido", async () => {
    mockGetSessionToken.mockResolvedValue("token-invalido");

    const response = await POST(criarRequestAvatar());

    expect(response.status).toBe(401);
    expect(mockSetSessionToken).not.toHaveBeenCalled();
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
