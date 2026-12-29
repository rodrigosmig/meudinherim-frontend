/** @jest-environment node */
import {
  montarUrlUpstream,
  resolverRecursoBase,
  validarSegmentosPath,
} from "../proxy-path-helper";

describe("proxy-path-helper", () => {
  it("rejeita segmentos com traversal, separadores, encoding e vazios", () => {
    const invalidos = [
      [],
      ["."],
      [".."],
      ["a/b"],
      ["a\\b"],
      ["%2f"],
      ["%5c"],
      ["%"],
      ["a\0b"],
      [""],
      ["a b"],
      ["a.b"],
    ];

    for (const segmentos of invalidos) {
      expect(validarSegmentosPath(segmentos)).toBe(false);
    }
  });

  it("aceita segmentos alfanuméricos com hífen e underscore", () => {
    expect(validarSegmentosPath(["v1", "contas", "abc-123_x"])).toBe(true);
    expect(validarSegmentosPath(["V1", "Contas"])).toBe(true);
  });

  it("resolve o recurso base com e sem prefixo v1", () => {
    expect(resolverRecursoBase(["v1", "contas", "x"])).toBe("contas");
    expect(resolverRecursoBase(["v1", "Contas"])).toBe("contas");
    expect(resolverRecursoBase(["Admin"])).toBe("admin");
    expect(resolverRecursoBase(["v1"])).toBe("");
  });

  it("monta URL do upstream codificando segmentos e preservando query", () => {
    expect(
      montarUrlUpstream(
        "https://api.exemplo.com",
        ["v1", "contas", "a/b"],
        "?filtro=1",
      ),
    ).toBe("https://api.exemplo.com/v1/contas/a%2Fb?filtro=1");

    expect(
      montarUrlUpstream(
        "https://api.exemplo.com/api/",
        ["v1", "contas", "123"],
        "",
      ),
    ).toBe("https://api.exemplo.com/api/v1/contas/123");
  });

  it("lança erro quando a URL final sai do origin ou do recurso permitido", () => {
    expect(() =>
      montarUrlUpstream(
        "https://api.exemplo.com",
        ["v1", "contas", ".."],
        "",
      ),
    ).toThrow(/recurso permitido/);

    expect(() =>
      montarUrlUpstream("https://api.exemplo.com", ["v1"], ""),
    ).toThrow(/recurso permitido/);
  });
});
