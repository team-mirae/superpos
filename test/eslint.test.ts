import { RuleTester } from "eslint";
import { describe, it } from "vitest";
import plugin from "../src/eslint/index.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester({
  languageOptions: { ecmaVersion: "latest", sourceType: "module", parserOptions: { ecmaFeatures: { jsx: true } } },
});
const rule = (name: keyof typeof plugin.rules) => plugin.rules[name] as never;

tester.run("no-select", rule("no-select"), {
  valid: ["<SearchSelect label='Country' />", "<Segmented label='x' />"],
  invalid: [{ code: "<select><option>a</option></select>", errors: [{ messageId: "select" }] }],
});

tester.run("icon-needs-label", rule("icon-needs-label"), {
  valid: ["<IconButton icon={Copy} label='Copy link' />", "<Icon icon={Check} label={status} />", "<IconButton {...props} />"],
  invalid: [
    { code: "<IconButton icon={Copy} />", errors: [{ messageId: "label" }] },
    { code: "<Icon icon={Check} label='' />", errors: [{ messageId: "label" }] },
    { code: "<svg viewBox='0 0 24 24'><path d='M0 0' /></svg>", errors: [{ messageId: "svg" }] },
  ],
});

tester.run("no-raw-color", rule("no-raw-color"), {
  valid: ["<div style={{ color: 'var(--sp-text)' }} />", "const id = '#section';", "<a href='#top' />"],
  invalid: [
    { code: "<div style={{ color: '#9f0000' }} />", errors: [{ messageId: "color" }] },
    { code: "<div style={{ background: `rgb(0 0 0)` }} />", errors: [{ messageId: "color" }] },
    { code: "<div style={{ borderColor: 'hsl(0 0% 0%)' }} />", errors: [{ messageId: "color" }] },
  ],
});

tester.run("no-adhoc-date-format", rule("no-adhoc-date-format"), {
  valid: ["format.date(d)", "n.toLocaleString()"],
  invalid: [
    { code: "d.toLocaleDateString('en-US')", errors: [{ messageId: "method" }] },
    { code: "new Intl.DateTimeFormat('ko', { dateStyle: 'long' })", errors: [{ messageId: "intl" }] },
  ],
});

tester.run("no-modal", rule("no-modal"), {
  valid: ["<DestructiveButton confirm='Delete invoice?' />", "<div role='region' />"],
  invalid: [
    { code: "<dialog open />", errors: [{ messageId: "dialog" }] },
    { code: "<div role='dialog' />", errors: [{ messageId: "dialog" }] },
    { code: "if (confirm('Sure?')) go()", errors: [{ messageId: "native" }] },
    { code: "window.alert('x')", errors: [{ messageId: "native" }] },
  ],
});

tester.run("no-hidden-actions", rule("no-hidden-actions"), {
  valid: ["<tr onClick={open} />"],
  invalid: [{ code: "<tr onContextMenu={menu} />", errors: [{ messageId: "contextMenu" }] }],
});
