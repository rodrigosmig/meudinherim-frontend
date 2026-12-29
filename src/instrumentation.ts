export async function register() {
  if (process.env.NEXT_RUNTIME === "edge") return;

  const { obterSegredoJwt } = await import("@/helpers/token-helper");
  const { getApiBaseUrl } = await import("@/helpers/route-helpers");

  obterSegredoJwt();
  getApiBaseUrl();
}
