#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gerador do Relatório de Auditoria de Segurança — Meu Dinheirim Frontend.

Uso (ambiente isolado, sem instalação global):
    python3 -m venv .venv
    .venv/bin/pip install "reportlab<4.4" matplotlib
    .venv/bin/python docs/security-audit/gerar-relatorio.py

Saída:
    docs/security-audit/relatorio-auditoria-seguranca.pdf

Dependências: reportlab, matplotlib (fontes DejaVu vêm com o matplotlib).
O script gera os gráficos em diretório temporário e o PDF em A4, com margens
de ~2 cm e cabeçalho/rodapé com nome do relatório e numeração de páginas.
"""
from __future__ import annotations

import tempfile
from pathlib import Path
from xml.sax.saxutils import escape

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    Image,
    KeepTogether,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

# ---------------------------------------------------------------------------
# Constantes
# ---------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent
OUTPUT_PDF = BASE_DIR / "relatorio-auditoria-seguranca.pdf"
PROJECT_NAME = "Meu Dinheirim Frontend"
REPORT_DATE = "29 de dezembro de 2026"
REPORT_DATE_SHORT = "29/12/2026"
BRANCH_COMMIT = "main · commit e29b457"

PAGE_W, PAGE_H = A4
MARGIN = 2 * cm
USABLE_W = PAGE_W - 2 * MARGIN

# Paleta obrigatória
C_CRITICA = colors.HexColor("#B91C1C")
C_ALTA = colors.HexColor("#EA580C")
C_MEDIA = colors.HexColor("#D97706")
C_BAIXA = colors.HexColor("#2563EB")
C_FORTE = colors.HexColor("#059669")
C_INFO = colors.HexColor("#64748B")

SEV_COLOR = {
    "Crítica": C_CRITICA,
    "Alta": C_ALTA,
    "Média": C_MEDIA,
    "Baixa": C_BAIXA,
    "Informativa": C_INFO,
}
SEV_TINT = {
    "Crítica": colors.HexColor("#FEF2F2"),
    "Alta": colors.HexColor("#FFF7ED"),
    "Média": colors.HexColor("#FFFBEB"),
    "Baixa": colors.HexColor("#EFF6FF"),
    "Informativa": colors.HexColor("#F1F5F9"),
}
SEV_HEX = {
    "Crítica": "#B91C1C",
    "Alta": "#EA580C",
    "Média": "#D97706",
    "Baixa": "#2563EB",
    "Informativa": "#64748B",
}
SEV_ORDER = ["Crítica", "Alta", "Média", "Baixa", "Informativa"]

PRIMARY = colors.HexColor("#0F172A")
TEXT = colors.HexColor("#1E293B")
MUTED = colors.HexColor("#64748B")
BORDER = colors.HexColor("#E2E8F0")
SURFACE = colors.HexColor("#F8FAFC")
CODE_BG = colors.HexColor("#F8FAFC")
GREEN_BG = colors.HexColor("#ECFDF5")

# ---------------------------------------------------------------------------
# Fontes (DejaVu, cobrindo acentuação e símbolos)
# ---------------------------------------------------------------------------
MPL_TTF = Path(matplotlib.get_data_path()) / "fonts" / "ttf"
pdfmetrics.registerFont(TTFont("DejaVu", str(MPL_TTF / "DejaVuSans.ttf")))
pdfmetrics.registerFont(TTFont("DejaVu-Bold", str(MPL_TTF / "DejaVuSans-Bold.ttf")))
pdfmetrics.registerFont(TTFont("DejaVu-Oblique", str(MPL_TTF / "DejaVuSans-Oblique.ttf")))
pdfmetrics.registerFont(TTFont("DejaVuMono", str(MPL_TTF / "DejaVuSansMono.ttf")))
pdfmetrics.registerFont(TTFont("DejaVuMono-Bold", str(MPL_TTF / "DejaVuSansMono-Bold.ttf")))
pdfmetrics.registerFontFamily(
    "DejaVu", normal="DejaVu", bold="DejaVu-Bold",
    italic="DejaVu-Oblique", boldItalic="DejaVu-Bold",
)
pdfmetrics.registerFontFamily(
    "DejaVuMono", normal="DejaVuMono", bold="DejaVuMono-Bold",
    italic="DejaVuMono", boldItalic="DejaVuMono-Bold",
)

# ---------------------------------------------------------------------------
# Estilos
# ---------------------------------------------------------------------------
STYLES = {
    "body": ParagraphStyle(
        "body", fontName="DejaVu", fontSize=9, leading=13, textColor=TEXT,
        alignment=TA_LEFT, spaceAfter=5,
    ),
    "body_left": ParagraphStyle(
        "body_left", fontName="DejaVu", fontSize=9, leading=13, textColor=TEXT,
        alignment=TA_LEFT, spaceAfter=4,
    ),
    "small": ParagraphStyle(
        "small", fontName="DejaVu", fontSize=7.8, leading=10.6, textColor=MUTED,
        alignment=TA_LEFT, spaceAfter=3,
    ),
    "h1": ParagraphStyle(
        "h1", fontName="DejaVu-Bold", fontSize=14.5, leading=19, textColor=PRIMARY,
    ),
    "h2": ParagraphStyle(
        "h2", fontName="DejaVu-Bold", fontSize=11.5, leading=15.5, textColor=PRIMARY,
        spaceBefore=8, spaceAfter=4,
    ),
    "h3": ParagraphStyle(
        "h3", fontName="DejaVu-Bold", fontSize=10, leading=13.5, textColor=PRIMARY,
    ),
    "h4": ParagraphStyle(
        "h4", fontName="DejaVu-Bold", fontSize=9, leading=12.5, textColor=PRIMARY,
    ),
    "label": ParagraphStyle(
        "label", fontName="DejaVu-Bold", fontSize=7.4, leading=10, textColor=MUTED,
    ),
    "value": ParagraphStyle(
        "value", fontName="DejaVu", fontSize=7.9, leading=10.8, textColor=TEXT,
    ),
    "cell": ParagraphStyle(
        "cell", fontName="DejaVu", fontSize=7.9, leading=10.8, textColor=TEXT,
    ),
    "cell_mono": ParagraphStyle(
        "cell_mono", fontName="DejaVuMono", fontSize=6.4, leading=8.9, textColor=TEXT,
    ),
    "th": ParagraphStyle(
        "th", fontName="DejaVu-Bold", fontSize=7.6, leading=10, textColor=colors.white,
    ),
    "code": ParagraphStyle(
        "code", fontName="DejaVuMono", fontSize=7.1, leading=9.8, textColor=PRIMARY,
        backColor=CODE_BG, borderColor=BORDER, borderWidth=0.6, borderPadding=7,
        spaceBefore=2, spaceAfter=7,
    ),
    "issue": ParagraphStyle(
        "issue", fontName="DejaVuMono", fontSize=7.35, leading=10.1, textColor=PRIMARY,
        backColor=CODE_BG, borderColor=BORDER, borderWidth=0.6, borderPadding=8,
        spaceBefore=3, spaceAfter=10,
    ),
    "note": ParagraphStyle(
        "note", fontName="DejaVu", fontSize=8.3, leading=11.8, textColor=TEXT,
        backColor=GREEN_BG, borderColor=colors.HexColor("#A7F3D0"),
        borderWidth=0.6, borderPadding=8, spaceBefore=3, spaceAfter=7,
    ),
    "table_caption": ParagraphStyle(
        "table_caption", fontName="DejaVu-Bold", fontSize=8, leading=11,
        textColor=MUTED, spaceBefore=3, spaceAfter=5,
    ),
}


def chip_style(sev: str) -> ParagraphStyle:
    return ParagraphStyle(
        f"chip_{sev}", fontName="DejaVu-Bold", fontSize=7, leading=9.5,
        textColor=colors.white, backColor=SEV_COLOR[sev],
        borderPadding=(3, 4, 2.5, 4), alignment=TA_CENTER,
    )


def chip(sev: str) -> Paragraph:
    return Paragraph(sev, chip_style(sev))


def esc(text: str) -> str:
    return escape(str(text))


def P(text: str, style: str = "body") -> Paragraph:
    """Parágrafo com markup permitido (texto já escapado pelo chamador)."""
    return Paragraph(text, STYLES[style])


def mono_html(text: str) -> str:
    """Converte texto multilinha em HTML de Paragraph monoespaçado."""
    lines = text.split("\n")
    html_lines = []
    for line in lines:
        if line == "":
            html_lines.append("&nbsp;")
        else:
            html_lines.append(esc(line).replace(" ", "&nbsp;"))
    return "<br/>".join(html_lines)


def wrap_lines(text: str, width: int = 90) -> str:
    """Quebra linhas longas preservando indentação (quebras visuais)."""
    out = []
    for line in text.split("\n"):
        if len(line) <= width:
            out.append(line)
            continue
        indent = len(line) - len(line.lstrip(" "))
        cont_prefix = " " * indent + "    "
        rest = line
        first = True
        while len(rest) > width:
            cut = rest.rfind(" ", 0, width)
            if cut <= indent + 2:
                cut = width
            out.append((rest[:cut]) if first else cont_prefix + rest[:cut].lstrip(" "))
            rest = rest[cut:].lstrip(" ")
            first = False
        out.append(rest if first else cont_prefix + rest)
    return "\n".join(out)


def mono_block(text: str, style: str = "code", width: int = 90) -> Paragraph:
    return Paragraph(mono_html(wrap_lines(text, width)), STYLES[style])


def heading1(text: str, color=PRIMARY) -> Table:
    title = Paragraph(esc(text), STYLES["h1"])
    t = Table([["", title]], colWidths=[5, USABLE_W - 5])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, 0), color),
        ("VALIGN", (0, 0), (1, 0), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (0, 0), 0),
        ("RIGHTPADDING", (0, 0), (0, 0), 0),
        ("LEFTPADDING", (1, 0), (1, 0), 10),
        ("TOPPADDING", (0, 0), (1, 0), 1),
        ("BOTTOMPADDING", (0, 0), (1, 0), 1),
    ]))
    return t


def heading2(text: str) -> Paragraph:
    return Paragraph(esc(text), STYLES["h2"])


def info_box(title: str, body_html: str, accent=C_FORTE, bg=GREEN_BG,
             border=colors.HexColor("#A7F3D0")) -> Table:
    inner = [
        Paragraph(esc(title), ParagraphStyle(
            "box_title", fontName="DejaVu-Bold", fontSize=8.6, leading=12,
            textColor=accent, spaceAfter=3,
        )),
        Paragraph(body_html, STYLES["body_left"]),
    ]
    t = Table([[inner]], colWidths=[USABLE_W])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), bg),
        ("BOX", (0, 0), (-1, -1), 0.6, border),
        ("LINEBEFORE", (0, 0), (0, -1), 3, accent),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    return t


# ---------------------------------------------------------------------------
# Dados: achados
# ---------------------------------------------------------------------------
FINDINGS = [
    {
        "id": "F-01",
        "sev": "Crítica",
        "cat": 4,
        "title": "Segredo JWT vazio como fallback permite forjar tokens de sessão",
        "files": "src/helpers/token-helper.ts:24-28 · src/app/api/perfil/route.ts:44-45 · "
                 "src/app/api/perfil/avatar/route.ts:43-44 · .env.example:6",
        "condition": "JWT_SECRET_KEY ausente ou vazia no ambiente de execução. O .env.example:6 "
                     "entrega a variável vazia e não existe validação de startup que rejeite o segredo.",
        "code": (
            "// src/helpers/token-helper.ts:24-28\n"
            "const secretKey = process.env.JWT_SECRET_KEY || \"\";\n"
            "try {\n"
            "  const decoded = jwt.verify(token, Buffer.from(secretKey, \"base64\"), {\n"
            "    algorithms: [\"HS256\"],\n"
            "  });\n"
            "\n"
            "// src/app/api/perfil/route.ts:44-45 (idem em avatar/route.ts:43-44)\n"
            "const secretKey = process.env.JWT_SECRET_KEY || \"\";\n"
            "const newToken = jwt.sign(newTokenPayload, Buffer.from(secretKey, \"base64\"), { algorithm: \"HS256\" });"
        ),
        "why": "Com a variável vazia, <b>Buffer.from(\"\", \"base64\")</b> produz uma chave HMAC de zero "
               "bytes e o <b>jsonwebtoken</b> aceita assinar e verificar HS256 com ela. Um atacante gera um "
               "JWT com payload arbitrário (<b>user.id</b>, <b>user.email</b>) assinado com chave vazia e o "
               "BFF o aceita como sessão válida.",
        "impact": "Crítico — em qualquer deploy sem a variável (ambiente novo, erro de configuração, "
                  "staging/CI), autenticação e isolamento por usuário são completamente contornados: "
                  "leitura/escrita de dados financeiros de qualquer usuário e reemissão de sessão "
                  "pelas rotas de perfil.",
        "verification": "Validado dinamicamente em 29/12/2026 com `next dev` e JWT_SECRET_KEY=\"\": "
                        "token HS256 assinado com chave vazia foi aceito por /api/auth/session "
                        "(authenticated: true) e encaminhado por /api/proxy/v1/contas ao upstream mock "
                        "(HTTP 200). Token assinado com o segredo do .env foi rejeitado nesse cenário.",
        "priority": "P1",
    },
    {
        "id": "F-02",
        "sev": "Alta",
        "cat": 3,
        "title": "Path traversal codificado contorna a allowlist do proxy de API",
        "files": "src/app/api/proxy/[...path]/route.ts:47-58 · src/services/cartoes-service.ts:65,79 · "
                 "src/services/categorias-service.ts:68,82",
        "condition": "Qualquer usuário autenticado (token válido) e existência de rotas no upstream "
                     "fora da allowlist (ex.: /admin, /actuator, /swagger). Não depende de configuração insegura.",
        "code": (
            "// src/app/api/proxy/[...path]/route.ts:47-58\n"
            "const normalized = path.map((p) => String(p).toLowerCase());\n"
            "const base =\n"
            "  normalized[0] === \"v1\" ? (normalized[1] ?? \"\") : (normalized[0] ?? \"\");\n"
            "\n"
            "if (!base || !ALLOWED_RESOURCES.has(base)) {\n"
            "  return NextResponse.json(\n"
            "    { message: \"Recurso não permitido.\" },\n"
            "    { status: 403 },\n"
            "  );\n"
            "}\n"
            "const upstreamUrl = `${getApiBaseUrl()}/${path.join(\"/\")}${url.search}`;"
        ),
        "why": "Os segmentos dinâmicos chegam decodificados do Next (<b>..%2f..</b> vira <b>../../</b>) e "
               "são concatenados sem normalização/validação. O <b>fetch</b> normaliza os segmentos <b>..</b>, "
               "saindo do recurso permitido. IDs concatenados sem <b>encodeURIComponent</b> nos services "
               "(ex.: cartoes-service.ts:65) são um segundo vetor de injeção no path do proxy.",
        "impact": "Alto — quebra o limite de recursos do BFF e permite alcançar qualquer rota do backend "
                  "no host configurado, inclusive endpoints administrativos, de diagnóstico ou não "
                  "pensados para o frontend, usando o token de sessão do chamador.",
        "verification": "Validado dinamicamente em 29/12/2026 com token HS256 válido e upstream mock: "
                        "/api/proxy/v1/contas/..%2f..%2fadmin → /admin (200); "
                        "/api/proxy/v1/contas/..%2F..%2F..%2Fadmin%2Fusers → /admin/users (200); "
                        "controle /api/proxy/v1/admin → 403.",
        "priority": "P1",
    },
    {
        "id": "F-03",
        "sev": "Média",
        "cat": 2,
        "title": "Validação de JWT não exige exp nem valida o formato do payload",
        "files": "src/helpers/token-helper.ts:21-34 · src/schema-validation/auth.ts:63-74 · "
                 "src/app/api/perfil/route.ts:40-46 · src/app/api/perfil/avatar/route.ts:39-45",
        "condition": "Depende do formato do token emitido pelo backend. O TokenPayloadSchema definido em "
                     "auth.ts não é aplicado na verificação; reemissão nas rotas de perfil não define expiresIn.",
        "code": (
            "// src/helpers/token-helper.ts:26-29\n"
            "const decoded = jwt.verify(token, Buffer.from(secretKey, \"base64\"), {\n"
            "  algorithms: [\"HS256\"],\n"
            "});\n"
            "return { valido: true, payload: decoded as TokenPayload };\n"
            "// TokenPayloadSchema (schema-validation/auth.ts:63-74) é definido e nunca usado.\n"
            "\n"
            "// src/app/api/perfil/route.ts:40-45\n"
            "const currentPayload = verification.payload;\n"
            "const { iat, ...rest } = currentPayload as typeof currentPayload & { iat?: number };\n"
            "const newTokenPayload = { ...rest, user: updatedUsuario };\n"
            "const secretKey = process.env.JWT_SECRET_KEY || \"\";\n"
            "const newToken = jwt.sign(newTokenPayload, Buffer.from(secretKey, \"base64\"), { algorithm: \"HS256\" });"
        ),
        "why": "O payload é convertido por <b>as TokenPayload</b> sem parse. Token sem <b>exp</b> é aceito; "
               "expirado e <b>alg: none</b> são rejeitados. Se o upstream emitir token sem <b>exp</b> (o schema "
               "o declara opcional), a sessão nunca expira — e a reemissão em /api/perfil* mantém a ausência "
               "de <b>exp</b>, pois <b>jwt.sign</b> só cria <b>exp</b> com <b>expiresIn</b>/claim.",
        "impact": "Médio — sessões de duração indefinida e aceitação de payloads fora do contrato; reduz a "
                  "defesa em profundidade caso o emissor mude.",
        "verification": "Validado dinamicamente: token válido sem exp → /api/auth/session retorna "
                        "authenticated: true; token expirado → false; alg: none → false.",
        "priority": "P2",
    },
    {
        "id": "F-04",
        "sev": "Média",
        "cat": 2,
        "title": "Guarda de rotas trata qualquer cookie como sessão autenticada",
        "files": "src/proxy.ts:11-27 · src/app/(protected)/layout.tsx:15-19",
        "condition": "Sem condição especial — qualquer requisição HTTP com cookie meudinherim.token "
                     "não vazio.",
        "code": (
            "// src/proxy.ts:13-15, 23-27\n"
            "const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;\n"
            "const isAuthenticated = Boolean(token);\n"
            "...\n"
            "if (isAuthenticated && isPublic) {\n"
            "  const url = request.nextUrl.clone();\n"
            "  url.pathname = AUTH_REDIRECT_WHEN_AUTHENTICATED;\n"
            "  return NextResponse.redirect(url);\n"
            "}\n"
            "\n"
            "// src/app/(protected)/layout.tsx:15-19\n"
            "const token = await getSessionToken();\n"
            "\n"
            "if (!token) {\n"
            "  redirect(\"/login\");\n"
            "}"
        ),
        "why": "Middleware e layout checam apenas presença do cookie; não assinatura nem expiração. "
               "Com <b>Cookie: meudinherim.token=garbage</b>, <b>GET /login</b> responde 307 para <b>/</b> e "
               "<b>GET /</b> responde 200 com o HTML da área protegida. Os dados seguem bloqueados porque "
               "/api/proxy valida a assinatura (401 e limpa o cookie), então não há vazamento de dados "
               "verificado; porém o gate de páginas é contornado e um cookie inválido/expirado impede o "
               "acesso a /login até o cliente limpar a sessão.",
        "impact": "Médio — bypass da proteção de rotas server-side (defense-in-depth), renderização "
                  "indevida do shell protegido e bloqueio do fluxo de login com cookie residual.",
        "verification": "Validado dinamicamente em next dev: 307 em /login e 200 em / com cookie garbage; "
                        "sem cookie, 307 para /login.",
        "priority": "P2",
    },
    {
        "id": "F-05",
        "sev": "Baixa",
        "cat": 4,
        "title": "Proxy encaminha Cookie de sessão e headers arbitrários do cliente ao upstream",
        "files": "src/app/api/proxy/[...path]/route.ts:60-76",
        "condition": "Toda chamada autenticada ao proxy; impacto adicional depende de o upstream "
                     "registrar/confiar em headers recebidos.",
        "code": (
            "// src/app/api/proxy/[...path]/route.ts:60-76\n"
            "const headers = new Headers(request.headers);\n"
            "headers.set(\"Authorization\", `Bearer ${token}`);\n"
            "headers.set(\"Accept-Language\", \"pt-BR\");\n"
            "headers.delete(\"host\");\n"
            "headers.delete(\"transfer-encoding\");\n"
            "headers.delete(\"connection\");\n"
            "headers.delete(\"keep-alive\");\n"
            "headers.delete(\"te\");\n"
            "headers.delete(\"trailer\");\n"
            "headers.delete(\"upgrade\");"
        ),
        "why": "Apenas headers hop-by-hop são removidos. O <b>Cookie: meudinherim.token=&lt;JWT&gt;</b> "
               "continua no encaminhamento (confirmado no upstream mock, que recebeu cookie + "
               "Authorization) e headers do cliente como <b>x-forwarded-*</b>, <b>origin</b> e headers "
               "custom são repassados. Se o backend confiar em headers como <b>x-user-id</b>, abre-se vetor "
               "de spoofing; o cookie HttpOnly trafega desnecessariamente e pode cair em logs.",
        "impact": "Baixo — exposição redundante da credencial de sessão (o mesmo JWT já vai no Bearer) a "
                  "logs/observabilidade do upstream e superfície de injeção de headers não verificada no "
                  "backend (fora do repositório).",
        "verification": "Validado com upstream mock local: requisição ao proxy chegou com "
                        "cookie: meudinherim.token=&lt;JWT&gt;, x-forwarded-for, x-forwarded-host, "
                        "x-forwarded-proto e authorization.",
        "priority": "P2",
    },
    {
        "id": "F-06",
        "sev": "Baixa",
        "cat": 5,
        "title": "Sem CSP e cabeçalhos de segurança nas respostas HTTP",
        "files": "next.config.ts:1-7",
        "condition": "Sempre — configuração ausente. Explorabilidade depende de existir um sink de XSS "
                     "(nenhum encontrado em src/, ver F-07/F-08).",
        "code": (
            "// next.config.ts:1-7\n"
            "import type { NextConfig } from \"next\";\n"
            "\n"
            "const nextConfig: NextConfig = {\n"
            "  /* config options here */\n"
            "};\n"
            "\n"
            "export default nextConfig;"
        ),
        "why": "Resposta verificada em next dev: sem <b>Content-Security-Policy</b>, <b>X-Frame-Options</b>, "
               "<b>X-Content-Type-Options</b>, <b>Referrer-Policy</b> ou <b>Strict-Transport-Security</b>; "
               "<b>X-Powered-By: Next.js</b> presente. Não há sink de XSS conhecido hoje, mas a ausência de "
               "CSP elimina a mitigação em profundidade e permite clickjacking.",
        "impact": "Baixo — hardening; aumenta o impacto de qualquer XSS futuro e permite framing da aplicação.",
        "verification": "Headers de GET /login inspecionados: apenas Vary, link, Cache-Control, "
                        "X-Powered-By e Content-Type.",
        "priority": "P3",
    },
    {
        "id": "F-07",
        "sev": "Baixa",
        "cat": 5,
        "title": "Avatar renderiza URL sem validação de esquema e nome sem encoding",
        "files": "src/components/avatar.tsx:28-31, 50-57 · src/schema-validation/auth.ts:69",
        "condition": "URL de avatar vinda do backend/token (campo avatar é z.string()), potencialmente "
                     "controlável se o backend permitir URL arbitrária.",
        "code": (
            "// src/components/avatar.tsx:28-31, 51-52\n"
            "const formattedName = name?.replace(/\\s+/g, '+') || 'User';\n"
            "const avatarUrl = src || `https://ui-avatars.com/api/?name=${formattedName}&background=${backgroundColor}&color=${textColor}&size=${size}`;\n"
            "...\n"
            "<img\n"
            "  src={avatarUrl}\n"
            "  alt={altText}"
        ),
        "why": "Não é XSS executável em navegadores atuais: <b>&lt;img src=\"javascript:...\"&gt;</b> não "
               "executa script e <b>data:image/svg+xml</b> em <b>&lt;img&gt;</b> não roda script. Porém a URL "
               "pode apontar para qualquer host externo (beacon/rastreamento) se o avatar for controlado, e "
               "<b>name</b> é interpolado sem <b>encodeURIComponent</b> na URL do ui-avatars (caracteres "
               "especiais quebram/injetam query string).",
        "impact": "Baixo — exposição de requisições do navegador a terceiros e URL malformada; nenhum XSS "
                  "verificado.",
        "verification": "Revisão de avatar.tsx e do schema auth.ts:63-74 (avatar: z.string().optional()); "
                        "nenhum outro uso de URL de usuário em href/src além de rotas fixas e IDs internos.",
        "priority": "P3",
    },
    {
        "id": "F-08",
        "sev": "Informativa",
        "cat": 5,
        "title": "Código legado com dangerouslySetInnerHTML permanece no repositório",
        "files": "legacy/components/Analytics/index.tsx:13-25 · tsconfig.json:36",
        "condition": "Não explorável hoje: legacy/ está excluído do TypeScript/build e não é importado "
                     "por nenhum arquivo de src/ (verificado por grep).",
        "code": (
            "// legacy/components/Analytics/index.tsx:13-25\n"
            "<Script\n"
            "  strategy=\"lazyOnload\"\n"
            "  dangerouslySetInnerHTML={{\n"
            "    __html: `\n"
            "      window.dataLayer = window.dataLayer || [];\n"
            "      function gtag(){dataLayer.push(arguments);}\n"
            "      gtag('config', '${process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS}', {\n"
            "      page_path: window.location.pathname,\n"
            "      });\n"
            "    `\n"
            "  }}\n"
            "/>"
        ),
        "why": "O valor interpolado vem de variável de ambiente pública, não de input de usuário; o "
               "diretório está fora do <b>tsconfig.json</b> (exclude) e não é referenciado por <b>src/</b> "
               "— não vai para o bundle. Risco de reintrodução caso alguém importe o legado.",
        "impact": "Informativo — sem exposição atual; dívida de segurança (sink de HTML bruto) em código morto.",
        "verification": "Grep em src/ não encontrou dangerouslySetInnerHTML, innerHTML, eval, new Function "
                        "nem renderização de Markdown; única ocorrência é em legacy/components/Analytics/index.tsx:15. "
                        "Nenhum import de legacy/ em src/ e legacy excluído em tsconfig.json:36.",
        "priority": "P3",
    },
    {
        "id": "F-09",
        "sev": "Informativa",
        "cat": 4,
        "title": "Default de URL do backend usa HTTP em localhost",
        "files": "src/helpers/route-helpers.ts:18-20 · .env.example:2",
        "condition": "NEXT_PUBLIC_BASE_URL não definida (undefined). Observação: .env.example:2 define "
                     "vazio, o que com ?? resulta em string vazia e erro de fetch.",
        "code": (
            "// src/helpers/route-helpers.ts:18-20\n"
            "export function getApiBaseUrl() {\n"
            "  return process.env.NEXT_PUBLIC_BASE_URL ?? \"http://localhost:8080\";\n"
            "}"
        ),
        "why": "Não é um segredo, mas é um default público e inseguro: em produção sem a variável o "
               "servidor tenta <b>http://localhost:8080</b> (sem TLS) e falha ou atinge serviço local; o "
               "prefixo <b>NEXT_PUBLIC_</b> expõe o valor ao bundle cliente (por design).",
        "impact": "Informativo — falha de configuração/indisponibilidade e uso de HTTP sem TLS em fallback; "
                  "sem vazamento de segredo.",
        "verification": "Leitura de route-helpers.ts e .env.example; nenhum uso do valor para autenticação.",
        "priority": "P3",
    },
]

SEV_COUNTS = {s: sum(1 for f in FINDINGS if f["sev"] == s) for s in SEV_ORDER}
TOTAL_FINDINGS = len(FINDINGS)

CATEGORIES = [
    {
        "num": 1,
        "name": "Banco sem tranca — isolamento de inquilino/dono",
        "scope": "Equivalente nesta stack: não há banco de dados, ORM/query builder nem Supabase neste "
                 "repositório. O isolamento por usuário é delegado ao backend upstream (recebe o JWT em "
                 "Authorization: Bearer). O BFF não lê IDs de usuário/tenant do cliente para montar "
                 "consultas; as rotas de perfil agem apenas sobre o usuário do token. Auditoria de filtros "
                 "por user_id/tenant no backend está fora do escopo (código não presente).",
    },
    {
        "num": 2,
        "name": "Permissão/autorização definida no servidor",
        "scope": "Equivalente nesta stack: não existe gating de UI por papel (busca por isAdmin, canEdit, "
                 "role, admin, permissão em src/ não encontrou lógica de papel — apenas atributos ARIA). "
                 "Portanto não há gate de papel no frontend para cruzar com endpoints. Auditados os "
                 "controles de autenticação/sessão do servidor: middleware (src/proxy.ts), layout "
                 "protegido, validação do JWT e os 12 arquivos de route handlers (15 handlers).",
    },
    {
        "num": 3,
        "name": "IDOR — acesso a objetos por identificador",
        "scope": "Equivalente nesta stack: 12 arquivos de route handlers auditados individualmente. "
                 "Nenhum handler consulta banco por ID. O proxy catch-all repassa IDs ao upstream, que deve "
                 "verificar posse — não verificável neste repositório (backend fora do escopo). As rotas de "
                 "perfil não recebem ID de objeto (agem sobre o usuário do token). O único controle de "
                 "acesso a recursos do BFF é a allowlist do proxy, contornável pelo achado F-02.",
    },
    {
        "num": 4,
        "name": "Chaves e credenciais expostas",
        "scope": "Equivalente nesta stack: varredura de código, configs, .env/.env.example, workflow de "
                 "CI e todo o histórico git (git log --all -p) por segredos; verificação do bundle cliente "
                 "(.next/static) por chaves embutidas; revisão dos fallbacks de segredo em process.env. "
                 "Não há Docker/Helm/Terraform neste repositório.",
    },
    {
        "num": 5,
        "name": "Inputs sem tratamento (XSS)",
        "scope": "Equivalente nesta stack: busca por dangerouslySetInnerHTML, innerHTML, eval, "
                 "new Function, renderização de Markdown e URLs controladas por usuário em href/src; "
                 "verificação de cabeçalhos de segurança/CSP; revisão de código legado. Não há templates "
                 "de e-mail/HTML no backend deste repositório.",
    },
]

# ---------------------------------------------------------------------------
# Textos de issues (Markdown pronto para copiar/colar)
# ---------------------------------------------------------------------------
ISSUES = [
    {
        "id": 1,
        "sev": "Crítica",
        "title": "[Segurança] Segredo JWT vazio permite forjar tokens de sessão",
        "md": """Título: [Segurança] Segredo JWT vazio permite forjar tokens de sessão
