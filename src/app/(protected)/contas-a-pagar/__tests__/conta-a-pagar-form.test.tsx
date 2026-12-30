import React from "react";
import { render, screen, waitFor } from "@/helpers/test/test-helper";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "@/components/toast";
import ApiError from "@/types/application-error";
import type { ContaAgendada } from "@/types/conta-agendada";
import { Periodicidade } from "@/types/enum/periodicidade";
import { StatusContaAgendada } from "@/types/enum/status-conta-agendada";
import { TipoContaAgendada } from "@/types/enum/tipo-conta-agendada";
import ContaAPagarForm from "../conta-a-pagar-form";

// ── mocks ──────────────────────────────────────────────────────────────────

jest.mock("@/components/toast", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("@/hooks/use-categorias", () => ({
  useCategorias: () => ({
    categoriasSaida: [
      { uuid: "cat-1", nome: "Alimentação" },
      { uuid: "cat-2", nome: "Transporte" },
    ],
    isLoading: false,
  }),
}));

jest.mock("@/hooks/use-tags", () => ({
  useTags: () => ({ tagsOptions: [], isLoading: false }),
}));

jest.mock("@/components/primitives/select", () => ({
  Select: ({
    label,
    options,
    onChange,
    value,
    disabled,
    isMulti,
  }: {
    label?: string;
    options?: { value: string; label: string }[];
    onChange?: (value: string) => void;
    value?: string;
    disabled?: boolean;
    isMulti?: boolean;
  }) =>
    isMulti ? null : (
      <select
        aria-label={label}
        value={value ?? ""}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
      >
        <option value="">Selecione</option>
        {options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    ),
}));

jest.mock("@/components/primitives/input-money", () => ({
  InputMoney: ({
    label,
    value,
    onChange,
  }: {
    label?: string;
    value?: number;
    onChange?: (value: number | null) => void;
  }) => (
    <input
      aria-label={label}
      type="number"
      value={value ?? ""}
      onChange={(e) => onChange?.(parseFloat(e.target.value) || null)}
    />
  ),
}));

jest.mock("@/components/primitives/input-date", () => ({
  __esModule: true,
  default: ({
    label,
    onChange,
  }: {
    label?: string;
    onChange?: (date: Date) => void;
  }) => (
    <input
      aria-label={label}
      type="date"
      defaultValue="2026-05-01"
      onChange={(e) => onChange?.(new Date(e.target.value + "T00:00:00"))}
    />
  ),
}));

const mockCadastrar = jest.fn();
const mockAlterar = jest.fn();

jest.mock("@/services/contas-a-pagar-service", () => ({
  contasAPagarService: {
    cadastrar: (...args: unknown[]) => mockCadastrar(...args),
    alterar: (...args: unknown[]) => mockAlterar(...args),
  },
}));

const contaAPagarFixture: ContaAgendada = {
  uuid: "conta-1",
  dataVencimento: "2026-05-10",
  descricao: "Energia",
  valor: 250,
  idFatura: "",
  categoria: { uuid: "cat-1", descricao: "Alimentação" },
  tipo: TipoContaAgendada.CONTA_A_PAGAR,
  periodicidade: Periodicidade.NENHUMA,
  status: StatusContaAgendada.ABERTO,
  parcelado: false,
  isCredito: true,
  dadosParcela: {
    idParcela: "",
    numeroDaParcela: 1,
    totalDeParcelas: 1,
    valorTotal: 250,
    idLancamento: "",
    pago: false,
  },
  tags: [],
};

// ── helpers ────────────────────────────────────────────────────────────────

const createWrapper = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return Wrapper;
};

// ── setup ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
});

// ── testes ─────────────────────────────────────────────────────────────────

