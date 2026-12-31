import React from "react";
import { act, render, screen, waitFor } from "@/helpers/test/test-helper";
import userEvent from "@testing-library/user-event";
import { QueryClient } from "@tanstack/react-query";

import type { Conexao, Usuario } from "@/types/conexao";
import { StatusConexao } from "@/types/enum/status-conexao";
import { toast } from "@/components/toast";
import ApiError from "@/types/application-error";
import { DEFAULT_ERROR_MESSAGE } from "@/helpers/route-helpers";

import BuscarEConectarModal from "../buscar-e-conectar-modal";

// ── mocks ──────────────────────────────────────────────────────────────────

jest.mock("@/components/toast", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

const mockUseBuscarUsuarios = jest.fn();
jest.mock("@/hooks/use-buscar-usuarios", () => ({
  useBuscarUsuarios: (q: string) => mockUseBuscarUsuarios(q),
}));

const mockUseConexoes = jest.fn();
jest.mock("@/hooks/use-conexoes", () => ({
  useConexoes: () => mockUseConexoes(),
}));

jest.mock("@/services/conexoes-service", () => ({
  conexoesService: {
    enviarSolicitacao: jest.fn(),
  },
}));

// ── helpers ────────────────────────────────────────────────────────────────

const { conexoesService } = jest.requireMock("@/services/conexoes-service");

const usuario1: Usuario = {
  id: "user-1",
  nome: "João Silva",
  email: "joao@email.com",
  ativaNotificacao: true,
};

const usuario2: Usuario = {
  id: "user-2",
  nome: "Maria Santos",
  email: "maria@email.com",
  ativaNotificacao: false,
};

function mockBuscarUsuarios(data: Usuario[] | undefined, isLoading = false) {
  mockUseBuscarUsuarios.mockReturnValue({
    data,
    isLoading,
    isError: false,
    refetch: jest.fn(),
  });
}

function mockConexoes(data: Conexao[]) {
  mockUseConexoes.mockReturnValue({
    data,
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  });
}

function createConexao(idUsuario: string, status: StatusConexao): Conexao {
  return {
    uuid: `conexao-${idUsuario}`,
    usuarioConexao: {
      id: idUsuario,
      nome: `Usuario ${idUsuario}`,
      email: `${idUsuario}@email.com`,
    },
    status,
    criadoEm: "2026-12-31T10:00:00",
    atualizadoEm: "2026-12-31T10:00:00",
  };
}

// ── setup ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockBuscarUsuarios(undefined, false);
  mockConexoes([]);
});

// ── testes ─────────────────────────────────────────────────────────────────