Labels: security, severidade:crítica

## Descrição
`verificarAssinatura` (src/helpers/token-helper.ts:24) e as rotas de perfil
(src/app/api/perfil/route.ts:44 e src/app/api/perfil/avatar/route.ts:43) usam
`process.env.JWT_SECRET_KEY || ""`. Quando a variável está ausente ou vazia, o
segredo efetivo é uma chave HMAC de zero bytes. O `jsonwebtoken` aceita assinar
e verificar HS256 com essa chave e não existe validação de startup que impeça
a aplicação de subir sem segredo. O `.env.example:6` deixa `JWT_SECRET_KEY=` vazio.

## Por que é explorável
Qualquer pessoa pode forjar um JWT HS256 assinado com chave vazia contendo
`user: { id, nome, email }` arbitrário. Validado localmente com
`JWT_SECRET_KEY=""`:
- `/api/auth/session` com cookie forjado retornou `authenticated: true`;
- `/api/proxy/v1/contas` com cookie forjado retornou 200 e encaminhou o token
  forjado ao upstream.
Isso permite personificar qualquer usuário e ler/gravar dados via proxy.

## Evidência
src/helpers/token-helper.ts:24-28
```ts
const secretKey = process.env.JWT_SECRET_KEY || "";
try {
  const decoded = jwt.verify(token, Buffer.from(secretKey, "base64"), {
    algorithms: ["HS256"],
  });
```
src/app/api/perfil/route.ts:44-45 (idem avatar/route.ts:43-44)
```ts
const secretKey = process.env.JWT_SECRET_KEY || "";
const newToken = jwt.sign(newTokenPayload, Buffer.from(secretKey, "base64"),
  { algorithm: "HS256" });
```
.env.example:6
```
JWT_SECRET_KEY=
```

