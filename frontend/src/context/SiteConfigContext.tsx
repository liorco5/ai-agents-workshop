import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { fetchSiteConfig } from '../api/siteConfig';
import type { SiteConfigResponse } from '../types';
import {
  applySiteThemeVars,
  DEFAULT_SITE_CONFIG,
  SiteConfigContext,
} from './siteConfigStore';

export function SiteConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfigState] =
    useState<SiteConfigResponse>(DEFAULT_SITE_CONFIG);
  const [isLoading, setIsLoading] = useState(true);

  const setConfig = useCallback((next: SiteConfigResponse) => {
    setConfigState(next);
    applySiteThemeVars(next.theme);
  }, []);

  const refreshSiteConfig = useCallback(async () => {
    try {
      const live = await fetchSiteConfig();
      setConfig(live);
    } catch {
      applySiteThemeVars(DEFAULT_SITE_CONFIG.theme);
    } finally {
      setIsLoading(false);
    }
  }, [setConfig]);

  useEffect(() => {
    let active = true;
    applySiteThemeVars(DEFAULT_SITE_CONFIG.theme);
    fetchSiteConfig()
      .then((live) => {
        if (!active) return;
        setConfigState(live);
        applySiteThemeVars(live.theme);
      })
      .catch(() => {
        if (active) applySiteThemeVars(DEFAULT_SITE_CONFIG.theme);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({ config, isLoading, refreshSiteConfig, setConfig }),
    [config, isLoading, refreshSiteConfig, setConfig],
  );

  return (
    <SiteConfigContext.Provider value={value}>
      {children}
    </SiteConfigContext.Provider>
  );
}
