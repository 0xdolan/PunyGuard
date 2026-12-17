import { normalizeHex } from '@/lib/color';

export interface PunyGuardSettings {
  enabled: boolean;
  theme: 'system' | 'light' | 'dark';
  showSafeDomains: boolean;
  scanIframes: boolean;
  badgeEnabled: boolean;
  /** Paint the IDN links and domain names found on the page. */
  highlightEnabled: boolean;
  /** `#rrggbb` */
  highlightColor: string;
}

export const DEFAULT_SETTINGS: PunyGuardSettings = {
  enabled: true,
  theme: 'system',
  showSafeDomains: false,
  scanIframes: true,
  badgeEnabled: true,
  highlightEnabled: true,
  highlightColor: '#ffd60a',
};

const KEY = 'punyguard.settings';

// Safari and some Chromium forks may not expose sync storage; fall back to local.
const area = () => browser.storage.sync ?? browser.storage.local;

function withDefaults(stored: unknown): PunyGuardSettings {
  const settings = { ...DEFAULT_SETTINGS, ...(stored as Partial<PunyGuardSettings> | undefined) };
  settings.highlightColor =
    normalizeHex(settings.highlightColor) ?? DEFAULT_SETTINGS.highlightColor;
  return settings;
}

export async function getSettings(): Promise<PunyGuardSettings> {
  const data = await area().get(KEY);
  return withDefaults(data[KEY]);
}

export async function saveSettings(patch: Partial<PunyGuardSettings>): Promise<PunyGuardSettings> {
  const current = await getSettings();
  const next = { ...current, ...patch };
  await area().set({ [KEY]: next });
  return next;
}

/** Call `listener` whenever the settings change in any extension page. */
export function watchSettings(listener: (settings: PunyGuardSettings) => void) {
  browser.storage.onChanged.addListener((changes) => {
    if (changes[KEY]) listener(withDefaults(changes[KEY].newValue));
  });
}