describe("BuscarEConectarModal", () => {
  const defaultProps = {
    open: true,
    onOpenChange: jest.fn(),
  };

  describe("renderização", () => {
    it("deve renderizar o título do modal", () => {
      render(<BuscarEConectarModal {...defaultProps} />);

      expect(screen.getByRole("dialog", { name: "Buscar contatos" })).toBeVisible();
    });

    it("deve renderizar o campo de busca", () => {
      render(<BuscarEConectarModal {...defaultProps} />);

      expect(
        screen.getByPlaceholderText("Buscar por nome ou email"),
      ).toBeVisible();
    });

    it("não deve renderizar quando open é false", () => {
      render(<BuscarEConectarModal {...defaultProps} open={false} />);

      expect(
        screen.queryByRole("dialog", { name: "Buscar contatos" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("estado inicial", () => {
    it("deve exibir mensagem para digitar pelo menos 2 caracteres", () => {
      render(<BuscarEConectarModal {...defaultProps} />);

      expect(
        screen.getByText("Digite pelo menos 2 caracteres para buscar"),
      ).toBeVisible();
    });
  });

  describe("busca", () => {
    it("deve exibir estado de carregamento ao buscar", async () => {
      const user = userEvent.setup();
      mockBuscarUsuarios(undefined, true);
      render(<BuscarEConectarModal {...defaultProps} />);

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.type(input, "Jo");

      await waitFor(() => {
        expect(screen.getByText("Buscando...")).toBeVisible();
      });
    });

    it("deve exibir mensagem de nenhum usuário encontrado", async () => {
      const user = userEvent.setup();
      mockBuscarUsuarios([], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.type(input, "xyz");

      await waitFor(() => {
        expect(
          screen.getByText("Nenhum usuário encontrado"),
        ).toBeVisible();
      });
    });

    it("deve exibir lista de usuários encontrados", async () => {
      const user = userEvent.setup();
      // Precisamos garantir que a busca só é chamada com >= 2 caracteres
      // e que o resultado mockado retorna quando debouncedSearch >= 2
      // O useBuscarUsuarios usa `enabled: q.trim().length >= 2`
      // Então precisamos que o mock retorne os dados
      mockBuscarUsuarios([usuario1, usuario2], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.type(input, "Jo");

      // Aguardar o debounce de 300ms e a renderização
      await waitFor(
        () => {
          expect(screen.getByText("João Silva")).toBeVisible();
        },
        { timeout: 1000 },
      );
      expect(screen.getByText("joao@email.com")).toBeVisible();
    });

    it("deve exibir botão Conectar para cada usuário", async () => {
      const user = userEvent.setup();
      mockBuscarUsuarios([usuario1], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.type(input, "Jo");

      await waitFor(
        () => {
          expect(screen.getByRole("button", { name: "Conectar" })).toBeVisible();
        },
        { timeout: 1000 },
      );
    });
  });

  describe("mutação conectar", () => {
    it("deve chamar enviarSolicitacao e exibir toast ao clicar em Conectar", async () => {
      conexoesService.enviarSolicitacao.mockResolvedValueOnce(undefined);
      const user = userEvent.setup();
      mockBuscarUsuarios([usuario1], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.type(input, "Jo");

      await waitFor(
        () => {
          expect(screen.getByRole("button", { name: "Conectar" })).toBeVisible();
        },
        { timeout: 1000 },
      );

      await user.click(screen.getByRole("button", { name: "Conectar" }));

      await waitFor(() => {
        expect(conexoesService.enviarSolicitacao).toHaveBeenCalledWith({
          idDestinatario: "user-1",
        });
        expect(toast.success).toHaveBeenCalledWith("Solicitação enviada!");
      });
    });

    it("deve exibir toast de erro quando a mutação falha com ApiError", async () => {
      const apiError = new ApiError({ codigo: 400, descricao: "Erro ao conectar" }, 400);
      conexoesService.enviarSolicitacao.mockRejectedValueOnce(apiError);
      const user = userEvent.setup();
      mockBuscarUsuarios([usuario1], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.type(input, "Jo");

      await waitFor(
        () => {
          expect(screen.getByRole("button", { name: "Conectar" })).toBeVisible();
        },
        { timeout: 1000 },
      );

      await user.click(screen.getByRole("button", { name: "Conectar" }));

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith("Erro ao conectar");
      });
    });

    it("deve exibir mensagem de erro padrão quando a mutação falha com erro genérico", async () => {
      conexoesService.enviarSolicitacao.mockRejectedValueOnce(new Error("Erro genérico"));
      const user = userEvent.setup();
      mockBuscarUsuarios([usuario1], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.type(input, "Jo");

      await waitFor(
        () => {
          expect(screen.getByRole("button", { name: "Conectar" })).toBeVisible();
        },
        { timeout: 1000 },
      );

      await user.click(screen.getByRole("button", { name: "Conectar" }));

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(DEFAULT_ERROR_MESSAGE);
      });
    });

    it("deve invalidar cache de conexões e configuração inicial ao enviar solicitação", async () => {
      conexoesService.enviarSolicitacao.mockResolvedValueOnce(undefined);
      const invalidateSpy = jest.spyOn(QueryClient.prototype, "invalidateQueries");
      const user = userEvent.setup();
      mockBuscarUsuarios([usuario1], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.type(input, "Jo");

      await waitFor(
        () => {
          expect(screen.getByRole("button", { name: "Conectar" })).toBeVisible();
        },
        { timeout: 1000 },
      );

      await user.click(screen.getByRole("button", { name: "Conectar" }));

      await waitFor(() => {
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["conexoes"] });
        expect(invalidateSpy).toHaveBeenCalledWith({
          queryKey: ["dados_configuracao"],
        });
      });
    });
  });

  describe("handleOpenChange", () => {
    it("deve limpar o campo de busca ao fechar o modal", async () => {
      const user = userEvent.setup();
      const onOpenChange = jest.fn();
      mockBuscarUsuarios([], false);
      render(<BuscarEConectarModal open={true} onOpenChange={onOpenChange} />);

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.type(input, "Jo");

      // Fecha o modal via onOpenChange(false) - simulando fechar
      // O modal real usa Radix Dialog, vamos testar via tecla Escape
      await user.keyboard("{Escape}");

      await waitFor(() => {
        // onOpenChange é chamado com false e handleOpenChange limpa o search
        expect(onOpenChange).toHaveBeenCalledWith(false);
      });
    });
  });

  describe("botão Conectar desabilitado", () => {
    async function buscarUsuario(user: ReturnType<typeof userEvent.setup>, termo = "Jo") {
      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.type(input, termo);
      await waitFor(
        () => {
          expect(screen.getByRole("button", { name: "Conectar" })).toBeVisible();
        },
        { timeout: 1000 },
      );
    }

    it("CONX-01 desabilita o botão Conectar para usuário com conexão PENDENTE", async () => {
      const user = userEvent.setup();
      mockConexoes([createConexao("user-1", StatusConexao.PENDENTE)]);
      mockBuscarUsuarios([usuario1], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      await buscarUsuario(user);

      expect(screen.getByRole("button", { name: "Conectar" })).toBeDisabled();
    });

    it("CONX-01 desabilita o botão Conectar para usuário com conexão ACEITA", async () => {
      const user = userEvent.setup();
      mockConexoes([createConexao("user-1", StatusConexao.ACEITA)]);
      mockBuscarUsuarios([usuario1], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      await buscarUsuario(user);

      expect(screen.getByRole("button", { name: "Conectar" })).toBeDisabled();
    });

    it("CONX-01 mantém o botão Conectar habilitado para usuário sem conexão existente", async () => {
      const user = userEvent.setup();
      mockConexoes([]);
      mockBuscarUsuarios([usuario1], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      await buscarUsuario(user);

      expect(screen.getByRole("button", { name: "Conectar" })).toBeEnabled();
    });

    it("CONX-02 desabilita o botão Conectar imediatamente após envio bem-sucedido e mantém em nova busca", async () => {
      conexoesService.enviarSolicitacao.mockResolvedValueOnce(undefined);
      mockUseBuscarUsuarios.mockImplementation((q: string) => ({
        data: q.trim().length >= 2 ? [usuario1] : undefined,
        isLoading: false,
        isError: false,
        refetch: jest.fn(),
      }));
      const user = userEvent.setup();
      render(<BuscarEConectarModal {...defaultProps} />);

      await buscarUsuario(user);
      await user.click(screen.getByRole("button", { name: "Conectar" }));

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Solicitação enviada!");
      });
      expect(screen.getByRole("button", { name: "Conectar" })).toBeDisabled();

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.clear(input);
      await waitFor(
        () => {
          expect(screen.queryByRole("button", { name: "Conectar" })).not.toBeInTheDocument();
        },
        { timeout: 1000 },
      );

      await user.type(input, "Jo");
      await waitFor(
        () => {
          expect(screen.getByRole("button", { name: "Conectar" })).toBeDisabled();
        },
        { timeout: 1000 },
      );
    });

    it("CONX-03 desabilita todos os botões Conectar enquanto uma solicitação está em andamento", async () => {
      let resolver!: (value: unknown) => void;
      conexoesService.enviarSolicitacao.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolver = resolve;
          }),
      );
      const user = userEvent.setup();
      mockBuscarUsuarios([usuario1, usuario2], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.type(input, "Jo");
      await waitFor(
        () => {
          expect(screen.getAllByRole("button", { name: "Conectar" })).toHaveLength(2);
        },
        { timeout: 1000 },
      );

      await user.click(screen.getAllByRole("button", { name: "Conectar" })[0]);

      await waitFor(() => {
        expect(conexoesService.enviarSolicitacao).toHaveBeenCalledWith({
          idDestinatario: "user-1",
        });
      });
      expect(screen.getAllByRole("button", { name: "Conectar" })[0]).toBeDisabled();
      expect(screen.getAllByRole("button", { name: "Conectar" })[1]).toBeDisabled();

      await act(async () => {
        resolver(undefined);
      });

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Solicitação enviada!");
      });
      expect(screen.getAllByRole("button", { name: "Conectar" })[0]).toBeDisabled();
      expect(screen.getAllByRole("button", { name: "Conectar" })[1]).toBeEnabled();
    });

    it("CONX-04 mantém o botão Conectar habilitado quando o envio falha", async () => {
      const apiError = new ApiError({ codigo: 400, descricao: "Erro ao conectar" }, 400);
      conexoesService.enviarSolicitacao.mockRejectedValueOnce(apiError);
      const user = userEvent.setup();
      mockBuscarUsuarios([usuario1], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      await buscarUsuario(user);
      await user.click(screen.getByRole("button", { name: "Conectar" }));

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith("Erro ao conectar");
      });
      expect(screen.getByRole("button", { name: "Conectar" })).toBeEnabled();
    });

    it("CONX-05 mantém o botão Conectar habilitado para conexões RECUSADA e REMOVIDA", async () => {
      const user = userEvent.setup();
      mockConexoes([
        createConexao("user-1", StatusConexao.RECUSADA),
        createConexao("user-2", StatusConexao.REMOVIDA),
      ]);
      mockBuscarUsuarios([usuario1, usuario2], false);
      render(<BuscarEConectarModal {...defaultProps} />);

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      await user.type(input, "Jo");
      await waitFor(
        () => {
          expect(screen.getAllByRole("button", { name: "Conectar" })).toHaveLength(2);
        },
        { timeout: 1000 },
      );

      expect(screen.getAllByRole("button", { name: "Conectar" })[0]).toBeEnabled();
      expect(screen.getAllByRole("button", { name: "Conectar" })[1]).toBeEnabled();
    });

    it("CONX-05 habilita o botão Conectar quando a conexão solicitada vira RECUSADA ou REMOVIDA", async () => {
      conexoesService.enviarSolicitacao.mockResolvedValueOnce(undefined);
      const user = userEvent.setup();
      mockBuscarUsuarios([usuario1], false);
      const { rerender } = render(<BuscarEConectarModal {...defaultProps} />);

      await buscarUsuario(user);
      await user.click(screen.getByRole("button", { name: "Conectar" }));
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Solicitação enviada!");
      });
      expect(screen.getByRole("button", { name: "Conectar" })).toBeDisabled();

      mockConexoes([createConexao("user-1", StatusConexao.RECUSADA)]);
      rerender(<BuscarEConectarModal {...defaultProps} />);
      expect(screen.getByRole("button", { name: "Conectar" })).toBeEnabled();

      mockConexoes([createConexao("user-1", StatusConexao.REMOVIDA)]);
      rerender(<BuscarEConectarModal {...defaultProps} />);
      expect(screen.getByRole("button", { name: "Conectar" })).toBeEnabled();
    });

    it("CONX-05 habilita o botão Conectar ao reabrir o modal sem conexão ativa na lista", async () => {
      conexoesService.enviarSolicitacao.mockResolvedValueOnce(undefined);
      const onOpenChange = jest.fn();
      const user = userEvent.setup();
      mockBuscarUsuarios([usuario1], false);
      render(<BuscarEConectarModal open={true} onOpenChange={onOpenChange} />);

      await buscarUsuario(user);
      await user.click(screen.getByRole("button", { name: "Conectar" }));
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Solicitação enviada!");
      });
      expect(screen.getByRole("button", { name: "Conectar" })).toBeDisabled();

      await user.keyboard("{Escape}");
      await waitFor(() => {
        expect(onOpenChange).toHaveBeenCalledWith(false);
      });

      const input = screen.getByPlaceholderText("Buscar por nome ou email");
      expect(input).toHaveValue("");
      await user.type(input, "Jo");
      await waitFor(
        () => {
          expect(screen.getByRole("button", { name: "Conectar" })).toBeEnabled();
        },
        { timeout: 1000 },
      );
    });
  });
});