## Impacto
Crítico: em qualquer deploy sem a variável (ambiente novo, erro de
configuração, staging/CI), autenticação e isolamento por usuário são
completamente contornados — leitura e escrita de dados financeiros de
qualquer usuário e reemissão de sessão pelas rotas de perfil.

## Sugestão de correção
1. Centralizar a leitura do segredo em helper que lance erro quando
   `JWT_SECRET_KEY` estiver ausente, vazia ou curta (ex.: 32 bytes após
   base64), chamado no startup (ex.: instrumentation.ts do Next).
2. Remover o fallback `|| ""` em token-helper.ts e nas duas rotas de perfil.
3. Documentar geração (`openssl rand -base64 48`) em `.env.example` e
   rotacionar o segredo atual.

## Critérios de aceite
- [ ] Aplicação falha no startup (ou rejeita toda verificação) sem JWT_SECRET_KEY
- [ ] Não restam usos de `process.env.JWT_SECRET_KEY || ""`
- [ ] Teste unitário: segredo ausente/vazio → verificação inválida
- [ ] Teste: token HS256 assinado com chave vazia → 401 em /api/auth/session
- [ ] `.env.example` documenta geração e rotação do segredo""",
    },
    {
        "id": 2,
        "sev": "Alta",
        "title": "[Segurança] Path traversal codificado contorna a allowlist do proxy",
        "md": """Título: [Segurança] Path traversal codificado contorna a allowlist do proxy
