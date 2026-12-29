import { getSessionToken } from "@/helpers/session-server-helper";
import { verificarAssinatura } from "@/helpers/token-helper";
import { NextResponse } from "next/server";

export async function GET() {
  const token = await getSessionToken();

  if (!token) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const verification = verificarAssinatura(token);

  if (!verification.valido) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    user: verification.payload.user,
  });
}
