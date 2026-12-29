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
