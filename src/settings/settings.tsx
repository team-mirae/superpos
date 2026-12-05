import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { browserTimeZone, formatDate, formatDateTime, formatNumber, formatTime, type TimeOptions } from "../format/format.js";
import { builtinMessages, LANGS, render, type BuiltinKey, type Lang, type Message } from "../i18n/messages.js";

export const THEMES = ["dark", "light", "system"] as const;
export type Theme = (typeof THEMES)[number];

/**
 * Personal preferences. These are settings, not view state: they persist per
 * browser and are changed only on the Settings page.
 */
export interface Settings {
  theme: Theme;
  lang: Lang;
  /** IANA zone, or null to follow the browser. */
  timeZone: string | null;
}

export const DEFAULT_SETTINGS: Settings = { theme: "dark", lang: "en", timeZone: null };

const STORAGE_KEY = "superpos:settings";

interface SettingsContextValue extends Settings {
  set(patch: Partial<Settings>): void;
  /** The zone in effect: the chosen one or the browser's. */
  effectiveTimeZone: string;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function load(): Settings {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const s = JSON.parse(raw) as Partial<Settings>;
    return {
      theme: THEMES.includes(s.theme as Theme) ? (s.theme as Theme) : DEFAULT_SETTINGS.theme,
      lang: LANGS.includes(s.lang as Lang) ? (s.lang as Lang) : DEFAULT_SETTINGS.lang,
      timeZone: typeof s.timeZone === "string" ? s.timeZone : null,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export interface SettingsProviderProps {
  children: ReactNode;
  /** Overrides for tests or server rendering; skips localStorage when given. */
  initial?: Partial<Settings>;
  /** Element that receives `data-sp-theme` and `lang`. Default: <html>. */
  root?: HTMLElement | null;
}

export function SettingsProvider({ children, initial, root }: SettingsProviderProps) {
  const [settings, setSettings] = useState<Settings>(() => (initial ? { ...DEFAULT_SETTINGS, ...initial } : load()));

  const set = useCallback(
    (patch: Partial<Settings>) =>
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        if (!initial) {
          try {
            globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next));
          } catch {
            /* storage unavailable: settings last for this visit */
          }
        }
        return next;
      }),
    [initial],
  );

  useEffect(() => {
    const el = root ?? (typeof document !== "undefined" ? document.documentElement : null);
    if (!el) return;
    el.setAttribute("data-sp-theme", settings.theme);
    el.setAttribute("lang", settings.lang);
  }, [settings.theme, settings.lang, root]);

  const value = useMemo<SettingsContextValue>(
    () => ({ ...settings, set, effectiveTimeZone: settings.timeZone ?? browserTimeZone() }),
    [settings, set],
  );
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

const FALLBACK: SettingsContextValue = {
  ...DEFAULT_SETTINGS,
  set() {
    throw new Error("superpos: wrap the app in <SettingsProvider> to change settings");
  },
  get effectiveTimeZone() {
    return browserTimeZone();
  },
};

export function useSettings(): SettingsContextValue {
  return useContext(SettingsContext) ?? FALLBACK;
}

/** superpos's own strings in the current language. */
export function useT(): (key: BuiltinKey, vars?: Record<string, string | number>) => string {
  const { lang } = useSettings();
  return useCallback((key, vars) => render(builtinMessages[lang][key], vars), [lang]);
}

/** An app's messages (from `defineMessages`) in the current language. */
export function useMessages<K extends string>(
  messages: Record<Lang, Record<K, Message>>,
): (key: K, vars?: Record<string, string | number>) => string {
  const { lang } = useSettings();
  return useCallback((key, vars) => render(messages[lang][key], vars), [lang, messages]);
}

/** Formatters bound to the person's language and time zone. */
export function useFormat() {
  const { lang, effectiveTimeZone } = useSettings();
  return useMemo(
    () => ({
      date: (v: Date | number | string) => formatDate(v, { timeZone: effectiveTimeZone }),
      time: (v: Date | number | string, o: Omit<TimeOptions, "timeZone"> = {}) => formatTime(v, { ...o, timeZone: effectiveTimeZone }),
      dateTime: (v: Date | number | string, o: Omit<TimeOptions, "timeZone"> = {}) =>
        formatDateTime(v, { ...o, timeZone: effectiveTimeZone }),
      number: (n: number, o?: Intl.NumberFormatOptions) => formatNumber(n, lang, o),
      lang,
      timeZone: effectiveTimeZone,
    }),
    [lang, effectiveTimeZone],
  );
}
