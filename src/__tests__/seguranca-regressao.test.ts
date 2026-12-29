/** @jest-environment node */
import fs from "fs";
import path from "path";

const raiz = process.cwd();

function arquivosEm(diretorio: string): string[] {
  if (!fs.existsSync(diretorio)) return [];

  return fs
    .readdirSync(diretorio, { withFileTypes: true })
    .flatMap((entrada) => {
      const caminho = path.join(diretorio, entrada.name);
      return entrada.isDirectory() ? arquivosEm(caminho) : [caminho];
    });
}

function arquivosDeCodigo(): string[] {
  return arquivosEm(path.join(raiz, "src")).filter((arquivo) =>
    /\.(ts|tsx|js|jsx)$/.test(arquivo),
  );
}

describe("regressões de segurança", () => {
  it("não mantém o diretório legacy no repositório", () => {
    expect(fs.existsSync(path.join(raiz, "legacy"))).toBe(false);
  });

  it("não referencia legacy nas configurações", () => {
    const configuracoes = [
      "tsconfig.json",
      "jest.config.ts",
      "eslint.config.mjs",
      "AGENTS.md",
    ];

    for (const config of configuracoes) {
      const conteudo = fs.readFileSync(path.join(raiz, config), "utf8");
      expect({ config, referenciaLegacy: /legacy\//i.test(conteudo) }).toEqual({
        config,
        referenciaLegacy: false,
      });
    }
  });

  it("não contém dangerouslySetInnerHTML em src", () => {
    const termo = "dangerouslySet" + "InnerHTML";
    const ocorrencias = arquivosDeCodigo()
      .filter((arquivo) => arquivo !== __filename)
      .filter((arquivo) =>
        fs.readFileSync(arquivo, "utf8").includes(termo),
      );

    expect(ocorrencias).toEqual([]);
  });

  it("não usa fallback vazio para JWT_SECRET_KEY em src", () => {
    const padrao = new RegExp("JWT_SECRET_KEY\\s*(?:\\|\\||\\?\\?)");
    const ocorrencias = arquivosDeCodigo().filter((arquivo) =>
      padrao.test(fs.readFileSync(arquivo, "utf8")),
    );

    expect(ocorrencias).toEqual([]);
  });
});
