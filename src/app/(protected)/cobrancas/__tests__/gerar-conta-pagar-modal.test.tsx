import React from "react";
import { render, screen, waitFor } from "@/helpers/test/test-helper";
import userEvent from "@testing-library/user-event";

import { toast } from "@/components/toast";
import ApiError from "@/types/application-error";
import { DEFAULT_ERROR_MESSAGE } from "@/helpers/route-helpers";
import type { Categoria } from "@/types/categorias";
import type { CobrancaRecebida } from "@/types/cobranca";
import { TipoCategoria } from "@/types/enum/tipo-categoria";
import { Status } from "@/types/enum/status";
import { StatusCobranca } from "@/types/enum/status-cobranca";

import GerarContaAPagarModal from "../gerar-conta-pagar-modal";

// ── mocks ──────────────────────────────────────────────────────────────────

jest.mock("@/components/toast", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

const mockUseCategorias = jest.fn();
jest.mock("@/hooks/use-categorias", () => ({
  useCategorias: () => mockUseCategorias(),
}));

jest.mock("@/components/primitives/select", () => ({
  Select: ({
    label,
    options,
    value,
    onChange,
    placeholder,
    error,
  }: {
    label: string;
    options: { value: string; label: string }[];
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    error?: { message?: string };
  }) => (
    <div>
      <label>{label}</label>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        data-testid="categoria-select"
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <span data-testid="select-error">{error.message}</span>}
    </div>
  ),
}));

jest.mock("@/components/primitives/text", () => ({
  __esModule: true,
  default: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
    variant?: string;
  }) => <span className={className}>{children}</span>,
}));

jest.mock("@/services/cobrancas-service", () => ({
  cobrancasService: {
    gerarContaAPagar: jest.fn(),
  },
}));

// ── helpers ────────────────────────────────────────────────────────────────

const { cobrancasService } = jest.requireMock("@/services/cobrancas-service");

const categoriaAlimentacao: Categoria = {
  uuid: "cat-1",
  nome: "Alimentação",
  tipo: TipoCategoria.SAIDA,
  status: Status.ATIVO,
  exibirEmRelatorios: true,
};

const categoriaTransporte: Categoria = {
  uuid: "cat-2",
  nome: "Transporte",
  tipo: TipoCategoria.SAIDA,
  status: Status.ATIVO,
  exibirEmRelatorios: false,
};

const cobrancaNaoParcelada: CobrancaRecebida = {
  uuid: "cob-rec-1",
  cobrador: { id: "user-1", nome: "Carlos Oliveira", email: "carlos@email.com" },
  descricao: "Mensalidade escola",
  valor: 2500,
  status: StatusCobranca.ABERTO,
  criadoEm: "2025-02-01T10:00:00",
  gerouContaAPagar: false,
  data: "2025-02-01",
  isParcelado: false,
  quantidadeParcelas: 1,
  valorParcela: 2500,
};

const cobrancaParcelada: CobrancaRecebida = {
  uuid: "cob-rec-2",
  cobrador: { id: "user-2", nome: "Ana Pereira", email: "ana@email.com" },
  descricao: "Curso de inglês",
  valor: 100,
  status: StatusCobranca.ABERTO,
  criadoEm: "2025-01-20T08:30:00",
  gerouContaAPagar: false,
  data: "2025-01-20",
  isParcelado: true,
  quantidadeParcelas: 3,
  valorParcela: 33.33,
};

function mockCategorias(categoriasSaida: Categoria[] = [], isLoading = false) {
  mockUseCategorias.mockReturnValue({
    categoriasSaida,
    isLoading,
    isFetching: false,
    categorias: [],
    categoriasEntrada: [],
    categoriasOptions: [],
  });
}

// ── setup ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockCategorias([categoriaAlimentacao, categoriaTransporte]);
});

// ── testes ─────────────────────────────────────────────────────────────────

