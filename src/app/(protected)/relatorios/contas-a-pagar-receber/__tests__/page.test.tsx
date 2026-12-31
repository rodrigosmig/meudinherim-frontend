import React, { act, useState } from "react";
import { render, screen, waitFor, within } from "@/helpers/test/test-helper";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import ContasAPagarReceberPage from "../page";
import type { ContaAgendada } from "@/types/conta-agendada";
import { Periodicidade } from "@/types/enum/periodicidade";
import { StatusContaAgendada } from "@/types/enum/status-conta-agendada";
import { TipoContaAgendada } from "@/types/enum/tipo-conta-agendada";

// ── mocks ──────────────────────────────────────────────────────────────────

jest.mock("@/hooks/use-contas", () => ({
  useContas: () => ({
    contas: [{ uuid: "conta-1", nome: "Conta Corrente", saldo: 100 }],
  }),
}));

jest.mock("@/hooks/use-date-filter", () => {
  let updateDates: ((dates: { from: string; to: string }) => void) | null = null;

  return {
    useDateFilter: () => {
      const [stringDateUS, setStringDateUS] = useState({
        from: "2026-11-01",
        to: "2026-11-30",
      });
      updateDates = setStringDateUS;

      return {
        dateRange: undefined,
        stringDateUS,
        handleChangeDateFilter: jest.fn(),
        handleOnClickFilter: jest.fn(),
      };
    },
    __updateDates: (dates: { from: string; to: string }) => updateDates?.(dates),
  };
});

jest.mock("@/components/filtro-por-periodo", () => ({
  __esModule: true,
  default: () => <div>Período</div>,
}));

jest.mock("@/components/header/responsive-page-title", () => ({
  __esModule: true,
  default: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

jest.mock("@/components/primitives/select", () => ({
  Select: ({
    options,
    value,
    onChange,
  }: {
    options: { value: string; label: string }[];
    value?: string;
    onChange?: (value: string) => void;
  }) => (
    <select
      value={typeof value === "string" ? value : ""}
      onChange={(event) => onChange?.(event.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  ),
}));

const { __updateDates } = jest.requireMock("@/hooks/use-date-filter");

// ── fixtures ───────────────────────────────────────────────────────────────

const dadosParcela = {
  idParcela: "",
  numeroDaParcela: 1,
  totalDeParcelas: 1,
  valorTotal: 0,
  idLancamento: "",
  pago: false,
};

const createConta = (
  overrides: Partial<ContaAgendada> = {},
): ContaAgendada => ({
  uuid: "conta-1",
  dataVencimento: "2026-11-10",
  descricao: "Aluguel",
  valor: 1200,
  idFatura: "",
  categoria: { uuid: "cat-1", descricao: "Moradia" },
  tipo: TipoContaAgendada.CONTA_A_PAGAR,
  periodicidade: Periodicidade.NENHUMA,
  status: StatusContaAgendada.ABERTO,
  parcelado: false,
  isCredito: false,
  dadosParcela,
  tags: [],
  ...overrides,
});

const createReportResponse = (
  overrides: {
    contasAPagar?: { itens: ContaAgendada[]; total: number };
    contasAReceber?: { itens: ContaAgendada[]; total: number };
    totalFaturas?: number;
  } = {},
) => ({
  message: { codigo: 0, descricao: "Sucesso" },
  data: {
    contasAPagar: overrides.contasAPagar ?? {
      itens: [createConta()],
      total: 1200,
    },
    contasAReceber: overrides.contasAReceber ?? {
      itens: [
        createConta({
          uuid: "receber-1",
          descricao: "Salário",
          valor: 5000,
          tipo: TipoContaAgendada.CONTA_A_RECEBER,
          categoria: { uuid: "cat-2", descricao: "Salário" },
        }),
      ],
      total: 5000,
    },
    totalFaturas: overrides.totalFaturas ?? 300,
  },
});

// ── setup ──────────────────────────────────────────────────────────────────

const fetchMock = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => createReportResponse(),
  });
  global.fetch = fetchMock as unknown as typeof fetch;
});

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }

  return render(<ContasAPagarReceberPage />, { wrapper: Wrapper });
}

function fetchedUrls() {
  return fetchMock.mock.calls.map(([url]) => String(url));
}

async function waitForUrl(fragment: string) {
  await waitFor(() => {
    expect(fetchedUrls().some((url) => url.includes(fragment))).toBe(true);
  });
}

// ── testes ─────────────────────────────────────────────────────────────────

