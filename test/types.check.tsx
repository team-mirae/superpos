// Type-level rules. Checked by `npm run typecheck`; each @ts-expect-error must stay an error.
import { AppShell, Button, DestructiveButton, EmptyState, Icon, IconButton, Segmented, Table, ActionToggle, icons, type LucideIcon, type NavItem } from "../src/index.js";

const item: NavItem = { href: "/a", label: "A", icon: icons.House };
const account = { name: "N", profileHref: "/me", settingsHref: "/settings", onSignOut() {} };

export const checks = [
  // @ts-expect-error IconButton requires a label
  <IconButton icon={icons.Copy} />,
  // @ts-expect-error status icons require a label
  <Icon icon={icons.Check} />,
  // @ts-expect-error only Lucide icons from superpos
  <IconButton icon={{ name: "x", nodes: [] }} label="X" />,
  // @ts-expect-error Button text is required and is plain text
  <Button />,
  // @ts-expect-error a destructive button requires its confirm question
  <DestructiveButton id="d" onConfirm={() => {}}>Delete</DestructiveButton>,
  // @ts-expect-error a toggle names the action for each state
  <ActionToggle on onChange={() => {}} />,
  // @ts-expect-error a segmented control shows at least two options
  <Segmented label="x" value="a" onChange={() => {}} options={[{ value: "a", label: "A" }]} />,
  // @ts-expect-error Table requires an empty state
  <Table label="t" columns={[]} rows={[]} rowKey={() => ""} />,
  // @ts-expect-error EmptyState requires the next action
  <EmptyState reason="No invoices yet." />,
  // @ts-expect-error at most four sections (Settings is the fifth bottom tab)
  <AppShell nav={[item, item, item, item, item]} account={account}>x</AppShell>,
  // @ts-expect-error the account area needs Sign out
  <AppShell nav={[item]} account={{ name: "N", profileHref: "/me", settingsHref: "/s" }}>x</AppShell>,
];

// @ts-expect-error there is no Modal
import { Modal } from "../src/index.js";
// @ts-expect-error there is no Switch
import { Switch } from "../src/index.js";
// @ts-expect-error there is no Toast besides LanguageToast
import { Toast } from "../src/index.js";
// @ts-expect-error there is no Select besides SearchSelect
import { Select } from "../src/index.js";
// @ts-expect-error there is no Menu
import { Menu } from "../src/index.js";
// @ts-expect-error there is no Spinner
import { Spinner } from "../src/index.js";

export type { LucideIcon };
export { Modal, Switch, Toast, Select, Menu, Spinner };