describe("ContaAPagarForm - valor da parcela", () => {
  it("não deve exibir label de valor da parcela quando parcelado está desativado", async () => {
    const user = userEvent.setup();
    render(
      <ContaAPagarForm>
        <button type="button">Adicionar</button>
      </ContaAPagarForm>,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    await user.type(screen.getByRole("spinbutton", { name: "Valor" }), "500");

    expect(
      screen.queryByText(/Valor de cada parcela/),
    ).not.toBeInTheDocument();
  });

  it("deve exibir R$ 0,00 quando parcelado está ativo sem quantidade de parcelas", async () => {
    const user = userEvent.setup();
    render(
      <ContaAPagarForm>
        <button type="button">Adicionar</button>
      </ContaAPagarForm>,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    await user.type(screen.getByRole("spinbutton", { name: "Valor" }), "500");
    await user.click(screen.getByText("Parcelado"));

    expect(
      screen.getByText("Valor de cada parcela: R$ 0,00"),
    ).toBeVisible();
  });

  it("deve exibir o valor correto da parcela quando valor e quantidade são preenchidos", async () => {
    const user = userEvent.setup();
    render(
      <ContaAPagarForm>
        <button type="button">Adicionar</button>
      </ContaAPagarForm>,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    await user.type(screen.getByRole("spinbutton", { name: "Valor" }), "500");
    await user.click(screen.getByText("Parcelado"));

    const parcelasInput = screen.getByPlaceholderText("Informe o número de parcelas");
    await user.type(parcelasInput, "4");

    expect(
      screen.getByText("Valor de cada parcela: R$ 125,00"),
    ).toBeVisible();
  });
});

describe("ContaAPagarForm - conta de crédito", () => {
  it("CRED-01 exibe o switch Conta de crédito desmarcado no cadastro", async () => {
    const user = userEvent.setup();
    render(
      <ContaAPagarForm>
        <button type="button">Adicionar</button>
      </ContaAPagarForm>,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(
      screen.getByRole("switch", { name: "Conta de crédito" }),
    ).not.toBeChecked();
  });

  it("CRED-02 exibe o switch Conta de crédito marcado ao editar conta de crédito", async () => {
    const user = userEvent.setup();
    render(
      <ContaAPagarForm contaAPagar={contaAPagarFixture}>
        <button type="button">Editar</button>
      </ContaAPagarForm>,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole("button", { name: "Editar" }));

    expect(
      screen.getByRole("switch", { name: "Conta de crédito" }),
    ).toBeChecked();
  });

  it("CRED-02 exibe o switch Conta de crédito desmarcado ao editar conta sem isCredito", async () => {
    const user = userEvent.setup();
    const contaSemIsCredito = {
      ...contaAPagarFixture,
      isCredito: undefined,
    } as unknown as ContaAgendada;
    render(
      <ContaAPagarForm contaAPagar={contaSemIsCredito}>
        <button type="button">Editar</button>
      </ContaAPagarForm>,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole("button", { name: "Editar" }));

    expect(
      screen.getByRole("switch", { name: "Conta de crédito" }),
    ).not.toBeChecked();
  });

  it("CRED-03 envia isCredito true no POST quando o switch é marcado no cadastro", async () => {
    const user = userEvent.setup();
    render(
      <ContaAPagarForm>
        <button type="button">Adicionar</button>
      </ContaAPagarForm>,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    await user.selectOptions(screen.getByLabelText("Categoria"), "cat-1");
    await user.type(screen.getByLabelText("Descrição"), "Conta de luz");
    await user.type(screen.getByRole("spinbutton", { name: "Valor" }), "250");
    await user.click(screen.getByRole("switch", { name: "Conta de crédito" }));
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => {
      expect(mockCadastrar).toHaveBeenCalledWith(
        expect.objectContaining({ isCredito: true }),
      );
    });
  });

  it("CRED-03 envia isCredito false no PUT quando o switch é desmarcado na edição", async () => {
    const user = userEvent.setup();
    render(
      <ContaAPagarForm contaAPagar={contaAPagarFixture}>
        <button type="button">Editar</button>
      </ContaAPagarForm>,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole("button", { name: "Editar" }));
    await user.click(screen.getByRole("switch", { name: "Conta de crédito" }));
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => {
      expect(mockAlterar).toHaveBeenCalledWith(
        "conta-1",
        expect.objectContaining({ isCredito: false }),
      );
    });
  });
});

describe("ContaAPagarForm - regras de crédito e parcelado", () => {
  it("CRED-04 desmarca e desabilita Conta de crédito ao ativar Parcelado", async () => {
    const user = userEvent.setup();
    render(
      <ContaAPagarForm>
        <button type="button">Adicionar</button>
      </ContaAPagarForm>,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    await user.type(screen.getByRole("spinbutton", { name: "Valor" }), "500");
    await user.click(screen.getByRole("switch", { name: "Conta de crédito" }));
    expect(
      screen.getByRole("switch", { name: "Conta de crédito" }),
    ).toBeChecked();

    await user.click(screen.getByRole("switch", { name: "Parcelado" }));

    const creditoSwitch = screen.getByRole("switch", {
      name: "Conta de crédito",
    });
    expect(creditoSwitch).not.toBeChecked();
    expect(creditoSwitch).toBeDisabled();
  });

  it("CRED-05 envia isCredito false no POST quando Parcelado está ativo", async () => {
    const user = userEvent.setup();
    render(
      <ContaAPagarForm>
        <button type="button">Adicionar</button>
      </ContaAPagarForm>,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    await user.selectOptions(screen.getByLabelText("Categoria"), "cat-1");
    await user.type(screen.getByLabelText("Descrição"), "Notebook");
    await user.type(screen.getByRole("spinbutton", { name: "Valor" }), "500");
    await user.click(screen.getByRole("switch", { name: "Conta de crédito" }));
    await user.click(screen.getByRole("switch", { name: "Parcelado" }));
    await user.type(
      screen.getByPlaceholderText("Informe o número de parcelas"),
      "2",
    );
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => {
      expect(mockCadastrar).toHaveBeenCalledWith(
        expect.objectContaining({ isCredito: false, parcelado: true }),
      );
    });
  });

  it("CRED-06 exibe a mensagem do backend no toast e mantém o modal aberto no erro 422", async () => {
    const user = userEvent.setup();
    mockCadastrar.mockRejectedValueOnce(
      new ApiError(
        {
          codigo: -1,
          descricao: "Conta agendada parcelada não pode ser de crédito",
        },
        422,
      ),
    );
    render(
      <ContaAPagarForm>
        <button type="button">Adicionar</button>
      </ContaAPagarForm>,
      { wrapper: createWrapper() },
    );

    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    await user.selectOptions(screen.getByLabelText("Categoria"), "cat-1");
    await user.type(screen.getByLabelText("Descrição"), "Notebook");
    await user.type(screen.getByRole("spinbutton", { name: "Valor" }), "500");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Conta agendada parcelada não pode ser de crédito",
      );
    });
    expect(
      screen.getByRole("dialog", { name: "Adicionar conta a pagar" }),
    ).toBeInTheDocument();
  });
});
