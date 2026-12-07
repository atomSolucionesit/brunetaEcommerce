import { useState, type FormEvent } from 'react';
import { Sheet } from '@/components/ui/Sheet';
import { env } from '@/config/env';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useUiStore } from '@/stores/ui.store';

/** Ingreso con DNI + código por email (Flujo A) y perfil del Club Amigos. */
export function AccountSheet() {
  const open = useUiStore((s) => s.panel === 'account');
  const closePanel = useUiStore((s) => s.closePanel);
  const { user, sendCode, verifyCode, logout } = useCustomerAuth();

  const [dni, setDni] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState('');

  const reset = () => {
    setCode('');
    setSentTo(null);
    setError('');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const doc = dni.trim();
    if (!/^\d{7,8}$/.test(doc)) {
      setError('Ingresá un DNI válido, sin puntos.');
      return;
    }
    setError('');
    if (!sentTo) {
      sendCode.mutate(doc, {
        onSuccess: (res) => setSentTo(res.email),
        onError: (err) => setError(err.message),
      });
      return;
    }
    verifyCode.mutate(
      { documentNumber: doc, code: code.trim() },
      {
        onSuccess: () => {
          reset();
          closePanel();
        },
        onError: (err) => setError(err.message),
      },
    );
  };

  const busy = sendCode.isPending || verifyCode.isPending;

  return (
    <Sheet
      open={open}
      onClose={closePanel}
      label={user ? 'Mi cuenta' : 'Ingresar'}
      header={<h2 className="text-[26px]">{user ? 'Mi cuenta' : 'Ingresar'}</h2>}
    >
      {user ? (
        <>
          <p className="mt-0 text-lg">Hola, {user.name}.</p>
          <div className="border-t border-line text-sm [&>div]:grid [&>div]:grid-cols-[8.5em_minmax(0,1fr)] [&>div]:gap-2.5 [&>div]:border-b [&>div]:border-line [&>div]:py-2.5">
            <div>
              <span className="text-ink2">Club Amigos</span>
              <span>{user.isClubMember ? 'Sos socio' : 'Todavía no sos socio'}</span>
            </div>
            {user.clubLevel && (
              <div>
                <span className="text-ink2">Nivel</span>
                <span>
                  {user.clubLevel.name} · {user.clubLevel.discountPercent}% OFF
                </span>
              </div>
            )}
            <div>
              <span className="text-ink2">Puntos</span>
              <span>{user.clubPoints}</span>
            </div>
            <div>
              <span className="text-ink2">DNI</span>
              <span>{user.documentNumber}</span>
            </div>
          </div>
          {user.clubLevel && (
            <p className="text-[13px] text-ink2">
              Tu {user.clubLevel.discountPercent}% de descuento se aplica automáticamente en el
              carrito.
            </p>
          )}
          <button type="button" className="btn btn-line mt-4" onClick={logout}>
            Salir
          </button>
          {env.mock && <p className="text-[13px] text-ink2">Prototipo: sesión de ejemplo.</p>}
        </>
      ) : (
        <form noValidate onSubmit={submit} className="grid gap-4">
          <p className="m-0 text-ink2">
            Ingresá con tu DNI. Te mandamos un código de 6 dígitos a tu email.
          </p>
          <label className="form-label">
            DNI
            <input
              className="field"
              inputMode="numeric"
              autoComplete="off"
              value={dni}
              disabled={Boolean(sentTo)}
              onChange={(e) => setDni(e.target.value)}
            />
          </label>
          {sentTo && (
            <label className="form-label">
              Código
              <input
                className="field"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              />
            </label>
          )}
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'Un momento…' : sentTo ? 'Ingresar' : 'Enviar código'}
          </button>
          {sentTo && !error && (
            <p className="msg" role="status">
              Te enviamos el código a {sentTo}.{' '}
              <button type="button" className="link" onClick={reset}>
                Cambiar DNI
              </button>
            </p>
          )}
          {error && (
            <p className="msg err" role="alert">
              {error}
            </p>
          )}
          {env.mock && (
            <p className="text-[13px] text-ink2">
              Prototipo: cualquier código de 6 dígitos funciona.
            </p>
          )}
        </form>
      )}
    </Sheet>
  );
}
