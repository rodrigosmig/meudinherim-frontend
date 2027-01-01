import z from "zod";

export const gerarContaAPagarSchema = z
  .object({
    idCategoria: z.string().nonempty("Categoria é obrigatória"),
    descricao: z.string(),
  })
  .superRefine((data, ctx) => {
    const descricao = data.descricao.trim();
    if (descricao.length === 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A descrição deve conter no mínimo 2 caracteres",
        path: ["descricao"],
      });
    } else if (descricao.length > 250) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A descrição deve conter no máximo 250 caracteres",
        path: ["descricao"],
      });
    }
  });

export type GerarContaAPagarFormValue = z.infer<typeof gerarContaAPagarSchema>;
