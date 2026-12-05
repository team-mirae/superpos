import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ActionToggle,
  AppShell,
  AutosaveField,
  Button,
  DestructiveButton,
  EmptyState,
  Field,
  IconButton,
  LanguageToast,
  LoadMore,
  rules,
  Segmented,
  Table,
  Tabs,
  icons,
} from "../src/index.js";
import { memoryAdapter } from "../src/url/url.js";
import { byText, click, key, renderWith, type } from "./util.jsx";

describe("IconButton", () => {
  it("uses its label as accessible name, tooltip and touch label, with the shortcut in the tooltip", () => {
    const { container } = renderWith(<IconButton icon={icons.Search} label="Search" shortcut="/" />);
    const btn = container.querySelector("button")!;
    expect(btn.getAttribute("aria-label")).toBe("Search");
    expect(container.querySelector('[role="tooltip"]')!.textContent).toBe("Search · /");
    expect(container.querySelector(".sp-touch-label")!.textContent).toBe("Search");
    const svg = btn.querySelector("svg")!;
    expect(svg.getAttribute("stroke-linecap")).toBe("square");
    expect(svg.getAttribute("stroke-linejoin")).toBe("miter");
    expect(svg.getAttribute("stroke-width")).toBe("2");
  });
});

describe("Segmented", () => {
  it("shows every option and moves with arrow keys", () => {
    const onChange = vi.fn();
    const { container } = renderWith(
      <Segmented label="Mode" value="simple" onChange={onChange} options={[{ value: "simple", label: "Simple" }, { value: "advanced", label: "Advanced" }, { value: "custom", label: "Custom" }]} />,
    );
    const radios = container.querySelectorAll('[role="radio"]');
    expect(radios).toHaveLength(3);
    expect(radios[0]!.getAttribute("aria-checked")).toBe("true");
    key(radios[0]!, "ArrowLeft");
    expect(onChange).toHaveBeenLastCalledWith("custom");
    click(radios[1]);
    expect(onChange).toHaveBeenLastCalledWith("advanced");
  });
});

describe("DestructiveButton", () => {
  it("confirms in place, naming the thing, with the open question in the URL", () => {
    const onConfirm = vi.fn();
    const adapter = memoryAdapter("/invoices/142");
    const { container } = renderWith(
      <DestructiveButton id="inv-142" confirm="Delete invoice?" onConfirm={onConfirm}>
        Delete
      </DestructiveButton>,
      { adapter },
    );
    click(byText(container, "Delete"));
    expect(container.textContent).toContain("Delete invoice?");
    expect(adapter.get()).toBe("/invoices/142?confirm=inv-142");
    expect(document.activeElement?.textContent).toBe("No");
    click(byText(container, "No"));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(adapter.get()).toBe("/invoices/142");
    expect(document.activeElement?.textContent).toBe("Delete");
    click(byText(container, "Delete"));
    click(byText(container, "Yes"));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(byText(container, "Delete")).toBeTruthy();
  });
  it("cancels on Escape", () => {
    const { container } = renderWith(<DestructiveButton id="x" confirm="Revoke key?" onConfirm={() => {}}>Revoke</DestructiveButton>);
    click(byText(container, "Revoke"));
    key(byText(container, "No")!, "Escape");
    expect(container.textContent).toBe("Revoke");
  });
  it("is restored from the URL", () => {
    const { container } = renderWith(<DestructiveButton id="x" confirm="Void entry?" onConfirm={() => {}}>Void</DestructiveButton>, {
      adapter: memoryAdapter("/e?confirm=x"),
    });
    expect(container.textContent).toContain("Void entry?");
  });
});

describe("ActionToggle", () => {
  it("always shows what the next press does", () => {
    let on = false;
    const { container } = renderWith(<Wrapper />);
    function Wrapper() {
      return <ActionToggle on={on} onChange={(v) => (on = v)} actions={{ turnOn: "Make visible", turnOff: "Hide" }} />;
    }
    expect(container.querySelector("button")!.textContent).toBe("Make visible");
    expect(container.querySelector("button")!.hasAttribute("aria-pressed")).toBe(false);
  });
});

