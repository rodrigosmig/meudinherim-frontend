import React from "react";
import { render, screen, waitFor, within } from "@/helpers/test/test-helper";
import userEvent from "@testing-library/user-event";
import PagarContaAPagarForm from "../pagar-conta-a-pagar-form";
import { useConfiguracaoInicial } from "@/hooks/use-configuracao-inicial";
import { Periodicidade } from "@/types/enum/periodicidade";
import { StatusContaAgendada } from "@/types/enum/status-conta-agendada";
import { TipoContaAgendada } from "@/types/enum/tipo-conta-agendada";
import type { ContaAgendada } from "@/types/conta-agendada";
import { toUsDate } from "@/helpers/string-helper";

// ── fixtures ────────────────────────────────────────────────────────────────

const contaBase: ContaAgendada = {
  uuid: "conta-a-pagar-1",
  dataVencimento: "2026-08-15",
  descricao: "Aluguel",
  valor: 1500,
  idFatura: "",
  categoria: { uuid: "cat-1", descricao: "Moradia" },
  tipo: TipoContaAgendada.CONTA_A_PAGAR,
  periodicidade: Periodicidade.NENHUMA,
  status: StatusContaAgendada.ABERTO,
  parcelado: false,
  isCredito: false,
  dadosParcela: {
    idParcela: "",
    numeroDaParcela: 1,
    totalDeParcelas: 1,
    valorTotal: 1500,
    idLancamento: "",
    pago: false,
  },
  tags: [],
};

// ── mocks ──────────────────────────────────────────────────────────────────

jest.mock("@/components/toast", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("@/components/modal", () => ({
  __esModule: true,
  default: ({
    trigger,
    children,
    title,
  }: {
    trigger?: React.ReactNode;
    children?: React.ReactNode;
    title?: string;
  }) => (
    <div data-testid="modal">
      <div data-testid="modal-trigger">{trigger}</div>
      <div data-testid="modal-content">
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  ),
}));

const mockContasOptions = [
  { value: "conta-1", label: "Itaú" },
  { value: "conta-2", label: "Nubank" },
];

const mockCartoesOptions = [
  { value: "cartao-1", label: "Nubank Mastercard" },
  { value: "cartao-2", label: "Itaú Visa" },
];

const mockFaturasComCartoes = [
  {
    uuid: "fat-1",
    cartao: { uuid: "cartao-1", descricao: "Nubank Mastercard", icon: "" },
    dataVencimento: "2026-08-10",
    dataFechamento: "2026-07-27",
    valorTotal: 3500,
    status: "ABERTA",
    permiteFecharFatura: true,
  },
  {
    uuid: "fat-2",
    cartao: { uuid: "cartao-2", descricao: "Itaú Visa", icon: "" },
    dataVencimento: "2026-08-20",
    dataFechamento: "2026-08-05",
    valorTotal: 1200,
    status: "ABERTA",
    permiteFecharFatura: true,
  },
];

const mockPagamento = jest.fn();

jest.mock("@/hooks/use-contas", () => ({
  useContas: jest.fn(() => ({
    contasOptions: mockContasOptions,
    isLoading: false,
  })),
}));

jest.mock("@/hooks/use-configuracao-inicial", () => ({
  useConfiguracaoInicial: jest.fn(() => ({
    data: { faturas: mockFaturasComCartoes },
    isLoading: false,
  })),
}));

jest.mock("@/components/primitives/select", () => ({
  Select: ({
    label,
    options,
    value,
    onChange,
    disabled,
    placeholder,
    error,
  }: {
    label?: string;
    options?: { value: string; label: string }[];
    value?: string;
    onChange?: (value: string) => void;
    disabled?: boolean;
    placeholder?: string;
    error?: { message?: string };
  }) => (
    <div data-testid={`select-${label}`}>
      <label>{label}</label>
      <select
        aria-label={label}
        value={value ?? ""}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
      >
        <option value="">{placeholder}</option>
        {options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error?.message && <span>{error.message}</span>}
    </div>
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
    dateSelected?: Date;
    onChange?: (date: Date) => void;
  }) => (
    <input
      aria-label={label}
      type="date"
      value="2026-08-01"
      onChange={(e) => onChange?.(new Date(e.target.value + "T00:00:00"))}
    />
  ),
}));

