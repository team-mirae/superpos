import { act, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach } from "vitest";
import { SettingsProvider, type Settings } from "../src/settings/settings.js";
import { memoryAdapter, UrlProvider, type UrlAdapter } from "../src/url/url.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mounted: Array<() => void> = [];
afterEach(() => {
  while (mounted.length) mounted.pop()!();
  document.body.innerHTML = "";
});

export function renderWith(ui: ReactElement, opts: { adapter?: UrlAdapter; settings?: Partial<Settings> } = {}) {
  const adapter = opts.adapter ?? memoryAdapter("/");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() =>
    root.render(
      <UrlProvider adapter={adapter}>
        <SettingsProvider initial={{ timeZone: "Asia/Seoul", ...opts.settings }}>{ui}</SettingsProvider>
      </UrlProvider>,
    ),
  );
  mounted.push(() => act(() => root.unmount()));
  return { container, adapter };
}

export function click(el: Element | null | undefined) {
  if (!el) throw new Error("element not found");
  act(() => (el as HTMLElement).click());
}

export function byText(root: ParentNode, text: string, selector = "button"): HTMLElement | undefined {
  return Array.from(root.querySelectorAll<HTMLElement>(selector)).find((e) => e.textContent?.trim() === text);
}

export function type(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

export function key(target: EventTarget, k: string, init: KeyboardEventInit = {}) {
  let ev!: KeyboardEvent;
  act(() => {
    ev = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(ev);
  });
  return ev;
}
