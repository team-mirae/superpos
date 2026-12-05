import { useCallback, useEffect, useRef, type ReactElement, type ReactNode } from "react";
import { ArrowDown, ArrowUp } from "../icons/lucide.js";
import { useFormat, useT } from "../settings/settings.js";
import { codecs, useClearParams, useUrlParam, type Sort } from "../url/url.js";
import { Button } from "./buttons.js";
import { EmptyState, type EmptyStateProps } from "./feedback.js";
import { Glyph } from "./icon.js";
import { ScrollRow } from "./choice.js";

export interface Column<Row, C extends string = string> {
  key: C;
  header: string;
  /** Cell content. Default: `String(row[key])`. */
  cell?: (row: Row) => ReactNode;
  /** Figures: right-aligned with tabular numerals. */
  numeric?: boolean;
  sortable?: boolean;
  /** Accessible name only, for a column of row actions with a visually empty header. */
  hideHeader?: boolean;
}

export interface TableProps<Row, C extends string, S extends C = C> {
  /** Accessible name of the table. */
  label: string;
  columns: readonly Column<Row, C>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  /** Controlled sort; use `useUrlSort` to keep it in the URL. */
  sort?: Sort<S>;
  /** Called only for columns marked `sortable`; keep those keys within `S`. */
  onSortChange?: (sort: Sort<S>) => void;
  /** Data is loading: controls stay usable, the data area shows placeholder rows. */
  loading?: boolean;
  /** Required. Why it's empty and the next step. */
  empty: EmptyStateProps;
  /** Rendered under the table, typically `<LoadMore>`. */
  footer?: ReactNode;
  /** Feedback about the table's data, shown at its top. */
  notice?: ReactNode;
}

export function Table<Row, const C extends string, const S extends C = C>({
  label,
  columns,
  rows,
  rowKey,
  sort,
  onSortChange,
  loading = false,
  empty,
  footer,
  notice,
}: TableProps<Row, C, S>) {
  const t = useT();
  return (
    <div className="sp-table-wrap">
      {notice}
      <div className="sp-table-scroll">
        <table className="sp-table" aria-label={label} aria-busy={loading || undefined}>
          <thead>
            <tr>
              {columns.map((col) => {
                const sorted = (sort?.column as string | undefined) === col.key ? sort!.direction : null;
                const ariaSort = sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : col.sortable ? "none" : undefined;
                return (
                  <th key={col.key} scope="col" aria-sort={ariaSort} data-numeric={col.numeric || undefined}>
                    {col.sortable && onSortChange ? (
                      <button
                        type="button"
                        className="sp-sort"
                        onClick={() =>
                          onSortChange({ column: col.key as S, direction: sorted === "asc" ? "desc" : sorted === "desc" ? "asc" : col.numeric ? "desc" : "asc" })
                        }
                      >
                        <span>{col.header}</span>
                        {sorted && <Glyph icon={sorted === "asc" ? ArrowUp : ArrowDown} />}
                        <span className="sp-visually-hidden">
                          {sorted ? `, ${t(sorted === "asc" ? "sortAscending" : "sortDescending")}` : `, ${t("sortBy", { column: col.header })}`}
                        </span>
                      </button>
                    ) : col.hideHeader ? (
                      <span className="sp-visually-hidden">{col.header}</span>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading && rows.length === 0
              ? Array.from({ length: 8 }, (_, r) => (
                  <tr key={r} className="sp-placeholder-row" aria-hidden="true">
                    {columns.map((c, i) => (
                      <td key={c.key} data-numeric={c.numeric || undefined}>
                        <span className="sp-placeholder-bar" style={{ width: `${45 + ((r * 7 + i * 13) % 45)}%` }} />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr key={rowKey(row)}>
                    {columns.map((col) => (
                      <td key={col.key} data-numeric={col.numeric || undefined}>
                        {col.cell ? col.cell(row) : String((row as Record<string, unknown>)[col.key] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {loading && rows.length === 0 && (
        <span className="sp-visually-hidden" role="status">
          {t("loading")}
        </span>
      )}
      {!loading && rows.length === 0 && <EmptyState {...empty} />}
      {rows.length > 0 && footer}
    </div>
  );
}

export interface FilterBarProps {
  /** Filter controls: segmented controls, a search field, a date range. */
  children: ReactNode;
  /** URL params the filters use. When any is set, `Clear filters` appears. */
  params: readonly string[];
  label?: string;
}

/** `Clear filters`: removes the given URL params in one click. Renders nothing when none is set. */
export function ClearFiltersButton({ params }: { params: readonly string[] }) {
  const t = useT();
  const { active, clear } = useClearParams(params);
  return active > 0 ? <Button onClick={clear}>{t("clearFilters")}</Button> : null;
}

/** A visible bar above a table. No filter popovers in column headers. */
export function FilterBar({ children, params, label }: FilterBarProps) {
  return (
    <div className="sp-filter-bar">
      <ScrollRow {...(label ? { label } : {})}>
        {children}
        <ClearFiltersButton params={params} />
      </ScrollRow>
    </div>
  );
}

/** How many rows are loaded, kept in the URL (`?n=150`). */
export function useLoadedCount(step = 50, param = "n"): [number, (n: number) => void] {
  const [n, setN] = useUrlParam(param, codecs.int, step);
  return [Math.max(step, n), useCallback((next: number) => setN(next, { replace: true }), [setN])];
}

export interface LoadMoreProps {
  loaded: number;
  /** Always shown. */
  total: number;
  /** Batch size. Default 50. */
  step?: number;
  onLoadMore: () => void;
  /** A batch is in flight; further requests are ignored until it lands. */
  loading?: boolean;
}

function isMac() {
  return typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}

function atPageEnd() {
  const doc = document.documentElement;
  return window.innerHeight + window.scrollY >= doc.scrollHeight - 2;
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName));
}

/**
 * `Show 50 more (1,234 left)` with the total always shown. Space at the end of
 * the page loads the next batch; holding Alt (Option) while scrolling keeps
 * loading. Pair with `useLoadedCount` so the count is in the URL.
 */
export function LoadMore({ loaded, total, step = 50, onLoadMore, loading = false }: LoadMoreProps): ReactElement {
  const t = useT();
  const f = useFormat();
  const left = Math.max(0, total - loaded);
  const next = Math.min(step, left);
  const busy = useRef(loading);
  busy.current = loading;
  const load = useRef(onLoadMore);
  load.current = onLoadMore;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (left === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (!atPageEnd()) return;
      e.preventDefault();
      if (!busy.current) load.current();
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.altKey || e.deltaY <= 0 || busy.current) return;
      const el = ref.current;
      if (!el) return;
      // Load while the button is within a screen of the viewport.
      if (el.getBoundingClientRect().top < window.innerHeight * 2) {
        busy.current = true;
        load.current();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
    };
  }, [left]);

  return (
    <div className="sp-load-more" ref={ref}>
      <span className="sp-load-more-count" aria-live="polite">
        {left === 0 ? t("allShown", { total: f.number(total) }) : t("showingOf", { loaded: f.number(loaded), total: f.number(total) })}
      </span>
      {left > 0 && (
        <span className="sp-tip">
          <button type="button" className="sp-button" data-variant="default" onClick={onLoadMore} disabled={loading} aria-describedby="sp-load-more-hint">
            <span>{t("showMore", { count: f.number(next), left: f.number(left) })}</span>
          </button>
          <span role="tooltip" id="sp-load-more-hint" className="sp-tip-text">
            {t("loadMoreHint", { alt: isMac() ? "Option" : "Alt" })}
          </span>
        </span>
      )}
    </div>
  );
}

