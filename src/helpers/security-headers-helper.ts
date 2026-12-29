import { parsearHostsAvatar } from "./avatar-helper";

interface OpcoesCsp {
  producao: boolean;
  hostsAvatar: string[];
}

export function construirCsp({ producao, hostsAvatar }: OpcoesCsp): string {
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    "https://www.google.com/recaptcha/",
    "https://www.gstatic.com/recaptcha/",
  ];
  if (!producao) {
    scriptSrc.push("'unsafe-eval'");
  }

  const connectSrc = ["'self'", "https://www.google.com/recaptcha/"];
  if (!producao) {
    connectSrc.push("ws:", "wss:");
  }

  const imgSrc = [
    "'self'",
    "data:",
    "blob:",
    "https://ui-avatars.com",
    ...hostsAvatar.map((host) => `https://${host}`),
  ];

  const diretivas: Array<[string, string[] | null]> = [
    ["default-src", ["'self'"]],
    ["script-src", scriptSrc],
    ["style-src", ["'self'", "'unsafe-inline'"]],
    ["img-src", imgSrc],
    ["font-src", ["'self'", "data:"]],
    ["connect-src", connectSrc],
    [
      "frame-src",
      [
        "https://www.google.com/recaptcha/",
        "https://recaptcha.google.com/recaptcha/",
      ],
    ],
    ["frame-ancestors", ["'none'"]],
    ["object-src", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'self'"]],
  ];

  if (producao) {
    diretivas.push(["upgrade-insecure-requests", null]);
  }

  return diretivas
    .map(([nome, valores]) =>
      valores ? `${nome} ${valores.join(" ")}` : nome,
    )
    .join("; ");
}

export function headersSeguranca(
  producao = process.env.NODE_ENV === "production",
  hostsAvatar = process.env.NEXT_PUBLIC_AVATAR_HOSTS,
): { key: string; value: string }[] {
  const headers = [
    {
      key: "Content-Security-Policy",
      value: construirCsp({
        producao,
        hostsAvatar: parsearHostsAvatar(hostsAvatar),
      }),
    },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  ];

  if (producao) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    });
  }

  return headers;
}
