/** @jest-environment node */
import { register } from "../instrumentation";

const SEGREDO_VALIDO = Buffer.alloc(48, 7).toString("base64");
const SEGREDO_LIMITE = Buffer.alloc(32, 5).toString("base64");
const SEGREDO_CURTO = Buffer.alloc(31, 1).toString("base64");

const envOriginal = {
  JWT_SECRET_KEY: process.env.JWT_SECRET_KEY,
  NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL,
  NODE_ENV: process.env.NODE_ENV,
  NEXT_RUNTIME: process.env.NEXT_RUNTIME,
  NEXT_PHASE: process.env.NEXT_PHASE,
};

beforeEach(() => {
  process.env.JWT_SECRET_KEY = SEGREDO_VALIDO;
  process.env.NEXT_PUBLIC_BASE_URL = "https://api.exemplo.com";
  process.env.NODE_ENV = "test";
  delete process.env.NEXT_RUNTIME;
  delete process.env.NEXT_PHASE;
});

afterAll(() => {
  for (const [chave, valor] of Object.entries(envOriginal)) {
    if (valor === undefined) delete process.env[chave];
    else process.env[chave] = valor;
  }
});

describe("instrumentation register", () => {
  it("falha ao registrar com JWT_SECRET_KEY ausente ou vazia", async () => {
    delete process.env.JWT_SECRET_KEY;
    await expect(register()).rejects.toThrow(/JWT_SECRET_KEY/);

    process.env.JWT_SECRET_KEY = "";
    await expect(register()).rejects.toThrow(/JWT_SECRET_KEY/);
  });

  it("falha ao registrar com JWT_SECRET_KEY curta", async () => {
    process.env.JWT_SECRET_KEY = SEGREDO_CURTO;

    await expect(register()).rejects.toThrow(/32 bytes/);
  });

  it("falha ao registrar sem NEXT_PUBLIC_BASE_URL", async () => {
    delete process.env.NEXT_PUBLIC_BASE_URL;

    await expect(register()).rejects.toThrow(/NEXT_PUBLIC_BASE_URL/);
  });

  it("falha ao registrar com NEXT_PUBLIC_BASE_URL http em produção", async () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_BASE_URL = "http://localhost:8080";

    await expect(register()).rejects.toThrow(/https/);
  });

  it("registra sem erro com configuração válida", async () => {
    await expect(register()).resolves.toBeUndefined();

    process.env.JWT_SECRET_KEY = SEGREDO_LIMITE;
    await expect(register()).resolves.toBeUndefined();
  });
});
