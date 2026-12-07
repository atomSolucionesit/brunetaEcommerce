import { useMutation } from '@tanstack/react-query';
import { env } from '@/config/env';
import { authService } from '@/services/nexus';
import { useSessionStore } from '@/stores/session.store';

/** Ingreso con DNI + código por email (Flujo A). */
export function useCustomerAuth() {
  const { user, sessionToken, setSession, logout } = useSessionStore();

  const sendCode = useMutation({
    mutationFn: (documentNumber: string) =>
      authService.sendAuthCode(env.catalogSlug, { documentNumber }),
  });

  const verifyCode = useMutation({
    mutationFn: (body: { documentNumber: string; code: string }) =>
      authService.verifyAuthCode(env.catalogSlug, body),
    onSuccess: (res) => setSession(res.sessionToken, res.user),
  });

  return { user, sessionToken, isLoggedIn: Boolean(sessionToken), sendCode, verifyCode, logout };
}
