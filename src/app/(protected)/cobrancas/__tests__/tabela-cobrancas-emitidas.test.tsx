import React from "react";
import { render, screen } from "@/helpers/test/test-helper";
import userEvent from "@testing-library/user-event";

import type { CobrancaEmitida } from "@/types/cobranca";
import { StatusCobranca } from "@/types/enum/status-cobranca";

import TabelaCobrancasEmitidas from "../tabela-cobrancas-emitidas";

// ── mocks ──────────────────────────────────────────────────────────────────

jest.mock("../status-badge", () => ({
  StatusBadge: ({ status }: { status: string }) => (
    <span data-testid="status-badge">{status}</span>
  ),
}));

// ── helpers ────────────────────────────────────────────────────────────────

const cobrancaAberta: CobrancaEmitida = {
  uuid: "cob-1",
  devedor: { id: "user-1", nome: "João Silva", email: "joao@email.com" },
  descricao: "Pagamento de dívida",
  valor: 1500,
  status: StatusCobranca.ABERTO,
  criadoEm: "2025-01-15T10:30:00",
  data: "2025-01-15",
  isParcelado: false,
  quantidadeParcelas: 1,
  valorParcela: 1500,
};

const cobrancaPaga: CobrancaEmitida = {
  uuid: "cob-2",
  devedor: { id: "user-2", nome: "Maria Santos", email: "maria@email.com" },
  descricao: "Assinatura mensal",
  valor: 350,
  status: StatusCobranca.PAGO,
  criadoEm: "2025-01-10T08:00:00",
  pagoEm: "2025-01-11T14:00:00",
  data: "2025-01-10",
  isParcelado: false,
  quantidadeParcelas: 1,
  valorParcela: 350,
};

const cobrancaEmAndamento: CobrancaEmitida = {
  uuid: "cob-3",
  devedor: { id: "user-3", nome: "Pedro Costa", email: "pedro@email.com" },
  descricao: "Notebook parcelado",
  valor: 3000,
  status: StatusCobranca.EM_ANDAMENTO,
  criadoEm: "2025-01-12T09:00:00",
  data: "2025-01-12",
  isParcelado: true,
  quantidadeParcelas: 3,
  valorParcela: 1000,
};

const cobrancaParcelada: CobrancaEmitida = {
  uuid: "cob-4",
  devedor: { id: "user-4", nome: "Lucas Martins", email: "lucas@email.com" },
  descricao: "Sofá parcelado",
  valor: 175,
  status: StatusCobranca.ABERTO,
  criadoEm: "2025-01-16T10:00:00",
  data: "2025-01-16",
  isParcelado: true,
  quantidadeParcelas: 3,
  valorParcela: 58.33,
};

const defaultProps = {
  cobrancas: [cobrancaAberta],
  onMarcarComoPaga: jest.fn(),
  onCancelar: jest.fn(),
  isMutating: false,
};

// ── setup ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
});

// ── testes ─────────────────────────────────────────────────────────────────

