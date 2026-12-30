import { Periodicidade } from "@/types/enum/periodicidade";
import z from "zod";

export const contaAPagarSchema = z.object({
  descricao: z
    .string()
    .nonempty("O campo descrição é obrigatório")
    .min(2, "A descrição deve conter no mínimo 2 caracteres")
    .max(255, "A descrição deve conter no máximo 255 caracteres"),
  valor: z
    .number({ error: "O campo valor é obrigatório" })
    .gt(0, "O valor deve ser maior que zero"),
  idCategoria: z.string().nonempty("O campo categoria é obrigatório"),
  dataVencimento: z.date(),
  periodicidade: z.nativeEnum(Periodicidade, {
    error: "O campo periodicidade é obrigatório",
  }),
  parcelado: z.boolean(),
  quantidadeParcelas: z.number().int().min(2, "Mínimo 2 parcelas").optional(),
  isCredito: z.boolean(),
  tags: z.array(z.string()).optional(),
});

export type ContaAPagarFormValue = z.infer<typeof contaAPagarSchema>;

export const pagarContaSchema = z.object({
  dataPagamento: z.date(),
  valor: z
    .number({ error: "O campo valor é obrigatório" })
    .gt(0, "O valor deve ser maior que zero"),
  tipoPagamento: z.enum(["CONTA", "CARTAO"], {
    error: "Selecione a forma de pagamento",
  }),
  idConta: z.string(),
}).superRefine((data, ctx) => {
  if (!data.idConta) {
    const label = data.tipoPagamento === "CONTA" ? "conta" : "cartão";
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `O campo ${label} é obrigatório`,
      path: ["idConta"],
    });
  }
});

export type PagarContaFormValue = z.infer<typeof pagarContaSchema>;
