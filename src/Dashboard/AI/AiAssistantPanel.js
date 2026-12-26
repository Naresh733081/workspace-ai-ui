import React, { useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import { autoTable } from "jspdf-autotable";
import {
  FiAlertTriangle,
  FiAlignLeft,
  FiBarChart2,
  FiCalendar,
  FiCheckCircle,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiChevronUp,
  FiColumns,
  FiCopy,
  FiDatabase,
  FiDownload,
  FiFileText,
  FiFilter,
  FiHelpCircle,
  FiInbox,
  FiLayers,
  FiMaximize2,
  FiMic,
  FiMicOff,
  FiMinimize2,
  FiMinusCircle,
  FiPieChart,
  FiPlus,
  FiSearch,
  FiSend,
  FiTrendingUp,
  FiX,
} from "react-icons/fi";
import { askAiAssistant } from "../../Services/aiAssistantService";
import "./AiAssistantPanel.css";
import FollowUps from "./FollowUps";
import ExportChatMenu from "./ExportChatMenu";
import ValuePicker, { detectKind } from "./ValuePicker";
import useFloatingWindow from "./useFloatingWindow";
import SmartChart from "./SmartChart";
import Presets, { rememberQuestion } from "./Presets";
import "./upgrades.css";
import VoiceControls from "./VoiceControls";
import { ReplyMessage, ServerPager } from "./AssistantReply";
import { createPortal } from "react-dom";

/* ==========================================================================
   Constants
   ========================================================================== */

const CHART_COLORS = [
  "#4f46e5", "#0d9488", "#f59e0b", "#ec4899", "#06b6d4",
  "#84cc16", "#f97316", "#8b5cf6", "#14b8a6", "#ef4444",
];

const COLUMN_LABELS = {
  category: "Group",
  billCount: "Bills",
  billSeqId: "Bill Seq ID",
  billNumber: "Bill No",
  sapBillNumber: "CFMS Bill No",
  ddo: "DDO",
  ddoName: "DDO Name",
  district: "District",
  executingDepartmentCode: "Exec. Dept Code",
  executingDepartment: "Executing Department",
  sanctionDepartmentId: "Sanction Dept ID",
  sanctionDepartmentCode: "Sanction Dept Code",
  sanctionDepartment: "Sanction Department",
  billTypeCode: "Bill Type Code",
  billTypeDescription: "Bill Type",
  billType: "Bill Type",
  billStatusCode: "Status Code",
  billStatusDescription: "Bill Status",
  billStatus: "Bill Status",
  paidStatus: "Payment Status",
  grossAmount: "Gross Amount",
  totalDeduction: "Deduction",
  netAmount: "Net Amount",
  scheme: "Scheme",
  fundType: "Fund Type",
  approvedOn: "Approved On",
  createdOn: "Created On",
  status: "Status",
  recordCount: "Records",
  groups: "Groups",
  contractorId: "Contractor ID",
  contractorName: "Contractor",
  paidCount: "Paid Bills",
  paidGrossAmount: "Paid Gross Amount",
  paidNetAmount: "Paid Net Amount",
  unpaidCount: "Unpaid Bills",
  unpaidNetAmount: "Unpaid Net Amount",
  unpaidGrossAmount: "Unpaid Gross Amount",
  agreementValue: "Agreement Value",
  asAmount: "AS Amount",
  tsAmount: "TS Amount",
  paymentDate: "Paid On",
  returnedRows: "On this page",
};

// Columns are shown in this order first; everything else follows.
const COLUMN_PRIORITY = [
  "category", "status", "billNumber", "sapBillNumber", "billStatusDescription", "billStatus", "paidStatus",
  "billCount", "grossAmount", "totalDeduction", "netAmount", "ddo", "ddoName", "district",
  "executingDepartment", "sanctionDepartment", "billTypeDescription", "scheme", "fundType",
  "createdOn", "approvedOn",
];

// Technical columns hidden by default in record tables (can be switched on from "Columns").
const HIDDEN_BY_DEFAULT = [
  "billSeqId", "executingDepartmentCode", "sanctionDepartmentId",
  "sanctionDepartmentCode", "billStatusCode", "billTypeCode",
];

const METRIC_DEFS = [
  { key: "billCount", label: "Bill count" },
  { key: "grossAmount", label: "Gross amount" },
  { key: "totalDeduction", label: "Deduction" },
  { key: "netAmount", label: "Net amount" },
];

const KPI_META = {
  billCount: { label: "Total bills", icon: FiFileText, color: "#4f46e5" },
  recordCount: { label: "Records", icon: FiFileText, color: "#4f46e5" },
  grossAmount: { label: "Gross amount", icon: FiTrendingUp, color: "#0d9488" },
  totalDeduction: { label: "Deduction", icon: FiMinusCircle, color: "#f59e0b" },
  netAmount: { label: "Net amount", icon: FiCheckCircle, color: "#16a34a" },
};

const SUGGESTION_GROUPS = [
  {
    title: "Find bills",
    icon: FiFileText,
    items: [
      ["Pending bills", "Show pending bills"],
      ["Approved but unpaid", "Show approved but unpaid bills"],
      ["Bills for a DDO", "Show bills for DDO code "],
      ["Bills above 10 lakh", "Show bills above 10 lakh"],
    ],
  },
  {
    title: "Analyse",
    icon: FiLayers,
    items: [
      ["Bills against each DDO", "Show bills against each DDO"],
      ["Top departments", "Show top execution departments by bill count"],
      ["Monthly amounts", "Show monthly gross and net bill amount"],
      ["Unpaid by district", "Show approved but unpaid bills by district"],
    ],
  },
  {
    title: "Charts",
    icon: FiBarChart2,
    items: [
      ["District bar chart", "Show district-wise bill count as a bar chart"],
      ["Status pie chart", "Show bills by bill status as a pie chart"],
      ["Monthly trend", "Show line chart for bills by month"],
      ["Monthly by status", "Show monthly bills by bill status as a line chart"],
    ],
  },
];


const WARNING_TEXT = {
  DATE_OUTSIDE_CURRENT_FINANCIAL_YEAR_IGNORED:
    "Only the current financial year is available, so the dates you asked for were not used.",
  GROUPING_TAKEN_FROM_MODEL:
    "I guessed how to group this. Check the grouping chip above, or say it as “by district”, “by month”, and so on.",
};

const CHART_RESPONSE_TYPES = ["BAR_CHART", "PIE_CHART", "LINE_CHART"];

/* ==========================================================================
   Formatting helpers
   ========================================================================== */

const titleCase = (value) =>
  String(value || "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const labelFor = (key) => COLUMN_LABELS[key] || titleCase(key);
const isObject = (value) => value !== null && typeof value === "object";
const num = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
};

const isAmountKey = (key) => /amount|deduction|agreementValue/i.test(String(key));
const isCountKey = (key) => /^(billCount|paidCount|unpaidCount|count|recordCount|groups)$/i.test(String(key));
const isNumericKey = (key) => isAmountKey(key) || isCountKey(key);
const isStatusKey = (key) => /^(billStatusDescription|paidStatus|status|billStatus)$/.test(String(key));
// Text columns that can hold long strings: they get a capped height and scroll inside the cell.
const isLongTextKey = (key) => /contractor|name|description/i.test(String(key));
// Shows the text in the cell. Long text gets an expand button that opens the full text in a dialog.
function LongTextCell({ text, label }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const isLong = text.length > 40;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <span className="wms-ai-longtext">
        <span className="wms-ai-longtext-body">{text}</span>
        {isLong && (
          <button
            type="button"
            className="wms-ai-expand-btn"
            onClick={() => setOpen(true)}
            aria-label={`View full ${label}`}
            title="View full text"
          >
            <FiMaximize2 />
          </button>
        )}
      </span>

      {open && createPortal(
        <div className="wms-ai-dialog-backdrop" onMouseDown={() => setOpen(false)}>
          <div
            className="wms-ai-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="wms-ai-dialog-head">
              <strong>{label}</strong>
              <div className="wms-ai-dialog-actions">
                <button type="button" className="wms-ai-tool-btn" onClick={copy}>
                  <FiCopy /> {copied ? "Copied" : "Copy"}
                </button>
                <button type="button" className="wms-ai-dialog-close" onClick={() => setOpen(false)} aria-label="Close">
                  <FiX />
                </button>
              </div>
            </div>
            <div className="wms-ai-dialog-body">{text}</div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/* ---------- Contractors: array-style names + CSV ids → chips ---------- */

const PLACEHOLDERS = new Set(["", "null", "undefined", "nan", "-"]);

// Trims a value and drops placeholders such as null, NULL or "-".
const cleanItem = (value) => {
  const text = String(value ?? "").replace(/^"+|"+$/g, "").trim();
  return PLACEHOLDERS.has(text.toLowerCase()) ? "" : text;
};

// Handles '{"a","b"}', a real array, or "1,2". Quoted items may contain commas.
const parseList = (raw) => {
  if (raw === null || raw === undefined) return [];
  if (Array.isArray(raw)) return raw.map(cleanItem).filter(Boolean);
  const text = String(raw).trim().replace(/^\{/, "").replace(/\}$/, "");
  const items = [];
  const re = /"((?:[^"\\]|\\.)*)"|([^,"]+)|"/g; // last alternative absorbs a stray quote
  let match;
  while ((match = re.exec(text))) {
    const value = (match[1] ?? match[2] ?? "").replace(/\\"/g, '"');
    const cleaned = cleanItem(value);
    if (cleaned) items.push(cleaned);
  }
  return items;
};

