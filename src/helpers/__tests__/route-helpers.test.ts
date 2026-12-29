/** @jest-environment node */
import { getApiBaseUrl } from "../route-helpers";

const baseUrlOriginal = process.env.NEXT_PUBLIC_BASE_URL;
const nodeEnvOriginal = process.env.NODE_ENV;
const nextPhaseOriginal = process.env.NEXT_PHASE;

beforeEach(() => {
  process.env.NEXT_PUBLIC_BASE_URL = "https://api.exemplo.com";
  process.env.NODE_ENV = "test";
  delete process.env.NEXT_PHASE;
});

afterAll(() => {
  if (baseUrlOriginal === undefined) delete process.env.NEXT_PUBLIC_BASE_URL;
  else process.env.NEXT_PUBLIC_BASE_URL = baseUrlOriginal;

  process.env.NODE_ENV = nodeEnvOriginal;

  if (nextPhaseOriginal === undefined) delete process.env.NEXT_PHASE;
  else process.env.NEXT_PHASE = nextPhaseOriginal;
});

describe("getApiBaseUrl", () => {
  it("lança erro quando NEXT_PUBLIC_BASE_URL está ausente ou vazia", () => {
    delete process.env.NEXT_PUBLIC_BASE_URL;
    expect(() => getApiBaseUrl()).toThrow(/NEXT_PUBLIC_BASE_URL/);

    process.env.NEXT_PUBLIC_BASE_URL = "";
    expect(() => getApiBaseUrl()).toThrow(/NEXT_PUBLIC_BASE_URL/);

    process.env.NEXT_PUBLIC_BASE_URL = "   ";
    expect(() => getApiBaseUrl()).toThrow(/NEXT_PUBLIC_BASE_URL/);
  });

  it("lança erro quando NEXT_PUBLIC_BASE_URL não é URL válida", () => {
    process.env.NEXT_PUBLIC_BASE_URL = "nao-e-url";
    expect(() => getApiBaseUrl()).toThrow(/NEXT_PUBLIC_BASE_URL/);

    process.env.NEXT_PUBLIC_BASE_URL = "ftp://api.exemplo.com";
    expect(() => getApiBaseUrl()).toThrow(/NEXT_PUBLIC_BASE_URL/);
  });

  it("lança erro quando NEXT_PUBLIC_BASE_URL não usa https em produção", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_BASE_URL = "http://localhost:8080";

    expect(() => getApiBaseUrl()).toThrow(/https/);

    process.env.NEXT_PUBLIC_BASE_URL = "http://api.exemplo.com";
    expect(() => getApiBaseUrl()).toThrow(/https/);
  });

  it("retorna NEXT_PUBLIC_BASE_URL sem barras finais", () => {
    process.env.NEXT_PUBLIC_BASE_URL = "https://api.exemplo.com/";
    expect(getApiBaseUrl()).toBe("https://api.exemplo.com");

    process.env.NEXT_PUBLIC_BASE_URL = "https://api.exemplo.com///";
    expect(getApiBaseUrl()).toBe("https://api.exemplo.com");
  });

  it("aceita http localhost fora de produção", () => {
    process.env.NEXT_PUBLIC_BASE_URL = "http://localhost:8080";

    expect(getApiBaseUrl()).toBe("http://localhost:8080");
  });

  it("ignora a exigência de https na fase phase-production-build", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PHASE = "phase-production-build";
    process.env.NEXT_PUBLIC_BASE_URL = "http://localhost:8080";

    expect(getApiBaseUrl()).toBe("http://localhost:8080");
  });

  it("preserva o caminho base da URL configurada", () => {
    process.env.NEXT_PUBLIC_BASE_URL = "https://api.exemplo.com/api/";

    expect(getApiBaseUrl()).toBe("https://api.exemplo.com/api");
  });
});
