import { redirect } from "next/navigation";
import jwt from "jsonwebtoken";
import type { ReactNode } from "react";

import { getSessionToken } from "@/helpers/session-server-helper";
import { render, screen } from "@/helpers/test/test-helper";
import ProtectedLayout from "../layout";

jest.mock("next/navigation", () => ({
  redirect: jest.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

jest.mock("@/helpers/session-server-helper", () => ({
  getSessionToken: jest.fn(),
}));

jest.mock("@/providers/data-provider", () => ({
  InitialConfigDataProvider: ({ children }: { children: ReactNode }) => (
    <>{children}</>
  ),
}));

jest.mock("@/providers/query-provider", () => ({
  QueryProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

jest.mock("@/contexts/date-filter-context", () => ({
  DateFilterProvider: ({ children }: { children: ReactNode }) => (
    <>{children}</>
  ),
}));

jest.mock("@/contexts/header-context", () => ({
  HeaderProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

jest.mock("@/components/header/header", () => ({
  DefaultHeader: () => <div>header</div>,
}));

jest.mock("@/components/sidebar", () => ({
  Sidebar: () => <div>sidebar</div>,
}));

const SEGREDO_VALIDO = Buffer.alloc(48, 7).toString("base64");
const segredoOriginal = process.env.JWT_SECRET_KEY;
const mockGetSessionToken = getSessionToken as jest.Mock;
const mockRedirect = redirect as jest.Mock;

function tokenValido() {
  return jwt.sign(
    {
      user: {
        id: "1",
        nome: "Ana",
        email: "ana@exemplo.com",
        ativaNotificacao: true,
        avatar: "",
      },
      sub: "ana@exemplo.com",
    },
    Buffer.from(SEGREDO_VALIDO, "base64"),
    { algorithm: "HS256", expiresIn: "1h" },
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  process.env.JWT_SECRET_KEY = SEGREDO_VALIDO;
});

afterAll(() => {
  if (segredoOriginal === undefined) delete process.env.JWT_SECRET_KEY;
  else process.env.JWT_SECRET_KEY = segredoOriginal;
});

describe("ProtectedLayout", () => {
  it("layout redireciona para /login sem cookie", async () => {
    mockGetSessionToken.mockResolvedValue("");

    await expect(
      ProtectedLayout({ children: <p>conteúdo</p> }),
    ).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(mockRedirect).toHaveBeenCalledWith("/login");
  });

  it("layout redireciona para /login com token inválido", async () => {
    mockGetSessionToken.mockResolvedValue("token-invalido");

    await expect(
      ProtectedLayout({ children: <p>conteúdo</p> }),
    ).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(mockRedirect).toHaveBeenCalledWith("/login");
  });

  it("layout renderiza conteúdo com token válido", async () => {
    mockGetSessionToken.mockResolvedValue(tokenValido());

    const elemento = await ProtectedLayout({
      children: <p>Conteúdo protegido</p>,
    });
    render(elemento);

    expect(screen.getByText("Conteúdo protegido")).toBeInTheDocument();
    expect(mockRedirect).not.toHaveBeenCalled();
  });
});