// "1000584131-GUNDALA SURESH REDDY" → { id, name }. Names without a numeric prefix keep the whole text.
const splitContractor = (item) => {
  const dash = item.indexOf("-");
  if (dash > 0 && /^\d+$/.test(item.slice(0, dash).trim())) {
    return { id: item.slice(0, dash).trim(), name: item.slice(dash + 1).trim() };
  }
  return { id: "", name: item };
};

const contractorItems = (names, ids) => {
  const idList = parseList(ids);
  const fromNames = parseList(names).map(splitContractor);

  if (!fromNames.length) return idList.map((id) => ({ id, name: "" }));

  const matched = fromNames.map((contractor, index) => ({
    ...contractor,
    id: contractor.id || idList[index] || "",
  }));
  const leftover = idList.slice(fromNames.length).map((id) => ({ id, name: "" }));
  return [...matched, ...leftover];
};

function ContractorCell({ names, ids }) {
  const items = useMemo(() => contractorItems(names, ids), [names, ids]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!items.length) return <span className="wms-ai-muted">-</span>;

  const shown = items.slice(0, 2);
  const extra = items.length - shown.length;
  const q = query.trim().toLowerCase();
  const matches = q
    ? items.filter((c) => `${c.id} ${c.name}`.toLowerCase().includes(q))
    : items;

  const closeDialog = () => { setOpen(false); setQuery(""); };

  return (
    <>
      <div className="wms-ai-contractors">
        {shown.map((c, index) => (
          <span className="wms-ai-contractor" key={`${c.id}-${index}`} title={c.name || c.id}>
            <span className="wms-ai-contractor-name">{c.name || c.id}</span>
            {c.name && c.id && <span className="wms-ai-contractor-id">{c.id}</span>}
          </span>
        ))}
        {extra > 0 && (
          <button type="button" className="wms-ai-contractor-more" onClick={() => setOpen(true)}>
            +{extra} more
          </button>
        )}
      </div>

      {open && createPortal(
        <div className="wms-ai-dialog-backdrop" onMouseDown={closeDialog}>
          <div
            className="wms-ai-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`Contractors (${items.length})`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="wms-ai-dialog-head">
              <strong>Contractors <span className="wms-ai-muted">({items.length})</span></strong>
              <button type="button" className="wms-ai-dialog-close" onClick={closeDialog} aria-label="Close">
                <FiX />
              </button>
            </div>
            <div className="wms-ai-dialog-search">
              <FiSearch />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search contractors…"
                aria-label="Search contractors"
              />
            </div>
            <ul className="wms-ai-contractor-list">
              {matches.map((c, index) => (
                <li key={`${c.id}-${index}`}>
                  <span className="wms-ai-contractor-avatar">{(c.name || c.id || "?").charAt(0)}</span>
                  <span className="wms-ai-contractor-text">
                    <span className="wms-ai-contractor-name">{c.name || "—"}</span>
                    {c.id && <span className="wms-ai-contractor-id">{c.id}</span>}
                  </span>
                </li>
              ))}
              {!matches.length && <li className="wms-ai-muted">No contractors match.</li>}
            </ul>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

const inr = (n, digits = 2) =>
  `₹${n.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
const crore = (n) =>
  `₹${(n / 1e7).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Cr`;
const compactInr = (n) => {
  const a = Math.abs(n);
  if (a >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (a >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return inr(n, 0);
};
const formatAmount = (n, unit) => (unit === "cr" ? crore(n) : inr(n));

const temporalKey = /date|time|createdon|approvedon|paidon|payment/i;
const displayTemporal = (value, key = "") => {
  if (typeof value !== "string") return null;
  const month = value.match(/^(\d{4})-(\d{2})$/);
  if (month && (String(key).toLowerCase() === "category" || /month/i.test(key))) {
    const monthName = new Date(2000, Number(month[2]) - 1, 1).toLocaleString("en-IN", { month: "short" });
    return `${month[1]}-${monthName}`;
  }
  if (!temporalKey.test(String(key)) || !/\d{4}-\d{2}-\d{2}/.test(value)) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  const hasTime = /T|\d{2}:\d{2}/.test(value);
  return hasTime
    ? parsed.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit", hour12: true,
    })
    : parsed.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric",
    });
};

const displayValue = (value, key = "") => {
  if (value === null || value === undefined || value === "") return "-";
  const temporal = displayTemporal(value, key);
  if (temporal) return temporal;
  if (typeof value === "number") return value.toLocaleString("en-IN");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (isObject(value)) return JSON.stringify(value);
  return String(value);
};

const formatCell = (value, key, unit = "full") => {
  if (value === null || value === undefined || value === "") return "-";
  if (isAmountKey(key)) {
    const n = num(value);
    if (n !== null) return formatAmount(n, unit);
  }
  if (isCountKey(key)) {
    const n = num(value);
    if (n !== null) return n.toLocaleString("en-IN");
  }
  return displayValue(value, key);
};

/* Table-only formatting. Default unit is crores; the toggle switches to rupees. */
const AMOUNT_UNITS = {
  cr: { label: "Cr", divisor: 1e7 },
  full: { label: "₹", divisor: 1 },
};
const round2 = (n) => Math.round(n * 100) / 100;

// "Gross Amount (Cr)", "Bills", ... PDF uses "Rs" because its built-in font has no ₹ glyph.
const tableHeader = (key, unit = "cr", forPdf = false) => {
  if (!isAmountKey(key)) return labelFor(key);
  const symbol = unit === "cr" ? "Cr" : forPdf ? "Rs" : "₹";
  return `${labelFor(key)} (${symbol})`;
};

// Plain text for a table cell: no ₹ sign and no unit suffix.
const tableText = (value, key, unit = "cr") => {
  if (value === null || value === undefined || value === "") return "-";
  if (isAmountKey(key)) {
    const n = num(value);
    if (n !== null) {
      return (n / AMOUNT_UNITS[unit].divisor).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
  }
  if (isCountKey(key)) {
    const n = num(value);
    if (n !== null) return n.toLocaleString("en-IN");
  }
  return displayValue(value, key);
};

const prettyLabel = (label) =>
  String(label ?? "Unknown").split(" • ").map((part) => displayValue(part, "category")).join(" • ");

const prettyTitle = (title) =>
  String(title || "").replace(/ by ([A-Z_]+)$/, (_, dim) => ` by ${titleCase(dim.toLowerCase())}`);

const statusTone = (text) => {
  const t = String(text || "").toLowerCase();
  if (/reject|cancel|fail/.test(t)) return "danger";
  if (/not paid|unpaid|wfc|pending|waiting/.test(t)) return "warn";
  if (/paid/.test(t)) return "success";
  if (/approved/.test(t)) return "info";
  if (/process|submitted|verif/.test(t)) return "violet";
  return "neutral";
};

const safeName = (value) =>
  String(value || "wms-report").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "wms-report";

/* ==========================================================================
   Response helpers
   ========================================================================== */

const rowsFrom = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.groups)) return data.groups;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

const chartRowsFromLabels = (data) =>
  Array.isArray(data?.labels) && Array.isArray(data?.values)
    ? data.labels.map((label, index) => ({ category: label, value: Number(data.values[index]) || 0 }))
    : [];

const detectLabelKey = (rows) =>
  ["category", "label", "name", "status", "district", "ddo", "executingDepartment", "sanctionDepartment"]
    .find((key) => rows.some((row) => row?.[key] !== undefined)) || "category";

const detectMetrics = (rows, labelKey) => {
  const known = METRIC_DEFS.filter((m) => rows.some((row) => row && row[m.key] !== undefined));
  if (known.length) return known;
  const keys = [...new Set(rows.flatMap((row) => (isObject(row) ? Object.keys(row) : [])))]
    .filter((key) => key !== labelKey && rows.some((row) => num(row?.[key]) !== null));
  return keys.slice(0, 1).map((key) => ({ key, label: labelFor(key) }));
};

const EXPORT_HELPERS = {
  rowsFrom, chartRowsFromLabels, labelFor, formatCell, prettyTitle,
  hidden: HIDDEN_BY_DEFAULT,
};

/* ==========================================================================
   Small presentational pieces
   ========================================================================== */

function CellValue({ value, column, unit }) {
  if (isStatusKey(column) && value) {
    return <span className={`wms-ai-badge tone-${statusTone(value)}`}>{String(value)}</span>;
  }
  return <>{formatCell(value, column, unit)}</>;
}

function KpiGrid({ row }) {
  const entries = Object.entries(row || {}).filter(([, value]) => num(value) !== null);
  if (!entries.length) return null;
  return (
    <div className="wms-ai-kpi-grid">
      {entries.map(([key, value]) => {
        const meta = KPI_META[key] || { label: labelFor(key), icon: FiFileText, color: "#4f46e5" };
        const Icon = meta.icon;
        const n = num(value);
        return (
          <div className="wms-ai-kpi" key={key} style={{ "--kpi-color": meta.color }}>
            <div className="wms-ai-kpi-label"><Icon /> {meta.label}</div>
            <div className="wms-ai-kpi-value">
              {isAmountKey(key) ? compactInr(n) : n.toLocaleString("en-IN")}
            </div>
            {isAmountKey(key) && <div className="wms-ai-kpi-sub">{inr(n)}</div>}
          </div>
        );
      })}
    </div>
  );
}

const BILL_SECTIONS = [
  ["Bill", ["billNumber", "sapBillNumber", "billSeqId", "billTypeDescription", "billType"]],
  ["Organisation", [
    "district", "ddo", "ddoName", "executingDepartment", "executingDepartmentCode",
    "sanctionDepartment", "sanctionDepartmentCode", "sanctionDepartmentId",
  ]],
  ["Scheme & dates", ["scheme", "fundType", "createdOn", "approvedOn"]],
];
const BILL_HEADLINE_KEYS = ["billStatusDescription", "billStatus", "paidStatus", "grossAmount", "totalDeduction", "netAmount"];

function BillCard({ row }) {
  const used = new Set([...BILL_HEADLINE_KEYS, ...BILL_SECTIONS.flatMap(([, keys]) => keys)]);
  const other = Object.keys(row || {}).filter((key) => !used.has(key) && row[key] !== null && row[key] !== undefined);
  const sections = [...BILL_SECTIONS, ...(other.length ? [["Other", other]] : [])];
  const amounts = Object.fromEntries(
    ["grossAmount", "totalDeduction", "netAmount"].filter((key) => row?.[key] !== undefined).map((key) => [key, row[key]])
  );
  return (
    <div>
      <div className="wms-ai-bill-head">
        <div className="wms-ai-bill-no">
          <small>Bill number</small>
          <strong>{displayValue(row?.billNumber ?? row?.billSeqId)}</strong>
        </div>
        <div className="wms-ai-badges">
          {(row?.billStatus || row?.billStatusDescription) && (
            <span className={`wms-ai-badge tone-${statusTone(row.billStatus || row.billStatusDescription)}`}>
              {row.billStatus || row.billStatusDescription}
            </span>
          )}
          {row?.paidStatus && (
            <span className={`wms-ai-badge tone-${statusTone(row.paidStatus)}`}>{row.paidStatus}</span>
          )}
        </div>
      </div>
      <KpiGrid row={amounts} />
      <div className="wms-ai-detail-sections">
        {sections.map(([title, keys]) => {
          const visible = keys.filter((key) => row?.[key] !== undefined);
          if (!visible.length) return null;
          return (
            <div className="wms-ai-detail-section" key={title}>
              <h4>{title}</h4>
              {visible.map((key) => (
                <div className="wms-ai-detail-item" key={key}>
                  <span>{labelFor(key)}</span>
                  <strong>{formatCell(row[key], key)}</strong>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ==========================================================================
   Data table: search, sort, column chooser, paging, totals, export
   ========================================================================== */

function DataTable({ rows, title, serverPaged }) {
  const allColumns = useMemo(() => {
    const keys = [...new Set(rows.flatMap((row) => (isObject(row) ? Object.keys(row) : [])))];
    const rank = (key) => {
      const index = COLUMN_PRIORITY.indexOf(key);
      return index === -1 ? 999 : index;
    };
    return keys
      .map((key, index) => [key, index])
      .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
      .map(([key]) => key);
  }, [rows]);

  const isAggregate = allColumns.includes("billCount") || allColumns.includes("category");
  const hasAmounts = allColumns.some(isAmountKey);

  const [hidden, setHidden] = useState(
    () => new Set(isAggregate ? [] : HIDDEN_BY_DEFAULT.filter((key) => allColumns.includes(key)))
  );
  const [unit, setUnit] = useState("cr");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(serverPaged ? 100 : 10);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  const columns = allColumns.filter(
    (key) => !hidden.has(key) && !(key === "contractorId" && allColumns.includes("contractorName"))
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      Object.values(row || {}).some((value) => value !== null && value !== undefined && String(value).toLowerCase().includes(q))
    );
  }, [rows, query]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const direction = sort.dir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const x = a?.[sort.key];
      const y = b?.[sort.key];
      if (x === null || x === undefined) return 1;
      if (y === null || y === undefined) return -1;
      if (typeof x === "number" && typeof y === "number") return (x - y) * direction;
      return String(x).localeCompare(String(y), undefined, { numeric: true }) * direction;
    });
  }, [filtered, sort]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const offset = safePage * pageSize;
  const pageRows = sorted.slice(offset, offset + pageSize);
  const showFrom = sorted.length ? offset + 1 : 0;
  const showTo = Math.min(sorted.length, offset + pageSize);

  const barKey = isAggregate && sorted.length > 1
    ? (allColumns.includes("billCount") ? "billCount" : allColumns.find(isAmountKey))
    : null;
  const barMax = barKey ? Math.max(1, ...sorted.map((row) => num(row?.[barKey]) || 0)) : 1;

  const totals = useMemo(() => {
    if (!isAggregate || sorted.length < 2) return null;
    const result = {};
    allColumns.filter(isNumericKey).forEach((key) => {
      result[key] = sorted.reduce((sum, row) => sum + (num(row?.[key]) || 0), 0);
    });
    return Object.keys(result).length ? result : null;
  }, [isAggregate, sorted, allColumns]);

  const toggleSort = (key) =>
    setSort((current) =>
      !current || current.key !== key ? { key, dir: "asc" } : current.dir === "asc" ? { key, dir: "desc" } : null
    );

  const toggleColumn = (key) =>
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else if (allColumns.length - next.size > 1) next.add(key);
      return next;
    });

  /* ---------- Export: same columns, order, Sl No and unit as the screen ---------- */

  const exportValue = (value, key) => {
    if (value === null || value === undefined) return "";
    if (isAmountKey(key)) {
      const n = num(value);
      if (n !== null) return round2(n / AMOUNT_UNITS[unit].divisor);
    }
    if (isCountKey(key)) {
      const n = num(value);
      if (n !== null) return n;
    }
    const temporal = displayTemporal(value, key);
    if (temporal) return temporal;
    return isObject(value) ? JSON.stringify(value) : value;
  };

  const buildExport = () =>
    sorted.map((row, index) =>
      Object.fromEntries([
        ["Sl No", index + 1],
        ...columns.map((key) => [tableHeader(key, unit), exportValue(row?.[key], key)]),
      ])
    );

  const fileBase = safeName(title);

  const downloadExcel = () => {
    if (!sorted.length) return;
    const sheet = XLSX.utils.json_to_sheet(buildExport());
    sheet["!cols"] = [
      { wch: 7 },
      ...columns.map((key) => ({ wch: Math.max(14, tableHeader(key, unit).length + 4) })),
    ];
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "WMS Data");
    XLSX.writeFile(book, `${fileBase}.xlsx`);
  };

  const downloadCsv = () => {
    if (!sorted.length) return;
    const csv = XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(buildExport()));
    const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${fileBase}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const downloadPdf = () => {
    if (!sorted.length) return;
    const doc = new jsPDF({ orientation: "landscape" });
    // PDF column indexes: 0 is Sl No, then the visible columns.
    const rightAligned = new Set(columns.map((key, index) => (isNumericKey(key) ? index + 1 : -1)));
    doc.text(title || "WMS Report", 14, 12);
    autoTable(doc, {
      head: [["Sl No", ...columns.map((key) => tableHeader(key, unit, true))]],
      body: sorted.map((row, index) => [
        String(index + 1),
        ...columns.map((key) => tableText(row?.[key], key, unit)),
      ]),
      startY: 18,
      styles: { fontSize: 7 },
      headStyles: { fillColor: [79, 70, 229] },
      didParseCell(data) {
        if (data.column.index === 0) data.cell.styles.halign = "center";
        else if (rightAligned.has(data.column.index)) data.cell.styles.halign = "right";
      },
    });
    doc.save(`${fileBase}.pdf`);
  };

  if (!rows.length || !allColumns.length) return null;

  return (
    <div className="wms-ai-table-card">
      <div className="wms-ai-toolbar">
        <label className="wms-ai-search">
          <FiSearch />
          <input
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(0); }}
            placeholder="Search in results…"
            aria-label="Search in results"
          />
        </label>
        {hasAmounts && (
          <div className="wms-ai-seg" role="group" aria-label="Amount unit">
            <button type="button" className={unit === "cr" ? "is-active" : ""} onClick={() => setUnit("cr")}>Crores</button>
            <button type="button" className={unit === "full" ? "is-active" : ""} onClick={() => setUnit("full")}>₹</button>
          </div>
        )}
        <div className="wms-ai-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className={`wms-ai-tool-btn ${menuOpen ? "is-active" : ""}`}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <FiColumns /> Columns
          </button>
          {menuOpen && (
            <div className="wms-ai-columns-menu">
              {allColumns.map((key) => (
                <label key={key}>
                  <input type="checkbox" checked={!hidden.has(key)} onChange={() => toggleColumn(key)} />
                  {labelFor(key)}
                </label>
              ))}
            </div>
          )}
        </div>
        <span className="wms-ai-toolbar-spacer" />
        <button type="button" className="wms-ai-tool-btn" onClick={downloadExcel} title="Download as Excel"><FiDownload /> Excel</button>
        <button type="button" className="wms-ai-tool-btn" onClick={downloadCsv} title="Download as CSV"><FiDownload /> CSV</button>
        <button type="button" className="wms-ai-tool-btn" onClick={downloadPdf} title="Download as PDF"><FiDownload /> PDF</button>
      </div>

      <div className="wms-ai-table-wrap">
        <table className="wms-ai-table">
          <thead>
            <tr>
              <th className="is-sl">
                <span className="wms-ai-th-static">Sl No</span>
              </th>
              {columns.map((key, index) => (
                <th
                  key={key}
                  className={[isNumericKey(key) && "is-num", index === 0 && "is-first"].filter(Boolean).join(" ")}
                >
                  <button type="button" onClick={() => toggleSort(key)}>
                    {tableHeader(key, unit)}
                    {sort?.key === key && (sort.dir === "asc" ? <FiChevronUp /> : <FiChevronDown />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                <td className="is-sl">{offset + rowIndex + 1}</td>
                {columns.map((key, index) => {
                  const value = row?.[key];
                  const n = num(value);
                  if (key === "contractorName") {
                    return (
                      <td key={key} className={index === 0 ? "is-first" : ""}>
                        <ContractorCell names={row?.contractorName} ids={row?.contractorId} />
                      </td>
                    );
                  }
                  return (
                    <td
                      key={key}
                      className={[isNumericKey(key) && "is-num", index === 0 && "is-first"].filter(Boolean).join(" ")}
                      title={isAmountKey(key) && n !== null ? inr(n) : undefined}
                    >
                      {barKey === key && n !== null && (
                        <span className="wms-ai-cell-bar" style={{ width: `${Math.max(2, (n / barMax) * 100)}%` }} />
                      )}
                      <span className={`wms-ai-cell-text ${isLongTextKey(key) ? "is-clamped" : ""}`}>
                        {isStatusKey(key) && value ? (
                          <span className={`wms-ai-badge tone-${statusTone(value)}`}>{String(value)}</span>
                        ) : isLongTextKey(key) && value != null && String(value).trim() !== "" ? (
                          <LongTextCell text={String(value)} label={labelFor(key)} />
                        ) : (
                          tableText(value, key, unit)
                        )}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
            {!pageRows.length && (
              <tr><td className="wms-ai-table-empty" colSpan={columns.length + 1}>No rows match your search.</td></tr>
            )}
          </tbody>
          {totals && (
            <tfoot>
              <tr>
                <td className="is-sl" />
                {columns.map((key, index) => (
                  <td key={key} className={isNumericKey(key) ? "is-num" : ""}>
                    {index === 0 && !isNumericKey(key)
                      ? serverPaged ? "Page total" : "Total"
                      : totals[key] !== undefined ? tableText(totals[key], key, unit) : ""}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {!serverPaged && (
        <div className="wms-ai-table-footer">
          <span>
            {showFrom}–{showTo} of {sorted.length.toLocaleString("en-IN")}
            {query && ` (filtered from ${rows.length.toLocaleString("en-IN")})`}
          </span>
          <div className="wms-ai-pager">
            <select
              className="wms-ai-select"
              value={pageSize}
              onChange={(event) => { setPageSize(Number(event.target.value)); setPage(0); }}
              aria-label="Rows per page"
            >
              {[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size} / page</option>)}
            </select>
            <button type="button" onClick={() => setPage(safePage - 1)} disabled={safePage === 0} aria-label="Previous page"><FiChevronLeft /></button>
            <span>{safePage + 1} / {pageCount}</span>
            <button type="button" onClick={() => setPage(safePage + 1)} disabled={safePage >= pageCount - 1} aria-label="Next page"><FiChevronRight /></button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   Chart card: switch type and metric without asking again
   ========================================================================== */

function buildChartOptions(rows, labelKey, metric, type) {
  const isAmount = isAmountKey(metric.key);
  const fmt = (value) => (isAmount ? compactInr(Number(value)) : Number(value).toLocaleString("en-IN"));
  const labels = rows.map((row) => String(row?.[labelKey] ?? "Unknown"));
  const values = rows.map((row) => num(row?.[metric.key]) ?? 0);
  const parts = labels.map((label) => label.split(" • "));
  const multi = type !== "pie" && parts.length > 1 && parts.every((p) => p.length === 2);

  let categories;
  let series;
  if (multi) {
    const first = [...new Set(parts.map((p) => p[0]))];
    const second = [...new Set(parts.map((p) => p[1]))];
    categories = first.map((c) => displayValue(c, "category"));
    series = second.map((name) => ({
      name,
      data: first.map((c) => {
        const index = parts.findIndex((p) => p[0] === c && p[1] === name);
        return index === -1 ? 0 : values[index];
      }),
    }));
  } else {
    categories = labels.map(prettyLabel);
    series = [{ name: metric.label, data: values }];
  }

  const cartesian = type !== "pie";
  const hcType = type === "bar" ? "bar" : type === "line" ? "line" : type === "pie" ? "pie" : "column";
  const height = type === "pie" ? 360 : type === "bar" ? Math.min(640, Math.max(320, categories.length * 28 + 90)) : 340;

  return {
    chart: { type: hcType, height, backgroundColor: "transparent", style: { fontFamily: "Inter, Segoe UI, sans-serif" } },
    colors: CHART_COLORS,
    title: { text: null },
    credits: { enabled: false },
    exporting: { enabled: false },
    xAxis: cartesian
      ? { categories, labels: { style: { fontSize: "11px", color: "#486276" } }, lineColor: "#e3e8f2", tickColor: "#e3e8f2" }
      : undefined,
    yAxis: cartesian
      ? {
        min: 0,
        title: { text: null },
        gridLineColor: "#edf0f7",
        labels: { style: { color: "#718096", fontSize: "11px" }, formatter() { return fmt(this.value); } },
      }
      : undefined,
    legend: { enabled: type === "pie" || series.length > 1, itemStyle: { color: "#33415c", fontSize: "11px", fontWeight: "500" } },
    tooltip: {
      shared: cartesian,
      useHTML: true,
      borderRadius: 10,
      formatter() {
        if (this.points) {
          return `<b>${this.x}</b><br/>` + this.points
            .map((p) => `<span style="color:${p.color}">●</span> ${p.series.name}: <b>${fmt(p.y)}</b>`)
            .join("<br/>");
        }
        return `<b>${this.point.name}</b><br/>${fmt(this.y)} · ${this.percentage.toFixed(1)}%`;
      },
    },
    plotOptions: {
      series: { borderWidth: 0, animation: { duration: 400 } },
      column: { borderRadius: 4, colorByPoint: !multi && categories.length <= 12, stacking: multi ? "normal" : undefined, groupPadding: 0.1 },
      bar: { borderRadius: 4, colorByPoint: !multi && categories.length <= 12, stacking: multi ? "normal" : undefined, groupPadding: 0.1 },
      line: { lineWidth: 2.5, marker: { enabled: true, radius: 3.5 } },
      pie: {
        innerSize: "58%",
        allowPointSelect: true,
        cursor: "pointer",
        showInLegend: true,
        dataLabels: {
          enabled: true,
          distance: 14,
          style: { textOutline: "none", fontSize: "10px", fontWeight: "500" },
          formatter() { return this.percentage >= 3 ? `${this.point.name}: ${this.percentage.toFixed(0)}%` : null; },
        },
      },
    },
    series: type === "pie"
      ? [{ name: metric.label, data: labels.map((label, index) => ({ name: prettyLabel(label), y: values[index] })) }]
      : series,
    responsive: { rules: [{ condition: { maxWidth: 560 }, chartOptions: { chart: { height: type === "bar" ? undefined : 320 } } }] },
  };
}

function ChartCard({ rows, initialType }) {
  const labelKey = useMemo(() => detectLabelKey(rows), [rows]);
  const metrics = useMemo(() => detectMetrics(rows, labelKey), [rows, labelKey]);
  const [metricKey, setMetricKey] = useState(metrics[0]?.key);
  const [type, setType] = useState(() =>
    initialType === "PIE_CHART" ? "pie" : initialType === "LINE_CHART" ? "line" : rows.length > 8 ? "bar" : "column"
  );
  const metric = metrics.find((m) => m.key === metricKey) || metrics[0];

  if (!metric) return <div className="wms-ai-empty">No chart data was returned.</div>;

  const options = buildChartOptions(rows, labelKey, metric, type);
  const types = [
    ["column", "Column", FiBarChart2],
    ["bar", "Bar", FiAlignLeft],
    ["line", "Line", FiTrendingUp],
    ["pie", "Pie", FiPieChart],
  ];

  return (
    <section className="wms-ai-chart-card">
      <div className="wms-ai-chart-toolbar">
        <div className="wms-ai-seg" role="group" aria-label="Chart type">
          {types.map(([key, label, Icon]) => (
            <button key={key} type="button" className={type === key ? "is-active" : ""} onClick={() => setType(key)}>
              <Icon /> {label}
            </button>
          ))}
        </div>
        {metrics.length > 1 && (
          <select className="wms-ai-select" value={metric.key} onChange={(event) => setMetricKey(event.target.value)} aria-label="Chart metric">
            {metrics.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
          </select>
        )}
      </div>
      <SmartChart key={`${type}-${metric.key}`} options={options} type={type} />
    </section>
  );
}

/* ==========================================================================
   Result renderer
   ========================================================================== */

function ResultChips({ response }) {
  const meta = response?.metadata || response?.queryMetadata || {};
  const statuses = Array.isArray(meta.status) ? meta.status : [];
  const groupBy = Array.isArray(meta.groupBy) ? meta.groupBy : [];
  const summaryEntries = isObject(response?.summary) && !Array.isArray(response.summary)
    ? Object.entries(response.summary).filter(([key, value]) =>
      !["rows", "returnedRows"].includes(key) && !isObject(value) && num(value) !== null)
    : [];
  const hasPeriod = meta.fromDate || meta.toDate;
  if (!statuses.length && !groupBy.length && !hasPeriod && !summaryEntries.length) return null;
  return (
    <div className="wms-ai-chips">
      {summaryEntries.map(([key, value]) => (
        <span className="wms-ai-chip is-primary" key={key}><b>{displayValue(value)}</b> {labelFor(key)}</span>
      ))}
      {statuses.length > 0 && <span className="wms-ai-chip"><FiFilter /> Status: <b>{statuses.map(titleCase).join(", ")}</b></span>}
      {groupBy.length > 0 && <span className="wms-ai-chip"><FiLayers /> Grouped by: <b>{groupBy.map((g) => titleCase(String(g).toLowerCase())).join(" + ")}</b></span>}
      {hasPeriod && (
        <span className="wms-ai-chip">
          <FiCalendar /> <b>{displayValue(meta.fromDate, "fromDate")}</b> – <b>{displayValue(meta.toDate, "toDate")}</b>
        </span>
      )}
    </div>
  );
}

function Result({ response, onSend }) {
  const type = String(response?.responseType || "TEXT").toUpperCase();
  const data = response?.data;
  const rows = rowsFrom(data).filter(isObject);
  const chartRows = rows.length ? rows : chartRowsFromLabels(data);
  const isChart = CHART_RESPONSE_TYPES.includes(type);
  const isClarification = type === "CLARIFICATION";
  const isDetailObject = type === "DETAIL" && isObject(data) && !Array.isArray(data) && !rows.length;
  const warnings = (response?.warnings || []).map((code) => WARNING_TEXT[code]).filter(Boolean);
  const explanation = response?.summary?.explanation;

  const pagination = response?.pagination;
  const serverPaged = Boolean(pagination?.hasNext || pagination?.page);
  const first = rows[0];
  const single = rows.length === 1 && !serverPaged;
  const isBill = single && ("billNumber" in first || "billSeqId" in first);
  const isKpiRow = single && !isBill && !("category" in first) && !("status" in first)
    && Object.keys(first).some(isNumericKey);

  // Buttons send immediately, using the query state of the answer they belong to.
  const state = response?.summary?.queryState;
  const sendFromHere = (text) => onSend(text, { state });
  // Paging has its own buttons, so it is left out of the follow-up chips.
  const followUps = (response?.summary?.followUps || []).filter((item) => !/^(next|previous) page$/.test(item.prompt));
  const chipResponse = { ...response, summary: { ...response?.summary, followUps } };

  let body = null; // clarifications, errors and empty results only need the message
  if (isDetailObject) {
    body = <BillCard row={data} />;
  } else if (isBill) {
    body = <BillCard row={first} />;
  } else if (isKpiRow) {
    body = <KpiGrid row={first} />;
  } else if (isChart && chartRows.length) {
    body = (
      <>
        <ChartCard rows={chartRows} initialType={type} />
        <details className="wms-ai-section" open>
          <summary>Underlying data <span>({chartRows.length} groups)</span></summary>
          <DataTable rows={chartRows} title={response?.title || "wms-chart-data"} serverPaged={serverPaged} />
        </details>
      </>
    );
  } else if (rows.length) {
    body = <DataTable rows={rows} title={response?.title || "wms-data"} serverPaged={serverPaged} />;
  } else if (isObject(data) && !Array.isArray(data) && Object.keys(data).length) {
    body = <KpiGrid row={data} />;
  }

  return (
    <div className="wms-ai-result">
      {body && (
        <div className="wms-ai-result-head">
          <h2 className="wms-ai-result-title">{prettyTitle(response?.title) || "Result"}</h2>
        </div>
      )}
      <ReplyMessage response={response} />
      {body && !isClarification && <ResultChips response={response} />}
      {warnings.map((text) => (
        <div className="wms-ai-notice" key={text}><FiAlertTriangle /> {text}</div>
      ))}
      {body}
      <ServerPager response={response} onPage={sendFromHere} />
      <FollowUps response={chipResponse} onPick={sendFromHere} />
      {Array.isArray(explanation) && (
        <details className="wms-ai-why"><summary>How I understood this</summary>
          <pre>{explanation.join("\n")}</pre></details>
      )}
    </div>
  );
}

/* ==========================================================================
   Panel
   ========================================================================== */

export default function AiAssistantPanel({ onClose, filters }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [chatNumber, setChatNumber] = useState(0);
  const bodyRef = useRef(null);
  const inputRef = useRef(null);
  const lastQuestionRef = useRef("");
  const queryStateRef = useRef(null);

  const win = useFloatingWindow(expanded);



  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, error]);

  const pick = (text) => {
    setQuestion(text);
    inputRef.current?.focus();
  };

  const send = async (text, { retry = false, state } = {}) => {
    const value = String(text ?? question).trim();
    if (!value || busy) return;
    setBusy(true);
    setError("");
    lastQuestionRef.current = value;
    if (!/^(next|previous) page$/.test(value)) rememberQuestion(value);
    if (!retry) setMessages((items) => [...items, { role: "user", text: value }]);
    setQuestion("");
    // The state may already be a string; stringifying it twice would break follow-ups.
    const toText = (s) => (typeof s === "string" ? s : JSON.stringify(s));
    if (state) queryStateRef.current = toText(state);
    try {
      const result = await askAiAssistant(value, { conversationId, queryState: queryStateRef.current });
      setMessages((items) => [...items, { role: "assistant", response: result.data, question: value }]);
      const nextState = result.data?.summary?.queryState;
      if (nextState) queryStateRef.current = toText(nextState);
      if (result.data?.conversationId) setConversationId(result.data.conversationId);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to reach the AI service.");
    } finally {
      setBusy(false);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    send();
  };

  const newChat = () => {
    setChatNumber((value) => value + 1); // remounts VoiceControls, which cancels a recording
    setMessages([]);
    setConversationId(null);
    setError("");
    setQuestion("");
    queryStateRef.current = null;
  };

  return (
    <aside ref={win.ref} style={win.style} className={`wms-ai-panel ${expanded ? "wms-ai-panel-expanded" : ""}`} aria-label="AI assistant">
      <div className="wms-ai-panel-header" {...win.handle}>
        <div className="wms-ai-brand">
          <div className="wms-ai-brand-mark">✦</div>
          <div>
            <strong>WMS Assistant</strong>
            <span>Bill intelligence · PostgreSQL backed</span>
          </div>
        </div>
        <div className="wms-ai-header-actions">
          {messages.length > 0 && (
            <ExportChatMenu messages={messages} containerRef={bodyRef} helpers={EXPORT_HELPERS} disabled={busy} />
          )}
          {messages.length > 0 && (
            <button type="button" className="wms-ai-header-btn" onClick={newChat} title="Start a new chat">
              <FiPlus /> <span className="wms-ai-btn-label">New chat</span>
            </button>
          )}
          <button
            type="button"
            className="wms-ai-header-btn"
            onClick={() => setExpanded((value) => !value)}
            aria-label={expanded ? "Restore assistant size" : "Open assistant full screen"}
          >
            {expanded ? <FiMinimize2 /> : <FiMaximize2 />}
          </button>
          <button type="button" className="wms-ai-close" onClick={onClose} aria-label="Close AI assistant">×</button>
        </div>
      </div>

      <Presets onPick={pick} />

      <div className="wms-ai-panel-body" ref={bodyRef}>
        {messages.length === 0 && !busy && (
          <div className="wms-ai-welcome">
            <div className="wms-ai-welcome-icon">✦</div>
            <h2>Ask your WMS data</h2>
            <p>
              Search bills, compare departments, analyse pending amounts or explore
              district-wise distributions. Type, speak, or start from an idea below.
            </p>
            <div className="wms-ai-suggest-groups">
              {SUGGESTION_GROUPS.map(({ title, icon: Icon, items }) => (
                <div className="wms-ai-suggest-group" key={title}>
                  <div className="wms-ai-suggest-title"><Icon /> {title}</div>
                  {items.map(([label, value]) => (
                    <button type="button" className="wms-ai-suggest-item" key={label} onClick={() => pick(value)}>
                      {label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {messages.map((item, index) =>
          item.role === "user" ? (
            <div className="wms-ai-user-message" key={index}>{item.text}</div>
          ) : (
            <div className="wms-ai-assistant-message" key={index} data-msg={index}>
              <Result response={item.response} onSend={send} />
            </div>
          )
        )}

        {busy && (
          <div className="wms-ai-loading" aria-live="polite">
            <div className="wms-ai-loading-label">
              <span className="wms-ai-dots"><span /><span /><span /></span>
              Analysing the bill data…
            </div>
            <div className="wms-ai-skeleton" style={{ width: "70%" }} />
            <div className="wms-ai-skeleton" style={{ width: "92%" }} />
            <div className="wms-ai-skeleton" style={{ width: "58%" }} />
          </div>
        )}

        {error && (
          <div className="wms-ai-error" role="alert">
            <span>{error}</span>
            {lastQuestionRef.current && !busy && (
              <button type="button" onClick={() => send(lastQuestionRef.current, { retry: true })}>Retry</button>
            )}
          </div>
        )}
      </div>

      {detectKind(question) && <ValuePicker kind={detectKind(question)} filters={filters} text={question} onChoose={(t) => { setQuestion(t); inputRef.current?.focus(); }} />}
      <form className="wms-ai-composer" onSubmit={submit}>
        <input
          ref={inputRef}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask a bill question…"
          aria-label="Ask a bill question"
        />
        <VoiceControls
          key={chatNumber}
          busy={busy}
          onDictate={(text) => {
            setQuestion((current) => [current.trim(), text].filter(Boolean).join(" "));
            inputRef.current?.focus();
          }}
          onAsk={(text) => (busy ? setQuestion(text) : send(text))}
          onError={setError}
        />
        <button type="submit" className="wms-ai-send-btn" disabled={busy || !question.trim()}>
          Ask <FiSend />
        </button>
      </form>
    </aside>
  );
}