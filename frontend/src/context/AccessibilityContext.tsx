import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  AccessibilityContext,
  DEFAULT_A11Y_PREFS,
  type AccessibilityPreferences,
} from './accessibilityStore';

const STORAGE_KEY = 'student_power_a11y_prefs_v1';

function readInitialPrefs(): AccessibilityPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_A11Y_PREFS;
    const parsed = JSON.parse(raw) as Partial<AccessibilityPreferences>;
    return {
      reducedMotion: Boolean(parsed.reducedMotion),
      highContrast: Boolean(parsed.highContrast),
      fontScale:
        parsed.fontScale === 115 || parsed.fontScale === 130
          ? parsed.fontScale
          : 100,
      highlightLinks: Boolean(parsed.highlightLinks),
    };
  } catch {
    return DEFAULT_A11Y_PREFS;
  }
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<AccessibilityPreferences>(readInitialPrefs);
  const [toolbarOpen, setToolbarOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('a11y-reduced-motion', prefs.reducedMotion);
    root.classList.toggle('a11y-high-contrast', prefs.highContrast);
    root.classList.toggle('a11y-highlight-links', prefs.highlightLinks);
    root.style.fontSize = `${prefs.fontScale}%`;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }, [prefs]);

  const updatePref = useCallback(
    <K extends keyof AccessibilityPreferences>(
      key: K,
      value: AccessibilityPreferences[K],
    ) => {
      setPrefs((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const resetPrefs = useCallback(() => {
    setPrefs(DEFAULT_A11Y_PREFS);
  }, []);

  const value = useMemo(
    () => ({ prefs, toolbarOpen, setToolbarOpen, updatePref, resetPrefs }),
    [prefs, toolbarOpen, updatePref, resetPrefs],
  );

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
}
