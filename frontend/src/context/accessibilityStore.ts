import { createContext, useContext } from 'react';

export type FontScaleOption = 100 | 115 | 130;

export interface AccessibilityPreferences {
  reducedMotion: boolean;
  highContrast: boolean;
  fontScale: FontScaleOption;
  highlightLinks: boolean;
}

export const DEFAULT_A11Y_PREFS: AccessibilityPreferences = {
  reducedMotion: false,
  highContrast: false,
  fontScale: 100,
  highlightLinks: false,
};

export interface AccessibilityContextValue {
  prefs: AccessibilityPreferences;
  toolbarOpen: boolean;
  setToolbarOpen: (open: boolean) => void;
  updatePref: <K extends keyof AccessibilityPreferences>(
    key: K,
    value: AccessibilityPreferences[K],
  ) => void;
  resetPrefs: () => void;
}

export const AccessibilityContext = createContext<AccessibilityContextValue>({
  prefs: DEFAULT_A11Y_PREFS,
  toolbarOpen: false,
  setToolbarOpen: () => {},
  updatePref: () => {},
  resetPrefs: () => {},
});

export function useAccessibility(): AccessibilityContextValue {
  return useContext(AccessibilityContext);
}
