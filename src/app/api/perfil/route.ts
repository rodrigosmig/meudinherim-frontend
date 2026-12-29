import { getApiBaseUrl } from "@/helpers/route-helpers";
import { getSessionToken, setSessionToken } from "@/helpers/session-server-helper";
import { assinarToken, verificarAssinatura } from "@/helpers/token-helper";
import { AlterarPerfilRequest, AlterarPerfilData } from "@/types/usuario";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function PUT(request: Request) {
  try {
    const token = await getSessionToken();
    const verification = verificarAssinatura(token);

    if (!token || !verification.valido) {
      return NextResponse.json({ message: { codigo: -401, descricao: "Não autenticado." } }, { status: 401 });
    }

    const body = (await request.json()) as AlterarPerfilRequest;

    const response = await fetch(`${getApiBaseUrl()}/v1/perfil`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Accept-Language": "pt-BR",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      return NextResponse.json(payload, { status: response.status });
    }

    const updatedUsuario = (payload?.data as AlterarPerfilData)?.usuario;
    if (updatedUsuario) {
      const newToken = assinarToken(
        { user: updatedUsuario, sub: verification.payload.sub },
        "1h",
      );
      await setSessionToken(newToken);
    }

    return NextResponse.json(payload, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: { codigo: -999, descricao: "Erro inesperado ao alterar perfil." } },
      { status: 500 },
    );
  }
}
