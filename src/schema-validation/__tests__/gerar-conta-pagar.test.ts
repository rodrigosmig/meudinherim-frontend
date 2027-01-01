import { gerarContaAPagarSchema } from "../gerar-conta-pagar";

// ── gerarContaAPagarSchema ────────────────────────────────────────────────────

describe("gerarContaAPagarSchema", () => {
  describe("idCategoria", () => {
    it("valida com idCategoria preenchida e descricao vazia", () => {
      expect(
        gerarContaAPagarSchema.safeParse({ idCategoria: "cat-1", descricao: "" }).success,
      ).toBe(true);
    });

    it("falha com string vazia", () => {
      expect(
        gerarContaAPagarSchema.safeParse({ idCategoria: "", descricao: "Conta" }).success,
      ).toBe(false);
    });

    it("valida com UUID", () => {
      expect(
        gerarContaAPagarSchema.safeParse({
          idCategoria: "550e8400-e29b-41d4-a716-446655440000",
          descricao: "",
        }).success,
      ).toBe(true);
    });

    it("falha com campo ausente", () => {
      expect(gerarContaAPagarSchema.safeParse({ descricao: "" }).success).toBe(false);
    });

    it("falha com tipo inválido (número em vez de string)", () => {
      expect(
        gerarContaAPagarSchema.safeParse({ idCategoria: 123, descricao: "" }).success,
      ).toBe(false);
    });
  });

  describe("descricao", () => {
    it("aceita descricao vazia", () => {
      expect(
        gerarContaAPagarSchema.safeParse({ idCategoria: "cat-1", descricao: "" }).success,
      ).toBe(true);
    });

    it("aceita descricao somente com espaços", () => {
      expect(
        gerarContaAPagarSchema.safeParse({ idCategoria: "cat-1", descricao: "   " }).success,
      ).toBe(true);
    });

    it("aceita descricao com 2 caracteres", () => {
      expect(
        gerarContaAPagarSchema.safeParse({ idCategoria: "cat-1", descricao: "ab" }).success,
      ).toBe(true);
    });

    it("rejeita descricao com 1 caractere", () => {
      const result = gerarContaAPagarSchema.safeParse({
        idCategoria: "cat-1",
        descricao: "a",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toEqual(["descricao"]);
        expect(result.error.issues[0].message).toBe(
          "A descrição deve conter no mínimo 2 caracteres",
        );
      }
    });

    it("rejeita descricao com 1 caractere após remover espaços nas pontas", () => {
      const result = gerarContaAPagarSchema.safeParse({
        idCategoria: "cat-1",
        descricao: "  a  ",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe(
          "A descrição deve conter no mínimo 2 caracteres",
        );
      }
    });

    it("aceita descricao com exatamente 250 caracteres", () => {
      expect(
        gerarContaAPagarSchema.safeParse({
          idCategoria: "cat-1",
          descricao: "a".repeat(250),
        }).success,
      ).toBe(true);
    });

    it("rejeita descricao com 251 caracteres", () => {
      const result = gerarContaAPagarSchema.safeParse({
        idCategoria: "cat-1",
        descricao: "a".repeat(251),
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toEqual(["descricao"]);
        expect(result.error.issues[0].message).toBe(
          "A descrição deve conter no máximo 250 caracteres",
        );
      }
    });

    it("rejeita descricao com 251 caracteres úteis cercada de espaços", () => {
      const result = gerarContaAPagarSchema.safeParse({
        idCategoria: "cat-1",
        descricao: `  ${"a".repeat(251)}  `,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe(
          "A descrição deve conter no máximo 250 caracteres",
        );
      }
    });

    it("falha quando descricao está ausente", () => {
      expect(gerarContaAPagarSchema.safeParse({ idCategoria: "cat-1" }).success).toBe(false);
    });
  });
});