jest.mock("@/services/contas-a-pagar-service", () => ({
  contasAPagarService: {
    pagamento: (...args: unknown[]) => mockPagamento(...args),
  },
}));

// ── helpers ────────────────────────────────────────────────────────────────

const renderForm = (overrides: Partial<ContaAgendada> = {}) => {
  const conta = { ...contaBase, ...overrides };
  const user = userEvent.setup();
  const result = render(
    <PagarContaAPagarForm contaAPagar={conta}>
      <button type="button">Pagar</button>
    </PagarContaAPagarForm>,
  );
  return { ...result, user, conta };
};

const abrirModal = async () => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Pagar" }));
  return user;
};

// ── setup ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  (useConfiguracaoInicial as jest.Mock).mockReturnValue({
    data: { faturas: mockFaturasComCartoes },
    isLoading: false,
  });
});

// ── testes ─────────────────────────────────────────────────────────────────

describe("PagarContaAPagarForm", () => {
  describe("renderização", () => {
    it("renderiza campos de data, vencimento, categoria, descrição e valor", async () => {
      renderForm();
      await abrirModal();

      expect(screen.getByLabelText("Data do pagamento")).toBeInTheDocument();
      expect(screen.getByDisplayValue("15/08/2026")).toBeInTheDocument(); // vencimento formatado
      expect(screen.getByDisplayValue("Moradia")).toBeInTheDocument(); // categoria
      expect(screen.getByDisplayValue("Aluguel")).toBeInTheDocument(); // descrição
      expect(screen.getByLabelText("Valor pago")).toBeInTheDocument();
    });
  });

  describe("select derivado de isCredito", () => {
    it("CRED-08 exibe select de cartões de crédito para conta com isCredito true", async () => {
      renderForm({ isCredito: true });
      await abrirModal();

      expect(screen.getByTestId("select-Cartão")).toBeInTheDocument();
      expect(screen.queryByTestId("select-Conta")).not.toBeInTheDocument();
      expect(screen.queryByText("Forma de pagamento")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Cartão" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Conta" }),
      ).not.toBeInTheDocument();

      const selectCartao = screen.getByLabelText("Cartão");
      expect(
        within(selectCartao).getByRole("option", { name: "Nubank Mastercard" }),
      ).toHaveValue("cartao-1");
      expect(
        within(selectCartao).getByRole("option", { name: "Itaú Visa" }),
      ).toHaveValue("cartao-2");
      expect(within(selectCartao).getAllByRole("option")).toHaveLength(3);
    });

    it("CRED-09 exibe select de contas bancárias para conta com isCredito false", async () => {
      renderForm({ isCredito: false });
      await abrirModal();

      expect(screen.getByTestId("select-Conta")).toBeInTheDocument();
      expect(screen.queryByTestId("select-Cartão")).not.toBeInTheDocument();
      expect(screen.queryByText("Forma de pagamento")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Cartão" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Conta" }),
      ).not.toBeInTheDocument();

      const selectConta = screen.getByLabelText("Conta");
      expect(
        within(selectConta).getByRole("option", { name: "Itaú" }),
      ).toHaveValue("conta-1");
      expect(
        within(selectConta).getByRole("option", { name: "Nubank" }),
      ).toHaveValue("conta-2");
      expect(within(selectConta).getAllByRole("option")).toHaveLength(3);
    });

    it("CRED-09 exibe select de contas bancárias quando isCredito está ausente", async () => {
      renderForm({ isCredito: undefined });
      await abrirModal();

      expect(screen.getByTestId("select-Conta")).toBeInTheDocument();
      expect(screen.queryByTestId("select-Cartão")).not.toBeInTheDocument();
      expect(screen.queryByText("Forma de pagamento")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Cartão" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Conta" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("submit do formulário", () => {
    it("CRED-10 envia tipoPagamento CARTAO e idConta do cartão selecionado", async () => {
      renderForm({ isCredito: true });
      const user = await abrirModal();

      await user.selectOptions(screen.getByLabelText("Cartão"), "cartao-1");
      await user.click(screen.getByRole("button", { name: "Confirmar pagamento" }));

      expect(mockPagamento).toHaveBeenCalledWith("conta-a-pagar-1", {
        dataPagamento: toUsDate(new Date()),
        valor: 1500,
        idParcela: "",
        idConta: "cartao-1",
        tipoPagamento: "CARTAO",
      });
      expect(mockPagamento).toHaveBeenCalledTimes(1);
    });

    it("CRED-11 envia tipoPagamento CONTA e idConta da conta selecionada", async () => {
      renderForm({ isCredito: false });
      const user = await abrirModal();

      await user.selectOptions(screen.getByLabelText("Conta"), "conta-1");
      await user.click(screen.getByRole("button", { name: "Confirmar pagamento" }));

      expect(mockPagamento).toHaveBeenCalledWith("conta-a-pagar-1", {
        dataPagamento: toUsDate(new Date()),
        valor: 1500,
        idParcela: "",
        idConta: "conta-1",
        tipoPagamento: "CONTA",
      });
      expect(mockPagamento).toHaveBeenCalledTimes(1);
    });

    it("CRED-11 envia tipoPagamento CONTA quando isCredito está ausente", async () => {
      renderForm({ isCredito: undefined });
      const user = await abrirModal();

      await user.selectOptions(screen.getByLabelText("Conta"), "conta-2");
      await user.click(screen.getByRole("button", { name: "Confirmar pagamento" }));

      expect(mockPagamento).toHaveBeenCalledWith(
        "conta-a-pagar-1",
        expect.objectContaining({
          idConta: "conta-2",
          tipoPagamento: "CONTA",
        }),
      );
    });
  });

  describe("validação e reabertura do modal", () => {
    it("CRED-12 exibe select de cartões desabilitado com placeholder Nenhum cartão disponível e bloqueia o envio", async () => {
      (useConfiguracaoInicial as jest.Mock).mockReturnValue({
        data: { faturas: [] },
        isLoading: false,
      });
      renderForm({ isCredito: true });
      const user = await abrirModal();

      const selectCartao = screen.getByLabelText("Cartão");
      expect(selectCartao).toBeDisabled();
      expect(
        screen.getByRole("option", { name: "Nenhum cartão disponível" }),
      ).toBeInTheDocument();

      await user.click(
        screen.getByRole("button", { name: "Confirmar pagamento" }),
      );

      await waitFor(() => {
        expect(
          screen.getByText("O campo cartão é obrigatório"),
        ).toBeVisible();
      });
      expect(mockPagamento).not.toHaveBeenCalled();
    });

    it("CRED-13 exibe O campo cartão é obrigatório ao confirmar sem selecionar cartão", async () => {
      renderForm({ isCredito: true });
      const user = await abrirModal();

      await user.click(
        screen.getByRole("button", { name: "Confirmar pagamento" }),
      );

      await waitFor(() => {
        expect(
          screen.getByText("O campo cartão é obrigatório"),
        ).toBeVisible();
      });
      expect(mockPagamento).not.toHaveBeenCalled();
    });

    it("CRED-13 exibe O campo conta é obrigatório ao confirmar sem selecionar conta", async () => {
      renderForm({ isCredito: false });
      const user = await abrirModal();

      await user.click(
        screen.getByRole("button", { name: "Confirmar pagamento" }),
      );

      await waitFor(() => {
        expect(
          screen.getByText("O campo conta é obrigatório"),
        ).toBeVisible();
      });
      expect(mockPagamento).not.toHaveBeenCalled();
    });

    it("CRED-14 exibe select derivado de isCredito com valor vazio ao reabrir o modal", async () => {
      renderForm({ isCredito: true });
      const user = await abrirModal();

      await user.selectOptions(screen.getByLabelText("Cartão"), "cartao-1");
      expect(screen.getByLabelText("Cartão")).toHaveValue("cartao-1");

      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await user.click(screen.getByRole("button", { name: "Pagar" }));

      expect(screen.getByTestId("select-Cartão")).toBeInTheDocument();
      expect(screen.getByLabelText("Cartão")).toHaveValue("");
    });
  });
});
