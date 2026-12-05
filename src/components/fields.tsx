import { useCallback, useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { parseDate } from "../format/format.js";
import { Check, Search, X } from "../icons/lucide.js";
import { useFormat, useT } from "../settings/settings.js";
import { Glyph, cx } from "./icon.js";

/** A constraint shown under a field before anyone types, ticked off live. */
export interface Rule {
  /** Short and specific: "8+ characters", "a number". */
  label: string;
  test: (value: string) => boolean;
}

export const rules = {
  minLength: (n: number, label = `${n}+ characters`): Rule => ({ label, test: (v) => [...v].length >= n }),
  maxLength: (n: number, label = `${n} characters at most`): Rule => ({ label, test: (v) => [...v].length <= n }),
  pattern: (re: RegExp, label: string): Rule => ({ label, test: (v) => re.test(v) }),
  required: (label = "Required"): Rule => ({ label, test: (v) => v.trim().length > 0 }),
  date: (label = "yyyy-mm-dd"): Rule => ({ label, test: (v) => v === "" || parseDate(v) !== null }),
};

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "id" | "aria-invalid" | "children">;

export interface FieldProps extends InputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rules?: readonly Rule[];
  /**
   * Only for what a visible rule can't express ("This email is already in use").
   * Clear it as soon as the problem is fixed.
   */
  error?: string | null;
  /** Neutral help under the field. */
  hint?: ReactNode;
  /** Status line under the field (used by AutosaveField). */
  status?: ReactNode;
  /** `inline`: no visible label, for editing a value where it stands (the label stays as the accessible name). */
  variant?: "default" | "inline";
}

export function ruleResults(value: string, list: readonly Rule[] = []) {
  return list.map((r) => ({ label: r.label, met: r.test(value) }));
}

export function Field({ label, value, onChange, rules: list = [], error, hint, status, variant = "default", className, ...input }: FieldProps) {
  const id = useId();
  const t = useT();
  const results = ruleResults(value, list);
  const broken = results.some((r) => !r.met);
  const describedBy = [list.length && `${id}-rules`, error && `${id}-error`, hint && `${id}-hint`, status && `${id}-status`]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cx("sp-field", className)} data-variant={variant}>
      <label className={variant === "inline" ? "sp-visually-hidden" : "sp-field-label"} htmlFor={id}>
        {label}
      </label>
      <input
        {...input}
        id={id}
        className="sp-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={(value !== "" && broken) || !!error || undefined}
        aria-describedby={describedBy || undefined}
      />
      {hint && (
        <span className="sp-field-hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
      {list.length > 0 && (
        <ul className="sp-rules" id={`${id}-rules`}>
          {results.map((r) => (
            <li key={r.label} data-met={r.met}>
              <Glyph icon={r.met ? Check : X} />
              <span className="sp-visually-hidden">{r.met ? t("ruleMet") : t("ruleNotMet")}: </span>
              {r.label}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <span className="sp-field-error" id={`${id}-error`} role="alert">
          {error}
        </span>
      )}
      {status && (
        <span className="sp-field-status" id={`${id}-status`}>
          {status}
        </span>
      )}
    </div>
  );
}

export type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; at: Date }
  | { kind: "invalid" }
  | { kind: "error"; reason: string; retry: () => void };

/** "Saving…", "Saved 12:04", or what failed and what to do. */
export function SaveStatus({ state }: { state: SaveState }) {
  const t = useT();
  const f = useFormat();
  let content: ReactNode = null;
  if (state.kind === "saving") content = t("saving");
  else if (state.kind === "saved") content = t("saved", { time: f.time(state.at) });
  else if (state.kind === "invalid") content = t("notSavedRules");
  else if (state.kind === "error")
    content = (
      <>
        {t("couldNotSave", { reason: state.reason })}{" "}
        <button type="button" className="sp-link-button" onClick={state.retry}>
          {t("retry")}
        </button>
      </>
    );
  return (
    <span className="sp-save-status" data-kind={state.kind} role="status" aria-live="polite">
      {content}
    </span>
  );
}

export interface AutosaveFieldProps extends Omit<FieldProps, "value" | "onChange" | "status"> {
  /** The saved value. */
  value: string;
  /** Persists a value. Reject with an Error whose message says what failed. */
  save: (value: string) => Promise<void>;
  /** Wait this long after typing stops before saving. Blur saves at once. Default 600ms. */
  delay?: number;
}

/**
 * A field that saves on change and blur, with a visible status. There is no
 * Save button. A value that breaks a rule is not saved, and the status says so.
 */
export function AutosaveField({ value: saved, save, delay = 600, rules: list = [], onBlur, ...props }: AutosaveFieldProps) {
  const [draft, setDraft] = useState(saved);
  const [state, setState] = useState<SaveState>({ kind: "idle" });
  const lastSaved = useRef(saved);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    // Accept outside changes when there is no unsaved draft.
    if (draft === lastSaved.current) setDraft(saved);
    lastSaved.current = saved;
  }, [saved]);

  const commit = useCallback(
    (value: string) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      if (ruleResults(value, list).some((r) => !r.met)) {
        setState({ kind: "invalid" });
        return;
      }
      if (value === lastSaved.current) {
        setState((s) => (s.kind === "invalid" ? { kind: "idle" } : s));
        return;
      }
      const n = ++seq.current;
      setState({ kind: "saving" });
      save(value).then(
        () => {
          lastSaved.current = value;
          if (n === seq.current) setState({ kind: "saved", at: new Date() });
        },
        (err: unknown) => {
          if (n === seq.current)
            setState({ kind: "error", reason: err instanceof Error ? err.message : String(err), retry: () => commit(value) });
        },
      );
    },
    [list, save],
  );

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  return (
    <Field
      {...props}
      rules={list}
      value={draft}
      onChange={(v) => {
        setDraft(v);
        if (timer.current) clearTimeout(timer.current);
        if (ruleResults(v, list).some((r) => !r.met)) setState({ kind: "invalid" });
        else {
          setState((s) => (s.kind === "invalid" ? { kind: "idle" } : s));
          timer.current = setTimeout(() => commit(v), delay);
        }
      }}
      onBlur={(e) => {
        commit(draft);
        onBlur?.(e);
      }}
      status={state.kind === "idle" ? null : <SaveStatus state={state} />}
    />
  );
}

