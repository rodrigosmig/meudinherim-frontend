import { cartoesService } from "../cartoes-service";
import { categoriasService } from "../categorias-service";
import { cobrancasService } from "../cobrancas-service";
import { conexoesService } from "../conexoes-service";
import { contasAPagarService } from "../contas-a-pagar-service";
import { contasAReceberService } from "../contas-a-receber-service";
import { contasService } from "../contas-service";
import { faturasService } from "../faturas-service";
import { lancamentoCartaoService } from "../lancamento-cartao-service";
import { lancamentoContaService } from "../lancamento-conta-service";
import { notificacaoService } from "../notificacoes-service";
import { orcamentoService } from "../orcamentos-service";

const ID_MALICIOSO = "a/b?c#d";
const ID_CODIFICADO = "a%2Fb%3Fc%23d";
const mockFetch = jest.fn();

const casos: Array<[string, () => Promise<unknown>]> = [
  [
    "cartoesService.alterar",
    () => cartoesService.alterar(ID_MALICIOSO, {} as never),
  ],
  ["cartoesService.obter", () => cartoesService.obter(ID_MALICIOSO)],
  ["cartoesService.ativar", () => cartoesService.ativar(ID_MALICIOSO)],
  ["cartoesService.desativar", () => cartoesService.desativar(ID_MALICIOSO)],
  [
    "categoriasService.alterar",
    () => categoriasService.alterar(ID_MALICIOSO, {} as never),
  ],
  ["categoriasService.obter", () => categoriasService.obter(ID_MALICIOSO)],
  ["categoriasService.deletar", () => categoriasService.deletar(ID_MALICIOSO)],
  ["categoriasService.ativar", () => categoriasService.ativar(ID_MALICIOSO)],
  [
    "categoriasService.desativar",
    () => categoriasService.desativar(ID_MALICIOSO),
  ],
  [
    "cobrancasService.gerarContaAPagar",
    () => cobrancasService.gerarContaAPagar(ID_MALICIOSO, {} as never),
  ],
  ["cobrancasService.cancelar", () => cobrancasService.cancelar(ID_MALICIOSO)],
  [
    "cobrancasService.marcarComoPaga",
    () => cobrancasService.marcarComoPaga(ID_MALICIOSO),
  ],
  ["conexoesService.aceitar", () => conexoesService.aceitar(ID_MALICIOSO)],
  ["conexoesService.recusar", () => conexoesService.recusar(ID_MALICIOSO)],
  ["conexoesService.remover", () => conexoesService.remover(ID_MALICIOSO)],
  [
    "contasAPagarService.alterar",
    () => contasAPagarService.alterar(ID_MALICIOSO, {} as never),
  ],
  [
    "contasAPagarService.obter",
    () => contasAPagarService.obter(ID_MALICIOSO),
  ],
  [
    "contasAPagarService.deletar",
    () => contasAPagarService.deletar(ID_MALICIOSO),
  ],
  [
    "contasAPagarService.pagamento",
    () => contasAPagarService.pagamento(ID_MALICIOSO, {} as never),
  ],
  [
    "contasAPagarService.cancelarPagamento",
    () =>
      contasAPagarService.cancelarPagamento(ID_MALICIOSO, "PARCELADO" as never),
  ],
  [
    "contasAReceberService.alterar",
    () => contasAReceberService.alterar(ID_MALICIOSO, {} as never),
  ],
  [
    "contasAReceberService.obter",
    () => contasAReceberService.obter(ID_MALICIOSO),
  ],
  [
    "contasAReceberService.deletar",
    () => contasAReceberService.deletar(ID_MALICIOSO),
  ],
  [
    "contasAReceberService.pagamento",
    () => contasAReceberService.pagamento(ID_MALICIOSO, {} as never),
  ],
  [
    "contasAReceberService.cancelarRecebimento",
    () =>
      contasAReceberService.cancelarRecebimento(
        ID_MALICIOSO,
        "PARCELADO" as never,
      ),
  ],
  [
    "contasService.alterar",
    () => contasService.alterar(ID_MALICIOSO, {} as never),
  ],
  ["contasService.obter", () => contasService.obter(ID_MALICIOSO)],
  ["contasService.deletar", () => contasService.deletar(ID_MALICIOSO)],
  ["contasService.ativar", () => contasService.ativar(ID_MALICIOSO)],
  ["contasService.desativar", () => contasService.desativar(ID_MALICIOSO)],
  [
    "faturasService.listar",
    () =>
      faturasService.listar({
        idCartao: ID_MALICIOSO,
        status: "ABERTA",
        comPaginacao: false,
        pagina: 1,
        size: 10,
      } as never),
  ],
  [
    "faturasService.obter",
    () => faturasService.obter(ID_MALICIOSO, ID_MALICIOSO),
  ],
  [
    "faturasService.pagamentoParcial",
    () =>
      faturasService.pagamentoParcial(ID_MALICIOSO, ID_MALICIOSO, {} as never),
  ],
  [
    "faturasService.fecharFatura",
    () =>
      faturasService.fecharFatura(ID_MALICIOSO, ID_MALICIOSO, {} as never),
  ],
  [
    "lancamentoCartaoService.listar",
    () =>
      lancamentoCartaoService.listar({
        idCartao: ID_MALICIOSO,
        idFatura: ID_MALICIOSO,
        comPaginacao: false,
        pagina: 1,
        size: 10,
      } as never),
  ],
  [
    "lancamentoCartaoService.cadastrar",
    () => lancamentoCartaoService.cadastrar({ idConta: ID_MALICIOSO } as never),
  ],
  [
    "lancamentoCartaoService.alterar",
    () => lancamentoCartaoService.alterar(ID_MALICIOSO, {} as never),
  ],
  [
    "lancamentoCartaoService.deletar",
    () => lancamentoCartaoService.deletar(ID_MALICIOSO),
  ],
  [
    "lancamentoCartaoService.antecipar",
    () =>
      lancamentoCartaoService.antecipar(ID_MALICIOSO, ID_MALICIOSO, []),
  ],
  [
    "lancamentoContaService.listar",
    () =>
      lancamentoContaService.listar({
        idConta: ID_MALICIOSO,
        inicio: "2026-01-01",
        fim: "2026-01-31",
        comPaginacao: false,
        pagina: 1,
        size: 10,
      } as never),
  ],
  [
    "lancamentoContaService.cadastrar",
    () => lancamentoContaService.cadastrar({ idConta: ID_MALICIOSO } as never),
  ],
  [
    "lancamentoContaService.alterar",
    () => lancamentoContaService.alterar(ID_MALICIOSO, {} as never),
  ],
  ["lancamentoContaService.obter", () => lancamentoContaService.obter(ID_MALICIOSO)],
  [
    "lancamentoContaService.deletar",
    () => lancamentoContaService.deletar(ID_MALICIOSO),
  ],
  [
    "notificacaoService.marcarComoLida",
    () => notificacaoService.marcarComoLida(ID_MALICIOSO),
  ],
  [
    "orcamentoService.alterar",
    () => orcamentoService.alterar(ID_MALICIOSO, {} as never),
  ],
  ["orcamentoService.obter", () => orcamentoService.obter(ID_MALICIOSO)],
  ["orcamentoService.deletar", () => orcamentoService.deletar(ID_MALICIOSO)],
];

beforeAll(() => {
  global.fetch = mockFetch as unknown as typeof fetch;
});

beforeEach(() => {
  jest.clearAllMocks();
  mockFetch.mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({}),
  });
});

describe("services - encode de IDs no path", () => {
  it("codifica todos os IDs de rota dos services com encodeURIComponent", async () => {
    for (const [nome, invocar] of casos) {
      mockFetch.mockClear();

      await invocar();

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [url] = mockFetch.mock.calls[0];
      const pathname = String(url).split("?")[0];
      expect({ nome, contemIdCodificado: pathname.includes(ID_CODIFICADO) }).toEqual({
        nome,
        contemIdCodificado: true,
      });
      expect(pathname).not.toContain("a/b");
    }
  });

  it("mantém o ID como um único segmento codificado", async () => {
    await cartoesService.obter(ID_MALICIOSO);

    const [url] = mockFetch.mock.calls[0];
    const { pathname } = new URL(String(url), "http://localhost");

    expect(pathname).toBe(`/api/proxy/v1/cartoes/${ID_CODIFICADO}`);
    expect(pathname.split("/")).toHaveLength(6);
  });
});
