import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AuthUser } from '@/types/nexus.dto';

interface SessionState {
  /** Token cms1 del Flujo A (Authorization: Bearer). */
  sessionToken: string | null;
  user: AuthUser | null;
  setSession: (sessionToken: string, user: AuthUser) => void;
  logout: () => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      sessionToken: null,
      user: null,
      setSession: (sessionToken, user) => set({ sessionToken, user }),
      logout: () => set({ sessionToken: null, user: null }),
    }),
    { name: 'brunetta-session', storage: createJSONStorage(() => localStorage) },
  ),
);
