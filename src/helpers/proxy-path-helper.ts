const SEGMENTO_PATH_REGEX = /^[A-Za-z0-9_-]+$/;

export function validarSegmentosPath(segmentos: string[]): boolean {
  if (!Array.isArray(segmentos) || segmentos.length === 0) return false;

  return segmentos.every(
    (segmento) =>
      typeof segmento === "string" && SEGMENTO_PATH_REGEX.test(segmento),
  );
}

export function resolverRecursoBase(segmentos: string[]): string {
  const primeiro = (segmentos[0] ?? "").toLowerCase();

  if (primeiro === "v1") {
    return (segmentos[1] ?? "").toLowerCase();
  }

  return primeiro;
}

export function montarUrlUpstream(
  baseUrl: string,
  segmentos: string[],
  search: string,
): string {
  const base = new URL(baseUrl);
  const prefixo = base.pathname.replace(/\/+$/, "");
  const primeiro = (segmentos[0] ?? "").toLowerCase();
  const recurso = resolverRecursoBase(segmentos);
  const caminho = `${prefixo}/${segmentos.map(encodeURIComponent).join("/")}`;
  const destino = new URL(`${caminho}${search}`, base.origin);
  const caminhoEsperado = (
    primeiro === "v1"
      ? `${prefixo}/v1/${recurso}`
      : `${prefixo}/${recurso}`
  ).toLowerCase();

  if (
    destino.origin !== base.origin ||
    !destino.pathname.toLowerCase().startsWith(caminhoEsperado)
  ) {
    throw new Error("URL do upstream fora do recurso permitido.");
  }

  return destino.toString();
}