describe("Field", () => {
  it("shows rules before typing and ticks them off live", () => {
    let value = "";
    const { container } = renderWith(<F />);
    function F() {
      return <Field label="Password" value={value} onChange={(v) => (value = v)} rules={[rules.minLength(8), rules.pattern(/\d/, "a number")]} />;
    }
    const items = () => Array.from(container.querySelectorAll(".sp-rules li")).map((li) => [li.textContent, li.getAttribute("data-met")]);
    expect(items()).toEqual([
      ["Not met: 8+ characters", "false"],
      ["Not met: a number", "false"],
    ]);
    expect(container.querySelector("input")!.getAttribute("aria-invalid")).toBeNull(); // not before typing
  });
});

describe("AutosaveField", () => {
  it("saves on blur with a status, and refuses values that break a rule", async () => {
    const save = vi.fn(() => Promise.resolve());
    const { container } = renderWith(<AutosaveField label="Name" value="Acme" save={save} rules={[rules.minLength(2)]} />);
    const input = container.querySelector("input")!;
    type(input, "A");
    expect(container.querySelector(".sp-save-status")!.textContent).toMatch(/Not saved/);
    act(() => input.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    expect(save).not.toHaveBeenCalled();
    type(input, "Acme Ltd");
    await act(async () => input.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    expect(save).toHaveBeenCalledWith("Acme Ltd");
    expect(container.querySelector(".sp-save-status")!.textContent).toMatch(/^Saved \d\d:\d\d$/);
  });
  it("shows what failed and offers Retry", async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error("server unreachable")).mockResolvedValueOnce(undefined);
    const { container } = renderWith(<AutosaveField label="Name" value="a" save={save} />);
    const input = container.querySelector("input")!;
    type(input, "b");
    await act(async () => input.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    expect(container.textContent).toContain("Couldn't save: server unreachable");
    await act(async () => byText(container, "Retry")!.click());
    expect(save).toHaveBeenCalledTimes(2);
    expect(container.querySelector(".sp-save-status")!.textContent).toMatch(/^Saved/);
  });
  it("translates the status", async () => {
    const { container } = renderWith(<AutosaveField label="이름" value="a" save={() => Promise.resolve()} />, { settings: { lang: "ko" } });
    const input = container.querySelector("input")!;
    type(input, "b");
    await act(async () => input.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    expect(container.querySelector(".sp-save-status")!.textContent).toMatch(/^\d\d:\d\d에 저장됨$/);
  });
});

type Inv = { id: string; customer: string; amount: number };
const cols = [
  { key: "customer", header: "Customer", sortable: true },
  { key: "amount", header: "Amount", numeric: true, sortable: true, cell: (r: Inv) => r.amount.toFixed(2) },
] as const;

describe("Table", () => {
  it("shows the empty reason and next action", () => {
    const { container } = renderWith(
      <Table label="Invoices" columns={cols} rows={[] as Inv[]} rowKey={(r) => r.id} empty={{ reason: "No invoices yet.", action: <Button>New invoice</Button> }} />,
    );
    expect(container.textContent).toContain("No invoices yet.");
    expect(byText(container, "New invoice")).toBeTruthy();
  });
  it("shows placeholder rows, not a spinner, while loading", () => {
    const { container } = renderWith(
      <Table label="Invoices" loading columns={cols} rows={[] as Inv[]} rowKey={(r) => r.id} empty={{ reason: "None", action: <Button>New</Button> }} />,
    );
    expect(container.querySelectorAll("tbody .sp-placeholder-row").length).toBeGreaterThan(0);
    expect(container.textContent).not.toContain("None");
    expect(container.querySelector("thead")).toBeTruthy();
  });
  it("sorts by header click and marks direction", () => {
    const onSort = vi.fn();
    const { container } = renderWith(
      <Table
        label="Invoices"
        columns={cols}
        rows={[{ id: "1", customer: "Acme", amount: 1200 }]}
        rowKey={(r) => r.id}
        sort={{ column: "customer", direction: "asc" }}
        onSortChange={onSort}
        empty={{ reason: "None", action: <Button>New</Button> }}
      />,
    );
    const ths = container.querySelectorAll("th");
    expect(ths[0]!.getAttribute("aria-sort")).toBe("ascending");
    expect(ths[1]!.hasAttribute("data-numeric")).toBe(true);
    click(ths[0]!.querySelector("button"));
    expect(onSort).toHaveBeenLastCalledWith({ column: "customer", direction: "desc" });
    click(ths[1]!.querySelector("button"));
    expect(onSort).toHaveBeenLastCalledWith({ column: "amount", direction: "desc" });
  });
});

describe("LoadMore", () => {
  it("shows counts and the total", () => {
    const { container } = renderWith(<LoadMore loaded={50} total={1284} onLoadMore={() => {}} />);
    expect(container.textContent).toContain("Showing 50 of 1,284");
    expect(byText(container, "Show 50 more (1,234 left)")).toBeTruthy();
    expect(container.querySelector('[role="tooltip"]')!.textContent).toMatch(/Space at the end of the list/);
  });
  it("loads with Space at the end of the page, not elsewhere or in inputs", () => {
    const onLoadMore = vi.fn();
    renderWith(<LoadMore loaded={50} total={120} onLoadMore={onLoadMore} />);
    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 5000 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
    key(window, " ");
    expect(onLoadMore).not.toHaveBeenCalled();
    Object.defineProperty(window, "scrollY", { configurable: true, value: 4200 });
    const ev = key(window, " ");
    expect(onLoadMore).toHaveBeenCalledOnce();
    expect(ev.defaultPrevented).toBe(true);
    const input = document.createElement("input");
    document.body.appendChild(input);
    key(input, " ");
    expect(onLoadMore).toHaveBeenCalledOnce();
  });
  it("loads while Alt is held during scrolling", () => {
    const onLoadMore = vi.fn();
    renderWith(<LoadMore loaded={50} total={120} onLoadMore={onLoadMore} />);
    act(() => window.dispatchEvent(new WheelEvent("wheel", { deltaY: 100 })));
    expect(onLoadMore).not.toHaveBeenCalled();
    act(() => window.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, altKey: true })));
    expect(onLoadMore).toHaveBeenCalledOnce();
  });
  it("says when everything is shown", () => {
    const { container } = renderWith(<LoadMore loaded={20} total={20} onLoadMore={() => {}} />);
    expect(container.textContent).toBe("All 20 shown");
  });
});

