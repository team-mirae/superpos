/**
 * ESLint rules for what superpos's types can't enforce.
 *
 *   // eslint.config.js
 *   import superpos from "@team-mirae/superpos/eslint";
 *   export default [superpos.configs.recommended];
 */

// Minimal structural types so this file needs no dependency on eslint or estree.
interface Node {
  type: string;
  [key: string]: unknown;
}
interface Context {
  report(d: { node: Node; messageId: string; data?: Record<string, string> }): void;
}
interface Rule {
  meta: { type: "problem" | "suggestion"; docs: { description: string }; messages: Record<string, string>; schema: [] };
  create(context: Context): Record<string, (node: never) => void>;
}

interface JSXName extends Node {
  name?: string | JSXName;
  object?: JSXName;
  property?: JSXName;
}
interface JSXOpening extends Node {
  name: JSXName;
  attributes: Array<Node & { type: string; name?: JSXName; value?: Node & { value?: unknown; expression?: Node } }>;
}

function elementName(n: JSXName): string {
  if (n.type === "JSXIdentifier") return n.name as string;
  if (n.type === "JSXMemberExpression") return `${elementName(n.object!)}.${elementName(n.property!)}`;
  return "";
}

function attr(el: JSXOpening, name: string) {
  return el.attributes.find((a) => a.type === "JSXAttribute" && (a.name as JSXName | undefined)?.name === name);
}

function staticString(a: ReturnType<typeof attr>): string | undefined {
  const v = a?.value;
  if (!v) return undefined;
  if (v.type === "Literal" && typeof v.value === "string") return v.value;
  if (v.type === "JSXExpressionContainer" && v.expression?.type === "Literal" && typeof (v.expression as Node).value === "string")
    return (v.expression as Node).value as string;
  return undefined;
}

const hasSpread = (el: JSXOpening) => el.attributes.some((a) => a.type === "JSXSpreadAttribute");

const noSelect: Rule = {
  meta: {
    type: "problem",
    docs: { description: "Disallow <select>: show the options (Segmented), or use SearchSelect for long lists." },
    messages: {
      select: "No <select>. If the options fit on screen use <Segmented>; for long or data-sized lists use <SearchSelect>.",
    },
    schema: [],
  },
  create: (context) => ({
    JSXOpeningElement(node: JSXOpening) {
      if (elementName(node.name) === "select") context.report({ node, messageId: "select" });
    },
  }),
};

const ICON_COMPONENTS = new Set(["Icon", "IconButton"]);

const iconNeedsLabel: Rule = {
  meta: {
    type: "problem",
    docs: { description: "Every icon has a label: superpos <Icon>/<IconButton> with `label`, never a bare <svg>." },
    messages: {
      label: "<{{name}}> needs a non-empty `label`: it becomes the tooltip and the accessible name.",
      svg: "Draw icons with superpos <Icon label=…> or <IconButton label=…>, not a bare <svg>, so they get a tooltip and an accessible name.",
    },
    schema: [],
  },
  create: (context) => ({
    JSXOpeningElement(node: JSXOpening) {
      const name = elementName(node.name);
      if (name === "svg") {
        context.report({ node, messageId: "svg" });
        return;
      }
      if (!ICON_COMPONENTS.has(name) || hasSpread(node)) return;
      const a = attr(node, "label");
      const s = staticString(a);
      if (!a || s?.trim() === "") context.report({ node, messageId: "label", data: { name } });
    },
  }),
};

const COLOR = /#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;

