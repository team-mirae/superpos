import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS build script
import { generateTokensCss } from "../scripts/build-css.mjs";

const tokens = JSON.parse(readFileSync("src/tokens/tokens.json", "utf8"));
const css = readFileSync("src/styles/components.css", "utf8");

function themeValues(theme: "light" | "dark"): Record<string, string> {
  const byName = new Map<string, { value: unknown }>(tokens.color.tokens.map((t: { name: string }) => [t.name, t]));
  const resolve = (v: unknown): string => {
    if (typeof v === "object" && v) return resolve((v as Record<string, unknown>)[theme]);
    const m = /^\{(.+)\}$/.exec(v as string);
    return m ? resolve(byName.get(m[1]!)!.value) : (v as string);
  };
  return Object.fromEntries(tokens.color.tokens.map((t: { name: string; value: unknown }) => [t.name, resolve(t.value)]));
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function contrast(a: string, b: string) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1! + 0.05) / (l2! + 0.05);
}

describe("tokens", () => {
  it("generated CSS matches tokens.json (run npm run css)", () => {
    expect(readFileSync("src/styles/tokens.css", "utf8")).toBe(generateTokensCss(tokens));
  });
  it("components use only token colours", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
    expect(css).not.toMatch(/box-shadow|filter:\s*blur|backdrop-filter|text-shadow/);
    expect(css.replace(/mask-image:[^;]+;/g, "")).not.toMatch(/gradient\(/);
  });
  it("radii come from tokens", () => {
    for (const m of css.matchAll(/border-radius:\s*([^;]+);/g)) expect(m[1]).toMatch(/^var\(--sp-radius-/);
  });
  it("every var(--sp-…) used is defined", () => {
    const generated = generateTokensCss(tokens) + css;
    const defined = new Set([...generated.matchAll(/(--sp-[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
    for (const m of css.matchAll(/var\((--sp-[a-z0-9-]+)/g)) expect(defined, m[1]).toContain(m[1]);
  });
});

// Pairs superpos actually draws: [foreground, background, minimum].
const TEXT = 4.5, NONTEXT = 3;
const PAIRS: Array<[string, string, number, string]> = [
  ["text", "surface", TEXT, "body"],
  ["text", "surface-raised", TEXT, "buttons, selected segment, cards"],
  ["text", "surface-sunken", TEXT, "inputs, hovered rows"],
  ["text-muted", "surface", TEXT, "secondary text, nav"],
  ["text-muted", "surface-raised", TEXT, "secondary on cards"],
  ["text-muted", "surface-sunken", TEXT, "unselected segments"],
  ["text-subtle", "surface", TEXT, "labels, placeholders"],
  ["text-subtle", "surface-raised", TEXT, "placeholders on raised"],
  ["on-brand", "brand", TEXT, "brand buttons"],
  ["surface", "text", TEXT, "tooltips (inverted)"],
  ["text-subtle", "surface", NONTEXT, "control borders"],
  ["text-subtle", "surface-raised", NONTEXT, "control borders on raised"],
  ["text-subtle", "surface-sunken", NONTEXT, "input borders"],
  ["text", "surface", NONTEXT, "focus ring"],
];

describe.each(["light", "dark"] as const)("contrast in %s", (theme) => {
  const v = themeValues(theme);
  it.each(PAIRS)("%s on %s ≥ %s (%s)", (fg, bg, min) => {
    expect(contrast(v[fg]!, v[bg]!)).toBeGreaterThanOrEqual(min);
  });
});
