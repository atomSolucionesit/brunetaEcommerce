import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { env } from '@/config/env';
import { subscribeToCatalog } from '@/services/nexus';
import { queryKeys } from './queryKeys';

/** Escucha `club-catalog-updated` e invalida la caché del catálogo. Con el mock no conecta. */
export function useNexusRealtime() {
  const queryClient = useQueryClient();
  useEffect(
    () =>
      subscribeToCatalog(env.catalogSlug, {
        onCatalogUpdated: () => void queryClient.invalidateQueries({ queryKey: queryKeys.catalog }),
      }),
    [queryClient],
  );
}
