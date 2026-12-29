import { montarUrlAvatarGerada, urlAvatarPermitida } from "@/helpers/avatar-helper";
import { cn } from "@/helpers/string-helper";
import { ComponentProps } from "react";

interface AvatarProps extends ComponentProps<"img"> {
  name?: string;
  src?: string;
  size?: number;
  backgroundColor?: string;
  textColor?: string;
  className?: string;
  ring?: boolean;
  ringColor?: string;
}

export function Avatar({
  name,
  src,
  size = 40,
  backgroundColor = '6759f4',
  textColor = 'f8f8fa',
  className = '',
  ring = false,
  ringColor = 'purple-500',
  alt,
  ...props
}: AvatarProps) {
  const avatarUrl =
    urlAvatarPermitida(src) ??
    montarUrlAvatarGerada(name, { size, backgroundColor, textColor });

  // Classes base para o avatar
  const baseClasses = cn(
    'rounded-full object-cover',
    ring && `ring-2 ring-${ringColor}`,
    className
  );

  // Define tamanho inline para garantir que a imagem tenha o tamanho correto
  const sizeStyle: React.CSSProperties = {
    width: size,
    height: size,
    minWidth: size,
    minHeight: size
  };

  const altText = alt || `Avatar de ${name || 'usuário'}`;

  return (
    <img
      src={avatarUrl}
      alt={altText}
      className={baseClasses}
      style={sizeStyle}
      {...props}
    />
  );
};