describe("ContasAPagarReceberPage - filtro de tipo", () => {
  it("CRED-15 exibe no cabeçalho o select de tipo com Todas selecionada", async () => {
    renderPage();

    expect(screen.getByText("Período")).toBeInTheDocument();
    const selectTipo = screen.getByRole("combobox");
    expect(selectTipo).toHaveValue("TODAS");
    expect(
      within(selectTipo).getByRole("option", { name: "Todas" }),
    ).toBeInTheDocument();
    expect(
      within(selectTipo).getByRole("option", { name: "Contas bancárias" }),
    ).toBeInTheDocument();
    expect(
      within(selectTipo).getByRole("option", { name: "Contas de crédito" }),
    ).toBeInTheDocument();
  });

  it("CRED-16 envia tipo=TODAS no request do relatório ao abrir", async () => {
    renderPage();

    await waitFor(() => {
      const url = fetchedUrls().find((u) =>
        u.includes("/api/proxy/v1/relatorios/contas-agendadas"),
      );
      expect(url).toBeDefined();
      expect(url).toContain("tipo=TODAS");
    });
  });

  it("CRED-17 envia tipo=BANCARIAS e tipo=CREDITO ao selecionar as opções", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitForUrl("tipo=TODAS");

    await user.selectOptions(screen.getByRole("combobox"), "BANCARIAS");
    await waitForUrl("tipo=BANCARIAS");

    await user.selectOptions(screen.getByRole("combobox"), "CREDITO");
    await waitForUrl("tipo=CREDITO");

    expect(screen.getByRole("combobox")).toHaveValue("CREDITO");
  });

  it("CRED-18 mantém o tipo selecionado ao alterar o período", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitForUrl("tipo=TODAS");

    await user.selectOptions(screen.getByRole("combobox"), "CREDITO");
    await waitForUrl("tipo=CREDITO");

    act(() => {
      __updateDates({ from: "2026-10-01", to: "2026-10-31" });
    });

    await waitFor(() => {
      expect(
        fetchedUrls().some(
          (url) =>
            url.includes("inicio=2026-10-01") && url.includes("tipo=CREDITO"),
        ),
      ).toBe(true);
    });
  });
});

describe("ContasAPagarReceberPage - exibição do relatório filtrado", () => {
  it("CRED-19 exibe métrica, contagem da aba e saldo com base em contasAPagar", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () =>
        createReportResponse({
          contasAPagar: {
            itens: [
              createConta({ uuid: "pagar-1", valor: 700 }),
              createConta({ uuid: "pagar-2", descricao: "Internet", valor: 500 }),
            ],
            total: 1200,
          },
          contasAReceber: {
            itens: [
              createConta({
                uuid: "receber-1",
                descricao: "Salário mensal",
                valor: 5000,
                tipo: TipoContaAgendada.CONTA_A_RECEBER,
                categoria: { uuid: "cat-2", descricao: "Renda" },
              }),
            ],
            total: 5000,
          },
          totalFaturas: 300,
        }),
    });
    renderPage();

    const metricLabel = await screen.findByText("Contas a Pagar:");
    expect(
      within(metricLabel.parentElement as HTMLElement).getByText(/1\.200,00/),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Contas a Pagar (2)" }),
    ).toBeInTheDocument();
    const saldoLabel = screen.getByText("Saldo:");
    expect(
      within(saldoLabel.parentElement as HTMLElement).getByText(/3\.500,00/),
    ).toBeVisible();
  });

  it("CRED-20 exibe contasAReceber sem aplicar o filtro tipo no cliente", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () =>
        createReportResponse({
          contasAPagar: {
            itens: [createConta({ isCredito: true })],
            total: 1200,
          },
          contasAReceber: {
            itens: [
              createConta({
                uuid: "receber-1",
                descricao: "Salário mensal",
                valor: 5000,
                tipo: TipoContaAgendada.CONTA_A_RECEBER,
                isCredito: false,
                categoria: { uuid: "cat-2", descricao: "Renda" },
              }),
              createConta({
                uuid: "receber-2",
                descricao: "Freelance",
                valor: 1500,
                tipo: TipoContaAgendada.CONTA_A_RECEBER,
                isCredito: true,
                categoria: { uuid: "cat-3", descricao: "Renda" },
              }),
            ],
            total: 6500,
          },
        }),
    });
    const user = userEvent.setup();
    renderPage();
    await waitForUrl("tipo=TODAS");

    await user.selectOptions(screen.getByRole("combobox"), "CREDITO");
    await waitForUrl("tipo=CREDITO");

    expect(await screen.findByText("Salário mensal")).toBeVisible();
    expect(screen.getByText("Freelance")).toBeVisible();
    const receberMetric = screen.getByText("Contas a Receber:");
    expect(
      within(receberMetric.parentElement as HTMLElement).getByText(/6\.500,00/),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Contas a Receber (2)" }),
    ).toBeInTheDocument();
  });

  it("CRED-21 exibe Nenhum item encontrado e o total retornado quando contasAPagar está vazio", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () =>
        createReportResponse({
          contasAPagar: { itens: [], total: 0 },
        }),
    });
    const user = userEvent.setup();
    renderPage();

    const metricLabel = await screen.findByText("Contas a Pagar:");
    expect(
      within(metricLabel.parentElement as HTMLElement).getByText(/0,00/),
    ).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Contas a Pagar (0)" }));

    expect(screen.getByText("Nenhum item encontrado.")).toBeVisible();
  });

  it("CRED-22 não exibe indicador de crédito nas tabelas do relatório", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () =>
        createReportResponse({
          contasAPagar: {
            itens: [
              createConta({
                uuid: "pagar-1",
                descricao: "Compra online",
                isCredito: true,
              }),
            ],
            total: 1200,
          },
        }),
    });
    const user = userEvent.setup();
    renderPage();

    await screen.findByText("Contas a Pagar:");
    await user.click(screen.getByRole("button", { name: "Contas a Pagar (1)" }));

    const tabela = screen.getByRole("table");
    expect(within(tabela).getByText("Compra online")).toBeVisible();
    expect(within(tabela).queryByText(/crédito/i)).not.toBeInTheDocument();
  });
});

