interface LogoProps {
  className?: string;
  label?: string;
}

/** Logo de public/logo.png pintado con máscara: toma el color del texto (currentColor). */
export function Logo({ className = '', label = 'Brunetta, almacén de muebles y deco' }: LogoProps) {
  return <span className={`logo ${className}`} role="img" aria-label={label} />;
}