Labels: security, severidade:alta

## Descrição
O proxy catch-all valida a allowlist usando apenas o primeiro segmento e
depois concatena todos os segmentos decodificados diretamente na URL do
upstream (src/app/api/proxy/[...path]/route.ts:47-58). Segmentos `..` chegam
decodificados do Next (`..%2f..` → `../../`) e não são rejeitados nem
normalizados. O `fetch` normaliza os `..`, saindo do recurso permitido.

## Por que é explorável
Testes locais com upstream mock e token HS256 válido:
- GET /api/proxy/v1/contas/..%2f..%2fadmin → upstream /admin (HTTP 200)
- GET /api/proxy/v1/contas/..%2F..%2F..%2Fadmin%2Fusers → /admin/users (200)
- Controle GET /api/proxy/v1/admin → 403 "Recurso não permitido."
Qualquer usuário autenticado alcança qualquer rota do backend no host
configurado em NEXT_PUBLIC_BASE_URL, inclusive rotas fora da allowlist
(admin, actuator, swagger, debug). Os services também concatenam IDs de rota
sem `encodeURIComponent` (ex.: src/services/cartoes-service.ts:65,79), criando
um segundo caminho de injeção no path do proxy.

## Evidência
src/app/api/proxy/[...path]/route.ts:47-58
```ts
const normalized = path.map((p) => String(p).toLowerCase());
const base =
  normalized[0] === "v1" ? (normalized[1] ?? "") : (normalized[0] ?? "");
if (!base || !ALLOWED_RESOURCES.has(base)) {
  return NextResponse.json({ message: "Recurso não permitido." }, { status: 403 });
}
const upstreamUrl = `${getApiBaseUrl()}/${path.join("/")}${url.search}`;
```

## Impacto
Alto: bypass do controle de recursos do BFF e acesso a endpoints do upstream
não previstos para o frontend, usando o token de sessão do chamador.

## Sugestão de correção
1. Rejeitar (403) qualquer segmento que, após decode, seja `.` ou `..` ou
   contenha `/`, `\\`, `%2f`, `%5c` ou byte nulo; normalizar os segmentos.
2. Construir a URL com `new URL(base)` + `encodeURIComponent` por segmento e
   validar que `url.origin === base.origin` e que o pathname normalizado começa
   pelo recurso permitido (ex.: `/v1/contas/`).
3. Aplicar `encodeURIComponent` nos IDs concatenados nos services.
4. Adicionar testes cobrindo `..%2f`, `%2e%2e`, `%2e%2e%2f` e barra dupla.

## Critérios de aceite
- [ ] Requisições com `..%2f`, `%2e%2e%2f` ou segmentos `..` retornam 403
- [ ] URL final do upstream sempre pertence ao origin configurado
- [ ] Recurso fora da allowlist impossível de alcançar via path
- [ ] Services usam `encodeURIComponent` nos IDs de rota
- [ ] Testes automatizados cobrindo os payloads de traversal""",
    },
    {
        "id": 3,
        "sev": "Média",
        "title": "[Segurança] Guarda de rotas confia apenas na presença do cookie",
        "md": """Título: [Segurança] Guarda de rotas confia apenas na presença do cookie
Labels: security, severidade:média

## Descrição
O middleware (src/proxy.ts:13-27) e o layout protegido
(src/app/(protected)/layout.tsx:15-19) consideram o usuário autenticado
quando existe qualquer valor no cookie `meudinherim.token`; assinatura e
expiração não são verificadas nesses pontos.

## Por que é explorável
Com `Cookie: meudinherim.token=garbage`:
- GET /login responde 307 para `/` (usuário "autenticado" é expulso do login);
- GET / responde 200 com o HTML da área protegida.
Os dados seguem protegidos porque /api/proxy valida a assinatura e devolve
401, limpa o cookie e o cliente redireciona para /login. Ainda assim o gate
de páginas é contornado e um cookie inválido/expirado bloqueia o login até
o cliente limpar a sessão. Se /api/auth/session e o proxy falharem em validar
(ex.: F-01), este gate não acrescenta proteção alguma.

## Evidência
src/proxy.ts:13-15,23-27
```ts
const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
const isAuthenticated = Boolean(token);
...
if (isAuthenticated && isPublic) {
  const url = request.nextUrl.clone();
  url.pathname = AUTH_REDIRECT_WHEN_AUTHENTICATED;
  return NextResponse.redirect(url);
}
```
src/app/(protected)/layout.tsx:15-19
```ts
const token = await getSessionToken();
if (!token) {
  redirect("/login");
}
```

## Impacto
Médio: bypass do gate de rotas server-side (defense-in-depth), renderização
do shell protegido com cookie inválido e indisponibilidade do login enquanto
o cookie residual existir.

## Sugestão de correção
1. Validar assinatura e `exp` no layout protegido com `verificarAssinatura`
   (runtime Node) e redirecionar para /login quando inválido.
2. No middleware (edge), usar verificação compatível com Web Crypto (ex.:
   `jose`) ou restringir a checagem de presença a rotas públicas, sem expulsar
   de /login com base apenas na presença do cookie.
3. Limpar o cookie inválido no redirecionamento.
4. Adicionar testes com cookie vazio, aleatório, expirado e válido.

## Critérios de aceite
- [ ] Cookie aleatório/expirado → redirecionado para /login e cookie limpo
- [ ] /login acessível quando o cookie é inválido
- [ ] Cookie válido → acesso à área protegida
- [ ] Testes cobrindo estado sem cookie, inválido, expirado e válido""",
    },
    {
        "id": 4,
        "sev": "Média",
        "title": "[Segurança] Validação JWT não exige exp nem valida o payload",
        "md": """Título: [Segurança] Validação JWT não exige exp nem valida o payload
Labels: security, severidade:média

## Descrição
`verificarAssinatura` (src/helpers/token-helper.ts:21-34) apenas verifica a
assinatura HS256 e converte o retorno para `TokenPayload` com `as`. O
`TokenPayloadSchema` definido em src/schema-validation/auth.ts:63-74 nunca é
usado. As rotas de perfil reemitem o JWT sem `expiresIn`
(src/app/api/perfil/route.ts:40-46; avatar/route.ts:39-45), preservando o
`exp` original ou a ausência dele.

## Por que é explorável
Verificado em /api/auth/session:
- token sem `exp` → `authenticated: true`;
- token expirado → `authenticated: false`;
- token `alg: none` → `authenticated: false`.
Se o backend emitir um token sem `exp` (o schema o declara opcional), a
sessão nunca expira e continua sendo aceita indefinidamente pelo BFF; a
reemissão após alterar perfil mantém a ausência de `exp`. Payloads fora do
contrato (sem `user.id`, `email` inválido) também são aceitos e propagados.

## Evidência
src/helpers/token-helper.ts:24-29
```ts
const secretKey = process.env.JWT_SECRET_KEY || "";
try {
  const decoded = jwt.verify(token, Buffer.from(secretKey, "base64"), {
    algorithms: ["HS256"],
  });
  return { valido: true, payload: decoded as TokenPayload };
```
src/app/api/perfil/route.ts:40-45
```ts
const currentPayload = verification.payload;
const { iat, ...rest } = currentPayload as ...;
const newTokenPayload = { ...rest, user: updatedUsuario };
const secretKey = process.env.JWT_SECRET_KEY || "";
const newToken = jwt.sign(newTokenPayload, Buffer.from(secretKey, "base64"),
  { algorithm: "HS256" });
```

## Impacto
Médio: sessões de duração indefinida quando o emissor omite `exp`, aceitação
de payloads fora do contrato e reemissão sem controle explícito de validade.

## Sugestão de correção
1. Parsear o retorno de `jwt.verify` com `TokenPayloadSchema.safeParse` e
   rejeitar (valido: false) quando falhar.
2. Exigir `exp` numérico no futuro (e `sub` ou `user.id`) na verificação.
3. Em `jwt.sign` das rotas de perfil, definir `expiresIn` explicitamente
   (ex.: 1h) ou reutilizar/limitar o `exp` original.
4. Adicionar testes para payload vazio, sem `exp`, expirado e válido.

## Critérios de aceite
- [ ] Token sem `exp` é rejeitado na verificação
- [ ] Payload fora do `TokenPayloadSchema` é rejeitado
- [ ] Reemissão em /api/perfil define validade explícita
- [ ] Testes cobrindo os cenários acima""",
    },
    {
        "id": 5,
        "sev": "Baixa",
        "title": "[Segurança] Proxy encaminha Cookie de sessão e headers do cliente",
        "md": """Título: [Segurança] Proxy encaminha Cookie de sessão e headers do cliente
Labels: security, severidade:baixa

## Descrição
O proxy copia todos os headers da requisição (`new Headers(request.headers)`)
e remove apenas headers hop-by-hop
(src/app/api/proxy/[...path]/route.ts:60-76). O header `Cookie` com o token
HttpOnly `meudinherim.token` e headers arbitrários do cliente seguem para o
upstream.

## Por que é explorável
Em teste local com upstream mock, a requisição ao proxy chegou com:
```
cookie: meudinherim.token=<JWT>
x-forwarded-for / x-forwarded-host / x-forwarded-proto
authorization: Bearer <JWT>
```
O mesmo JWT já vai em Authorization; o cookie expõe a credencial
desnecessariamente a logs/observabilidade do upstream. Headers do cliente
(ex.: `x-user-id`, `x-forwarded-*`) são repassados sem filtro; se o backend
confiar neles, há risco de spoofing (não verificável neste repositório).

## Evidência
src/app/api/proxy/[...path]/route.ts:60-76
```ts
const headers = new Headers(request.headers);
headers.set("Authorization", `Bearer ${token}`);
headers.set("Accept-Language", "pt-BR");
headers.delete("host");
headers.delete("transfer-encoding");
headers.delete("connection");
headers.delete("keep-alive");
headers.delete("te");
headers.delete("trailer");
headers.delete("upgrade");
```

## Impacto
Baixo: exposição redundante do cookie de sessão a upstream/logs e superfície
de injeção de headers no backend.

## Sugestão de correção
1. Montar headers a partir de allowlist (ex.: Accept, Accept-Language,
   Content-Type, If-None-Match, Range) em vez de copiar `request.headers`.
2. Nunca encaminhar `cookie`, `authorization` do cliente, `x-forwarded-*`,
   `forwarded`, `x-real-ip`, `x-user-id`, `x-tenant-id`.
3. Teste com mock garantindo ausência de `cookie` e headers arbitrários.

