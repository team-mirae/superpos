import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../src/styles/tokens.css";
import "../../src/styles/components.css";
import {
  AccountSettings,
  ActionToggle,
  ClearFiltersButton,
  AppShell,
  AutosaveField,
  Button,
  codecs,
  DateRange,
  defineMessages,
  DestructiveButton,
  EmptyState,
  FilterBar,
  FontLinks,
  Icon,
  IconButton,
  icons,
  InlineNotice,
  LanguageSetting,
  LanguageToast,
  Link,
  LoadMore,
  PageHeader,
  parseDate,
  rules,
  SearchField,
  SettingsProvider,
  SettingsSection,
  Table,
  Tabs,
  ThemeSetting,
  TimeZoneSetting,
  UrlSegmented,
  useFormat,
  useLoadedCount,
  useLocation,
  useMessages,
  useNavigate,
  useTab,
  useUrlParam,
  useUrlSort,
  type Column,
} from "../../src/index.js";
import { fakeLatency, invoices, type Invoice, type Status } from "./data.js";

const m = defineMessages({
  en: {
    invoices: "Invoices",
    customers: "Customers",
    reports: "Reports",
    components: "Components",
    newInvoice: "New invoice",
    status: "Status",
    all: "All",
    draft: "Draft",
    sent: "Sent",
    paid: "Paid",
    number: "Number",
    customer: "Customer",
    issued: "Issued",
    amount: "Amount",
    actions: "Actions",
    open: "Open",
    noInvoices: "No invoices yet.",
    noMatch: "No {status} invoices match these filters.",
    searchInvoices: "Search invoices",
    issuedBetween: "Issued between",
    deleteInvoice: "Delete invoice?",
    delete: "Delete",
    deleted: "Invoice {number} deleted.",
    summary: "Summary",
    lines: "Lines",
    history: "History",
    notFound: "No invoice with this number.",
    back: "Back to invoices",
    profile: "Profile",
    appearance: "Appearance",
    regional: "Language and region",
    account: "Account",
    settings: "Settings",
  },
  ko: {
    invoices: "청구서",
    customers: "고객",
    reports: "보고서",
    components: "컴포넌트",
    newInvoice: "새 청구서",
    status: "상태",
    all: "전체",
    draft: "초안",
    sent: "발송됨",
    paid: "결제됨",
    number: "번호",
    customer: "고객",
    issued: "발행일",
    amount: "금액",
    actions: "작업",
    open: "열기",
    noInvoices: "아직 청구서가 없습니다.",
    noMatch: "이 필터에 맞는 {status} 청구서가 없습니다.",
    searchInvoices: "청구서 검색",
    issuedBetween: "발행 기간",
    deleteInvoice: "청구서를 삭제할까요?",
    delete: "삭제",
    deleted: "청구서 {number}을(를) 삭제했습니다.",
    summary: "요약",
    lines: "항목",
    history: "기록",
    notFound: "이 번호의 청구서가 없습니다.",
    back: "청구서 목록으로",
    profile: "프로필",
    appearance: "화면",
    regional: "언어 및 지역",
    account: "계정",
    settings: "설정",
  },
  ja: {
    invoices: "請求書",
    customers: "顧客",
    reports: "レポート",
    components: "コンポーネント",
    newInvoice: "新規請求書",
    status: "ステータス",
    all: "すべて",
    draft: "下書き",
    sent: "送信済み",
    paid: "支払済み",
    number: "番号",
    customer: "顧客",
    issued: "発行日",
    amount: "金額",
    actions: "操作",
    open: "開く",
    noInvoices: "請求書はまだありません。",
    noMatch: "条件に合う{status}の請求書はありません。",
    searchInvoices: "請求書を検索",
    issuedBetween: "発行期間",
    deleteInvoice: "請求書を削除しますか？",
    delete: "削除",
    deleted: "請求書{number}を削除しました。",
    summary: "概要",
    lines: "明細",
    history: "履歴",
    notFound: "この番号の請求書はありません。",
    back: "請求書一覧へ",
    profile: "プロフィール",
    appearance: "表示",
    regional: "言語と地域",
    account: "アカウント",
    settings: "設定",
  },
});

const STEP = 50;
const FILTERS = ["status", "q", "from", "to"] as const;

