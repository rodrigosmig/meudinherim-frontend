import { getApiBaseUrl } from "@/helpers/route-helpers";
import { getSessionToken, setSessionToken } from "@/helpers/session-server-helper";
import { assinarToken, verificarAssinatura } from "@/helpers/token-helper";
import { AlterarImagemData } from "@/types/usuario";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const token = await getSessionToken();
    const verification = verificarAssinatura(token);

    if (!token || !verification.valido) {
      return NextResponse.json({ message: { codigo: -401, descricao: "Não autenticado." } }, { status: 401 });
    }

    const formData = await request.formData();

    const response = await fetch(`${getApiBaseUrl()}/v1/perfil/avatar`, {
      method: "POST",
      headers: {
        "Accept-Language": "pt-BR",
        Authorization: `Bearer ${token}`,
      },
      body: formData,
      cache: "no-store",
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      return NextResponse.json(payload, { status: response.status });
    }

    const urlAvatar = (payload?.data as AlterarImagemData)?.urlAvatar;
    if (urlAvatar) {
      const newToken = assinarToken(
        {
          user: { ...verification.payload.user, avatar: urlAvatar },
          sub: verification.payload.sub,
        },
        "1h",
      );
      await setSessionToken(newToken);
    }

    return NextResponse.json(payload, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: { codigo: -999, descricao: "Erro inesperado ao alterar imagem." } },
      { status: 500 },
    );
  }
}
