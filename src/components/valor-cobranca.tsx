import { toCurrency } from "@/helpers/string-helper";

type ValorCobrancaProps = {
  valor: number;
  isParcelado: boolean;
  quantidadeParcelas: number;
  valorParcela: number;
  className?: string;
};

export function ValorCobranca({
  valor,
  isParcelado,
  quantidadeParcelas,
  valorParcela,
  className,
}: Readonly<ValorCobrancaProps>) {
  return (
    <span className="flex flex-col">
      <span className={className}>{toCurrency(valor)}</span>
      {isParcelado && (
        <span className="text-xs text-gray-400 font-normal">
          {quantidadeParcelas}x de {toCurrency(valorParcela)}
        </span>
      )}
    </span>
  );
}