function InvoiceList({ data, onDelete }: { data: Invoice[]; onDelete: (id: string) => void }) {
  const t = useMessages(m);
  const f = useFormat();
  const [status] = useUrlParam("status", codecs.oneOf(["all", "draft", "sent", "paid"] as const), "all");
  const [q, setQ] = useUrlParam("q", codecs.string, "");
  const [from, setFrom] = useUrlParam("from", codecs.string, "");
  const [to, setTo] = useUrlParam("to", codecs.string, "");
  const [sort, setSort] = useUrlSort(["number", "customer", "issued", "amount"] as const, { column: "issued", direction: "desc" });
  const [n, setN] = useLoadedCount(STEP);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const id = setTimeout(() => setLoading(false), 700);
    return () => clearTimeout(id);
  }, [status, q, from, to]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const rows = data.filter(
      (i) =>
        (status === "all" || i.status === status) &&
        (!query || i.customer.toLowerCase().includes(query) || i.number.toLowerCase().includes(query)) &&
        (!parseDate(from) || f.date(i.issued) >= from) &&
        (!parseDate(to) || f.date(i.issued) <= to),
    );
    const dir = sort.direction === "asc" ? 1 : -1;
    return rows.sort((a, b) => (a[sort.column] < b[sort.column] ? -dir : a[sort.column] > b[sort.column] ? dir : 0));
  }, [data, status, q, from, to, sort, f]);

  const columns: Column<Invoice, "number" | "customer" | "issued" | "amount" | "status" | "actions">[] = [
    { key: "number", header: t("number"), sortable: true, cell: (r) => <Link href={`/invoices/${r.id}`} className="sp-text-link">{r.number}</Link> },
    { key: "customer", header: t("customer"), sortable: true },
    { key: "issued", header: t("issued"), sortable: true, cell: (r) => f.date(r.issued) },
    { key: "status", header: t("status"), cell: (r) => t(r.status) },
    { key: "amount", header: t("amount"), numeric: true, sortable: true, cell: (r) => f.number(r.amount, { minimumFractionDigits: 2 }) },
    {
      key: "actions",
      header: t("actions"),
      hideHeader: true,
      cell: (r) => (
        <DestructiveButton
          id={`del-${r.id}`}
          confirm={t("deleteInvoice")}
          onConfirm={() => {
            onDelete(r.id);
            setNotice(t("deleted", { number: r.number }));
          }}
        >
          {t("delete")}
        </DestructiveButton>
      ),
    },
  ];

  const filtersActive = status !== "all" || q || from || to;
  return (
    <>
      <PageHeader title={t("invoices")} actions={<Button variant="brand" icon={icons.Plus}>{t("newInvoice")}</Button>} />
      <FilterBar params={FILTERS}>
        <UrlSegmented
          param="status"
          defaultValue="all"
          label={t("status")}
          showLabel={false}
          options={[
            { value: "all", label: t("all") },
            { value: "draft", label: t("draft") },
            { value: "sent", label: t("sent") },
            { value: "paid", label: t("paid") },
          ]}
        />
        <SearchField label={t("searchInvoices")} value={q} onChange={(v) => setQ(v, { replace: true })} />
        <DateRange
          label={t("issuedBetween")}
          value={{ from, to }}
          onChange={(v) => {
            setFrom(v.from, { replace: true });
            setTo(v.to, { replace: true });
          }}
        />
      </FilterBar>
      <Table
        label={t("invoices")}
        columns={columns}
        rows={loading ? [] : filtered.slice(0, n)}
        rowKey={(r) => r.id}
        sort={sort}
        onSortChange={setSort}
        loading={loading}
        notice={notice && <InlineNotice tone="success" onDismiss={() => setNotice(null)}>{notice}</InlineNotice>}
        empty={
          filtersActive
            ? { reason: t("noMatch", { status: status === "all" ? "" : t(status) }).replace("  ", " "), action: <ClearFiltersButton params={FILTERS} /> }
            : { reason: t("noInvoices"), action: <Button variant="brand">{t("newInvoice")}</Button> }
        }
        footer={<LoadMore loaded={Math.min(n, filtered.length)} total={filtered.length} step={STEP} onLoadMore={() => setN(n + STEP)} />}
      />
    </>
  );
}

function InvoicePage({ invoice, onDelete }: { invoice: Invoice | undefined; onDelete: (id: string) => void }) {
  const t = useMessages(m);
  const f = useFormat();
  const nav = useNavigate();
  const tab = useTab(["summary", "lines", "history"], "summary");
  const [customer, setCustomer] = useState(invoice?.customer ?? "");
  if (!invoice) return <EmptyState reason={t("notFound")} action={<Button onClick={() => nav("/invoices")}>{t("back")}</Button>} />;
  return (
    <>
      <Link href="/invoices" className="sp-text-link">{t("back")}</Link>
      <PageHeader
        title={invoice.number}
        actions={
          <DestructiveButton id="del" confirm={t("deleteInvoice")} onConfirm={() => { onDelete(invoice.id); nav("/invoices"); }}>
            {t("delete")}
          </DestructiveButton>
        }
      />
      <Tabs label={invoice.number} defaultValue="summary" tabs={[{ value: "summary", label: t("summary") }, { value: "lines", label: t("lines") }, { value: "history", label: t("history") }]} />
      {tab === "summary" && (
        <div style={{ display: "grid", gap: "var(--sp-space-4)", maxWidth: "28rem" }}>
          <AutosaveField
            label={t("customer")}
            value={customer}
            rules={[rules.minLength(2, "2+ characters"), rules.maxLength(60)]}
            save={(v) =>
              fakeLatency(null, 500).then(() => {
                if (v.toLowerCase() === "error") throw new Error("server unreachable");
                invoice.customer = v;
                setCustomer(v);
              })
            }
          />
          <p>
            {t("issued")}: {f.dateTime(invoice.issued, { showZone: true })} · {t("amount")}: {f.number(invoice.amount, { minimumFractionDigits: 2 })}
          </p>
        </div>
      )}
      {tab !== "summary" && <EmptyState reason={`${t(tab)}: —`} action={<Button onClick={() => nav(`/invoices/${invoice.id}`)}>{t("summary")}</Button>} />}
    </>
  );
}

