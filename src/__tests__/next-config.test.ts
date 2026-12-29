/** @jest-environment node */
import nextConfig from "../../next.config";

describe("next.config", () => {
  it("desliga o header X-Powered-By", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it("aplica CSP e headers de segurança em todas as rotas", async () => {
    const regras = await nextConfig.headers!();

    expect(regras).toHaveLength(1);
    expect(regras[0].source).toBe("/(.*)");

    const headers = Object.fromEntries(
      regras[0].headers.map(({ key, value }) => [key, value]),
    );
    expect(headers["Content-Security-Policy"]).toContain("default-src 'self'");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
  });
});