export interface SearchFieldProps extends Omit<InputProps, "type"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Keyboard shortcut that focuses the field (announced to screen readers), e.g. "/" */
  shortcut?: string;
}

/** A search input with a visible search icon; its label is the accessible name. */
export function SearchField({ label, value, onChange, shortcut, className, ...input }: SearchFieldProps) {
  return (
    <span className={cx("sp-search", className)}>
      <Glyph icon={Search} />
      <input
        {...input}
        type="search"
        className="sp-input"
        aria-label={label}
        placeholder={input.placeholder ?? label}
        aria-keyshortcuts={shortcut}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </span>
  );
}

export interface DateRangeValue {
  from: string;
  to: string;
}

/**
 * Two `yyyy-mm-dd` text fields. Native date inputs display in the browser's
 * locale, which breaks the date format rule, so superpos uses text with rules.
 */
export function DateRange({ label, value, onChange }: { label: string; value: DateRangeValue; onChange: (v: DateRangeValue) => void }) {
  const t = useT();
  const valid = (v: string) => v === "" || parseDate(v) !== null;
  return (
    <fieldset className="sp-date-range">
      <legend className="sp-visually-hidden">{label}</legend>
      <input
        className="sp-input"
        aria-label={`${label}: ${t("from")} (${t("dateFormatRule")})`}
        placeholder="yyyy-mm-dd"
        inputMode="numeric"
        value={value.from}
        aria-invalid={!valid(value.from) || undefined}
        onChange={(e) => onChange({ ...value, from: e.target.value })}
      />
      <span aria-hidden="true">–</span>
      <input
        className="sp-input"
        aria-label={`${label}: ${t("to")} (${t("dateFormatRule")})`}
        placeholder="yyyy-mm-dd"
        inputMode="numeric"
        value={value.to}
        aria-invalid={!valid(value.to) || undefined}
        onChange={(e) => onChange({ ...value, to: e.target.value })}
      />
    </fieldset>
  );
}
