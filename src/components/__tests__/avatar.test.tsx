import { render, screen } from "@/helpers/test/test-helper";

import { Avatar } from "../avatar";

const hostsOriginal = process.env.NEXT_PUBLIC_AVATAR_HOSTS;

beforeEach(() => {
  delete process.env.NEXT_PUBLIC_AVATAR_HOSTS;
});

afterAll(() => {
  if (hostsOriginal === undefined) delete process.env.NEXT_PUBLIC_AVATAR_HOSTS;
  else process.env.NEXT_PUBLIC_AVATAR_HOSTS = hostsOriginal;
});

describe("Avatar", () => {
  it("rejeita src com esquema não permitido e usa avatar gerado", () => {
    render(<Avatar name="Ana" src="javascript:alert(1)" />);

    const img = screen.getByRole("img", { name: "Avatar de Ana" });
    expect(img.getAttribute("src")).toBe(
      "https://ui-avatars.com/api/?name=Ana&background=6759f4&color=f8f8fa&size=40",
    );
  });

  it("rejeita src de host não permitido e usa avatar gerado", () => {
    process.env.NEXT_PUBLIC_AVATAR_HOSTS = "s3.exemplo.com";

    render(<Avatar name="Ana" src="https://evil.example/avatar.png" />);

    const img = screen.getByRole("img", { name: "Avatar de Ana" });
    expect(img.getAttribute("src")).toBe(
      "https://ui-avatars.com/api/?name=Ana&background=6759f4&color=f8f8fa&size=40",
    );
  });

  it("usa src de host permitido em NEXT_PUBLIC_AVATAR_HOSTS", () => {
    process.env.NEXT_PUBLIC_AVATAR_HOSTS = "s3.exemplo.com";

    render(
      <Avatar name="Ana" src="https://s3.exemplo.com/avatar.png" />,
    );

    const img = screen.getByRole("img", { name: "Avatar de Ana" });
    expect(img).toHaveAttribute("src", "https://s3.exemplo.com/avatar.png");
  });

  it("codifica o nome do usuário na URL do avatar gerado", () => {
    render(<Avatar name="Ana & Bia=1#x" />);

    const img = screen.getByRole("img", {
      name: "Avatar de Ana & Bia=1#x",
    });
    expect(img.getAttribute("src")).toBe(
      "https://ui-avatars.com/api/?name=Ana%20%26%20Bia%3D1%23x&background=6759f4&color=f8f8fa&size=40",
    );
  });

  it("usa avatar gerado quando NEXT_PUBLIC_AVATAR_HOSTS está ausente", () => {
    render(
      <Avatar name="Ana" src="https://s3.amazonaws.com/avatar.png" />,
    );

    const img = screen.getByRole("img", { name: "Avatar de Ana" });
    expect(img.getAttribute("src")).toBe(
      "https://ui-avatars.com/api/?name=Ana&background=6759f4&color=f8f8fa&size=40",
    );
  });
});
