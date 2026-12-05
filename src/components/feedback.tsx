import { type ReactElement, type ReactNode } from "react";
import { useT } from "../settings/settings.js";
import { cx } from "./icon.js";

export interface InlineNoticeProps {
  /** What happened, and for errors what to do: "Couldn't send: mailbox full." */
  children: ReactNode;
  tone?: "info" | "success" | "error";
  /** A follow-up action next to the message ("Retry"). */
  action?: ReactElement;
  /** Omit to keep it until the cause is resolved; give it to let people dismiss it. */
  onDismiss?: () => void;
  className?: string;
}

/**
 * Feedback placed next to its cause (under a field, beside a button, above a
 * table). It stays until resolved or dismissed; there is no timeout.
 */
export function InlineNotice({ children, tone = "info", action, onDismiss, className }: InlineNoticeProps) {
  const t = useT();
  return (
    <div className={cx("sp-notice", className)} data-tone={tone} role={tone === "error" ? "alert" : "status"}>
      <span className="sp-notice-text">{children}</span>
      {action}
      {onDismiss && (
        <button type="button" className="sp-button" data-variant="quiet" onClick={onDismiss}>
          {t("dismiss")}
        </button>
      )}
    </div>
  );
}

export interface EmptyStateProps {
  /** One specific line: "No invoices yet." or "No draft invoices in December 2026." */
  reason: string;
  /** The obvious next step: `New invoice`, or `Clear filters` when filters are the reason. */
  action: ReactElement;
}

/** Why it's empty, and the next step. No illustrations. */
export function EmptyState({ reason, action }: EmptyStateProps) {
  return (
    <div className="sp-empty">
      <p>{reason}</p>
      {action}
    </div>
  );
}

/** Quiet placeholder rows at the size of real rows, so nothing jumps when data arrives. No spinners. */
export function PlaceholderRows({ rows = 5, columns = 1 }: { rows?: number; columns?: number }) {
  const t = useT();
  return (
    <div className="sp-placeholder" role="status" aria-label={t("loading")} aria-busy="true">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="sp-placeholder-row" aria-hidden="true">
          {Array.from({ length: columns }, (_, c) => (
            <span key={c} className="sp-placeholder-bar" style={{ width: `${55 + ((r * 7 + c * 13) % 40)}%` }} />
          ))}
        </div>
      ))}
    </div>
  );
}
