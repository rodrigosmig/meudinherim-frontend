/** @jest-environment node */
import { TokenPayloadSchema } from "@/schema-validation/auth";
import jwt from "jsonwebtoken";

import {
  assinarToken,
  isValidToken,
  obterSegredoJwt,
  verificarAssinatura,
} from "../token-helper";

const SEGREDO_VALIDO = Buffer.alloc(48, 7).toString("base64");
const OUTRO_SEGREDO = Buffer.alloc(48, 9).toString("base64");
const SEGREDO_CURTO = Buffer.alloc(16, 1).toString("base64");
const SEGREDO_LIMITE = Buffer.alloc(32, 3).toString("base64");
const SEGREDO_ABAIXO_LIMITE = Buffer.alloc(31, 3).toString("base64");

const payloadValido = {
  user: { id: "1", nome: "Ana", email: "ana@exemplo.com" },
  sub: "ana@exemplo.com",
};

const segredoOriginal = process.env.JWT_SECRET_KEY;

function assinarCom(
  segredo: string,
  payload: object,
  opcoes: jwt.SignOptions = {},
) {
  return jwt.sign(payload, Buffer.from(segredo, "base64"), {
    algorithm: "HS256",
    expiresIn: "1h",
    ...opcoes,
  });
}

beforeEach(() => {
  process.env.JWT_SECRET_KEY = SEGREDO_VALIDO;
});

afterAll(() => {
  if (segredoOriginal === undefined) {
    delete process.env.JWT_SECRET_KEY;
  } else {
    process.env.JWT_SECRET_KEY = segredoOriginal;
  }
});