describe("GerarContaAPagarModal", () => {
  const defaultProps = {
    cobranca: cobrancaNaoParcelada,
    open: true,
    onOpenChange: jest.fn(),
  };

  describe("renderização", () => {
    it("deve renderizar o título do modal", () => {
      render(<GerarContaAPagarModal {...defaultProps} />);

      expect(screen.getByRole("dialog", { name: "Gerar conta a pagar" })).toBeVisible();
    });

    it("deve renderizar o select de categorias com as opções", () => {
      render(<GerarContaAPagarModal {...defaultProps} />);

      const select = screen.getByTestId("categoria-select");
      expect(select).toBeVisible();
      expect(screen.getByText("Alimentação")).toBeVisible();
      expect(screen.getByText("Transporte")).toBeVisible();
    });

    it("deve renderizar os botões Cancelar e Gerar conta a pagar", () => {
      render(<GerarContaAPagarModal {...defaultProps} />);

      expect(screen.getByRole("button", { name: "Cancelar" })).toBeVisible();
      expect(screen.getByRole("button", { name: "Gerar conta a pagar" })).toBeVisible();
    });

    it("não deve renderizar quando open é false", () => {
      render(<GerarContaAPagarModal {...defaultProps} open={false} />);

      expect(
        screen.queryByRole("dialog", { name: "Gerar conta a pagar" }),
      ).not.toBeInTheDocument();
    });

    it("deve exibir o valor total da cobrança", () => {
      render(<GerarContaAPagarModal {...defaultProps} />);

      expect(screen.getByText(/Valor da cobrança: R\$ 2\.500,00/)).toBeVisible();
    });

    it("COB-14 não exibe switch Parcelado nem campo de quantidade de parcelas", () => {
      render(<GerarContaAPagarModal {...defaultProps} />);

      expect(screen.queryByText("Parcelado")).not.toBeInTheDocument();
      expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
      expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
      expect(
        screen.queryByPlaceholderText("Informe o número de parcelas"),
      ).not.toBeInTheDocument();
    });
  });

  describe("descrição", () => {
    it("COB-15 pré-preenche o campo Descrição com a descrição da cobrança", () => {
      render(<GerarContaAPagarModal {...defaultProps} />);

      const input = screen.getByLabelText("Descrição") as HTMLInputElement;
      expect(input.value).toBe("Mensalidade escola");
      expect(input).toHaveAttribute("placeholder", "Padrão: Mensalidade escola");
    });

    it("COB-16 envia somente idCategoria e descricao sem espaços nas pontas", async () => {
      cobrancasService.gerarContaAPagar.mockResolvedValueOnce(undefined);
      const user = userEvent.setup();

      render(<GerarContaAPagarModal {...defaultProps} />);

      await user.selectOptions(screen.getByTestId("categoria-select"), "cat-1");
      const input = screen.getByLabelText("Descrição");
      await user.clear(input);
      await user.type(input, "  Roupas novas  ");
      await user.click(screen.getByRole("button", { name: "Gerar conta a pagar" }));

      await waitFor(() => {
        expect(cobrancasService.gerarContaAPagar).toHaveBeenCalledWith("cob-rec-1", {
          idCategoria: "cat-1",
          descricao: "Roupas novas",
        });
      });
      const payload = cobrancasService.gerarContaAPagar.mock.calls[0][1];
      expect(Object.keys(payload).sort()).toEqual(["descricao", "idCategoria"]);
    });

    it("COB-17 envia somente idCategoria quando a descrição é apagada", async () => {
      cobrancasService.gerarContaAPagar.mockResolvedValueOnce(undefined);
      const user = userEvent.setup();

      render(<GerarContaAPagarModal {...defaultProps} />);

      await user.selectOptions(screen.getByTestId("categoria-select"), "cat-1");
      await user.clear(screen.getByLabelText("Descrição"));
      await user.click(screen.getByRole("button", { name: "Gerar conta a pagar" }));

      await waitFor(() => {
        expect(cobrancasService.gerarContaAPagar).toHaveBeenCalledWith("cob-rec-1", {
          idCategoria: "cat-1",
        });
      });
      const payload = cobrancasService.gerarContaAPagar.mock.calls[0][1];
      expect(payload).not.toHaveProperty("descricao");
    });

    it("COB-17 omite descricao quando o campo contém somente espaços", async () => {
      cobrancasService.gerarContaAPagar.mockResolvedValueOnce(undefined);
      const user = userEvent.setup();

      render(<GerarContaAPagarModal {...defaultProps} />);

      await user.selectOptions(screen.getByTestId("categoria-select"), "cat-1");
      const input = screen.getByLabelText("Descrição");
      await user.clear(input);
      await user.type(input, "   ");
      await user.click(screen.getByRole("button", { name: "Gerar conta a pagar" }));

      await waitFor(() => {
        expect(cobrancasService.gerarContaAPagar).toHaveBeenCalledWith("cob-rec-1", {
          idCategoria: "cat-1",
        });
      });
    });

    it("COB-18 impede o envio e exibe validação para descrição com 1 caractere", async () => {
      const user = userEvent.setup();

      render(<GerarContaAPagarModal {...defaultProps} />);

      await user.selectOptions(screen.getByTestId("categoria-select"), "cat-1");
      const input = screen.getByLabelText("Descrição");
      await user.clear(input);
      await user.type(input, "a");
      await user.click(screen.getByRole("button", { name: "Gerar conta a pagar" }));

      await waitFor(() => {
        expect(
          screen.getByText("A descrição deve conter no mínimo 2 caracteres"),
        ).toBeVisible();
      });
      expect(cobrancasService.gerarContaAPagar).not.toHaveBeenCalled();
    });

    it("COB-18 impede o envio e exibe validação para descrição com mais de 250 caracteres", async () => {
      const user = userEvent.setup();

      render(<GerarContaAPagarModal {...defaultProps} />);

      await user.selectOptions(screen.getByTestId("categoria-select"), "cat-1");
      const input = screen.getByLabelText("Descrição");
      await user.clear(input);
      await user.click(input);
      await user.paste("a".repeat(251));
      await user.click(screen.getByRole("button", { name: "Gerar conta a pagar" }));

      await waitFor(() => {
        expect(
          screen.getByText("A descrição deve conter no máximo 250 caracteres"),
        ).toBeVisible();
      });
      expect(cobrancasService.gerarContaAPagar).not.toHaveBeenCalled();
    });

    it("COB-18 permite enviar descrição com exatamente 250 caracteres", async () => {
      cobrancasService.gerarContaAPagar.mockResolvedValueOnce(undefined);
      const user = userEvent.setup();

      render(<GerarContaAPagarModal {...defaultProps} />);

      await user.selectOptions(screen.getByTestId("categoria-select"), "cat-1");
      const input = screen.getByLabelText("Descrição");
      await user.clear(input);
      await user.click(input);
      await user.paste("b".repeat(250));
      await user.click(screen.getByRole("button", { name: "Gerar conta a pagar" }));

      await waitFor(() => {
        expect(cobrancasService.gerarContaAPagar).toHaveBeenCalledWith("cob-rec-1", {
          idCategoria: "cat-1",
          descricao: "b".repeat(250),
        });
      });
    });
  });

  describe("interação", () => {
    it("deve fechar o modal ao clicar em Cancelar", async () => {
      const user = userEvent.setup();
      const onOpenChange = jest.fn();
      render(<GerarContaAPagarModal {...defaultProps} onOpenChange={onOpenChange} />);

      await user.click(screen.getByRole("button", { name: "Cancelar" }));

      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("deve chamar gerarContaAPagar ao submeter o formulário", async () => {
      cobrancasService.gerarContaAPagar.mockResolvedValueOnce(undefined);
      const user = userEvent.setup();
      const onOpenChange = jest.fn();

      render(<GerarContaAPagarModal {...defaultProps} onOpenChange={onOpenChange} />);

      // Seleciona uma categoria
      await user.selectOptions(screen.getByTestId("categoria-select"), "cat-1");
      // Submete o formulário
      await user.click(screen.getByRole("button", { name: "Gerar conta a pagar" }));

      await waitFor(() => {
        expect(cobrancasService.gerarContaAPagar).toHaveBeenCalledWith("cob-rec-1", {
          idCategoria: "cat-1",
          descricao: "Mensalidade escola",
        });
      });
    });

    it("deve exibir toast de sucesso e fechar ao completar a mutação", async () => {
      cobrancasService.gerarContaAPagar.mockResolvedValueOnce(undefined);
      const user = userEvent.setup();
      const onOpenChange = jest.fn();

      render(<GerarContaAPagarModal {...defaultProps} onOpenChange={onOpenChange} />);

      await user.selectOptions(screen.getByTestId("categoria-select"), "cat-2");
      await user.click(screen.getByRole("button", { name: "Gerar conta a pagar" }));

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Conta a pagar gerada!");
        expect(onOpenChange).toHaveBeenCalledWith(false);
      });
    });

    it("deve exibir toast de erro quando a mutação falha com ApiError", async () => {
      const apiError = new ApiError({ codigo: 400, descricao: "Erro de validação" }, 400);
      cobrancasService.gerarContaAPagar.mockRejectedValueOnce(apiError);
      const user = userEvent.setup();

      render(<GerarContaAPagarModal {...defaultProps} />);

      await user.selectOptions(screen.getByTestId("categoria-select"), "cat-1");
      await user.click(screen.getByRole("button", { name: "Gerar conta a pagar" }));

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith("Erro de validação");
      });
    });

    it("deve exibir mensagem de erro padrão quando a mutação falha com erro genérico", async () => {
      cobrancasService.gerarContaAPagar.mockRejectedValueOnce(new Error("Erro genérico"));
      const user = userEvent.setup();

      render(<GerarContaAPagarModal {...defaultProps} />);

      await user.selectOptions(screen.getByTestId("categoria-select"), "cat-1");
      await user.click(screen.getByRole("button", { name: "Gerar conta a pagar" }));

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(DEFAULT_ERROR_MESSAGE);
      });
    });
  });

  describe("parcelamento somente leitura", () => {
    it("COB-12 exibe o parcelamento da cobrança abaixo do valor total", () => {
      render(
        <GerarContaAPagarModal {...defaultProps} cobranca={cobrancaParcelada} />,
      );

      const valorTotal = screen.getByText(/Valor da cobrança: R\$ 100,00/);
      const linhaParcelamento = screen.getByText("3x de R$ 33,33");
      expect(valorTotal).toBeVisible();
      expect(linhaParcelamento).toBeVisible();
      expect(
        valorTotal.compareDocumentPosition(linhaParcelamento) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("COB-13 exibe somente o valor total para cobrança não parcelada", () => {
      render(<GerarContaAPagarModal {...defaultProps} />);

      expect(screen.getByText(/Valor da cobrança: R\$ 2\.500,00/)).toBeVisible();
      expect(screen.queryByText(/\dx de R\$/)).not.toBeInTheDocument();
    });
  });
});
