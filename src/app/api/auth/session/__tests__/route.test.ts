/** @jest-environment node */
import jwt from "jsonwebtoken";

import { getSessionToken } from "@/helpers/session-server-helper";
import { GET } from "../route";

jest.mock("@/helpers/session-server-helper", () => ({
  getSessionToken: jest.fn(),
}));

const SEGREDO_VALIDO = Buffer.alloc(48, 7).toString("base64");
const segredoOriginal = process.env.JWT_SECRET_KEY;
const mockGetSessionToken = getSessionToken as jest.Mock;

const usuario = {
  id: "1",
  nome: "Ana",
  email: "ana@exemplo.com",
  ativaNotificacao: true,
  avatar: "",
};

function assinar(segredo: string, opcoes: jwt.SignOptions = {}) {
  return jwt.sign(
    { user: usuario, sub: usuario.email },
    Buffer.from(segredo, "base64"),
    { algorithm: "HS256", expiresIn: "1h", ...opcoes },
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  process.env.JWT_SECRET_KEY = SEGREDO_VALIDO;
});

afterAll(() => {
  if (segredoOriginal === undefined) delete process.env.JWT_SECRET_KEY;
  else process.env.JWT_SECRET_KEY = segredoOriginal;
});

describe("GET /api/auth/session", () => {
  it("retorna 401 para token assinado com chave vazia", async () => {
    mockGetSessionToken.mockResolvedValue(assinar(""));
    delete process.env.JWT_SECRET_KEY;

    const response = await GET();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ authenticated: false });
  });

  it("retorna 401 quando não há cookie de sessão", async () => {
    mockGetSessionToken.mockResolvedValue("");

    const response = await GET();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ authenticated: false });
  });

  it("retorna 401 para token expirado", async () => {
    mockGetSessionToken.mockResolvedValue(
      assinar(SEGREDO_VALIDO, { expiresIn: -10 }),
    );

    const response = await GET();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ authenticated: false });
  });

  it("retorna 200 com usuário para token válido", async () => {
    mockGetSessionToken.mockResolvedValue(assinar(SEGREDO_VALIDO));

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      authenticated: true,
      user: usuario,
    });
  });
});
