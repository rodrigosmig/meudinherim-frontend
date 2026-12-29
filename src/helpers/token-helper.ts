import { TokenPayload, TokenPayloadSchema } from "@/schema-validation/auth";
import { VerificationResult } from "@/types/auth";
import jwt, { SignOptions } from "jsonwebtoken";

const TAMANHO_MINIMO_SEGREDO_BYTES = 32;

export function extractToken(payload: unknown) {
  if (!payload || typeof payload !== "object") return "";

  const root = payload as Record<string, unknown>;
  const data =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : null;

  if (data && typeof data.token === "string") return data.token;

  if (typeof root.token === "string") return root.token;

  return "";
}

export function obterSegredoJwt(): Buffer {
  const secretKey = process.env.JWT_SECRET_KEY?.trim();

  if (!secretKey) {
    throw new Error("JWT_SECRET_KEY não configurada.");
  }

  const secretBytes = Buffer.from(secretKey, "base64");

  if (secretBytes.length < TAMANHO_MINIMO_SEGREDO_BYTES) {
    throw new Error(
      `JWT_SECRET_KEY inválida: mínimo de ${TAMANHO_MINIMO_SEGREDO_BYTES} bytes após decode base64.`,
    );
  }

  return secretBytes;
}

export function verificarAssinatura(
  token: string,
): VerificationResult<TokenPayload> {
  try {
    const decoded = jwt.verify(token, obterSegredoJwt(), {
      algorithms: ["HS256"],
    });
    const parsed = TokenPayloadSchema.safeParse(decoded);

    if (!parsed.success) {
      return { valido: false, erro: "Payload do token inválido." };
    }

    if (parsed.data.exp * 1000 <= Date.now()) {
      return { valido: false, erro: "Token expirado." };
    }

    return { valido: true, payload: parsed.data };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { valido: false, erro: message };
  }
}

export function assinarToken(
  payload: Pick<TokenPayload, "user" | "sub">,
  expiresIn: SignOptions["expiresIn"] = "1h",
): string {
  const claims = payload.sub
    ? { user: payload.user, sub: payload.sub }
    : { user: payload.user };

  return jwt.sign(claims, obterSegredoJwt(), {
    algorithm: "HS256",
    expiresIn,
  });
}

export function isValidToken(token: string): boolean {
  return verificarAssinatura(token).valido;
}