describe("Tabs", () => {
  it("are links kept in the URL", () => {
    const adapter = memoryAdapter("/books/2026");
    const { container } = renderWith(
      <Tabs label="Book" defaultValue="summary" tabs={[{ value: "summary", label: "Summary" }, { value: "entries", label: "Entries" }]} />,
      { adapter },
    );
    const links = container.querySelectorAll("a");
    expect(links[1]!.getAttribute("href")).toBe("/books/2026?tab=entries");
    click(links[1]);
    expect(adapter.get()).toBe("/books/2026?tab=entries");
    expect(container.querySelectorAll("a")[1]!.getAttribute("aria-current")).toBe("page");
  });
});

describe("AppShell", () => {
  it("has visible account items and a Settings tab, no menus", () => {
    const signOut = vi.fn();
    const { container } = renderWith(
      <AppShell
        nav={[{ href: "/invoices", label: "Invoices", icon: icons.FileText }]}
        account={{ name: "Jiwoo Park", profileHref: "/me", settingsHref: "/settings", onSignOut: signOut }}
      >
        <p>content</p>
      </AppShell>,
      { adapter: memoryAdapter("/invoices/142") },
    );
    const sidebar = container.querySelector(".sp-sidebar-account")!;
    expect(sidebar.textContent).toBe("Jiwoo ParkSettingsSign out");
    expect(container.querySelector('.sp-sidebar-nav a[aria-current="page"]')!.textContent).toBe("Invoices");
    const tabs = Array.from(container.querySelectorAll(".sp-tabbar a")).map((a) => a.textContent);
    expect(tabs).toEqual(["Invoices", "Settings"]);
    click(byText(container, "Sign out"));
    expect(signOut).toHaveBeenCalled();
  });
});

describe("EmptyState", () => {
  it("renders reason and action only", () => {
    const { container } = renderWith(<EmptyState reason="No draft invoices in December 2026." action={<Button>Clear filters</Button>} />);
    expect(container.querySelector("img, svg")).toBeNull();
  });
});

describe("LanguageToast", () => {
  it("offers Korean once to a Korean browser", () => {
    localStorage.clear();
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["ko-KR", "en"]);
    const { container } = renderWith(<LanguageToast />);
    expect(byText(container, "한국어로 보기")).toBeTruthy();
    click(byText(container, "닫기"));
    expect(container.textContent).toBe("");
    const again = renderWith(<LanguageToast />);
    expect(again.container.textContent).toBe("");
  });
  it("does not appear for English browsers", () => {
    localStorage.clear();
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
    expect(renderWith(<LanguageToast />).container.textContent).toBe("");
  });
});
