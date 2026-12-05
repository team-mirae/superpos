import { act } from "react";
import { describe, expect, it } from "vitest";
import { codecs, memoryAdapter, useClearParams, useUrlParam, useUrlSort, withParams } from "../src/url/url.js";
import { renderWith } from "./util.jsx";

describe("codecs", () => {
  it("round-trip", () => {
    expect(codecs.int.parse("42")).toBe(42);
    expect(codecs.int.parse("4x")).toBeNull();
    const status = codecs.oneOf(["draft", "sent"] as const);
    expect(status.parse("draft")).toBe("draft");
    expect(status.parse("other")).toBeNull();
    const sort = codecs.sort(["date", "amount"] as const);
    expect(sort.parse("-date")).toEqual({ column: "date", direction: "desc" });
    expect(sort.parse("name")).toBeNull();
    expect(sort.format({ column: "amount", direction: "asc" })).toBe("amount");
    const list = codecs.list(codecs.string);
    expect(list.parse(list.format(["a,b", "c"]))).toEqual(["a,b", "c"]);
  });
  it("withParams sets and removes", () => {
    const u = new URL("http://x/books/2026?tab=entries&status=draft#top");
    expect(withParams(u, { status: null, sort: "-date" })).toBe("/books/2026?tab=entries&sort=-date#top");
  });
});

describe("useUrlParam", () => {
  it("reads, writes, and leaves the default out of the URL", () => {
    const adapter = memoryAdapter("/invoices?status=draft");
    let api!: ReturnType<typeof useUrlParam<"all" | "draft" | "sent">>;
    const codec = codecs.oneOf(["all", "draft", "sent"] as const);
    function Probe() {
      api = useUrlParam("status", codec, "all");
      return <span>{api[0]}</span>;
    }
    const { container } = renderWith(<Probe />, { adapter });
    expect(container.textContent).toBe("draft");
    act(() => api[1]("sent"));
    expect(adapter.get()).toBe("/invoices?status=sent");
    expect(container.textContent).toBe("sent");
    act(() => api[1]("all"));
    expect(adapter.get()).toBe("/invoices");
    expect(adapter.history).toHaveLength(3);
  });
  it("falls back to the default for invalid values", () => {
    const adapter = memoryAdapter("/x?status=bogus");
    function Probe() {
      const [v] = useUrlParam("status", codecs.oneOf(["all", "draft"] as const), "all");
      return <span>{v}</span>;
    }
    expect(renderWith(<Probe />, { adapter }).container.textContent).toBe("all");
  });
  it("keeps consecutive sets", () => {
    const adapter = memoryAdapter("/x");
    let a!: (v: string) => void, b!: (v: string) => void;
    function Probe() {
      a = useUrlParam("a", codecs.string, "")[1];
      b = useUrlParam("b", codecs.string, "")[1];
      return null;
    }
    renderWith(<Probe />, { adapter });
    act(() => {
      a("1");
      b("2");
    });
    expect(adapter.get()).toBe("/x?a=1&b=2");
  });
});

describe("useClearParams and useUrlSort", () => {
  it("counts and clears filters in one step", () => {
    const adapter = memoryAdapter("/x?status=draft&q=acme&tab=entries");
    let api!: ReturnType<typeof useClearParams>;
    function Probe() {
      api = useClearParams(["status", "q", "from"]);
      return null;
    }
    renderWith(<Probe />, { adapter });
    expect(api.active).toBe(2);
    act(() => api.clear());
    expect(adapter.get()).toBe("/x?tab=entries");
  });
  it("keeps sort in the URL", () => {
    const adapter = memoryAdapter("/x");
    let api!: ReturnType<typeof useUrlSort<"date" | "amount">>;
    function Probe() {
      api = useUrlSort(["date", "amount"] as const, { column: "date", direction: "desc" });
      return null;
    }
    renderWith(<Probe />, { adapter });
    expect(api[0]).toEqual({ column: "date", direction: "desc" });
    act(() => api[1]({ column: "amount", direction: "asc" }));
    expect(adapter.get()).toBe("/x?sort=amount");
  });
});
