/** @jest-environment node */
import {
  montarUrlAvatarGerada,
  urlAvatarPermitida,
} from "../avatar-helper";

describe("avatar-helper", () => {
  it("aceita src https de host permitido", () => {
    const src = "https://s3.exemplo.com/avatar.png";

    expect(urlAvatarPermitida(src, "s3.exemplo.com", false)).toBe(src);
    expect(urlAvatarPermitida(src, "S3.Exemplo.com", false)).toBe(src);
  });

  it("rejeita src com esquema não permitido", () => {
    const hosts = "s3.exemplo.com";

    expect(
      urlAvatarPermitida("javascript:alert(1)", hosts, false),
    ).toBeUndefined();
    expect(
      urlAvatarPermitida("data:image/png;base64,abc", hosts, false),
    ).toBeUndefined();
    expect(
      urlAvatarPermitida("ftp://s3.exemplo.com/avatar.png", hosts, false),
    ).toBeUndefined();
    expect(urlAvatarPermitida("/avatar.png", hosts, false)).toBeUndefined();
  });

  it("rejeita src https de host não listado", () => {
    expect(
      urlAvatarPermitida("https://evil.example/avatar.png", "s3.exemplo.com", false),
    ).toBeUndefined();
    expect(
      urlAvatarPermitida("https://s3.exemplo.com/avatar.png", "", false),
    ).toBeUndefined();
  });

  it("rejeita http fora de localhost ou em produção", () => {
    expect(
      urlAvatarPermitida("http://s3.exemplo.com/avatar.png", "s3.exemplo.com", false),
    ).toBeUndefined();
    expect(
      urlAvatarPermitida("http://localhost:9000/avatar.png", "", true),
    ).toBeUndefined();
    expect(
      urlAvatarPermitida("http://127.0.0.1:9000/avatar.png", "", true),
    ).toBeUndefined();
  });

  it("aceita http localhost fora de produção", () => {
    expect(
      urlAvatarPermitida("http://localhost:9000/avatar.png", "", false),
    ).toBe("http://localhost:9000/avatar.png");
    expect(
      urlAvatarPermitida("http://127.0.0.1:9000/avatar.png", "", false),
    ).toBe("http://127.0.0.1:9000/avatar.png");
  });

  it("codifica o nome na URL do avatar gerado e usa fallback sem allowlist", () => {
    const opcoes = { size: 40, backgroundColor: "6759f4", textColor: "f8f8fa" };

    expect(montarUrlAvatarGerada("Ana & Bia=1#x", opcoes)).toBe(
      "https://ui-avatars.com/api/?name=Ana%20%26%20Bia%3D1%23x&background=6759f4&color=f8f8fa&size=40",
    );
    expect(montarUrlAvatarGerada(undefined, opcoes)).toContain("name=User");
    expect(
      urlAvatarPermitida("https://qualquer.example/avatar.png", "", false),
    ).toBeUndefined();
  });
});
