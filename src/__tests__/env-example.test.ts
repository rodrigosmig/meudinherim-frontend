/** @jest-environment node */
import fs from "fs";
import path from "path";

const linhas = fs
  .readFileSync(path.join(process.cwd(), ".env.example"), "utf8")
  .split("\n");

function comentariosAcimaDo(nomeVariavel: string) {
  const indice = linhas.findIndex((linha) =>
    linha.startsWith(`${nomeVariavel}=`),
  );
  if (indice < 0) return "";

  const comentarios: string[] = [];
  for (let i = indice - 1; i >= 0; i--) {
    const linha = linhas[i].trim();
    if (!linha.startsWith("#")) break;
    comentarios.unshift(linha);
  }
  return comentarios.join("\n");
}

describe(".env.example", () => {
  it("documenta geração e rotação do JWT_SECRET_KEY", () => {
    const comentario = comentariosAcimaDo("JWT_SECRET_KEY");

    expect(comentario).toContain("openssl rand -base64 48");
    expect(comentario).toMatch(/rota[cç][aã]o/i);
    expect(comentario).toMatch(/32 bytes/);
  });

  it("documenta NEXT_PUBLIC_BASE_URL obrigatória com exemplos https e local", () => {
    const comentario = comentariosAcimaDo("NEXT_PUBLIC_BASE_URL");

    expect(comentario).toMatch(/obrigat[óo]ria/i);
    expect(comentario).toMatch(/https:\/\/[^\s]+/);
    expect(comentario).toContain("http://localhost:8080");
  });

  it("documenta NEXT_PUBLIC_AVATAR_HOSTS", () => {
    const comentario = comentariosAcimaDo("NEXT_PUBLIC_AVATAR_HOSTS");

    expect(comentario).toMatch(/hosts permitidos/i);
    expect(comentario).toMatch(/v[íi]rgula/i);
    expect(comentario).toContain("ui-avatars.com");
  });
});
