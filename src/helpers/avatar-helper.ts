const HOSTS_LOCAIS = new Set(["localhost", "127.0.0.1"]);

export function parsearHostsAvatar(valor?: string): string[] {
  if (!valor) return [];

  const hosts = valor
    .split(",")
    .map((host) =>
      host
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/\/.*$/, ""),
    )
    .filter(Boolean);

  return Array.from(new Set(hosts));
}

export function urlAvatarPermitida(
  src?: string,
  hosts = process.env.NEXT_PUBLIC_AVATAR_HOSTS,
  producao = process.env.NODE_ENV === "production",
): string | undefined {
  if (!src) return undefined;

  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return undefined;
  }

  if (url.protocol === "https:") {
    return parsearHostsAvatar(hosts).includes(url.hostname.toLowerCase())
      ? src
      : undefined;
  }

  if (
    url.protocol === "http:" &&
    !producao &&
    HOSTS_LOCAIS.has(url.hostname.toLowerCase())
  ) {
    return src;
  }

  return undefined;
}

export function montarUrlAvatarGerada(
  name: string | undefined,
  {
    size,
    backgroundColor,
    textColor,
  }: { size: number; backgroundColor: string; textColor: string },
): string {
  const nomeCodificado = encodeURIComponent(name?.trim() || "User");

  return `https://ui-avatars.com/api/?name=${nomeCodificado}&background=${backgroundColor}&color=${textColor}&size=${size}`;
}
