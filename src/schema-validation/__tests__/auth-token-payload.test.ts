import { TokenPayloadSchema } from "../auth";

const payloadValido = {
  user: { id: "1", nome: "Ana", email: "ana@exemplo.com" },
  sub: "ana@exemplo.com",
  iat: 1700000000,
  exp: 1700003600,
};

describe("TokenPayloadSchema", () => {
  it("exporta TokenPayloadSchema com exp obrigatório", () => {
    const semExp: Record<string, unknown> = { ...payloadValido };
    delete semExp.exp;

    expect(TokenPayloadSchema.safeParse(payloadValido).success).toBe(true);
    expect(TokenPayloadSchema.safeParse(semExp).success).toBe(false);
  });

  it("rejeita payload com user.id vazio", () => {
    const payload = {
      ...payloadValido,
      user: { ...payloadValido.user, id: "" },
    };

    expect(TokenPayloadSchema.safeParse(payload).success).toBe(false);
  });

  it("rejeita payload com e-mail inválido", () => {
    const payload = {
      ...payloadValido,
      user: { ...payloadValido.user, email: "invalido" },
    };

    expect(TokenPayloadSchema.safeParse(payload).success).toBe(false);
  });

  it("aceita avatar nulo retornado pelo backend para usuários sem imagem", () => {
    const payload = {
      ...payloadValido,
      user: { ...payloadValido.user, avatar: null },
    };

    const resultado = TokenPayloadSchema.safeParse(payload);

    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data.user.avatar).toBeNull();
    }
  });

  it("aceita payload completo com exp numérico", () => {
    const resultado = TokenPayloadSchema.safeParse(payloadValido);

    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data.exp).toBe(payloadValido.exp);
      expect(resultado.data.user.id).toBe("1");
      expect(resultado.data.sub).toBe(payloadValido.sub);
    }
  });
});
