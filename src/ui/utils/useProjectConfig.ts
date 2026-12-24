import { useEffect, useState } from 'react';
import type { FeaturamaClient } from '../../client';
import { FeaturamaError, FeaturamaErrorCode } from '../../errors';
import type { ProjectConfig } from '../../types';

const RETRY_INTERVAL = 5000;

/** `config` is null while loading and after a failure. `isSettled` tells the two apart. */
export function useProjectConfig(client: FeaturamaClient): { config: ProjectConfig | null; isSettled: boolean } {
  const [state, setState] = useState<{ client: FeaturamaClient; config: ProjectConfig | null } | null>(null);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () => {
      client.getConfig().then((config) => {
        if (active) setState({ client, config });
      }).catch((error: unknown) => {
        if (!active) return;
        // Use defaults silently.
        setState((current) => current?.client === client ? current : { client, config: null });
        const isOffline = error instanceof FeaturamaError
          && (error.code === FeaturamaErrorCode.NETWORK_ERROR || error.code === FeaturamaErrorCode.TIMEOUT);
        if (isOffline) timer = setTimeout(load, RETRY_INTERVAL);
      });
    };
    load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [client]);

  return state?.client === client
    ? { config: state.config, isSettled: true }
    : { config: null, isSettled: false };
}
