import { useEffect, useRef, type ButtonHTMLAttributes } from "react";
import type { LucideIcon } from "../icons/define.js";
import { useT } from "../settings/settings.js";
import { codecs, useUrlParam } from "../url/url.js";
import { devWarn } from "./dev.js";
import { cx, Glyph, Tooltip } from "./icon.js";

type NativeButton = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-pressed">;

export interface ButtonProps extends NativeButton {
  /** Visible text: the one named thing this button does ("Archive", "New invoice"). */
  children: string;
  /** Optional leading icon; the text stays visible. */
  icon?: LucideIcon;
  /**
   * `brand` (red fill, on-brand text) is for the one primary action in view.
   * `quiet` has no border, for secondary actions in dense rows.
   */
  variant?: "default" | "brand" | "quiet";
  /** Keyboard shortcut, shown in a tooltip. */
  shortcut?: string;
}

/** A button does one named thing, every time. There is no toggle variant. */
export function Button({ children, icon, variant = "default", shortcut, className, type = "button", ...rest }: ButtonProps) {
  const button = (
    <button {...rest} type={type} className={cx("sp-button", className)} data-variant={variant} aria-keyshortcuts={shortcut}>
      {icon && <Glyph icon={icon} />}
      <span>{children}</span>
    </button>
  );
  return shortcut ? <Tooltip text={children} shortcut={shortcut}>{button}</Tooltip> : button;
}

export interface DestructiveButtonProps extends Omit<NativeButton, "onClick"> {
  /** Unique on the page; the open confirmation is kept in the URL (`?confirm=<id>`). */
  id: string;
  /** The action ("Delete", "Void", "Revoke"). */
  children: string;
  /** The question, naming the thing: "Delete invoice?", never "Are you sure?". */
  confirm: string;
  onConfirm: () => void;
  icon?: LucideIcon;
}

/** Destructive actions confirm in place: `[Delete]` → `Delete invoice? [Yes] [No]`. No dialog. */
export function DestructiveButton({ id, children, confirm, onConfirm, icon, className, ...rest }: DestructiveButtonProps) {
  const t = useT();
  if (!/[?？]$/.test(confirm.trim())) devWarn(`DestructiveButton confirm "${confirm}" should be a question naming the thing ("Delete invoice?").`);
  if (/^(are you sure|really)/i.test(confirm.trim())) devWarn(`DestructiveButton confirm "${confirm}": name the thing ("Delete invoice?"), not "Are you sure?".`);
  const [open, setOpen] = useUrlParam("confirm", codecs.string, "");
  const asking = open === id;
  const noRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasAsking = useRef(false);

  useEffect(() => {
    if (asking) noRef.current?.focus();
    else if (wasAsking.current) triggerRef.current?.focus();
    wasAsking.current = asking;
  }, [asking]);

  if (!asking)
    return (
      <button
        {...rest}
        ref={triggerRef}
        type="button"
        className={cx("sp-button", className)}
        data-variant="default"
        onClick={() => setOpen(id, { replace: true })}
      >
        {icon && <Glyph icon={icon} />}
        <span>{children}</span>
      </button>
    );

  const cancel = () => setOpen("", { replace: true });
  return (
    <span className="sp-confirm" role="group" aria-label={confirm} onKeyDown={(e) => e.key === "Escape" && cancel()}>
      <span className="sp-confirm-question" aria-live="polite">
        {confirm}
      </span>
      <button
        type="button"
        className="sp-button"
        data-variant="brand"
        onClick={() => {
          cancel();
          onConfirm();
        }}
      >
        {t("yes")}
      </button>
      <button ref={noRef} type="button" className="sp-button" data-variant="default" onClick={cancel}>
        {t("no")}
      </button>
    </span>
  );
}

export interface ActionToggleProps extends Omit<NativeButton, "onClick" | "onChange"> {
  /** Current state. */
  on: boolean;
  onChange: (on: boolean) => void;
  /**
   * The action each press performs, as full actions: `{ turnOn: "Make visible", turnOff: "Hide" }`.
   * The button always shows what the next press does, never the current state.
   */
  actions: { turnOn: string; turnOff: string };
}

/**
 * Only for a toggle that truly can't be a labelled segmented control. Prefer
 * `<Segmented>` with both values named (`On | Off`).
 */
export function ActionToggle({ on, onChange, actions, className, ...rest }: ActionToggleProps) {
  const label = on ? actions.turnOff : actions.turnOn;
  return (
    <Tooltip text={label}>
      <button {...rest} type="button" className={cx("sp-button", className)} data-variant="default" onClick={() => onChange(!on)}>
        <span>{label}</span>
      </button>
    </Tooltip>
  );
}