const noRawColor: Rule = {
  meta: {
    type: "problem",
    docs: { description: "Disallow hard-coded colours in style props; use the semantic tokens (var(--sp-text) …)." },
    messages: { color: "Hard-coded colour “{{value}}”. Use a semantic token, e.g. var(--sp-text) or var(--sp-surface-raised)." },
    schema: [],
  },
  create: (context) => {
    let styleDepth = 0;
    const check = (node: Node, value: string) => {
      if (styleDepth > 0 && COLOR.test(value)) context.report({ node, messageId: "color", data: { value } });
    };
    return {
      "JSXAttribute[name.name='style']"() {
        styleDepth++;
      },
      "JSXAttribute[name.name='style']:exit"() {
        styleDepth--;
      },
      Literal(node: Node) {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateElement(node: Node & { value: { raw: string } }) {
        check(node, node.value.raw);
      },
    };
  },
};

const DATE_METHODS = new Set(["toLocaleDateString", "toLocaleTimeString", "toDateString", "toTimeString", "toUTCString"]);

const noAdhocDateFormat: Rule = {
  meta: {
    type: "problem",
    docs: { description: "Format dates and times with superpos (formatDate, formatTime, useFormat), never ad hoc." },
    messages: {
      method: "{{name}}() formats by locale. Use useFormat().date / .time / .dateTime (yyyy-mm-dd, 24-hour).",
      intl: "Intl.DateTimeFormat formats by locale. Use useFormat() or formatDate/formatTime from superpos.",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression(node: Node & { callee: Node & { property?: Node & { name?: string } } }) {
      const p = node.callee.type === "MemberExpression" ? node.callee.property : undefined;
      // toLocaleString is left out: it is also Number#toLocaleString, and without types we can't tell them apart.
      if (p?.name && DATE_METHODS.has(p.name))
        context.report({ node, messageId: "method", data: { name: p.name } });
    },
    NewExpression(node: Node & { callee: Node & { object?: Node & { name?: string }; property?: Node & { name?: string } } }) {
      const c = node.callee;
      if (c.type === "MemberExpression" && c.object?.name === "Intl" && c.property?.name === "DateTimeFormat")
        context.report({ node, messageId: "intl" });
    },
  }),
};

const noModal: Rule = {
  meta: {
    type: "problem",
    docs: { description: "No modal dialogs: edit in place or on a page with its own URL; confirm destructive actions in place." },
    messages: {
      dialog: "No modal dialogs. Small edits happen in place; whole records open on their own page.",
      native: "No {{name}}(). Use <DestructiveButton> for confirmations and <InlineNotice> for feedback.",
    },
    schema: [],
  },
  create: (context) => ({
    JSXOpeningElement(node: JSXOpening) {
      if (elementName(node.name) === "dialog") return context.report({ node, messageId: "dialog" });
      const role = staticString(attr(node, "role"));
      if (role === "dialog" || role === "alertdialog") context.report({ node, messageId: "dialog" });
    },
    CallExpression(node: Node & { callee: Node & { name?: string; object?: Node & { name?: string }; property?: Node & { name?: string } } }) {
      const c = node.callee;
      const name =
        c.type === "Identifier"
          ? c.name
          : c.type === "MemberExpression" && (c.object?.name === "window" || c.object?.name === "globalThis")
            ? c.property?.name
            : undefined;
      if (name === "alert" || name === "confirm" || name === "prompt") context.report({ node, messageId: "native", data: { name } });
    },
  }),
};

const noHiddenActions: Rule = {
  meta: {
    type: "problem",
    docs: { description: "No actions reachable only by right-click or hover." },
    messages: {
      contextMenu: "No right-click menus. Put the action on a visible button on the row or in the toolbar.",
    },
    schema: [],
  },
  create: (context) => ({
    JSXOpeningElement(node: JSXOpening) {
      if (attr(node, "onContextMenu")) context.report({ node, messageId: "contextMenu" });
    },
  }),
};

export const rules = {
  "no-select": noSelect,
  "icon-needs-label": iconNeedsLabel,
  "no-raw-color": noRawColor,
  "no-adhoc-date-format": noAdhocDateFormat,
  "no-modal": noModal,
  "no-hidden-actions": noHiddenActions,
};

const plugin = {
  meta: { name: "@team-mirae/superpos/eslint" },
  rules,
  configs: {} as Record<string, unknown>,
};

plugin.configs.recommended = {
  name: "superpos/recommended",
  plugins: { superpos: plugin },
  rules: Object.fromEntries(Object.keys(rules).map((k) => [`superpos/${k}`, "error"])),
};

export default plugin;
