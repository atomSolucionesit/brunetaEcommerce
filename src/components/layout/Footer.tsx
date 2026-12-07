import { Link } from 'react-router-dom';
import { useStoreConfig } from '@/hooks/useCatalog';
import { Logo } from './Logo';

const HELP = [
  { href: '/#tienda', label: 'Seguimiento de pedido' },
  { href: '/#tienda', label: 'Medios de pago' },
  { href: '/#tienda', label: 'Envíos y retiro' },
  { href: '/#tienda', label: 'Cambios y devoluciones' },
] as const;

const INSTAGRAM = 'https://www.instagram.com/brunetta.almacen/';

const listClass =
  'm-0 grid list-none gap-2 p-0 text-[15px] [&_a]:no-underline [&_a:hover]:underline';
const titleClass = 'mb-3 mt-0 text-[13px] font-medium opacity-65';

export function Footer() {
  const { data: store } = useStoreConfig();

  return (
    <footer className="bg-ink px-gutter pb-8 pt-14 text-cream">
      <div className="mx-auto grid max-w-wrap grid-cols-2 gap-8 min-[761px]:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
        <div className="col-span-2 min-[761px]:col-span-1">
          <Logo className="w-[150px]" label="Brunetta" />
          <p className="max-w-[30ch] text-[15px] opacity-75">
            Almacén de muebles y deco en Paso de los Libres.
          </p>
        </div>
        <div>
          <h4 className={titleClass}>Tienda</h4>
          <ul className={listClass}>
            {store?.categories.map((category) => (
              <li key={category.id}>
                <Link to={`/?categoria=${encodeURIComponent(category.id)}#tienda`}>
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className={titleClass}>Ayuda</h4>
          <ul className={listClass}>
            {HELP.map((item) => (
              <li key={item.label}>
                <Link to={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className={titleClass}>Contacto</h4>
          <ul className={listClass}>
            <li>Colón 1211</li>
            <li>Paso de los Libres, Ctes.</li>
            <li>
              <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-wrap flex-wrap justify-between gap-3 border-t border-cream/20 pt-5 text-[13px] opacity-70">
        <span>© Brunetta · Almacén de Muebles y Deco</span>
        <span>Desarrollo: ATOM Soluciones IT</span>
      </div>
    </footer>
  );
}
