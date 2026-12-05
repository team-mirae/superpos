import { createElement, useId, useState, type ButtonHTMLAttributes, type ReactElement } from "react";
import type { LucideIcon } from "../icons/define.js";

export type IconSize = 16 | 20 | 24;

/** @internal Draws a Lucide icon with the brand stroke: 2px, square caps, mitred joins. */
export function Glyph({ icon, size = 16 }: { icon: LucideIcon; size?: IconSize }) {
  return (
    <svg
      className="sp-glyph"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
      data-icon={icon.name}
    >
      {icon.nodes.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
    </svg>
  );
}

function shortcutText(label: string, shortcut?: string) {
  return shortcut ? `${label} · ${shortcut}` : label;
}

/**
 * Wraps a control and shows `text` on hover and keyboard focus. Escape hides it
 * until the pointer or focus leaves (WCAG 1.4.13).
 */
export function Tooltip({ text, shortcut, children }: { text: string; shortcut?: string; children: ReactElement }) {
  const id = useId();
  const [hidden, setHidden] = useState(false);
  return (
    <span
      className="sp-tip"
      data-hidden={hidden || undefined}
      onKeyDown={(e) => e.key === "Escape" && setHidden(true)}
      onMouseLeave={() => setHidden(false)}
      onBlur={() => setHidden(false)}
    >
      {children}
      <span role="tooltip" id={id} className="sp-tip-text">
        {shortcutText(text, shortcut)}
      </span>
    </span>
  );
}

export interface IconProps {
  icon: LucideIcon;
  /** What the icon means ("Synced 2 minutes ago"). Shown as its tooltip and read by screen readers. */
  label: string;
  size?: IconSize;
  /** `muted` uses text-muted; `brand` is for the one active or selected icon only. */
  tone?: "default" | "muted" | "brand";
}

/** A standalone icon (a status indicator). Always labelled, always has a tooltip. */
export function Icon({ icon, label, size = 16, tone = "default" }: IconProps) {
  return (
    <Tooltip text={label}>
      <span className="sp-icon" data-tone={tone} role="img" aria-label={label} tabIndex={0}>
        <Glyph icon={icon} size={size} />
      </span>
    </Tooltip>
  );
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label" | "title"> {
  icon: LucideIcon;
  /** Required. The tooltip, the accessible name, and the visible label on touch screens. Sentence case, no full stop. */
  label: string;
  /** Keyboard shortcut shown in the tooltip ("/" → "Search · /"). */
  shortcut?: string;
  size?: IconSize;
}

/**
 * An icon-only button. For toolbars and dense rows where the meaning is
 * conventional; prefer `<Button icon={…}>` with visible text elsewhere.
 */
export function IconButton({ icon, label, shortcut, size = 16, className, type = "button", ...rest }: IconButtonProps) {
  return (
    <Tooltip text={label} {...(shortcut ? { shortcut } : {})}>
      <button {...rest} type={type} className={cx("sp-icon-button", className)} aria-label={label} aria-keyshortcuts={shortcut}>
        <Glyph icon={icon} size={size} />
        <span className="sp-touch-label" aria-hidden="true">
          {label}
        </span>
      </button>
    </Tooltip>
  );
}

export function cx(...names: Array<string | false | null | undefined>): string {
  return names.filter(Boolean).join(" ");
}