describe("token-helper", () => {
  it("lança erro quando JWT_SECRET_KEY está ausente ou vazia", () => {
    delete process.env.JWT_SECRET_KEY;
    expect(() => obterSegredoJwt()).toThrow(/JWT_SECRET_KEY/);

    process.env.JWT_SECRET_KEY = "";
    expect(() => obterSegredoJwt()).toThrow(/JWT_SECRET_KEY/);

    process.env.JWT_SECRET_KEY = "   ";
    expect(() => obterSegredoJwt()).toThrow(/JWT_SECRET_KEY/);
  });

  it("lança erro quando JWT_SECRET_KEY decodifica menos de 32 bytes", () => {
    process.env.JWT_SECRET_KEY = SEGREDO_ABAIXO_LIMITE;
    expect(() => obterSegredoJwt()).toThrow(/32 bytes/);

    process.env.JWT_SECRET_KEY = SEGREDO_CURTO;
    expect(() => obterSegredoJwt()).toThrow(/32 bytes/);

    process.env.JWT_SECRET_KEY = SEGREDO_LIMITE;
    expect(obterSegredoJwt()).toHaveLength(32);
  });

  it("rejeita verificação quando JWT_SECRET_KEY está ausente ou vazia", () => {
    const token = assinarCom("", payloadValido);

    delete process.env.JWT_SECRET_KEY;
    expect(verificarAssinatura(token)).toMatchObject({ valido: false });
    expect(isValidToken(token)).toBe(false);

    process.env.JWT_SECRET_KEY = "";
    expect(verificarAssinatura(token)).toMatchObject({ valido: false });
  });

  it("rejeita verificação quando JWT_SECRET_KEY tem menos de 32 bytes", () => {
    process.env.JWT_SECRET_KEY = SEGREDO_ABAIXO_LIMITE;
    const tokenAbaixo = assinarCom(SEGREDO_ABAIXO_LIMITE, payloadValido);
    expect(verificarAssinatura(tokenAbaixo)).toMatchObject({ valido: false });

    process.env.JWT_SECRET_KEY = SEGREDO_LIMITE;
    const tokenNoLimite = assinarCom(SEGREDO_LIMITE, payloadValido);
    expect(verificarAssinatura(tokenNoLimite)).toMatchObject({ valido: true });
  });

  it("rejeita token assinado com chave vazia", () => {
    const token = assinarCom("", payloadValido);

    delete process.env.JWT_SECRET_KEY;
    expect(verificarAssinatura(token)).toMatchObject({ valido: false });

    process.env.JWT_SECRET_KEY = "";
    expect(verificarAssinatura(token)).toMatchObject({ valido: false });
  });

  it("rejeita token assinado com outro segredo", () => {
    const token = assinarCom(OUTRO_SEGREDO, payloadValido);

    expect(verificarAssinatura(token)).toMatchObject({ valido: false });
  });

  it("rejeita token sem exp", () => {
    const token = jwt.sign(
      payloadValido,
      Buffer.from(SEGREDO_VALIDO, "base64"),
      { algorithm: "HS256" },
    );

    expect(verificarAssinatura(token)).toMatchObject({ valido: false });
  });

  it("rejeita token com exp expirado", () => {
    const token = assinarCom(SEGREDO_VALIDO, payloadValido, {
      expiresIn: -10,
    });

    expect(verificarAssinatura(token)).toMatchObject({ valido: false });
  });

  it("rejeita token com alg none", () => {
    const header = Buffer.from(
      JSON.stringify({ alg: "none", typ: "JWT" }),
    ).toString("base64url");
    const body = Buffer.from(
      JSON.stringify({
        ...payloadValido,
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    ).toString("base64url");

    expect(verificarAssinatura(`${header}.${body}.`)).toMatchObject({
      valido: false,
    });
  });

  it("rejeita payload fora do TokenPayloadSchema", () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const payloadsInvalidos = [
      { exp },
      { user: { id: "", nome: "Ana", email: "ana@exemplo.com" }, exp },
      { user: { id: "1", nome: "Ana", email: "invalido" }, exp },
    ];

    for (const payload of payloadsInvalidos) {
      const token = jwt.sign(
        payload,
        Buffer.from(SEGREDO_VALIDO, "base64"),
        { algorithm: "HS256" },
      );
      expect(verificarAssinatura(token)).toMatchObject({ valido: false });
    }
  });

  it("aceita token válido com avatar nulo", () => {
    const token = assinarCom(SEGREDO_VALIDO, {
      ...payloadValido,
      user: { ...payloadValido.user, ativaNotificacao: false, avatar: null },
    });
    const resultado = verificarAssinatura(token);

    expect(resultado.valido).toBe(true);
    if (resultado.valido) {
      expect(resultado.payload.user.avatar).toBeNull();
    }
  });

  it("aceita token válido e retorna payload tipado com exp", () => {
    const token = assinarCom(SEGREDO_VALIDO, payloadValido);
    const resultado = verificarAssinatura(token);

    expect(resultado.valido).toBe(true);
    if (resultado.valido) {
      expect(resultado.payload.user).toMatchObject(payloadValido.user);
      expect(typeof resultado.payload.exp).toBe("number");
      expect(resultado.payload.exp * 1000).toBeGreaterThan(Date.now());
      expect(resultado.payload.sub).toBe(payloadValido.sub);
    }
  });

  it("aplica TokenPayloadSchema exportado na verificação", () => {
    expect(TokenPayloadSchema.safeParse(payloadValido).success).toBe(false);

    const tokenSemExp = jwt.sign(
      payloadValido,
      Buffer.from(SEGREDO_VALIDO, "base64"),
      { algorithm: "HS256" },
    );

    expect(verificarAssinatura(tokenSemExp).valido).toBe(false);
  });

  it("assina token com expiresIn de 1 hora e claims user e sub", () => {
    const token = assinarToken({
      user: payloadValido.user,
      sub: payloadValido.sub,
    });
    const decoded = jwt.verify(
      token,
      Buffer.from(SEGREDO_VALIDO, "base64"),
    ) as jwt.JwtPayload;

    expect(decoded.exp! - decoded.iat!).toBe(3600);
    expect(decoded.user).toEqual(payloadValido.user);
    expect(decoded.sub).toBe(payloadValido.sub);
  });
});
