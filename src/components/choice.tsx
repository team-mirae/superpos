import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useT } from "../settings/settings.js";
import { codecs, useLocation, useNavigate, useUrlParam, withParams } from "../url/url.js";
import { devWarn } from "./dev.js";
import { cx } from "./icon.js";

export interface Option<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string> {
  /** Accessible name of the group ("Status", "Billing period"). */
  label: string;
  /** Every option is visible. A two-value setting names both (`On | Off`). */
  options: readonly [Option<T>, Option<T>, ...Option<T>[]];
  value: T;
  onChange: (value: T) => void;
  /** `brand` marks the one active control in view with a red fill. */
  emphasis?: "default" | "brand";
  /** Show the group label before the options. Default true. */
  showLabel?: boolean;
}

/** A few exclusive options, all visible. Arrow keys move between them. */
export function Segmented<T extends string>({ label, options, value, onChange, emphasis = "default", showLabel = true }: SegmentedProps<T>) {
  const id = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + options.length) % options.length;
    onChange(options[next]!.value);
    refs.current[next]?.focus();
  };
  return (
    <div className="sp-segmented-wrap">
      {showLabel && (
        <span className="sp-label" id={id}>
          {label}
        </span>
      )}
      <div className="sp-segmented" role="radiogroup" {...(showLabel ? { "aria-labelledby": id } : { "aria-label": label })} data-emphasis={emphasis}>
        {options.map((o, i) => {
          const checked = o.value === value;
          return (
            <button
              key={o.value}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              className="sp-segment"
              onClick={() => onChange(o.value)}
              onKeyDown={(e) => onKey(e, i)}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A segmented control whose choice lives in the URL (`?status=draft`). */
export function UrlSegmented<const T extends string>({
  param,
  defaultValue,
  ...props
}: Omit<SegmentedProps<T>, "value" | "onChange"> & { param: string; defaultValue: T }) {
  const values = props.options.map((o) => o.value);
  const codec = useMemo(() => codecs.oneOf(values), [values.join(",")]);
  const [value, setValue] = useUrlParam(param, codec, defaultValue);
  return <Segmented {...props} value={value} onChange={(v) => setValue(v)} />;
}

/**
 * One line that scrolls sideways when it doesn't fit, with a fade at each cut
 * edge. Never collapses into a menu.
 */
export function ScrollRow({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const t = useT();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setEdges({ start: el.scrollLeft > 1, end: el.scrollLeft < max - 1 });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(el);
    for (const c of Array.from(el.children)) ro?.observe(c);
    return () => {
      el.removeEventListener("scroll", update);
      ro?.disconnect();
    };
  }, []);
  return (
    <div
      ref={ref}
      className={cx("sp-scroll-row", className)}
      data-fade-start={edges.start || undefined}
      data-fade-end={edges.end || undefined}
      role={label ? "group" : undefined}
      aria-label={label}
    >
      {children}
      {(edges.start || edges.end) && (
        <span className="sp-visually-hidden">
          {[edges.start && t("moreLeft"), edges.end && t("moreRight")].filter(Boolean).join(". ")}
        </span>
      )}
    </div>
  );
}

export interface TabsProps<T extends string> {
  label: string;
  tabs: readonly [Option<T>, ...Option<T>[]];
  /** URL query key. Default `tab`. */
  param?: string;
  defaultValue: T;
}

/**
 * Page tabs, kept in the URL (`?tab=entries`). Rendered as links so each tab
 * can be opened, bookmarked and reloaded. Returns the active value via `useTab`.
 */
export function Tabs<const T extends string>({ label, tabs, param = "tab", defaultValue }: TabsProps<T>) {
  const loc = useLocation();
  const navigate = useNavigate();
  const values = tabs.map((t) => t.value);
  const codec = useMemo(() => codecs.oneOf(values), [values.join(",")]);
  const [active] = useUrlParam(param, codec, defaultValue);
  return (
    <ScrollRow className="sp-tabs">
      <nav aria-label={label} className="sp-tabs-inner">
        {tabs.map((tab) => {
          const href = withParams(loc, { [param]: tab.value === defaultValue ? null : tab.value });
          return (
            <a
              key={tab.value}
              href={href}
              className="sp-tab"
              aria-current={tab.value === active ? "page" : undefined}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                navigate(href);
              }}
            >
              {tab.label}
            </a>
          );
        })}
      </nav>
    </ScrollRow>
  );
}

export function useTab<const T extends string>(values: readonly T[], defaultValue: T, param = "tab"): T {
  const codec = useMemo(() => codecs.oneOf(values), [values.join(",")]);
  return useUrlParam(param, codec, defaultValue)[0];
}

export interface SearchSelectProps<T extends string> {
  label: string;
  /**
   * For long or data-sized lists only (countries, time zones, accounts). If the
   * options fit on screen, use `<Segmented>`.
   */
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  placeholder?: string;
  /** Rendered under the field, e.g. what the current value means. */
  hint?: string;
}

const FEW_OPTIONS = 8;

/** The only select in superpos: a searchable list for long data. */
export function SearchSelect<T extends string>({ label, options, value, onChange, placeholder, hint }: SearchSelectProps<T>) {
  const t = useT();
  const id = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const selected = options.find((o) => o.value === value);

  if (options.length > 0 && options.length <= FEW_OPTIONS)
    devWarn(`SearchSelect "${label}" has ${options.length} options. They fit on screen: use <Segmented> instead.`);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q)) : options;
  }, [options, query]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView?.({ block: "nearest" });
  }, [active]);

  const choose = (o: Option<T>) => {
    onChange(o.value);
    setQuery("");
    setOpen(false);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, matches.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && open && matches[active]) {
      e.preventDefault();
      choose(matches[active]!);
    } else if (e.key === "Escape") {
      setOpen(false);
      setQuery("");
    }
  };

  return (
    <div className="sp-field">
      <label className="sp-field-label" htmlFor={`${id}-input`}>
        {label}
      </label>
      <div className="sp-search-select">
        <input
          id={`${id}-input`}
          className="sp-input"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `${id}-opt-${active}` : undefined}
          aria-describedby={`${id}-hint`}
          value={open ? query : (selected?.label ?? "")}
          placeholder={placeholder ?? t("search")}
          onFocus={() => {
            setOpen(true);
            setActive(Math.max(0, matches.findIndex((o) => o.value === value)));
          }}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onKeyDown={onKey}
        />
        {open && (
          <ul className="sp-listbox" role="listbox" id={`${id}-list`} ref={listRef} aria-label={label}>
            {matches.length === 0 ? (
              <li className="sp-listbox-empty">{t("noMatches", { query })}</li>
            ) : (
              matches.map((o, i) => (
                <li
                  key={o.value}
                  id={`${id}-opt-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={o.value === value}
                  data-active={i === active || undefined}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(o)}
                >
                  {o.label}
                </li>
              ))
            )}
          </ul>
        )}
      </div>
      <span className="sp-field-hint" id={`${id}-hint`}>
        {hint ?? t("searchCount", { count: options.length })}
      </span>
    </div>
  );
}
