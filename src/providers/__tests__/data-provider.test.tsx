import React from "react";
import { render, screen } from "@/helpers/test/test-helper";

import { InitialConfigDataProvider } from "../data-provider";

const mockUseConfiguracaoInicial = jest.fn();
jest.mock("@/hooks/use-configuracao-inicial", () => ({
  useConfiguracaoInicial: () => mockUseConfiguracaoInicial(),
}));

function mockLoading() {
  mockUseConfiguracaoInicial.mockReturnValue({
    isLoading: true,
    isError: false,
    isFetching: true,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("InitialConfigDataProvider - carregamento inicial", () => {
  it("LOAD-01 exibe spinner e texto Carregando dados... durante o carregamento inicial", () => {
    mockLoading();
    const { container } = render(
      <InitialConfigDataProvider>
        <div>conteudo</div>
      </InitialConfigDataProvider>,
    );

    expect(screen.getByText("Carregando dados...")).toBeVisible();
    expect(container.querySelector(".animate-spin")).not.toBeNull();
  });

  it("LOAD-02 não renderiza o logo SVG no carregamento inicial", () => {
    mockLoading();
    const { container } = render(
      <InitialConfigDataProvider>
        <div>conteudo</div>
      </InitialConfigDataProvider>,
    );

    expect(container.querySelector("svg")).toBeNull();
  });
});
