/** @jest-environment node */
import { parsearHostsAvatar } from "../avatar-helper";
import { construirCsp, headersSeguranca } from "../security-headers-helper";

function diretiva(csp: string, nome: string): string {
  return csp.split("; ").find((item) => item.startsWith(`${nome} `)) ?? "";
}

describe("security-headers-helper", () => {
  it("inclui CSP e headers de segurança básicos", () => {
    const headers = Object.fromEntries(
      headersSeguranca(false, "").map(({ key, value }) => [key, value]),
    );

    expect(headers["Content-Security-Policy"]).toContain("default-src 'self'");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Strict-Transport-Security"]).toBeUndefined();
  });

  it("inclui Strict-Transport-Security apenas em produção", () => {
    const producao = Object.fromEntries(
      headersSeguranca(true, "").map(({ key, value }) => [key, value]),
    );
    const desenvolvimento = Object.fromEntries(
      headersSeguranca(false, "").map(({ key, value }) => [key, value]),
    );

    expect(producao["Strict-Transport-Security"]).toBe(
      "max-age=31536000; includeSubDomains",
    );
    expect(desenvolvimento["Strict-Transport-Security"]).toBeUndefined();
  });

  it("monta CSP com reCAPTCHA, ui-avatars e hosts de avatar", () => {
    const csp = construirCsp({
      producao: true,
      hostsAvatar: ["s3.exemplo.com"],
    });

    expect(diretiva(csp, "default-src")).toBe("default-src 'self'");
    expect(diretiva(csp, "script-src")).toBe(
      "script-src 'self' 'unsafe-inline' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/",
    );
    expect(diretiva(csp, "img-src")).toBe(
      "img-src 'self' data: blob: https://ui-avatars.com https://s3.exemplo.com",
    );
    expect(diretiva(csp, "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(diretiva(csp, "object-src")).toBe("object-src 'none'");
    expect(diretiva(csp, "base-uri")).toBe("base-uri 'self'");
    expect(diretiva(csp, "form-action")).toBe("form-action 'self'");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("inclui unsafe-eval e websocket apenas fora de produção", () => {
    const desenvolvimento = construirCsp({
      producao: false,
      hostsAvatar: [],
    });
    const producao = construirCsp({ producao: true, hostsAvatar: [] });

    expect(diretiva(desenvolvimento, "script-src")).toContain("'unsafe-eval'");
    expect(diretiva(desenvolvimento, "connect-src")).toContain("ws:");
    expect(diretiva(desenvolvimento, "connect-src")).toContain("wss:");

    expect(producao).not.toContain("'unsafe-eval'");
    expect(producao).not.toContain("ws:");
    expect(producao).not.toContain("wss:");
  });

  it("parseia hosts de avatar com trim, minúsculas e sem duplicados", () => {
    expect(
      parsearHostsAvatar(
        " S3.Exemplo.com , https://CDN.exemplo.com/caminho , s3.exemplo.com,, ",
      ),
    ).toEqual(["s3.exemplo.com", "cdn.exemplo.com"]);
  });
});
