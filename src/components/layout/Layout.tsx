import { Outlet, useNavigate } from 'react-router-dom';
import { AccountSheet } from '@/components/account/AccountSheet';
import { CartSheet } from '@/components/cart/CartSheet';
import { QuickViewSheet } from '@/components/product/QuickViewSheet';
import { useCart } from '@/hooks/useCart';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useNexusRealtime } from '@/hooks/useNexusRealtime';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useUiStore } from '@/stores/ui.store';
import { Footer } from './Footer';
import { Header } from './Header';
import { ScrollToHash } from './ScrollToHash';
import { UtilityBar } from './UtilityBar';

/** Estructura común: barra de beneficios, header fijo, contenido, pie y paneles laterales. */
export function Layout() {
  const navigate = useNavigate();
  const { count } = useCart();
  const { isLoggedIn } = useCustomerAuth();
  const openPanel = useUiStore((s) => s.openPanel);
  const reduced = useReducedMotion();
  useNexusRealtime();

  const goSearch = () => {
    navigate('/#tienda');
    window.setTimeout(
      () => document.getElementById('q')?.focus({ preventScroll: true }),
      reduced ? 50 : 600,
    );
  };

  return (
    <>
      <ScrollToHash />
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-paper focus:p-3"
      >
        Saltar al contenido
      </a>
      <UtilityBar />
      <Header
        cartCount={count}
        accountLabel={isLoggedIn ? 'Mi cuenta' : 'Ingresar'}
        onSearch={goSearch}
        onAccount={() => openPanel('account')}
        onCart={() => openPanel('cart')}
      />
      <main id="contenido">
        <Outlet />
      </main>
      <Footer />
      <QuickViewSheet />
      <CartSheet />
      <AccountSheet />
    </>
  );
}
