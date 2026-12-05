import { type MouseEvent, type ReactElement, type ReactNode } from "react";
import { lockupHorizontal, lockupHorizontalJa, lockupHorizontalKo, lockupHorizontalOnInk } from "../assets/logos.js";
import type { LucideIcon } from "../icons/define.js";
import { Settings as SettingsIcon } from "../icons/lucide.js";
import { useSettings, useT } from "../settings/settings.js";
import { useLocation, useNavigate } from "../url/url.js";
import { Glyph, cx } from "./icon.js";

const svgUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/**
 * The horizontal lockup, from the brand files as supplied. Light theme uses the
 * primary lockup (Korean or Japanese when the UI is in that language); dark uses
 * the on-ink lockup (red tile), since the red mark must never sit on ink.
 */
export function Logo({ alt = "Mirae Research" }: { alt?: string }) {
  const { lang } = useSettings();
  const light = lang === "ko" ? lockupHorizontalKo : lang === "ja" ? lockupHorizontalJa : lockupHorizontal;
  return (
    <span className="sp-logo">
      <img className="sp-logo-light" src={svgUri(light)} alt={alt} />
      <img className="sp-logo-dark" src={svgUri(lockupHorizontalOnInk)} alt={alt} />
    </span>
  );
}

export interface LinkRenderProps {
  href: string;
  className: string;
  "aria-current"?: "page";
  children: ReactNode;
}

/** Renders links through the app's router. Default: an <a> that navigates via the URL adapter. */
export type RenderLink = (props: LinkRenderProps) => ReactElement;

export function Link({ href, className, children, ...rest }: LinkRenderProps) {
  const navigate = useNavigate();
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return; // external
    e.preventDefault();
    navigate(href);
  };
  return (
    <a href={href} className={className} onClick={onClick} {...rest}>
      {children}
    </a>
  );
}

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/**
 * Top-level sections. At most four: on mobile they become bottom tabs, and
 * Settings is the fifth. Deeper levels become tabs on the page itself.
 */
export type Nav = readonly [NavItem] | readonly [NavItem, NavItem] | readonly [NavItem, NavItem, NavItem] | readonly [NavItem, NavItem, NavItem, NavItem];

export interface Account {
  /** The person's name, linking to their profile. */
  name: string;
  profileHref: string;
  settingsHref: string;
  onSignOut: () => void;
}

export interface AppShellProps {
  nav: Nav;
  account: Account;
  children: ReactNode;
  /** Replaces the lockup in the sidebar and mobile header. */
  brand?: ReactNode;
  renderLink?: RenderLink;
}

function isCurrent(pathname: string, href: string) {
  const path = href.split(/[?#]/)[0]!;
  return path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(path + "/");
}

/**
 * The app frame. Desktop: a sidebar that ends, below a hairline, with the
 * person's name, Settings and Sign out. Mobile: a header and a bottom tab bar
 * with Settings as a tab. No hamburger, no drawer, no avatar menu.
 */
export function AppShell({ nav, account, children, brand, renderLink }: AppShellProps) {
  const t = useT();
  const { pathname } = useLocation();
  const L: RenderLink = renderLink ?? ((p) => <Link {...p} />);
  const cur = (href: string) => (isCurrent(pathname, href) ? ({ "aria-current": "page" } as const) : {});
  const logo = brand ?? <Logo />;

  return (
    <div className="sp-shell">
      <a className="sp-skip" href="#sp-main">
        {t("skipToContent")}
      </a>
      <aside className="sp-sidebar">
        <div className="sp-sidebar-brand">{logo}</div>
        <nav aria-label={t("navigation")} className="sp-sidebar-nav">
          {nav.map((item) => (
            <L key={item.href} href={item.href} className="sp-nav-item" {...cur(item.href)}>
              <Glyph icon={item.icon} />
              <span>{item.label}</span>
            </L>
          ))}
        </nav>
        <nav aria-label={t("account")} className="sp-sidebar-account">
          <L href={account.profileHref} className="sp-nav-item" {...cur(account.profileHref)}>
            <span className="sp-account-name">{account.name}</span>
          </L>
          <L href={account.settingsHref} className="sp-nav-item" {...cur(account.settingsHref)}>
            <Glyph icon={SettingsIcon} />
            <span>{t("settings")}</span>
          </L>
          <button type="button" className="sp-nav-item" onClick={account.onSignOut}>
            <span>{t("signOut")}</span>
          </button>
        </nav>
      </aside>
      <header className="sp-mobile-header">{logo}</header>
      <main className="sp-main" id="sp-main" tabIndex={-1}>
        {children}
      </main>
      <nav aria-label={t("navigation")} className={cx("sp-tabbar")} data-count={nav.length + 1}>
        {nav.map((item) => (
          <L key={item.href} href={item.href} className="sp-tabbar-item" {...cur(item.href)}>
            <Glyph icon={item.icon} size={20} />
            <span>{item.label}</span>
          </L>
        ))}
        <L href={account.settingsHref} className="sp-tabbar-item" {...cur(account.settingsHref)}>
          <Glyph icon={SettingsIcon} size={20} />
          <span>{t("settings")}</span>
        </L>
      </nav>
    </div>
  );
}

/** A page's title row: heading plus visible actions. */
export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <div className="sp-page-header">
      <h1>{title}</h1>
      {actions && <div className="sp-page-actions">{actions}</div>}
    </div>
  );
}
