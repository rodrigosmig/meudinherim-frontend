import Link from "next/link";
import { format } from "date-fns";

import { ValorCobranca } from "@/components/valor-cobranca";
import { CobrancaRecebida } from "@/types/cobranca";
import { StatusCobranca } from "@/types/enum/status-cobranca";

interface CobrancasRecebidasSectionProps {
  cobrancas: CobrancaRecebida[];
}

export function CobrancasRecebidasSection({ cobrancas }: CobrancasRecebidasSectionProps) {
  const pendentes = cobrancas.filter(
    (c) =>
      c.status === StatusCobranca.ABERTO ||
      c.status === StatusCobranca.EM_ANDAMENTO,
  );

  return (
    <div className="bg-gray-800/70 border border-gray-700/40 rounded-2xl p-5 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <div className="w-1 h-4 rounded-full bg-amber-500" />
          <h3 className="text-sm font-semibold text-gray-200">Cobranças Recebidas</h3>
        </div>
        <Link
          href="/cobrancas"
          className="text-xs text-amber-400 hover:text-amber-300 transition-colors"
        >
          Ver todas →
        </Link>
      </div>

      {pendentes.length === 0 && (
        <p className="text-sm text-gray-500 text-center py-4">
          Nenhuma cobrança recebida pendente.
        </p>
      )}

      {pendentes.length > 0 && (
        <ul className="divide-y divide-gray-700/40">
          {pendentes.map((c) => (
            <li key={c.uuid} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-gray-200 truncate">{c.cobrador.nome}</span>
                <span className="text-xs text-gray-500 truncate">{c.descricao}</span>
                <span className="text-xs text-gray-400 mt-0.5">
                  Vencimento: {format(new Date(c.data + "T00:00:00"), "dd/MM/yyyy")}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {c.gerouContaAPagar ? (
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-500/15 text-green-400">
                    Conta gerada
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-yellow-500/15 text-yellow-400">
                    Pendente
                  </span>
                )}
                <ValorCobranca
                  className="text-sm font-bold text-gray-200"
                  valor={c.valor}
                  isParcelado={c.isParcelado}
                  quantidadeParcelas={c.quantidadeParcelas}
                  valorParcela={c.valorParcela}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