## Critérios de aceite
- [ ] Upstream não recebe header `Cookie`
- [ ] Headers do cliente fora da allowlist não são encaminhados
- [ ] Authorization é sempre o token do cookie do BFF
- [ ] Teste automatizado do proxy cobrindo os headers""",
    },
    {
        "id": 6,
        "sev": "Baixa",
        "title": "[Segurança] Adicionar CSP/headers de segurança e validar URL de avatar",
        "md": """Título: [Segurança] Adicionar CSP/headers de segurança e validar URL de avatar
Labels: security, severidade:baixa

## Descrição
1) `next.config.ts` está vazio: respostas não têm Content-Security-Policy,
X-Frame-Options, X-Content-Type-Options, Referrer-Policy nem HSTS, e expõem
`X-Powered-By: Next.js`.
2) `Avatar` (src/components/avatar.tsx:28-31,51-52) renderiza `src` recebido
sem validar esquema/origem, e interpola `name` sem encode na URL do
ui-avatars. O campo `avatar` é apenas `z.string().optional()`
(src/schema-validation/auth.ts:69).

## Por que é explorável
Não há sink de XSS executável hoje (`<img src="javascript:...">` não executa
em navegadores atuais), mas a ausência de CSP remove a mitigação em
profundidade e permite clickjacking. Se o backend aceitar URL arbitrária de
avatar, o navegador da vítima faz requisições a host escolhido pelo atacante
(beacon/rastreamento) e caracteres especiais no nome quebram a URL gerada.

## Evidência
next.config.ts:1-7
```ts
const nextConfig: NextConfig = {
  /* config options here */
};
```
src/components/avatar.tsx:28-31,51-52
```ts
const formattedName = name?.replace(/\\s+/g, '+') || 'User';
const avatarUrl = src || `https://ui-avatars.com/api/?name=${formattedName}&background=${backgroundColor}&color=${textColor}&size=${size}`;
...
<img src={avatarUrl} alt={altText} ... />
```

## Impacto
Baixo: hardening de XSS/clickjacking e risco de requisições a hosts
arbitrários via avatar.

## Sugestão de correção
1. Configurar `headers()` em next.config.ts (ou middleware) com CSP,
   X-Frame-Options: DENY, X-Content-Type-Options: nosniff,
   Referrer-Policy: strict-origin-when-cross-origin e HSTS em produção;
   `poweredByHeader: false`.
2. Validar a URL do avatar com `new URL(src)` e permitir apenas https em
   hosts conhecidos (ex.: CDN do backend); fallback para avatar gerado.
3. Aplicar `encodeURIComponent(formattedName)`.
4. Adicionar testes das respostas de header e do componente Avatar.

## Critérios de aceite
- [ ] Respostas incluem CSP e demais headers de segurança
- [ ] X-Powered-By ausente
- [ ] Avatar rejeita URLs com esquema/host não permitidos
- [ ] Nome do usuário é codificado na URL do ui-avatars
- [ ] Testes cobrindo as regras acima""",
    },
    {
        "id": 7,
        "sev": "Informativa",
        "title": "[Segurança] Higiene: remover legado com dangerouslySetInnerHTML e default de URL inseguro",
        "md": """Título: [Segurança] Higiene: remover legado com dangerouslySetInnerHTML e default de URL inseguro
Labels: security, severidade:informativa

## Descrição
1) `legacy/components/Analytics/index.tsx:13-25` contém
`dangerouslySetInnerHTML` com interpolação de variável de ambiente. O
diretório `legacy/` está excluído do TypeScript/build (tsconfig.json:36) e
não é importado por `src/` — código morto, mas com sink perigoso.
2) `getApiBaseUrl()` (src/helpers/route-helpers.ts:18-20) usa
`process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:8080"`: fallback HTTP
público; `.env.example:2` define vazio (com `??`, vira string vazia).

## Por que é explorável
Nenhum dos dois é explorável diretamente hoje: o legado não entra no bundle
e o fallback não é segredo. São dívidas que aumentam o risco de regressão:
reimportar o legado reintroduz HTML bruto; subir sem a variável aponta o
servidor para http://localhost:8080 (sem TLS) ou falha em produção.

## Evidência
legacy/components/Analytics/index.tsx:13-25
```tsx
<Script
  strategy="lazyOnload"
  dangerouslySetInnerHTML={{
    __html: `
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('config', '${process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS}', {
      page_path: window.location.pathname,
      });
    `
  }}
/>
```
src/helpers/route-helpers.ts:18-20
```ts
export function getApiBaseUrl() {
  return process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:8080";
}
```

## Impacto
Informativo: sem exposição atual; higiene de código e configuração.

## Sugestão de correção
1. Remover o diretório `legacy/` (ou o componente Analytics) do repositório.
2. Tornar `NEXT_PUBLIC_BASE_URL` obrigatória no startup (validar URL,
   exigir https em produção, sem fallback localhost) e usar `||` ou checar
   string vazia; documentar em `.env.example`.
3. Adicionar teste/checagem de configuração no CI.

