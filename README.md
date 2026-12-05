# superpos

Mirae Research's React/TypeScript UI framework. The name comes from superposition: it shows everything at once.

superpos implements the [Interface guideline](https://github.com/team-mirae/team-mirae/blob/main/guidelines/06-Interface.md). Its aim is that an app built with it follows the rules by default and has to fight the API to break them: no modals, no dropdowns where the options fit, no toggles, no hidden actions, all view state in the URL.

- React 19 and TypeScript. No runtime dependencies: `react` and `react-dom` are peer dependencies.
- Design tokens and logos are generated from the brand repo, not copied by hand.
- Lucide icons, drawn with square caps and mitred joins.
- English, 한국어 and 日本語.
- Dark by default.

## Install

```sh
npm install @team-mirae/superpos
```

```tsx
import "@team-mirae/superpos/superpos.css";
import { AppShell, FontLinks, LanguageToast, SettingsProvider, icons } from "@team-mirae/superpos";

export function Root() {
  return (
    <SettingsProvider>
      <FontLinks />
      <AppShell
        nav={[{ href: "/invoices", label: "Invoices", icon: icons.FileText }]}
        account={{ name: "Jiwoo Park", profileHref: "/me", settingsHref: "/settings", onSignOut }}
      >
        <Routes />
        <LanguageToast />
      </AppShell>
    </SettingsProvider>
  );
}
```

URL state uses the History API by default. If you use a router, pass a `UrlAdapter` through `<UrlProvider>` and a `renderLink` to `AppShell`.

## How each rule is enforced

| Guideline | superpos |
| --- | --- |
| Show the options | `Segmented` / `UrlSegmented` take two or more options and show them all. `SearchSelect` is the only select, and warns when it has 8 options or fewer. `ScrollRow` keeps a row on one line, scrolls it sideways and fades the cut edge. Lint rule: `superpos/no-select`. |
| Actions visible | There is no Menu or context-menu component. Lint rule: `superpos/no-hidden-actions` (`onContextMenu`). |
| Stateless | No Modal, Switch, Wizard or chord API exists. `Button` takes text only, and there is no toggle variant. `ActionToggle` requires `actions: { turnOn, turnOff }` and always shows the next action. An open in-place confirmation is kept in the URL (`?confirm=`). |
| Navigation | `AppShell`: a sidebar on desktop, and a bottom tab bar on mobile with Settings as one of the tabs. Its `nav` type allows 1–4 sections, so there are never more than 5 tabs. The account area (name, Settings, Sign out) is always visible. There is no hamburger or avatar menu. |
| Icons have tooltips | `Icon` and `IconButton` require `label`, which becomes the tooltip (on hover and focus), the `aria-label` and the visible label on touch screens. `shortcut` adds "· /" to the tooltip. They only accept superpos's Lucide icons (a branded type), so icon sets can't be mixed. Lint rule: `superpos/icon-needs-label` (also flags a bare `<svg>`). |
| Editing | `AutosaveField` saves on change and blur, and `SaveStatus` shows "Saving…", "Saved 12:04" or the error with Retry. The inline variant edits a value in place. No modal exists. Lint rule: `superpos/no-modal` (`<dialog>`, `role="dialog"`, `alert/confirm/prompt`). |
| Validation | `Field` with `rules` shows them before typing and ticks them off live. `error` is for what a rule can't express. `AutosaveField` doesn't save a value that breaks a rule, and its status says so. |
| Destructive actions | `DestructiveButton` requires `confirm` ("Delete invoice?"), turns into `Delete invoice? [Yes] [No]` in place, focuses No, and cancels on Escape. |
| Feedback | `InlineNotice` sits where you place it and stays until resolved or dismissed. There is no general Toast. `LanguageToast` is the one toast. |
| Tables | `Table` requires `empty: { reason, action }`. Sortable headers show their direction. `numeric` columns are right-aligned with tabular figures. `FilterBar` includes `Clear filters`. |
| Long lists | `LoadMore` shows `Show 50 more (1,234 left)` with the total. Space at the page end and Alt (Option) + scroll load more. `useLoadedCount` keeps `?n=` in the URL. |
| Loading | `Table` with `loading` shows placeholder rows while the header and filters stay usable. `PlaceholderRows` does the same elsewhere. There is no spinner. |
| Empty states | `EmptyState` requires `reason` and `action`. It takes no illustration prop. |
| State in the URL | `useUrlParam` with codecs (`string`, `int`, `oneOf`, `list`, `sort`), plus `useUrlSort`, `useClearParams`, `Tabs`/`useTab`, `UrlSegmented` and `useLoadedCount`. A default value is left out of the URL. |
| Keyboard | `shortcut` props appear in tooltips and `aria-keyshortcuts`. Segmented controls use arrow keys. Every action is a visible control first. |
| Density | Rows and controls are 32px; tables use `body-small`. |
| Theme | `SettingsProvider` defaults to dark. `ThemeSetting` offers `Dark \| Light \| System`. In dark, `brand` is used only as a fill (brand-toned icons fall back to `text`). |
| Language | `LanguageSetting` offers `English \| 한국어 \| 日本語`. `defineMessages` makes a missing translation a type error. |
| Dates, times, numbers | `formatDate` (yyyy-mm-dd), `formatTime` (24-hour, optional seconds, `showZone` → "14:05 KST"), `formatWeekday` (Mon, 월, 月), `startOfWeek` (Monday) and `formatNumber`; `useFormat()` binds them to the person's settings. `TimeZoneSetting` follows the browser's zone by default. Lint rule: `superpos/no-adhoc-date-format`. |
| Brand | CSS uses only token variables: radius tokens, 1px `line` hairlines, no shadows, gradients or blur (checked by tests). Lint rule: `superpos/no-raw-color` in `style`. |
| Accessibility | Visible focus rings. Tests check contrast against the tokens in both themes, including the ≥3:1 control borders (`line` is decorative only). |

### Things types and lint can't enforce

- **Wizards and modes in app logic.** superpos offers no API for them, but an app can still build its own.
- **Where feedback goes.** `InlineNotice` stays until dismissed, but only the app knows the cause it belongs next to.
- **Icon-only versus icon with text.** Both are allowed. The guideline prefers visible text, and the docs say so.

## ESLint

```js
// eslint.config.js
import superpos from "@team-mirae/superpos/eslint";

export default [superpos.configs.recommended];
```

ESLint ≥9 is an optional peer dependency. For TypeScript sources, add a TS parser.

## Developing

```sh
npm install
npm run brand:sync   # copy tokens.json and logos from ~/Projects/team-mirae (TEAM_MIRAE_REPO to override)
npm run css          # regenerate src/styles/tokens.css from tokens.json
npm run icons        # regenerate the Lucide icon module from lucide-static
npm run typecheck    # includes test/types.check.tsx: the API rules as @ts-expect-error cases
npm test
npm run playground   # http://localhost:5199 (mobile preview at /mobile.html)
npm run build
```

Never edit `src/tokens/tokens.json`, `src/styles/tokens.css`, `src/assets/logos.ts` or `src/icons/lucide.ts` by hand. They are generated.

## Licence

MIT © Mirae Research. Lucide icons are under the ISC licence; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The Mirae Research logos are trademarks of Mirae Research and are not covered by the MIT licence.
