export const CONTAS_QUERY_KEY = "contas" as const;
export const LANCAMENTOS_CONTA_QUERY_KEY = "lancamentos_conta" as const;
export const LANCAMENTOS_CARTAO_QUERY_KEY = "lancamentos_cartao" as const;
export const DADOS_CONFIGURACAO_QUERY_KEY = "dados_configuracao" as const;
export const DASHBOARD_QUERY_KEY = "dashboard" as const;
export const CATEGORIAS_QUERY_KEY = "categorias" as const;
export const CARTOES_QUERY_KEY = "cartoes" as const;
export const FATURAS_QUERY_KEY = "faturas" as const;
export const CONTAS_A_PAGAR_QUERY_KEY = "contas_a_pagar" as const;
export const CONTAS_A_RECEBER_QUERY_KEY = "contas_a_receber" as const;
export const ORCAMENTOS_QUERY_KEY = "orcamentos" as const;
export const RELATORIO_CONTAS_AGENDADAS_QUERY_KEY =
  "relatorio_contas_agendadas" as const;
export const RELATORIO_LANCAMENTOS_POR_CATEGORIA_QUERY_KEY =
  "relatorio_lancamentos_por_categoria" as const;
export const COBRANCAS_RECEBIDAS_QUERY_KEY = "cobrancas_recebidas" as const;
export const CONEXOES_QUERY_KEY = "conexoes" as const;
export const CONEXOES_PENDENTES_QUERY_KEY = "conexoes_pendentes" as const;
export const COBRANCAS_EMITIDAS_QUERY_KEY = "cobrancas_emitidas" as const;

export const keysToInvalidateForConta = [
  CONTAS_QUERY_KEY,
  DASHBOARD_QUERY_KEY,
  DADOS_CONFIGURACAO_QUERY_KEY,
  LANCAMENTOS_CONTA_QUERY_KEY,
  CONTAS_A_PAGAR_QUERY_KEY,
  CONTAS_A_RECEBER_QUERY_KEY,
  LANCAMENTOS_CARTAO_QUERY_KEY,
  CARTOES_QUERY_KEY,
  FATURAS_QUERY_KEY,
  RELATORIO_CONTAS_AGENDADAS_QUERY_KEY,
  RELATORIO_LANCAMENTOS_POR_CATEGORIA_QUERY_KEY,
  COBRANCAS_RECEBIDAS_QUERY_KEY,
  COBRANCAS_EMITIDAS_QUERY_KEY,
];

export const keysToInvalidateForCategoria = [
  CATEGORIAS_QUERY_KEY,
  ORCAMENTOS_QUERY_KEY,
  DASHBOARD_QUERY_KEY,
  DADOS_CONFIGURACAO_QUERY_KEY,
];

export const keysToInvalidateForCartao = [
  LANCAMENTOS_CARTAO_QUERY_KEY,
  DASHBOARD_QUERY_KEY,
  DADOS_CONFIGURACAO_QUERY_KEY,
  CARTOES_QUERY_KEY,
  FATURAS_QUERY_KEY,
  RELATORIO_LANCAMENTOS_POR_CATEGORIA_QUERY_KEY,
];

export const keysToInvalidateForContaBancaria = [
  CONTAS_QUERY_KEY,
  DADOS_CONFIGURACAO_QUERY_KEY,
  DASHBOARD_QUERY_KEY,
];

export const keysToInvalidateForLancamentoConta = [
  LANCAMENTOS_CONTA_QUERY_KEY,
  DADOS_CONFIGURACAO_QUERY_KEY,
  DASHBOARD_QUERY_KEY,
  RELATORIO_LANCAMENTOS_POR_CATEGORIA_QUERY_KEY,
];

export const keysToInvalidateForCancelarLancamentoConta = [
  LANCAMENTOS_CONTA_QUERY_KEY,
  DADOS_CONFIGURACAO_QUERY_KEY,
  DASHBOARD_QUERY_KEY,
  CONTAS_A_PAGAR_QUERY_KEY,
  CONTAS_A_RECEBER_QUERY_KEY,
  RELATORIO_CONTAS_AGENDADAS_QUERY_KEY,
  RELATORIO_LANCAMENTOS_POR_CATEGORIA_QUERY_KEY,
  COBRANCAS_RECEBIDAS_QUERY_KEY,
  COBRANCAS_EMITIDAS_QUERY_KEY,
];

export const keysToInvalidateForCobranca = [
  COBRANCAS_EMITIDAS_QUERY_KEY,
  COBRANCAS_RECEBIDAS_QUERY_KEY,
  DASHBOARD_QUERY_KEY,
];

export const keysToInvalidateForConexao = [
  CONEXOES_QUERY_KEY,
  DADOS_CONFIGURACAO_QUERY_KEY,
];

export const keysToInvalidateForContaAgendada = [
  CONTAS_A_PAGAR_QUERY_KEY,
  CONTAS_A_RECEBER_QUERY_KEY,
  DASHBOARD_QUERY_KEY,
  FATURAS_QUERY_KEY,
  DADOS_CONFIGURACAO_QUERY_KEY,
  RELATORIO_CONTAS_AGENDADAS_QUERY_KEY,
];