## Critérios de aceite
- [ ] `legacy/` ou o sink de dangerouslySetInnerHTML removido
- [ ] Aplicação valida NEXT_PUBLIC_BASE_URL no startup
- [ ] Fallback http://localhost:8080 removido em produção
- [ ] `.env.example` orienta o valor obrigatório""",
    },
]

STRONG_POINTS = [
    ("Validação de assinatura antes de encaminhar qualquer chamada",
     "src/app/api/proxy/[...path]/route.ts:31-45 — sem token válido retorna 401 e limpa o cookie "
     "quando inválido. Verificado: token com outro segredo → 401; alg:none e expirado → rejeitados."),
    ("Authorization sempre sobrescrito com o token do cookie",
     "route.ts:61 — o header Authorization do cliente é substituído; não é possível escolher "
     "identidade/usuário via header."),
    ("Algoritmo fixado em HS256",
     "src/helpers/token-helper.ts:26-28 — algorithms: [\"HS256\"] impede confusão de algoritmo; "
     "token alg:none foi rejeitado no teste."),
    ("Cookie de sessão com atributos restritivos",
     "src/helpers/session-server-helper.ts:5-15 — HttpOnly, SameSite=Lax, Secure em produção, "
     "path=/ e maxAge de 1 hora; POST/PUT/DELETE cross-site não enviam o cookie (mitigação CSRF)."),
    ("Allowlist de recursos para caminhos normais",
     "route.ts:11-29, 52-57 — /api/proxy/v1/admin retorna 403 (verificado). O bypass só ocorre "
     "pelo path traversal de F-02."),
    ("Login valida o token antes de gravar o cookie e faz whitelist do corpo",
     "src/app/api/auth/login/route.ts:20-24, 49-63 — envia apenas email, password e recaptchaToken; "
     "grava o cookie somente após verificar a assinatura."),
    ("Nenhum segredo commitado no histórico git",
     "git log --all -p varrido; .env está fora do versionamento (git check-ignore) e o CI "
     "(.github/workflows/test.yml) não usa segredos. Bundle cliente (.next/static) sem JWT secret."),
    ("Cliente não fala com o backend diretamente",
     "Os 17 services em src/services/ usam apenas rotas internas /api/*; NEXT_PUBLIC_BASE_URL não "
     "é usado em fetch do navegador (a URL do upstream fica no servidor)."),
    ("Sem sinks de HTML/JS dinâmico no código ativo",
     "Grep em src/: nenhum dangerouslySetInnerHTML, innerHTML, eval, new Function ou renderização "
     "de Markdown; React escapa texto. O único dangerouslySetInnerHTML está em legacy/ (F-08)."),
    ("Rotas de perfil sem ID vindo do cliente",
     "src/app/api/perfil/route.ts e perfil/avatar/route.ts derivam o usuário apenas do token "
     "assinado; não há parâmetro de ID — sem superfície IDOR no BFF."),
    ("Respostas do proxy não vazam headers do upstream",
     "route.ts:89-102 — apenas Content-Type é repassado; Set-Cookie e demais headers do upstream "
     "não são encaminhados ao navegador."),
]

WEAK_POINTS = [
    ("Segredo de assinatura sem validação de presença/força",
     "F-01 — quando JWT_SECRET_KEY está ausente/vazia, qualquer token forjado é aceito; forjamento "
     "total de sessão e de identidade em chamadas ao backend."),
    ("Allowlist do proxy contornável por path traversal codificado",
     "F-02 — segmentos ..%2f decodificados escapam do recurso permitido e alcançam qualquer rota do "
     "upstream com o token da sessão."),
    ("Sessão tratada como autenticada pela presença do cookie e sem exigir exp/payload",
     "F-04 e F-03 — middleware/layout confiam em Boolean(token); a verificação do JWT não exige exp "
     "nem valida o schema do payload."),
    ("Higiene de borda incompleta",
     "F-05 encaminha Cookie/headers do cliente ao upstream; F-06 sem CSP/headers de segurança; "
     "F-07 sem validação de esquema/host da URL de avatar."),
]

RECOMMENDATIONS = [
    ("P1", "Validar JWT_SECRET_KEY no startup (fail-fast) e remover o fallback vazio",
     "F-01", "Baixo"),
    ("P1", "Normalizar o path do proxy: rejeitar ., .., /, \\ e %2f após decode; montar URL com "
           "encodeURIComponent e validar origin/prefixo do recurso", "F-02", "Médio"),
    ("P2", "Validar assinatura/expiração no layout protegido e no middleware (jose ou equivalente); "
           "limpar cookie inválido e não expulsar de /login por presença", "F-04", "Médio"),
    ("P2", "Aplicar TokenPayloadSchema na verificação, exigir exp e definir expiresIn explícito "
           "na reemissão de /api/perfil*", "F-03", "Baixo"),
    ("P2", "Trocar cópia de request.headers por allowlist no proxy e nunca encaminhar Cookie/"
           "x-forwarded-*/x-user-id", "F-05", "Baixo"),
    ("P2", "Aplicar encodeURIComponent nos IDs concatenados nas URLs dos services", "F-02", "Baixo"),
    ("P3", "Configurar CSP e headers de segurança em next.config.ts (e poweredByHeader: false)",
     "F-06", "Baixo"),
    ("P3", "Validar esquema/host da URL de avatar e codificar o nome na URL do ui-avatars",
     "F-07", "Baixo"),
    ("P3", "Remover legacy/ e exigir NEXT_PUBLIC_BASE_URL https sem fallback localhost",
     "F-08, F-09", "Baixo"),
]

ROUTES_INVENTORY = [
    ("POST", "/api/auth/cadastrar-usuario", "Público (por design)", "Repassa body ao upstream /v1/auth/register"),
    ("POST", "/api/auth/confirmar-email", "Público (por design)", "Repassa body como query params ao upstream"),
    ("POST", "/api/auth/login", "Público (por design)", "Whitelist de campos; valida assinatura e grava cookie"),
    ("POST", "/api/auth/logout", "Público", "Remove cookie de sessão"),
    ("POST", "/api/auth/recuperar-senha", "Público (por design)", "Repassa body ao upstream"),
    ("POST", "/api/auth/reenviar-email-confirmacao", "Público (por design)", "Repassa body ao upstream"),
    ("POST", "/api/auth/resetar-senha", "Público (por design)", "Repassa body ao upstream"),
    ("GET", "/api/auth/session", "Valida assinatura do cookie", "Retorna usuário do payload do token"),
    ("POST", "/api/auth/validar-codigo-recuperacao", "Público (por design)", "Repassa body ao upstream"),
    ("PUT", "/api/perfil", "Valida assinatura do cookie", "Encaminha com Bearer; reemite cookie (F-01/F-03)"),
    ("POST", "/api/perfil/avatar", "Valida assinatura do cookie", "Encaminha formData com Bearer; reemite cookie"),
    ("GET…DELETE", "/api/proxy/[...path]", "Valida assinatura + allowlist",
     "Encaminha ao upstream; allowlist contornável (F-02); repassa headers (F-05)"),
]


# ---------------------------------------------------------------------------
# Gráficos
# ---------------------------------------------------------------------------
def build_charts(tmpdir: Path) -> tuple[Path, Path]:
    plt.rcParams["font.family"] = "DejaVu Sans"
    plt.rcParams["axes.unicode_minus"] = False

    # --- Donut por severidade ---
    labels = []
    values = []
    colors_hex = []
    for sev in SEV_ORDER:
        if SEV_COUNTS[sev] > 0:
            labels.append(f"{sev} — {SEV_COUNTS[sev]}")
            values.append(SEV_COUNTS[sev])
            colors_hex.append(SEV_HEX[sev])

    fig, ax = plt.subplots(figsize=(5.2, 3.35), dpi=220)
    wedges, _texts = ax.pie(
        values, colors=colors_hex, startangle=90, counterclock=False,
        wedgeprops=dict(width=0.36, edgecolor="white", linewidth=1.6),
    )
    ax.text(0, 0.08, str(TOTAL_FINDINGS), ha="center", va="center",
            fontsize=24, fontweight="bold", color="#0F172A")
    ax.text(0, -0.22, "achados", ha="center", va="center",
            fontsize=9, color="#64748B")
    ax.legend(
        wedges, labels, loc="center left", bbox_to_anchor=(1.02, 0.5),
        frameon=False, fontsize=8.4, labelspacing=0.85, handlelength=1.0,
        handleheight=1.0,
    )
    ax.set_aspect("equal")
    donut_path = tmpdir / "donut_severidade.png"
    fig.savefig(donut_path, bbox_inches="tight", facecolor="white", pad_inches=0.12)
    plt.close(fig)

    # --- Barras empilhadas por categoria e severidade ---
    cats = [
        "1. Isolamento\n(N/A)",
        "2. Auth /\npermissão",
        "3. Acesso a\nrecursos",
        "4. Segredos /\ncredenciais",
        "5. XSS /\ninputs",
    ]
    matrix = {sev: [0] * 5 for sev in SEV_ORDER}
    for f in FINDINGS:
        matrix[f["sev"]][f["cat"] - 1] += 1

    fig, ax = plt.subplots(figsize=(7.1, 3.05), dpi=220)
    y = list(range(len(cats)))[::-1]
    left = [0] * len(cats)
    for sev in SEV_ORDER:
        vals = matrix[sev]
        if sum(vals) == 0:
            continue
        bars = ax.barh(y, vals, left=left, height=0.56,
                       color=SEV_HEX[sev], label=sev, edgecolor="white", linewidth=0.8)
        for i, (b, v) in enumerate(zip(bars, vals)):
            if v > 0:
                ax.text(b.get_x() + b.get_width() / 2, b.get_y() + b.get_height() / 2,
                        str(v), ha="center", va="center", color="white",
                        fontsize=7.8, fontweight="bold")
        left = [l + v for l, v in zip(left, vals)]

    ax.set_yticks(y)
    ax.set_yticklabels(cats, fontsize=8.2, color="#1E293B")
    ax.set_xlabel("Número de achados", fontsize=8.2, color="#64748B")
    ax.set_xticks(range(0, 4))
    ax.tick_params(axis="x", labelsize=7.8, colors="#64748B")
    ax.tick_params(axis="y", length=0)
    for spine in ["top", "right", "left"]:
        ax.spines[spine].set_visible(False)
    ax.spines["bottom"].set_color("#CBD5E1")
    ax.grid(axis="x", color="#E2E8F0", linewidth=0.6)
    ax.set_axisbelow(True)
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, 1.18), ncol=5,
              frameon=False, fontsize=7.8, handlelength=1.0, columnspacing=1.4)
    bar_path = tmpdir / "barras_categoria.png"
    fig.savefig(bar_path, bbox_inches="tight", facecolor="white", pad_inches=0.12)
    plt.close(fig)

    return donut_path, bar_path


# ---------------------------------------------------------------------------
# Capa e cabeçalho/rodapé
# ---------------------------------------------------------------------------
def draw_wrapped_para(c, text_html, style, x, y_top, width):
    p = Paragraph(text_html, style)
    _w, h = p.wrapOn(c, width, 3000)
    p.drawOn(c, x, y_top - h)
    return y_top - h


def draw_cover(c, doc):
    W, H = A4
    c.saveState()
    # Faixa superior
    band_h = 312
    c.setFillColor(PRIMARY)
    c.rect(0, H - band_h, W, band_h, fill=1, stroke=0)
    # Strip de paleta de severidade
    strip_colors = [SEV_HEX["Crítica"], SEV_HEX["Alta"], SEV_HEX["Média"],
                    SEV_HEX["Baixa"], "#059669"]
    seg = W / len(strip_colors)
    for i, hx in enumerate(strip_colors):
        c.setFillColor(colors.HexColor(hx))
        c.rect(i * seg, H - band_h - 4, seg, 4, fill=1, stroke=0)

    overline = ParagraphStyle(
        "cover_overline", fontName="DejaVu-Bold", fontSize=8.6, leading=11,
        textColor=colors.HexColor("#94A3B8"),
    )
    title_style = ParagraphStyle(
        "cover_title", fontName="DejaVu-Bold", fontSize=29, leading=35,
        textColor=colors.white,
    )
    subtitle_style = ParagraphStyle(
        "cover_sub", fontName="DejaVu", fontSize=10.2, leading=14.5,
        textColor=colors.HexColor("#CBD5E1"),
    )
    meta_style = ParagraphStyle(
        "cover_meta", fontName="DejaVu", fontSize=8.8, leading=12,
        textColor=colors.HexColor("#94A3B8"),
    )

    y = H - 68
    y = draw_wrapped_para(c, "RELATÓRIO DE AUDITORIA DE SEGURANÇA", overline, MARGIN, y, USABLE_W)
    y -= 12
    y = draw_wrapped_para(c, "Meu Dinheirim Frontend", title_style, MARGIN, y, USABLE_W)
    y -= 12
    y = draw_wrapped_para(
        c,
        "Revisão de código em cinco categorias de falha: isolamento de dados, "
        "autorização no servidor, IDOR, segredos expostos e XSS.",
        subtitle_style, MARGIN, y, USABLE_W - 30,
    )
    y -= 16
    draw_wrapped_para(
        c,
        f"Data: {REPORT_DATE} &nbsp;·&nbsp; {BRANCH_COMMIT} &nbsp;·&nbsp; "
        f"Escopo: frontend Next.js + rotas de API internas (BFF)",
        meta_style, MARGIN, y, USABLE_W,
    )

    # Caixas de escopo e metodologia
    box_title_style = ParagraphStyle(
        "cover_box_title", fontName="DejaVu-Bold", fontSize=8.2, leading=11,
        textColor=PRIMARY,
    )
    box_body_style = ParagraphStyle(
        "cover_box_body", fontName="DejaVu", fontSize=8.25, leading=11.7,
        textColor=TEXT, alignment=TA_JUSTIFY,
    )

    def draw_box(y_top, title, paragraphs):
        pad = 12
        inner_w = USABLE_W - 2 * pad - 4
        title_h = 14
        heights = []
        for txt in paragraphs:
            p = Paragraph(txt, box_body_style)
            _w, h = p.wrapOn(c, inner_w, 3000)
            heights.append((p, h))
        total_h = pad + title_h + sum(h + 3 for _p, h in heights) + pad - 3
        c.setFillColor(SURFACE)
        c.setStrokeColor(BORDER)
        c.setLineWidth(0.6)
        c.rect(MARGIN, y_top - total_h, USABLE_W, total_h, fill=1, stroke=1)
        c.setFillColor(C_FORTE)
        c.rect(MARGIN, y_top - total_h, 3, total_h, fill=1, stroke=0)
        c.setFillColor(PRIMARY)
        c.setFont("DejaVu-Bold", 8.2)
        c.drawString(MARGIN + pad + 3, y_top - pad - 8, title)
        yy = y_top - pad - title_h - 4
        for p, h in heights:
            p.drawOn(c, MARGIN + pad + 3, yy - h)
            yy -= h + 3
        return y_top - total_h - 10

    y = H - band_h - 30
    y = draw_box(y, "ESCOPO AUDITADO", [
        f"Repositório <b>meudinherim-frontend</b> ({escape(BRANCH_COMMIT)}): 12 arquivos de route "
        "handlers em <b>src/app/api/**</b>, middleware <b>src/proxy.ts</b>, layout protegido, "
        "helpers de sessão/token, 17 services, componentes/contextos em <b>src/</b>, "
        "<b>next.config.ts</b>, <b>.env.example</b>, CI em <b>.github/workflows</b> e todo o "
        "histórico git.",
        "Fora do escopo: backend Java/Spring (não está neste repositório), <b>legacy/</b> (excluído "
        "de TS/build/testes; verificado que não é importado), <b>node_modules</b>, artefatos "
        "<b>.next/</b> e <b>coverage/</b>. Achados de isolamento/IDOR dependem do backend e estão "
        "explicitamente marcados como não verificáveis aqui.",
    ])
    y = draw_box(y, "NOTA METODOLÓGICA — MAPEAMENTO PARA A STACK DETECTADA", [
        "<b>Stack:</b> TypeScript 5 + Next.js 16.1.5 (App Router, Route Handlers como BFF) + React 19; "
        "autenticação por JWT HS256 assinado pelo backend em cookie HttpOnly <b>meudinherim.token</b> "
        "(<b>jsonwebtoken</b> 9.0.3); sem banco/ORM/Supabase neste repositório; deploy via GitHub "
        "Actions, sem Docker/Helm/Terraform.",
        "<b>1. Isolamento:</b> não há queries neste repo; verificado o papel do BFF no isolamento "
        "(token do cookie → Bearer). &nbsp;<b>2. Permissão:</b> sem UI por papel; auditado o gate de "
        "autenticação no servidor. &nbsp;<b>3. IDOR:</b> todos os 12 route handlers; posse de objetos "
        "fica no upstream. &nbsp;<b>4. Segredos:</b> código, configs, CI e histórico git; foco em "
        "defaults de segredo. &nbsp;<b>5. XSS:</b> sinks de HTML/JS, URLs em src/href, headers/CSP.",
    ])

    # Rodapé da capa
    c.setFont("DejaVu", 7.2)
    c.setFillColor(MUTED)
    c.drawString(MARGIN, 34, "Gerado por docs/security-audit/gerar-relatorio.py")
    c.drawRightString(W - MARGIN, 34, REPORT_DATE)
    c.restoreState()


class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        canvas.Canvas.__init__(self, *args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            if self._pageNumber > 1:
                self._draw_header_footer(total)
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def _draw_header_footer(self, total_pages):
        W, H = A4
        self.saveState()
        # Cabeçalho
        self.setFont("DejaVu-Bold", 7.2)
        self.setFillColor(PRIMARY)
        self.drawString(MARGIN, H - 34, f"Relatório de Auditoria de Segurança — {PROJECT_NAME}")
        self.setFont("DejaVu", 7.2)
        self.setFillColor(MUTED)
        self.drawRightString(W - MARGIN, H - 34, f"Auditoria de código · {REPORT_DATE_SHORT}")
        self.setStrokeColor(BORDER)
        self.setLineWidth(0.5)
        self.line(MARGIN, H - 41, W - MARGIN, H - 41)
        # Rodapé
        self.line(MARGIN, 44, W - MARGIN, 44)
        self.setFont("DejaVu", 7.2)
        self.setFillColor(MUTED)
        self.drawString(MARGIN, 31, f"Relatório de Auditoria de Segurança — {PROJECT_NAME}")
        self.drawRightString(W - MARGIN, 31, f"Página {self._pageNumber} de {total_pages}")
        self.restoreState()


# ---------------------------------------------------------------------------
# Componentes de conteúdo
# ---------------------------------------------------------------------------
def kpi_cards():
    cards = [
        ("Total", str(TOTAL_FINDINGS), PRIMARY, colors.HexColor("#F1F5F9"), PRIMARY),
        ("Crítica", str(SEV_COUNTS["Crítica"]), C_CRITICA, SEV_TINT["Crítica"], C_CRITICA),
        ("Alta", str(SEV_COUNTS["Alta"]), C_ALTA, SEV_TINT["Alta"], C_ALTA),
        ("Média", str(SEV_COUNTS["Média"]), C_MEDIA, SEV_TINT["Média"], C_MEDIA),
        ("Baixa", str(SEV_COUNTS["Baixa"]), C_BAIXA, SEV_TINT["Baixa"], C_BAIXA),
        ("Informativa", str(SEV_COUNTS["Informativa"]), C_INFO, SEV_TINT["Informativa"], C_INFO),
    ]
    num_row = []
    lbl_row = []
    for label, value, col, _bg, _top in cards:
        num_row.append(Paragraph(value, ParagraphStyle(
            f"kpi_{label}", fontName="DejaVu-Bold", fontSize=18, leading=21,
            textColor=col, alignment=TA_CENTER,
        )))
        lbl_row.append(Paragraph(label, ParagraphStyle(
            f"kpi_lbl_{label}", fontName="DejaVu-Bold", fontSize=7.2, leading=9.5,
            textColor=MUTED, alignment=TA_CENTER,
        )))
    width = USABLE_W / 6
    t = Table([num_row, lbl_row], colWidths=[width] * 6, rowHeights=[27, 13])
    styles = [
        ("VALIGN", (0, 0), (-1, 0), "BOTTOM"),
        ("VALIGN", (0, 1), (-1, 1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ("LEFTPADDING", (0, 0), (-1, -1), 2),
        ("RIGHTPADDING", (0, 0), (-1, -1), 2),
    ]
    for i, (_label, _value, _col, bg, top) in enumerate(cards):
        styles.append(("BACKGROUND", (i, 0), (i, 1), bg))
        styles.append(("LINEABOVE", (i, 0), (i, 0), 2.6, top))
    t.setStyle(TableStyle(styles))
    return t


def findings_table_for_category(cat_num):
    rows = [
        [Paragraph("Severidade", STYLES["th"]),
         Paragraph("Arquivo:linha", STYLES["th"]),
         Paragraph("Descrição", STYLES["th"])]
    ]
    for f in FINDINGS:
        if f["cat"] != cat_num:
            continue
        rows.append([
            chip(f["sev"]),
            Paragraph(esc(f["files"]), STYLES["cell_mono"]),
            Paragraph(f"<b>{esc(f['id'])}</b> — {esc(f['title'])}", STYLES["cell"]),
        ])
    t = Table(rows, colWidths=[78, 144, USABLE_W - 78 - 144], repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, SURFACE]),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 4.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4.5),
    ]))
    return t


def finding_detail(f):
    flow = []
    header = Table(
        [[chip(f["sev"]),
          Paragraph(f"{esc(f['id'])} — {esc(f['title'])}",
                    ParagraphStyle("fd_title", fontName="DejaVu-Bold", fontSize=10.6,
                                   leading=14, textColor=PRIMARY))]],
        colWidths=[58, USABLE_W - 58],
    )
    header.setStyle(TableStyle([
        ("VALIGN", (0, 0), (1, 0), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))
    meta_rows = [
        [Paragraph("Arquivo(s):", STYLES["label"]), Paragraph(esc(f["files"]), STYLES["cell_mono"])],
        [Paragraph("Condição de explorabilidade:", STYLES["label"]),
         Paragraph(esc(f["condition"]), STYLES["value"])],
        [Paragraph("Verificação:", STYLES["label"]),
         Paragraph(esc(f["verification"]), STYLES["value"])],
    ]
    meta = Table(meta_rows, colWidths=[112, USABLE_W - 112])
    meta.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BACKGROUND", (0, 0), (-1, -1), SURFACE),
        ("BOX", (0, 0), (-1, -1), 0.5, BORDER),
        ("INNERGRID", (0, 0), (-1, -1), 0.4, BORDER),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    flow.append(KeepTogether([header, Spacer(1, 4), meta, Spacer(1, 5)]))
    flow.append(KeepTogether([
        Paragraph("Trecho do código auditado (linhas conforme o repositório):", STYLES["table_caption"]),
        Spacer(1, 2),
        mono_block(f["code"], "code", width=88),
    ]))
    flow.append(P(f"<b>Por que é explorável.</b> {f['why']}"))
    flow.append(P(f"<b>Impacto.</b> {esc(f['impact'])}"))
    flow.append(Paragraph(
        f"<b>Prioridade de correção:</b> {esc(f['priority'])} &nbsp;·&nbsp; "
        f"<b>Issue correspondente:</b> ver seção ISSUES PARA O GITHUB.",
        ParagraphStyle("fd_prio", fontName="DejaVu", fontSize=7.8, leading=10.5,
                       textColor=MUTED, spaceAfter=12),
    ))
    return flow


def strong_point_block(idx, title, body):
    inner = [
        Paragraph(f"<b>{idx}. {esc(title)}</b>", ParagraphStyle(
            "sp_title", fontName="DejaVu-Bold", fontSize=8.5, leading=11.5,
            textColor=colors.HexColor("#065F46"), spaceAfter=1.5,
        )),
        Paragraph(esc(body), ParagraphStyle(
            "sp_body", fontName="DejaVu", fontSize=7.9, leading=10.8, textColor=TEXT,
        )),
    ]
    t = Table([[inner]], colWidths=[USABLE_W])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), GREEN_BG),
        ("LINEBEFORE", (0, 0), (0, -1), 2.6, C_FORTE),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    return t


def weak_point_block(idx, title, body):
    inner = [
        Paragraph(f"<b>{idx}. {esc(title)}</b>", ParagraphStyle(
            "wp_title", fontName="DejaVu-Bold", fontSize=8.5, leading=11.5,
            textColor=PRIMARY, spaceAfter=1.5,
        )),
        Paragraph(esc(body), ParagraphStyle(
            "wp_body", fontName="DejaVu", fontSize=7.9, leading=10.8, textColor=TEXT,
        )),
    ]
    t = Table([[inner]], colWidths=[USABLE_W])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), SEV_TINT["Crítica"]),
        ("LINEBEFORE", (0, 0), (0, -1), 2.6, C_CRITICA),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    return t


# ---------------------------------------------------------------------------
# Montagem do relatório
# ---------------------------------------------------------------------------
def build_story(tmpdir: Path):
    story = []
    donut_path, bar_path = build_charts(tmpdir)

    # ---------------- Resumo executivo ----------------
    story.append(heading1("Resumo executivo"))
    story.append(Spacer(1, 8))
    story.append(P(
        f"Foi auditado o código de <b>{PROJECT_NAME}</b> ({BRANCH_COMMIT}) nas cinco categorias "
        "solicitadas, adaptadas à stack detectada. Foram identificados <b>"
        f"{TOTAL_FINDINGS} achados</b>: <b>1 crítico</b>, <b>1 alto</b>, <b>2 médios</b>, "
        "<b>3 baixos</b> e <b>2 informativos</b>. Os dois achados de maior impacto (F-01 e F-02) "
        "foram <b>confirmados dinamicamente</b> em servidor local com upstream mock: forjamento de "
        "token quando o segredo está vazio e bypass da allowlist do proxy por path traversal codificado. "
        "Nenhum segredo foi encontrado commitado no histórico git e não há sinks de XSS ativos no código "
        "de produção em <b>src/</b>."
    ))
    story.append(P(
        "<b>Pontos centrais:</b> (1) o fallback <b>process.env.JWT_SECRET_KEY || \"\"</b> transforma "
        "uma variável de ambiente ausente em chave HMAC vazia — forja total de sessão (F-01); "
        "(2) a allowlist do proxy é contornável com segmentos <b>..%2f</b> decodificados pelo Next (F-02); "
        "(3) a guarda de rotas e a verificação de JWT são permissivas quanto a presença de cookie, "
        "<b>exp</b> e formato do payload (F-03, F-04). Não há banco/ORM neste repositório; isolamento por "
        "usuário e IDOR dependem do backend upstream e não são verificáveis neste escopo."
    ))
    story.append(Spacer(1, 6))
    story.append(kpi_cards())
    story.append(Spacer(1, 10))

    donut_img = Image(str(donut_path), width=9.6 * cm, height=9.6 * cm * 0.64)
    donut_tbl = Table([[donut_img]], colWidths=[USABLE_W])
    donut_tbl.setStyle(TableStyle([
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.append(Paragraph("Gráfico de rosca — achados por severidade", STYLES["table_caption"]))
    story.append(donut_tbl)
    story.append(Spacer(1, 6))
    story.append(Paragraph("Gráfico de barras — achados por categoria e severidade", STYLES["table_caption"]))
    bar_img = Image(str(bar_path), width=USABLE_W, height=USABLE_W * 0.43)
    story.append(bar_img)
    story.append(Spacer(1, 4))
    story.append(Paragraph(
        "A categoria 1 (isolamento) não produziu achados porque não há banco/ORM no repositório; a "
        "categoria 2 agrupa os achados de autenticação/autorização do servidor (não há UI por papel). "
        "A categoria 3 inclui o bypass de acesso a recursos do proxy (F-02), único controle de recursos "
        "do BFF. Cor neutra (#64748B) indica severidade informativa.",
        STYLES["small"],
    ))

    # ---------------- Escopo e metodologia ----------------
    story.append(PageBreak())
    story.append(heading1("Escopo, stack detectada e cobertura"))
    story.append(Spacer(1, 8))
    story.append(P(
        "<b>Stack detectada.</b> TypeScript 5; Next.js 16.1.5 (App Router) com Route Handlers em "
        "<b>src/app/api/**/route.ts</b> atuando como BFF; React 19 + React Query + react-hook-form + "
        "Zod no frontend; autenticação por JWT HS256 emitido pelo backend Java/Spring externo e "
        "verificado com <b>jsonwebtoken</b> 9.0.3; sessão em cookie HttpOnly <b>meudinherim.token</b>; "
        "sem ORM/banco/Supabase no repositório; deploy via GitHub Actions "
        "(<b>.github/workflows/test.yml</b>), sem Docker/Helm/Terraform."
    ))
    story.append(P(
        "<b>Metodologia.</b> Leitura integral dos 12 arquivos de route handlers (15 handlers exportados), "
        "de <b>src/proxy.ts</b>, do layout protegido, dos helpers de sessão/token, dos 17 services e dos "
        "componentes de formulário/renderização; buscas sistemáticas por sinks de XSS, segredos e "
        "condicionais de papel; varredura de todo o histórico git (<b>git log --all -p</b>) e do bundle "
        "cliente (<b>.next/static</b>). Achados marcados como \"verificados dinamicamente\" foram "
        "reproduzidos em 29/12/2026 com <b>next dev</b> local, token assinado e upstream mock na porta "
        "9099 — o backend real em :8080 não foi tocado."
    ))
    story.append(P(
        "<b>Limitações.</b> O backend upstream não está neste repositório: filtros de tenant/dono em "
        "consultas, autorização por papel no servidor real e IDOR por ID de objeto só podem ser "
        "auditados lá. Neste repositório, as categorias 1 e 3 foram avaliadas no que o BFF faz (ou deixa "
        "de fazer) e marcadas como não aplicáveis quando não há superfície de código."
    ))
    story.append(Spacer(1, 4))

    story.append(Paragraph("Categorias — mapeamento para a stack e resultado", STYLES["table_caption"]))
    cat_rows = [[Paragraph("Categoria", STYLES["th"]),
                 Paragraph("Resultado", STYLES["th"]),
                 Paragraph("Achados", STYLES["th"])]]
    for cat in CATEGORIES:
        ids = [f["id"] for f in FINDINGS if f["cat"] == cat["num"]]
        res = "Sem achados" if not ids else f"{len(ids)} achado(s)"
        cat_rows.append([
            Paragraph(f"<b>{cat['num']}.</b> {esc(cat['name'])}", STYLES["cell"]),
            Paragraph(res, STYLES["cell"]),
            Paragraph(", ".join(ids) if ids else "—", STYLES["cell_mono"]),
        ])
    cat_tbl = Table(cat_rows, colWidths=[USABLE_W - 150, 80, 70], repeatRows=1)
    cat_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, SURFACE]),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(cat_tbl)
    story.append(Spacer(1, 8))

    story.append(Paragraph("Inventário de rotas auditadas (todos os handlers do BFF)", STYLES["table_caption"]))
    inv_row_style = ParagraphStyle("inv_row", fontName="DejaVu", fontSize=7.3, leading=9.5,
                                   textColor=TEXT)
    inv_mono_style = ParagraphStyle("inv_mono", fontName="DejaVuMono", fontSize=6.3, leading=8.5,
                                    textColor=TEXT)
    inv_rows = [[Paragraph("Método", STYLES["th"]),
                 Paragraph("Rota", STYLES["th"]),
                 Paragraph("Autenticação", STYLES["th"]),
                 Paragraph("Comportamento / observação", STYLES["th"])]]
    for method, route, auth, obs in ROUTES_INVENTORY:
        inv_rows.append([
            Paragraph(esc(method), inv_mono_style),
            Paragraph(esc(route), inv_mono_style),
            Paragraph(esc(auth), inv_row_style),
            Paragraph(esc(obs), inv_row_style),
        ])
    inv_tbl = Table(inv_rows, colWidths=[76, 152, 96, USABLE_W - 324], repeatRows=1)
    inv_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, SURFACE]),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 2.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
    ]))
    story.append(inv_tbl)

    # ---------------- Pontos fortes / fracos ----------------
    story.append(PageBreak())
    story.append(heading1("Pontos fortes", color=C_FORTE))
    story.append(Spacer(1, 6))
    story.append(P(
        "Itens verificados no código e, quando indicado, confirmados dinamicamente — evidenciam que "
        "os controles existentes protegem o sistema nos pontos abaixo e documentam a cobertura da auditoria."
    ))
    for i, (title, body) in enumerate(STRONG_POINTS, start=1):
        story.append(strong_point_block(i, title, body))
        story.append(Spacer(1, 4))
    story.append(Spacer(1, 4))
    story.append(heading1("Pontos fracos", color=C_CRITICA))
    story.append(Spacer(1, 6))
    for i, (title, body) in enumerate(WEAK_POINTS, start=1):
        story.append(weak_point_block(i, title, body))
        story.append(Spacer(1, 4))

    # ---------------- Achados detalhados por categoria ----------------
    story.append(Spacer(1, 14))
    story.append(heading1("Achados detalhados por categoria"))
    story.append(Spacer(1, 6))
    for cat in CATEGORIES:
        cat_findings = [f for f in FINDINGS if f["cat"] == cat["num"]]
        cat_intro = [
            heading2(f"{cat['num']}. {cat['name']}"),
            P(esc(cat["scope"]), "body_left"),
        ]
        if not cat_findings:
            flow_cat = cat_intro + [info_box(
                "Nenhum achado nesta categoria",
                "Não há banco de dados, ORM/query builder nem Supabase neste repositório; não existem "
                "queries de listagem/busca/agregação/relatório/exportação para inspecionar e nenhum "
                "handler do BFF recebe ID de objeto para buscar/alterar sem depender do upstream. "
                "O BFF injeta o token do cookie no Authorization e não aceita identidade vinda do "
                "cliente. A verificação de filtros por user_id/tenant deve ser feita no backend "
                "(fora deste escopo).",
            )]
            story.append(KeepTogether(flow_cat))
            story.append(Spacer(1, 6))
            continue
        flow_cat = cat_intro + [
            Paragraph(
                "Tabela de achados — Severidade | Arquivo:linha | Descrição", STYLES["table_caption"]),
            Spacer(1, 1),
            findings_table_for_category(cat["num"]),
        ]
        story.append(KeepTogether(flow_cat))
        story.append(Spacer(1, 8))
        for f in cat_findings:
            for flow in finding_detail(f):
                story.append(flow)
        story.append(Spacer(1, 4))

    # ---------------- Recomendações priorizadas ----------------
    story.append(PageBreak())
    story.append(heading1("Recomendações priorizadas"))
    story.append(Spacer(1, 8))
    story.append(P(
        "A ordem abaixo segue risco × esforço. P1 deve ser tratado imediatamente (bloqueante de "
        "segurança); P2 em seguida, antes de expor novas funcionalidades; P3 é higiene/hardening."
    ))
    rec_rows = [[Paragraph("Prioridade", STYLES["th"]),
                 Paragraph("Ação", STYLES["th"]),
                 Paragraph("Achados", STYLES["th"]),
                 Paragraph("Esforço", STYLES["th"])]]
    for prio, action, findings, effort in RECOMMENDATIONS:
        p_color = C_CRITICA if prio == "P1" else (C_MEDIA if prio == "P2" else C_BAIXA)
        rec_rows.append([
            Paragraph(prio, ParagraphStyle(
                f"prio_{prio}", fontName="DejaVu-Bold", fontSize=8, leading=10.5,
                textColor=colors.white, backColor=p_color, borderPadding=(3, 4, 2.5, 4),
                alignment=TA_CENTER,
            )),
            Paragraph(esc(action), STYLES["cell"]),
            Paragraph(esc(findings), STYLES["cell_mono"]),
            Paragraph(esc(effort), STYLES["cell"]),
        ])
    rec_tbl = Table(rec_rows, colWidths=[62, USABLE_W - 62 - 48 - 54, 48, 54], repeatRows=1)
    rec_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, SURFACE]),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 4.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4.5),
    ]))
    story.append(rec_tbl)
    story.append(Spacer(1, 10))
    story.append(info_box(
        "Observação sobre segredos locais (verificada)",
        "O arquivo <b>.env</b> local (não versionado — confirmado por git check-ignore e pela ausência "
        "em todo o histórico git) contém um valor de <b>JWT_SECRET_KEY</b> e a chave pública do "
        "reCAPTCHA (site key, pública por design). O segredo JWT local não aparece no bundle cliente "
        "(<b>.next/static</b>). Ele não deve ser reutilizado em produção e deve ser rotacionado após a "
        "correção de F-01; o cache de desenvolvimento (.next/dev/cache) contém o valor e não deve ser "
        "distribuído.",
        accent=C_BAIXA, bg=SEV_TINT["Baixa"], border=colors.HexColor("#BFDBFE"),
    ))

    # ---------------- ISSUES PARA O GITHUB ----------------
    story.append(PageBreak())
    story.append(heading1("ISSUES PARA O GITHUB"))
    story.append(Spacer(1, 6))
    story.append(P(
        f"Abaixo está o texto completo de <b>{len(ISSUES)} issues</b> em Markdown, pronto para copiar "
        "e colar no GitHub. Cada bloco é delimitado por <b>--- ISSUE n ---</b> e "
        "<b>--- FIM ISSUE n ---</b>. Achados triviais relacionados foram agrupados (F-06+F-07 na "
        "issue 6; F-08+F-09 na issue 7) para evitar spam. Labels sugeridas: <b>security</b> + "
        "<b>severidade:&lt;nível&gt;</b>."
    ))
    for issue in ISSUES:
        story.append(Spacer(1, 2))
        head = Table(
            [[chip(issue["sev"]),
              Paragraph(f"Issue {issue['id']} — {esc(issue['title'])}",
                        ParagraphStyle("issue_head", fontName="DejaVu-Bold", fontSize=9.4,
                                       leading=12.5, textColor=PRIMARY))]],
            colWidths=[58, USABLE_W - 58],
        )
        head.setStyle(TableStyle([
            ("VALIGN", (0, 0), (1, 0), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ]))
        story.append(KeepTogether([head]))
        md = f"--- ISSUE {issue['id']} ---\n{issue['md'].strip()}\n--- FIM ISSUE {issue['id']} ---"
        story.append(mono_block(md, "issue", width=92))

    return story


def main():
    # Aviso apenas: linhas longas são quebradas visualmente por wrap_lines().
    for issue in ISSUES:
        for line in issue["md"].split("\n"):
            if len(line) > 96:
                print(f"[aviso] linha longa ({len(line)}) na issue {issue['id']} (será quebrada visualmente)")

    with tempfile.TemporaryDirectory(prefix="sec-audit-") as tmp:
        tmpdir = Path(tmp)
        doc = BaseDocTemplate(
            str(OUTPUT_PDF),
            pagesize=A4,
            leftMargin=MARGIN, rightMargin=MARGIN,
            topMargin=MARGIN, bottomMargin=MARGIN,
            title=f"Relatório de Auditoria de Segurança — {PROJECT_NAME}",
            author="Auditoria de segurança automatizada",
            subject="Auditoria de segurança de código",
        )
        frame = Frame(
            MARGIN, MARGIN, USABLE_W, PAGE_H - 2 * MARGIN,
            id="main", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0,
        )
        doc.addPageTemplates([
            PageTemplate(id="cover", frames=[frame], onPage=draw_cover),
            PageTemplate(id="content", frames=[frame]),
        ])
        story = build_story(tmpdir)
        story = [NextPageTemplate("content"), PageBreak()] + story
        doc.build(story, canvasmaker=NumberedCanvas)

    print(f"PDF gerado: {OUTPUT_PDF}")


if __name__ == "__main__":
    main()