describe("TabelaCobrancasEmitidas", () => {
  describe("renderização básica", () => {
    it("deve renderizar os cabeçalhos da tabela", () => {
      render(<TabelaCobrancasEmitidas {...defaultProps} />);

      expect(screen.getByText("Nome")).toBeVisible();
      expect(screen.getByText("Descrição")).toBeVisible();
      expect(screen.getByText("Data")).toBeVisible();
      expect(screen.getByText("Valor")).toBeVisible();
      expect(screen.getByText("Status")).toBeVisible();
      expect(screen.getByText("Ações")).toBeVisible();
    });

    it("deve renderizar o nome do devedor", () => {
      render(<TabelaCobrancasEmitidas {...defaultProps} />);

      expect(screen.getByText("João Silva")).toBeVisible();
    });

    it("deve renderizar a descrição da cobrança", () => {
      render(<TabelaCobrancasEmitidas {...defaultProps} />);

      expect(screen.getByText("Pagamento de dívida")).toBeVisible();
    });

    it("deve renderizar o valor formatado", () => {
      render(<TabelaCobrancasEmitidas {...defaultProps} />);

      expect(screen.getByText("R$ 1.500,00")).toBeVisible();
    });

    it("deve renderizar o status badge", () => {
      render(<TabelaCobrancasEmitidas {...defaultProps} />);

      expect(screen.getByTestId("status-badge")).toHaveTextContent("ABERTO");
    });

    it("COB-01 exibe a linha de parcelamento abaixo do valor total na cobrança emitida parcelada", () => {
      render(
        <TabelaCobrancasEmitidas
          {...defaultProps}
          cobrancas={[cobrancaParcelada]}
        />,
      );

      const valorTotal = screen.getByText("R$ 175,00");
      const linhaParcelamento = screen.getByText("3x de R$ 58,33");
      expect(valorTotal).toBeVisible();
      expect(linhaParcelamento).toBeVisible();
      expect(
        valorTotal.compareDocumentPosition(linhaParcelamento) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("COB-02 exibe somente o valor total na cobrança emitida não parcelada", () => {
      render(
        <TabelaCobrancasEmitidas
          {...defaultProps}
          cobrancas={[cobrancaAberta]}
        />,
      );

      expect(screen.getByText("R$ 1.500,00")).toBeVisible();
      expect(screen.queryByText(/\dx de R\$/)).not.toBeInTheDocument();
    });
  });

  describe("botões de ação — status ABERTO", () => {
    it("deve exibir botão Marcar como pago", () => {
      render(<TabelaCobrancasEmitidas {...defaultProps} />);

      expect(
        screen.getByRole("button", { name: "Marcar como pago" }),
      ).toBeVisible();
    });

    it("deve exibir botão Cancelar", () => {
      render(<TabelaCobrancasEmitidas {...defaultProps} />);

      expect(
        screen.getByRole("button", { name: "Cancelar" }),
      ).toBeVisible();
    });

    it("deve chamar onMarcarComoPaga ao clicar no botão", async () => {
      const onMarcarComoPaga = jest.fn();
      const user = userEvent.setup();

      render(
        <TabelaCobrancasEmitidas
          {...defaultProps}
          onMarcarComoPaga={onMarcarComoPaga}
        />,
      );

      await user.click(
        screen.getByRole("button", { name: "Marcar como pago" }),
      );

      expect(onMarcarComoPaga).toHaveBeenCalledWith({
        uuid: "cob-1",
        nomeDevedor: "João Silva",
      });
    });

    it("deve chamar onCancelar ao clicar no botão", async () => {
      const onCancelar = jest.fn();
      const user = userEvent.setup();

      render(
        <TabelaCobrancasEmitidas
          {...defaultProps}
          onCancelar={onCancelar}
        />,
      );

      await user.click(screen.getByRole("button", { name: "Cancelar" }));

      expect(onCancelar).toHaveBeenCalledWith({
        uuid: "cob-1",
        nomeDevedor: "João Silva",
      });
    });

    it("deve desabilitar botões quando isMutating é true", () => {
      render(
        <TabelaCobrancasEmitidas {...defaultProps} isMutating={true} />,
      );

      const botoes = screen.getAllByRole("button");
      botoes.forEach((btn) => {
        expect(btn).toBeDisabled();
      });
    });
  });

  describe("botões de ação — outros status", () => {
    it("não deve exibir botões de ação para status PAGO", () => {
      render(
        <TabelaCobrancasEmitidas
          {...defaultProps}
          cobrancas={[cobrancaPaga]}
        />,
      );

      expect(
        screen.queryByRole("button", { name: "Marcar como pago" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Cancelar" }),
      ).not.toBeInTheDocument();
    });

    it("COB-07 exibe somente Marcar como pago para cobrança emitida EM_ANDAMENTO", () => {
      render(
        <TabelaCobrancasEmitidas
          {...defaultProps}
          cobrancas={[cobrancaEmAndamento]}
        />,
      );

      expect(
        screen.getByRole("button", { name: "Marcar como pago" }),
      ).toBeVisible();
      expect(
        screen.queryByRole("button", { name: "Cancelar" }),
      ).not.toBeInTheDocument();
      expect(screen.getAllByRole("button")).toHaveLength(1);
    });

    it("COB-09 mantém Marcar como pago e Cancelar para cobrança emitida ABERTO", () => {
      render(
        <TabelaCobrancasEmitidas
          {...defaultProps}
          cobrancas={[cobrancaAberta]}
        />,
      );

      expect(
        screen.getByRole("button", { name: "Marcar como pago" }),
      ).toBeVisible();
      expect(
        screen.getByRole("button", { name: "Cancelar" }),
      ).toBeVisible();
    });
  });
});
