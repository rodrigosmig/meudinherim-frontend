import { render, screen } from "@/helpers/test/test-helper";

import { CobrancasRecebidasSection } from "../cobrancas-recebidas-section";
import { CobrancaRecebida } from "@/types/cobranca";
import { StatusCobranca } from "@/types/enum/status-cobranca";

// ── mocks ──────────────────────────────────────────────────────────────────

jest.mock("next/link", () => {
  return ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  );
});

// ── helpers ────────────────────────────────────────────────────────────────

function criarCobranca(overrides: Partial<CobrancaRecebida> = {}): CobrancaRecebida {
  return {
    uuid: "uuid-1",
    cobrador: { id: "user-1", nome: "João Silva", email: "joao@email.com" },
    descricao: "Mensalidade academia",
    valor: 150.0,
    status: StatusCobranca.ABERTO,
    criadoEm: "2025-12-01T10:00:00",
    pagoEm: undefined,
    gerouContaAPagar: false,
    data: "2025-12-15",
    isParcelado: false,
    quantidadeParcelas: 1,
    valorParcela: 150.0,
    ...overrides,
  };
}

// ── testes ─────────────────────────────────────────────────────────────────

describe("CobrancasRecebidasSection", () => {
  it("renderiza nome do cobrador, descrição, valor e data de vencimento", () => {
    const cobrancas = [criarCobranca()];
    render(<CobrancasRecebidasSection cobrancas={cobrancas} />);

    expect(screen.getByText("João Silva")).toBeInTheDocument();
    expect(screen.getByText("Mensalidade academia")).toBeInTheDocument();
    expect(screen.getByText("R$ 150,00")).toBeInTheDocument();
    expect(screen.getByText("Vencimento: 15/12/2025")).toBeInTheDocument();
  });

  it("COB-19 lista cobranças ABERTO e EM_ANDAMENTO e omite PAGO e CANCELADA", () => {
    const cobrancas = [
      criarCobranca({ uuid: "uuid-1", status: StatusCobranca.ABERTO, cobrador: { id: "1", nome: "Aberto", email: "a@a.com" } }),
      criarCobranca({ uuid: "uuid-2", status: StatusCobranca.EM_ANDAMENTO, cobrador: { id: "2", nome: "Em andamento", email: "e@e.com" } }),
      criarCobranca({ uuid: "uuid-3", status: StatusCobranca.PAGO, cobrador: { id: "3", nome: "Pago", email: "b@b.com" } }),
      criarCobranca({ uuid: "uuid-4", status: StatusCobranca.CANCELADA, cobrador: { id: "4", nome: "Cancelada", email: "c@c.com" } }),
    ];

    render(<CobrancasRecebidasSection cobrancas={cobrancas} />);

    expect(screen.getByText("Aberto")).toBeInTheDocument();
    expect(screen.getByText("Em andamento")).toBeInTheDocument();
    expect(screen.queryByText("Pago")).not.toBeInTheDocument();
    expect(screen.queryByText("Cancelada")).not.toBeInTheDocument();
  });

  it("COB-20 exibe o título 'Cobranças Recebidas'", () => {
    render(<CobrancasRecebidasSection cobrancas={[criarCobranca()]} />);

    expect(
      screen.getByRole("heading", { name: "Cobranças Recebidas" }),
    ).toBeVisible();
  });

  it("COB-21 exibe mensagem de vazio quando não há cobranças", () => {
    render(<CobrancasRecebidasSection cobrancas={[]} />);

    expect(
      screen.getByText("Nenhuma cobrança recebida pendente."),
    ).toBeInTheDocument();
  });

  it("COB-21 exibe mensagem de vazio quando todas as cobranças estão pagas ou canceladas", () => {
    const cobrancas = [
      criarCobranca({ uuid: "uuid-1", status: StatusCobranca.PAGO }),
      criarCobranca({ uuid: "uuid-2", status: StatusCobranca.CANCELADA }),
    ];

    render(<CobrancasRecebidasSection cobrancas={cobrancas} />);

    expect(
      screen.getByText("Nenhuma cobrança recebida pendente."),
    ).toBeInTheDocument();
  });

  it("COB-22 exibe a linha de parcelamento abaixo do valor total no item parcelado", () => {
    const cobrancas = [
      criarCobranca({
        valor: 175,
        isParcelado: true,
        quantidadeParcelas: 3,
        valorParcela: 58.33,
      }),
    ];
    render(<CobrancasRecebidasSection cobrancas={cobrancas} />);

    const valorTotal = screen.getByText("R$ 175,00");
    const linhaParcelamento = screen.getByText("3x de R$ 58,33");
    expect(valorTotal).toBeInTheDocument();
    expect(linhaParcelamento).toBeInTheDocument();
    expect(
      valorTotal.compareDocumentPosition(linhaParcelamento) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("COB-23 exibe somente o valor total no item não parcelado", () => {
    const cobrancas = [
      criarCobranca({
        valor: 150,
        isParcelado: false,
        quantidadeParcelas: 1,
        valorParcela: 150,
      }),
    ];
    render(<CobrancasRecebidasSection cobrancas={cobrancas} />);

    expect(screen.getByText("R$ 150,00")).toBeInTheDocument();
    expect(screen.queryByText(/\dx de R\$/)).not.toBeInTheDocument();
  });

  it("exibe badge 'Conta gerada' quando gerouContaAPagar é true", () => {
    const cobrancas = [criarCobranca({ gerouContaAPagar: true })];
    render(<CobrancasRecebidasSection cobrancas={cobrancas} />);

    expect(screen.getByText("Conta gerada")).toBeInTheDocument();
    expect(screen.queryByText("Pendente")).not.toBeInTheDocument();
  });

  it("exibe badge 'Pendente' quando gerouContaAPagar é false", () => {
    const cobrancas = [criarCobranca({ gerouContaAPagar: false })];
    render(<CobrancasRecebidasSection cobrancas={cobrancas} />);

    expect(screen.getByText("Pendente")).toBeInTheDocument();
    expect(screen.queryByText("Conta gerada")).not.toBeInTheDocument();
  });

  it("exibe link 'Ver todas →' apontando para /cobrancas", () => {
    const cobrancas = [criarCobranca()];
    render(<CobrancasRecebidasSection cobrancas={cobrancas} />);

    const link = screen.getByText("Ver todas →");
    expect(link).toBeInTheDocument();
    expect(link.closest("a")).toHaveAttribute("href", "/cobrancas");
  });
});