function SettingsPage() {
  const t = useMessages(m);
  return (
    <>
      <PageHeader title={t("settings")} />
      <SettingsSection title={t("appearance")}>
        <ThemeSetting />
      </SettingsSection>
      <SettingsSection title={t("regional")}>
        <LanguageSetting />
        <TimeZoneSetting />
      </SettingsSection>
      <SettingsSection title={t("account")}>
        <AccountSettings name="Jiwoo Park" profileHref="/me" onSignOut={() => alertless("Signed out")} />
      </SettingsSection>
    </>
  );
}

function alertless(msg: string) {
  console.info(msg);
}

function Gallery() {
  const [visible, setVisible] = useState(false);
  const [pw, setPw] = useState("");
  return (
    <>
      <PageHeader title="Components" />
      <SettingsSection title="Icons">
        <div style={{ display: "flex", gap: "var(--sp-space-2)", alignItems: "center" }}>
          <IconButton icon={icons.Copy} label="Copy link" />
          <IconButton icon={icons.Archive} label="Archive" shortcut="E" />
          <IconButton icon={icons.Trash} label="Delete" />
          <Icon icon={icons.CloudCheck} label="Synced 2 minutes ago" tone="muted" />
          <Button icon={icons.Download}>Export CSV</Button>
        </div>
      </SettingsSection>
      <SettingsSection title="Choices">
        <UrlSegmented param="mode" defaultValue="simple" label="Mode" options={[{ value: "simple", label: "Simple" }, { value: "advanced", label: "Advanced" }, { value: "custom", label: "Custom" }]} />
        <UrlSegmented param="billing" defaultValue="monthly" label="Billing" emphasis="brand" options={[{ value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly" }]} />
        <ActionToggle on={visible} onChange={setVisible} actions={{ turnOn: "Make visible", turnOff: "Hide" }} />
      </SettingsSection>
      <SettingsSection title="Validation">
        <PasswordDemo value={pw} onChange={setPw} />
      </SettingsSection>
      <SettingsSection title="Feedback">
        <InlineNotice tone="error" action={<Button>Retry</Button>}>Couldn't send: mailbox full.</InlineNotice>
      </SettingsSection>
    </>
  );
}

function PasswordDemo({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <AutosaveField
      label="Password"
      type="password"
      value={value}
      rules={[rules.minLength(8), rules.pattern(/\d/, "a number")]}
      save={(v) => fakeLatency(null, 300).then(() => onChange(v))}
    />
  );
}

function App() {
  const t = useMessages(m);
  const { pathname } = useLocation();
  const [data, setData] = useState(invoices);
  const remove = (id: string) => setData((d) => d.filter((i) => i.id !== id));
  const invoiceMatch = /^\/invoices\/(\d+)$/.exec(pathname);
  let page;
  if (invoiceMatch) page = <InvoicePage key={invoiceMatch[1]} invoice={data.find((i) => i.id === invoiceMatch[1])} onDelete={remove} />;
  else if (pathname === "/settings") page = <SettingsPage />;
  else if (pathname === "/components") page = <Gallery />;
  else if (pathname === "/customers" || pathname === "/reports" || pathname === "/me")
    page = <EmptyState reason={`${pathname.slice(1)}: not part of the playground.`} action={<Link href="/invoices" className="sp-button">{t("invoices")}</Link>} />;
  else page = <InvoiceList data={data} onDelete={remove} />;

  return (
    <AppShell
      nav={[
        { href: "/invoices", label: t("invoices"), icon: icons.FileText },
        { href: "/customers", label: t("customers"), icon: icons.Users },
        { href: "/reports", label: t("reports"), icon: icons.ChartColumn },
        { href: "/components", label: t("components"), icon: icons.Shapes },
      ]}
      account={{ name: "Jiwoo Park", profileHref: "/me", settingsHref: "/settings", onSignOut: () => alertless("Signed out") }}
    >
      {page}
      <LanguageToast />
    </AppShell>
  );
}

if (location.pathname === "/") history.replaceState(null, "", "/invoices");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SettingsProvider>
      <FontLinks />
      <App />
    </SettingsProvider>
  </StrictMode>,
);

export type { Status };
