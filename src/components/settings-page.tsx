import { useEffect, useMemo, useState, type ReactNode } from "react";
import { zoneName } from "../format/format.js";
import { LANG_NAMES, LANGUAGE_SUGGESTION, LANGS, type Lang } from "../i18n/messages.js";
import { useSettings, useT, type Theme } from "../settings/settings.js";
import { Button } from "./buttons.js";
import { SearchSelect, Segmented } from "./choice.js";
import { Link } from "./shell.js";

/** A group of settings under a heading. Every setting on one page, none behind menus. */
export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="sp-settings-section">
      <h2>{title}</h2>
      <div className="sp-settings-rows">{children}</div>
    </section>
  );
}

/** `Dark | Light | System`. Dark is the default. */
export function ThemeSetting() {
  const { theme, set } = useSettings();
  const t = useT();
  return (
    <Segmented<Theme>
      label={t("theme")}
      value={theme}
      onChange={(v) => set({ theme: v })}
      options={[
        { value: "dark", label: t("themeDark") },
        { value: "light", label: t("themeLight") },
        { value: "system", label: t("themeSystem") },
      ]}
    />
  );
}

/** `English | 한국어 | 日本語`, each in its own language. */
export function LanguageSetting() {
  const { lang, set } = useSettings();
  const t = useT();
  return (
    <Segmented<Lang>
      label={t("language")}
      value={lang}
      onChange={(v) => set({ lang: v })}
      options={[
        { value: "en", label: LANG_NAMES.en },
        { value: "ko", label: LANG_NAMES.ko },
        { value: "ja", label: LANG_NAMES.ja },
      ]}
    />
  );
}

const BROWSER = "browser";

/** The browser's zone by default, overridable. A long list, so a searchable select. */
export function TimeZoneSetting() {
  const { timeZone, set, effectiveTimeZone } = useSettings();
  const t = useT();
  const options = useMemo(() => {
    const browser = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [browser, "UTC"];
    return [
      { value: BROWSER, label: t("timeZoneBrowser", { zone: `${browser}, ${zoneName(browser)}` }) },
      ...zones.map((z) => ({ value: z, label: `${z.replaceAll("_", " ")} (${zoneName(z)})` })),
    ];
  }, [t]);
  return (
    <SearchSelect
      label={t("timeZone")}
      options={options}
      value={timeZone ?? BROWSER}
      onChange={(v) => set({ timeZone: v === BROWSER ? null : v })}
      hint={`${effectiveTimeZone} · ${zoneName(effectiveTimeZone)}`}
    />
  );
}

/** Profile link and Sign out, for the Settings page (where mobile reaches them). */
export function AccountSettings({ name, profileHref, onSignOut }: { name: string; profileHref: string; onSignOut: () => void }) {
  const t = useT();
  return (
    <div className="sp-account-settings">
      <Link href={profileHref} className="sp-text-link">
        {name}
      </Link>
      <Button onClick={onSignOut}>{t("signOut")}</Button>
    </div>
  );
}

const TOAST_KEY = "superpos:language-toast";

/**
 * The one toast: on a first visit from a Korean or Japanese browser, offer to
 * switch language. It stays until accepted or dismissed, then never returns.
 */
export function LanguageToast() {
  const { lang, set } = useSettings();
  const [offer, setOffer] = useState<Exclude<Lang, "en"> | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(TOAST_KEY) || lang !== "en") return;
    } catch {
      return;
    }
    const browser = (navigator.languages?.[0] ?? navigator.language ?? "").toLowerCase();
    const match = (LANGS.filter((l) => l !== "en") as Exclude<Lang, "en">[]).find((l) => browser.startsWith(l));
    if (match) setOffer(match);
    // Only on first mount: a later language change is the person's own choice.
  }, []);

  if (!offer) return null;
  const done = () => {
    try {
      localStorage.setItem(TOAST_KEY, "done");
    } catch {
      /* ignore */
    }
    setOffer(null);
  };
  const text = LANGUAGE_SUGGESTION[offer];
  return (
    <div className="sp-toast" role="region" aria-label={text.offer} lang={offer}>
      <Button
        variant="brand"
        onClick={() => {
          set({ lang: offer });
          done();
        }}
      >
        {text.offer}
      </Button>
      <Button variant="quiet" onClick={done}>
        {text.dismiss}
      </Button>
    </div>
  );
}

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;700&family=Space+Mono:wght@400;700&family=Noto+Sans+KR:wght@300;400;800&family=Noto+Sans+JP:wght@300;400;800&display=swap";

/** Loads the four brand families at the weights in Typography. */
export function FontLinks() {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={FONT_HREF} precedence="default" />
    </>
  );
}
