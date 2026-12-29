/** @jest-environment node */
import jwt from "jsonwebtoken";
import { NextRequest } from "next/server";

import { proxy } from "../proxy";

const SEGREDO_VALIDO = Buffer.alloc(48, 7).toString("base64");
const segredoOriginal = process.env.JWT_SECRET_KEY;

const payload = {
  user: {
    id: "1",
    nome: "Ana",
    email: "ana@exemplo.com",
    ativaNotificacao: true,
    avatar: "",
  },
  sub: "ana@exemplo.com",
};

function tokenCom(segredo: string, opcoes: jwt.SignOptions = {}) {
  return jwt.sign(
    payload,
    Buffer.from(segredo, "base64"),
    { algorithm: "HS256", expiresIn: "1h", ...opcoes },
  );
}

function criarRequest(pathname: string, token?: string) {
  const headers = new Headers();
  if (token !== undefined) {
    headers.set("cookie", `meudinherim.token=${token}`);
  }
  return new NextRequest(`http://localhost${pathname}`, { headers });
}

beforeEach(() => {
  process.env.JWT_SECRET_KEY = SEGREDO_VALIDO;
});

afterAll(() => {
  if (segredoOriginal === undefined) delete process.env.JWT_SECRET_KEY;
  else process.env.JWT_SECRET_KEY = segredoOriginal;
});

describe("proxy de rotas", () => {
  it("redireciona para /login sem cookie em rota protegida", () => {
    const response = proxy(criarRequest("/"));

    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location")!).pathname).toBe("/login");
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("redireciona para /login e apaga cookie aleatório", () => {
    const response = proxy(criarRequest("/", "cookie-aleatorio"));

    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location")!).pathname).toBe("/login");
    expect(response.headers.get("set-cookie")).toContain("meudinherim.token=;");
  });

  it("redireciona para /login e apaga cookie expirado", () => {
    const response = proxy(
      criarRequest("/", tokenCom(SEGREDO_VALIDO, { expiresIn: -10 })),
    );

    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location")!).pathname).toBe("/login");
    expect(response.headers.get("set-cookie")).toContain("meudinherim.token=;");
  });

  it("permite /login com cookie inválido e apaga o cookie", () => {
    const response = proxy(criarRequest("/login", "cookie-aleatorio"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("set-cookie")).toContain("meudinherim.token=;");
  });

  it("permite rota protegida com cookie válido", () => {
    const response = proxy(criarRequest("/", tokenCom(SEGREDO_VALIDO)));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("redireciona /login para / com cookie válido", () => {
    const response = proxy(criarRequest("/login", tokenCom(SEGREDO_VALIDO)));

    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location")!).pathname).toBe("/");
  });

  it("rejeita cookie com token assinado com chave vazia", () => {
    delete process.env.JWT_SECRET_KEY;

    const response = proxy(criarRequest("/", tokenCom("")));

    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location")!).pathname).toBe("/login");
    expect(response.headers.get("set-cookie")).toContain("meudinherim.token=;");
  });
});