describe("ContasAPagarReceberPage - dados da parcela", () => {
  const dadosParcelaParcelado = {
    ...dadosParcela,
    idParcela: "parcela-1",
    numeroDaParcela: 1,
    totalDeParcelas: 2,
    valorTotal: 0.25,
  };

  it("REL-01 exibe Parcela X/Y e Total abaixo da descrição do item parcelado", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () =>
        createReportResponse({
          contasAPagar: {
            itens: [
              createConta({
                uuid: "pagar-parcelado",
                descricao: "Compra parcelada",
                valor: 0.12,
                parcelado: true,
                dadosParcela: dadosParcelaParcelado,
              }),
            ],
            total: 0.12,
          },
        }),
    });
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Contas a Pagar:");

    await user.click(screen.getByRole("button", { name: "Contas a Pagar (1)" }));

    const descricaoCell = screen.getByText("Compra parcelada").closest("td");
    expect(descricaoCell).not.toBeNull();
    expect(
      within(descricaoCell as HTMLElement).getByText(
        /Parcela 1\/2 • Total: R\$\s*0,25/,
      ),
    ).toBeVisible();
  });

  it("REL-02 não exibe linha de parcela para item não parcelado ou com dadosParcela nula", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () =>
        createReportResponse({
          contasAPagar: {
            itens: [
              createConta({ uuid: "pagar-1", descricao: "Conta comum" }),
              createConta({
                uuid: "pagar-2",
                descricao: "Parcelado sem dados",
                parcelado: true,
                dadosParcela: null as unknown as ContaAgendada["dadosParcela"],
              }),
            ],
            total: 2400,
          },
        }),
    });
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Contas a Pagar:");

    await user.click(screen.getByRole("button", { name: "Contas a Pagar (2)" }));

    expect(screen.getByText("Conta comum")).toBeVisible();
    expect(screen.getByText("Parcelado sem dados")).toBeVisible();
    expect(screen.queryByText(/^Parcela \d+\/\d+/)).not.toBeInTheDocument();
  });

  it("REL-03 exibe linha de parcela nas abas Contas a Receber e Contas a Pagar", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () =>
        createReportResponse({
          contasAPagar: {
            itens: [
              createConta({
                uuid: "pagar-parcelado",
                descricao: "Parcela a pagar",
                parcelado: true,
                dadosParcela: {
                  ...dadosParcelaParcelado,
                  numeroDaParcela: 2,
                  totalDeParcelas: 3,
                  valorTotal: 90,
                },
              }),
            ],
            total: 30,
          },
          contasAReceber: {
            itens: [
              createConta({
                uuid: "receber-parcelado",
                descricao: "Parcela a receber",
                tipo: TipoContaAgendada.CONTA_A_RECEBER,
                parcelado: true,
                dadosParcela: dadosParcelaParcelado,
              }),
            ],
            total: 0.12,
          },
        }),
    });
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Contas a Receber:");

    expect(
      screen.getByText(/Parcela 1\/2 • Total: R\$\s*0,25/),
    ).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Contas a Pagar (1)" }));

    expect(
      screen.getByText(/Parcela 2\/3 • Total: R\$\s*90,00/),
    ).toBeVisible();
  });
});
