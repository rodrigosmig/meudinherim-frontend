import { ApiFormErrorResponse, ApiResponse } from "./api";
import { ContaAgendada, TipoPagamento } from "./conta-agendada";
import { StatusContaAgendada } from "./enum/status-conta-agendada";
import { TipoRelatorioContaAgendada } from "./enum/tipo-relatorio-conta-agendada";
import { TipoRelatorioPorCategoria } from "./enum/tipo-relatorio-por-categoria";

export interface RelatorioRequest {
  inicio: string;
  fim: string;
}

export interface RelatorioContasAgendadasRequest extends RelatorioRequest {
  status: StatusContaAgendada;
  tipo: TipoRelatorioContaAgendada;
}

export interface RelatorioLancamentosPorCategoriaRequest extends RelatorioRequest {
  tipo: TipoRelatorioPorCategoria;
  uuid: string;
  tags: string[];
  apenasCategoriasExibidasEmRelatorios: boolean;
}

export interface RelatorioDetalhesLancamentosPorCategoriaRequest extends RelatorioRequest {
  tipo: TipoRelatorioPorCategoria;
  uuid: string;
  tags: string[];
  idCategoria: string;
}

export interface RelatorioContasAgendadas {
  contasAPagar: ItemRelatorioContasAgendadas;
  contasAReceber: ItemRelatorioContasAgendadas;
  totalFaturas: number;
}

export interface ItemRelatorioContasAgendadas {
  itens: ContaAgendada[];
  total: number;
}

export interface RelatorioLancamentosPorCategoriaData {
  entrada: ItemLancamentoPorCategoria[];
  saida: ItemLancamentoPorCategoria[];
  totalEntradas: number;
  totalSaidas: number;
}

export type ItemLancamentoPorCategoria = {
  idCategoria: string;
  nomeCategoria: string;
  quantidade: number;
  total: number;
};

export interface RelatorioDetalhesLancamentosPorCategoriaData {
  lancamentos: ItemDetalhesLancamentoPorCategoria[];
}

export type DadosParcelaRelatorio = {
  idParcela: string;
  numeroDaParcela: number;
  totalDeParcelas: number;
  valorTotal: number;
  idLancamento: string;
  tipoPagamento: TipoPagamento;
};

export type ItemDetalhesLancamentoPorCategoria = {
  uuid: string;
  data: string;
  descricao: string;
  valor: number;
  tags: string[];
  tipo: string;
  contaOuCartao: {
    uuid: string;
    descricao: string;
  };
  isParcelado: boolean;
  dadosParcela: DadosParcelaRelatorio | null;
};

export type RelatorioContasAgendadasResponse =
  | ApiResponse<RelatorioContasAgendadas>
  | ApiFormErrorResponse;

export type RelatorioLancamentosPorCategoriaResponse =
  | ApiResponse<RelatorioLancamentosPorCategoriaData>
  | ApiFormErrorResponse;

export type RelatorioDetalhesLancamentosPorCategoriaResponse =
  | ApiResponse<RelatorioDetalhesLancamentosPorCategoriaData>
  | ApiFormErrorResponse;
