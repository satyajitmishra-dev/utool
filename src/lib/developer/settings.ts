// src/lib/developer/settings.ts

export interface DeveloperSettingsState {
  fontSize: number; // in pixels (e.g. 12, 14, 16)
  indentSize: number; // default formatting space indentation
  wordWrap: boolean;
  clearOnSwitch: boolean;
  historyLimit: number;
}

const SETTINGS_KEY = "utool_developer_settings";

const DEFAULT_SETTINGS: DeveloperSettingsState = {
  fontSize: 14,
  indentSize: 2,
  wordWrap: true,
  clearOnSwitch: false,
  historyLimit: 50
};

export function getDeveloperSettings(): DeveloperSettingsState {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveDeveloperSettings(settings: Partial<DeveloperSettingsState>): DeveloperSettingsState {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const current = getDeveloperSettings();
    const updated = { ...current, ...settings };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return DEFAULT_SETTINGS;
  }
}
