import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BagIcon, SearchIcon, UserIcon } from '@/components/ui/icons';
import { Logo } from './Logo';

const NAV = [
  { href: '/#ambientes', label: 'Ambientes' },
  { href: '/#tienda', label: 'Tienda' },
  { href: '/#interiores', label: 'Diseño de interiores' },
  { href: '/#visitanos', label: 'El local' },
] as const;

interface HeaderProps {
  cartCount: number;
  accountLabel: string;
  onSearch: () => void;
  onAccount: () => void;
  onCart: () => void;
}

const actionClass =
  'inline-flex min-h-11 cursor-pointer items-center gap-[7px] border-0 bg-transparent px-3 text-[15px]';

export function Header({ cartCount, accountLabel, onSearch, onAccount, onCart }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-30 border-b bg-[color-mix(in_srgb,theme(colors.paper)_92%,transparent)] backdrop-blur-[10px] transition-colors duration-300 ${
        scrolled ? 'border-line' : 'border-transparent'
      }`}
    >
      <div className="mx-auto grid max-w-wrap grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-7 px-gutter py-3">
        <Link to="/#inicio" aria-label="Brunetta, inicio" className="text-ink">
          <Logo className="w-[118px]" />
        </Link>

        <nav
          aria-label="Principal"
          className="hidden justify-center gap-[26px] text-[15px] nav:flex"
        >
          {NAV.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="border-b border-transparent py-1.5 no-underline hover:border-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="col-start-3 flex items-center gap-1">
          <button type="button" className={actionClass} onClick={onSearch} aria-label="Buscar">
            <SearchIcon className="h-5 w-5" />
            <span className="hidden nav:inline">Buscar</span>
          </button>
          <button type="button" className={actionClass} onClick={onAccount}>
            <UserIcon className="h-5 w-5" />
            <span className="hidden nav:inline">{accountLabel}</span>
            <span className="sr-only nav:hidden">{accountLabel}</span>
          </button>
          <button type="button" className={actionClass} onClick={onCart} aria-label="Carrito">
            <BagIcon className="h-5 w-5" />
            <span className="hidden nav:inline">Carrito</span>
            <span className="tabular-nums">({cartCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
