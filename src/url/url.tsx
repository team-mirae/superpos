import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";

/**
 * How superpos reads and writes the URL. The default uses the History API;
 * an app with a router passes an adapter that goes through the router.
 */
export interface UrlAdapter {
  /** Current location as `pathname + search + hash`. */
  get(): string;
  push(href: string): void;
  replace(href: string): void;
  subscribe(onChange: () => void): () => void;
}

const CHANGE = "superpos:urlchange";

export function historyAdapter(win: Window = window): UrlAdapter {
  return {
    get: () => win.location.pathname + win.location.search + win.location.hash,
    push(href) {
      win.history.pushState(null, "", href);
      win.dispatchEvent(new Event(CHANGE));
    },
    replace(href) {
      win.history.replaceState(null, "", href);
      win.dispatchEvent(new Event(CHANGE));
    },
    subscribe(onChange) {
      win.addEventListener("popstate", onChange);
      win.addEventListener(CHANGE, onChange);
      return () => {
        win.removeEventListener("popstate", onChange);
        win.removeEventListener(CHANGE, onChange);
      };
    },
  };
}

/** An in-memory adapter for tests and server rendering. */
export function memoryAdapter(initial = "/"): UrlAdapter & { history: string[] } {
  const listeners = new Set<() => void>();
  const history = [initial];
  const emit = () => listeners.forEach((l) => l());
  return {
    history,
    get: () => history[history.length - 1]!,
    push(href) {
      history.push(href);
      emit();
    },
    replace(href) {
      history[history.length - 1] = href;
      emit();
    },
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

const UrlContext = createContext<UrlAdapter | null>(null);
let defaultAdapter: UrlAdapter | null = null;

export function UrlProvider({ adapter, children }: { adapter: UrlAdapter; children: ReactNode }) {
  return <UrlContext.Provider value={adapter}>{children}</UrlContext.Provider>;
}

export function useUrlAdapter(): UrlAdapter {
  const ctx = useContext(UrlContext);
  if (ctx) return ctx;
  defaultAdapter ??= historyAdapter();
  return defaultAdapter;
}

/** The current URL, re-rendering when it changes. */
export function useLocation(): URL {
  const adapter = useUrlAdapter();
  const href = useSyncExternalStore(adapter.subscribe, adapter.get, adapter.get);
  return useMemo(() => new URL(href, "http://superpos.local"), [href]);
}

export function useNavigate(): (href: string, opts?: { replace?: boolean }) => void {
  const adapter = useUrlAdapter();
  return useCallback((href, opts) => (opts?.replace ? adapter.replace(href) : adapter.push(href)), [adapter]);
}

/** Converts a value to and from its URL text. `null` means absent. */
export interface Codec<T> {
  parse(text: string): T | null;
  format(value: T): string;
}

export const codecs = {
  string: { parse: (s) => s, format: (v) => v } as Codec<string>,
  int: {
    parse: (s) => (/^-?\d+$/.test(s) ? Number(s) : null),
    format: (v) => String(Math.trunc(v)),
  } as Codec<number>,
  /** One of a fixed set of values, e.g. a segmented control. */
  oneOf<const T extends string>(values: readonly T[]): Codec<T> {
    return { parse: (s) => ((values as readonly string[]).includes(s) ? (s as T) : null), format: (v) => v };
  },
  /** Comma-separated list. */
  list<T>(item: Codec<T>): Codec<T[]> {
    return {
      parse: (s) => s.split(",").filter(Boolean).map((x) => item.parse(decodeURIComponent(x))).filter((x): x is T => x !== null),
      format: (v) => v.map((x) => encodeURIComponent(item.format(x))).join(","),
    };
  },
  /** Sort as `column` or `-column` for descending. */
  sort<const C extends string>(columns: readonly C[]): Codec<Sort<C>> {
    return {
      parse(s) {
        const desc = s.startsWith("-");
        const column = desc ? s.slice(1) : s;
        return (columns as readonly string[]).includes(column) ? { column: column as C, direction: desc ? "desc" : "asc" } : null;
      },
      format: (v) => (v.direction === "desc" ? "-" : "") + v.column,
    };
  },
};

export interface Sort<C extends string = string> {
  column: C;
  direction: "asc" | "desc";
}

export interface SetOptions {
  /** Replace the history entry instead of adding one. Default: push. */
  replace?: boolean;
}

/** Builds an href from the current one with params set or removed (`null`). */
export function withParams(current: URL, changes: Record<string, string | null>): string {
  const next = new URL(current.href);
  for (const [k, v] of Object.entries(changes)) {
    if (v === null) next.searchParams.delete(k);
    else next.searchParams.set(k, v);
  }
  const search = next.searchParams.toString();
  return next.pathname + (search ? `?${search}` : "") + next.hash;
}

/**
 * A piece of view state kept in the URL query. The default value is left out
 * of the URL, so a clean URL means the default view.
 */
export function useUrlParam<T>(key: string, codec: Codec<T>, defaultValue: T): [T, (value: T, opts?: SetOptions) => void] {
  const loc = useLocation();
  const adapter = useUrlAdapter();
  const raw = loc.searchParams.get(key);
  const parsed = raw === null ? null : codec.parse(raw);
  const value = parsed === null ? defaultValue : parsed;
  const defaultText = codec.format(defaultValue);
  const set = useCallback(
    (next: T, opts?: SetOptions) => {
      const text = codec.format(next);
      // Read the URL at call time so consecutive sets don't overwrite each other.
      const href = withParams(new URL(adapter.get(), "http://superpos.local"), { [key]: text === defaultText ? null : text });
      if (opts?.replace) adapter.replace(href);
      else adapter.push(href);
    },
    [key, codec, adapter, defaultText],
  );
  return [value, set];
}

/**
 * Clears a set of params in one step: the "one click from cleared" for filters.
 * Returns how many of them are set, and the clear function.
 */
export function useClearParams(keys: readonly string[]): { active: number; clear: () => void } {
  const loc = useLocation();
  const adapter = useUrlAdapter();
  const active = keys.filter((k) => loc.searchParams.has(k)).length;
  const clear = useCallback(() => {
    const current = new URL(adapter.get(), "http://superpos.local");
    adapter.push(withParams(current, Object.fromEntries(keys.map((k) => [k, null]))));
  }, [adapter, keys.join(",")]); // keys is usually an inline array: compare by content
  return { active, clear };
}

/** Sort state in the URL (`?sort=-date`). */
export function useUrlSort<const C extends string>(
  columns: readonly C[],
  defaultSort: Sort<C>,
  key = "sort",
): [Sort<C>, (s: Sort<C>) => void] {
  const codec = useMemo(() => codecs.sort(columns), [columns.join(",")]);
  const [sort, setSort] = useUrlParam(key, codec, defaultSort);
  return [sort, useCallback((s: Sort<C>) => setSort(s, { replace: true }), [setSort])];
}
