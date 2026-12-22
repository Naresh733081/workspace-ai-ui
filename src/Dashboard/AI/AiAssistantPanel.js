import React, { useEffect, useMemo, useRef, useState } from "react";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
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
} from "react-icons/fi";
import { askAiAssistant } from "../../Services/aiAssistantService";
import "./AiAssistantPanel.css";
import FollowUps from "./FollowUps";
import ExportChatMenu from "./ExportChatMenu";
import ValuePicker, { detectKind } from "./ValuePicker";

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
  ddo: "DDO Code",
  ddoName: "DDO Name",
  district: "District",
  executingDepartmentCode: "Exec. Dept Code",
  executingDepartment: "Executing Department",
  sanctionDepartmentId: "Sanction Dept ID",
  sanctionDepartmentCode: "Sanction Dept Code",
  sanctionDepartment: "Sanction Department",
  billType: "Bill Type Code",
  billTypeDescription: "Bill Type",
  billStatus: "Status Code",
  billStatusDescription: "Bill Status",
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
};

// Columns are shown in this order first; everything else follows.
const COLUMN_PRIORITY = [
  "category", "status", "billNumber", "sapBillNumber", "billStatusDescription", "paidStatus",
  "billCount", "grossAmount", "totalDeduction", "netAmount", "ddo", "ddoName", "district",
  "executingDepartment", "sanctionDepartment", "billTypeDescription", "scheme", "fundType",
  "createdOn", "approvedOn",
];

// Technical columns hidden by default in record tables (can be switched on from "Columns").
const HIDDEN_BY_DEFAULT = [
  "billSeqId", "executingDepartmentCode", "sanctionDepartmentId",
  "sanctionDepartmentCode", "billStatus", "billType",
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

const PRESET_STRIP = [
  ["DDO bills", "Show bills for DDO"],
  ["HOA bills", "Show bills for HOA"],
  ["Department bills", "Show bills for execution department"],
  ["Vendor bills", "Show bills for vendor"],
  ["Monthly trend", "Show line chart for bills by month"],
  ["Status pie", "Show bills by bill status as a pie chart"],
  ["District bar", "Show district-wise bill count as a bar chart"],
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

const isAmountKey = (key) => /amount|deduction/i.test(String(key));
const isCountKey = (key) => /^(billCount|count|recordCount|groups)$/i.test(String(key));
const isNumericKey = (key) => isAmountKey(key) || isCountKey(key);
const isStatusKey = (key) => /^(billStatusDescription|paidStatus|status|billStatus)$/.test(String(key));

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
          {row?.billStatusDescription && (
            <span className={`wms-ai-badge tone-${statusTone(row.billStatusDescription)}`}>{row.billStatusDescription}</span>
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
                  <strong>{displayValue(row[key], key)}</strong>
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

function DataTable({ rows, title, totalRecords }) {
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
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [unit, setUnit] = useState("full");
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

  const columns = allColumns.filter((key) => !hidden.has(key));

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
  const pageRows = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize);
  const showFrom = sorted.length ? safePage * pageSize + 1 : 0;
  const showTo = Math.min(sorted.length, (safePage + 1) * pageSize);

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

  /* ---------- Export (uses current search, sort and visible columns) ---------- */

  const exportValue = (value, key) => {
    if (value === null || value === undefined) return "";
    if (isNumericKey(key)) {
      const n = num(value);
      if (n !== null) return n;
    }
    const temporal = displayTemporal(value, key);
    if (temporal) return temporal;
    return isObject(value) ? JSON.stringify(value) : value;
  };
  const buildExport = () =>
    sorted.map((row) => Object.fromEntries(columns.map((key) => [labelFor(key), exportValue(row?.[key], key)])));
  const fileBase = safeName(title);

  const downloadExcel = () => {
    if (!sorted.length) return;
    const sheet = XLSX.utils.json_to_sheet(buildExport());
    sheet["!cols"] = columns.map((key) => ({ wch: Math.max(14, labelFor(key).length + 4) }));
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
    doc.text(title || "WMS Report", 14, 12);
    autoTable(doc, {
      head: [columns.map(labelFor)],
      // The PDF base font has no rupee glyph, so write "Rs." instead of "₹".
      body: sorted.map((row) => columns.map((key) => formatCell(row?.[key], key, "full").replace(/₹/g, "Rs. "))),
      startY: 18,
      styles: { fontSize: 7 },
      headStyles: { fillColor: [79, 70, 229] },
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
            <button type="button" className={unit === "full" ? "is-active" : ""} onClick={() => setUnit("full")}>₹</button>
            <button type="button" className={unit === "cr" ? "is-active" : ""} onClick={() => setUnit("cr")}>Crores</button>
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
              {columns.map((key) => (
                <th key={key} className={isNumericKey(key) ? "is-num" : ""}>
                  <button type="button" onClick={() => toggleSort(key)}>
                    {labelFor(key)}
                    {sort?.key === key && (sort.dir === "asc" ? <FiChevronUp /> : <FiChevronDown />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {columns.map((key) => {
                  const n = num(row?.[key]);
                  return (
                    <td
                      key={key}
                      className={isNumericKey(key) ? "is-num" : ""}
                      title={isAmountKey(key) && n !== null ? inr(n) : undefined}
                    >
                      {barKey === key && n !== null && (
                        <span className="wms-ai-cell-bar" style={{ width: `${Math.max(2, (n / barMax) * 100)}%` }} />
                      )}
                      <span className="wms-ai-cell-text">
                        <CellValue value={row?.[key]} column={key} unit={unit} />
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
            {!pageRows.length && (
              <tr><td className="wms-ai-table-empty" colSpan={columns.length}>No rows match your search.</td></tr>
            )}
          </tbody>
          {totals && (
            <tfoot>
              <tr>
                {columns.map((key, index) => (
                  <td key={key} className={isNumericKey(key) ? "is-num" : ""}>
                    {index === 0 && !isNumericKey(key)
                      ? "Total"
                      : totals[key] !== undefined ? formatCell(totals[key], key, unit) : ""}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {totalRecords > rows.length && (
        <div className="wms-ai-truncated">
          Showing {rows.length} of {totalRecords} records.
        </div>
      )}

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
      <HighchartsReact key={`${type}-${metric.key}`} highcharts={Highcharts} options={options} />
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
    ? Object.entries(response.summary).filter(([key, value]) => key !== "rows" && !isObject(value) && num(value) !== null)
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

function Result({ response, question = "", onPick }) {
  const q = question.toLowerCase();
  const requestedChart = q.includes("pie") ? "PIE_CHART"
    : q.includes("line") || q.includes("trend") ? "LINE_CHART"
      : q.includes("bar") || q.includes("chart") ? "BAR_CHART" : null;

  const modelType = String(response?.responseType || "TEXT").toUpperCase();
  const data = response?.data;
  const rows = rowsFrom(data).filter(isObject);
  const chartRows = rows.length ? rows : chartRowsFromLabels(data);
  const responseType = CHART_RESPONSE_TYPES.includes(modelType)
    ? modelType
    : requestedChart && rows.length > 1 ? requestedChart : modelType;
  const isChart = CHART_RESPONSE_TYPES.includes(responseType);

  const first = rows[0];
  const single = rows.length === 1;
  const isBill = single && ("billNumber" in first || "billSeqId" in first);
  const isKpiRow = single && !isBill && !("category" in first) && !("status" in first)
    && Object.keys(first).some(isNumericKey);
  const detailObject = responseType === "DETAIL" && isObject(data) && !Array.isArray(data) && !rows.length;

  const pagination = response?.pagination;
  const totalRecords = num(pagination?.total ?? pagination?.totalRecords ?? response?.summary?.recordCount) || 0;

  const warnings = (Array.isArray(response?.warnings) ? response.warnings : [])
    .map((code) => WARNING_TEXT[code]).filter(Boolean);
  const footnote = typeof response?.message === "string" && response.message.length < 200 ? response.message : "";
  const isClarification = modelType === "CLARIFICATION";

  let body;
  if (isClarification) {
    body = (
      <div className="wms-ai-state is-clarify">
        <FiHelpCircle />
        <div>
          <h3>I need a little more detail</h3>
          <p>{response?.message || "Please clarify your bill question."}</p>
        </div>
      </div>
    );
  } else if (detailObject) {
    body = <BillCard row={data} />;
  } else if (!rows.length && !chartRows.length) {
    body = isObject(data) && Object.keys(data).length && !Array.isArray(data)
      ? <KpiGrid row={data} />
      : (
        <div className="wms-ai-state">
          <FiInbox />
          <div>
            <h3>No bills matched your query</h3>
            <p>Try a wider date range, remove a filter, or check the DDO, department or vendor code.</p>
          </div>
        </div>
      );
  } else if (isBill) {
    body = <BillCard row={first} />;
  } else if (isKpiRow) {
    body = <KpiGrid row={first} />;
  } else if (isChart) {
    body = (
      <>
        <ChartCard rows={chartRows} initialType={responseType} />
        <details className="wms-ai-section" open>
          <summary>Underlying data <span>({chartRows.length} groups)</span></summary>
          <DataTable rows={chartRows} title={response?.title || "wms-chart-data"} />
        </details>
      </>
    );
  } else {
    body = <DataTable rows={rows} title={response?.title || "wms-data"} totalRecords={totalRecords} />;
  }

  return (
    <div className="wms-ai-result">
      {!isClarification && (
        <>
          <div className="wms-ai-result-head">
            <h2 className="wms-ai-result-title">{prettyTitle(response?.title) || "Result"}</h2>
          </div>
          <ResultChips response={response} />
          {warnings.map((text) => (
            <div className="wms-ai-notice" key={text}><FiAlertTriangle /> {text}</div>
          ))}
        </>
      )}
      {body}
      <FollowUps response={response} onPick={onPick} />
      {!isClarification && footnote && (
        <p className="wms-ai-footnote"><FiDatabase /> {footnote}</p>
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
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognitionRef = useRef(null);
  const voiceBaseRef = useRef("");
  const bodyRef = useRef(null);
  const inputRef = useRef(null);
  const lastQuestionRef = useRef("");
  const queryStateRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    setVoiceSupported(Boolean(SpeechRecognition));
    return () => recognitionRef.current?.abort();
  }, []);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, error]);

  const pick = (text) => {
    setQuestion(text);
    inputRef.current?.focus();
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice input is not supported in this browser. Please use Chrome or Edge.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = true;
    recognition.continuous = false;
    voiceBaseRef.current = question.trim();
    recognition.onstart = () => {
      setError("");
      setListening(true);
    };
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0]?.transcript || "").join(" ").trim();
      setQuestion([voiceBaseRef.current, transcript].filter(Boolean).join(" "));
    };
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error !== "aborted") {
        setError(
          event.error === "not-allowed"
            ? "Microphone permission was denied. Allow microphone access and try again."
            : "I could not hear that clearly. Please try again."
        );
      }
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  };

  const send = async (text, { retry = false } = {}) => {
    const value = String(text ?? question).trim();
    if (!value || busy) return;
    setBusy(true);
    setError("");
    lastQuestionRef.current = value;
    if (!retry) setMessages((items) => [...items, { role: "user", text: value }]);
    setQuestion("");
    try {
      const result = await askAiAssistant(value, { conversationId, queryState: queryStateRef.current });
      setMessages((items) => [...items, { role: "assistant", response: result.data, question: value }]);
      const state = result.data?.summary?.queryState;
      if (state) queryStateRef.current = JSON.stringify(state);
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
    recognitionRef.current?.abort();
    setMessages([]);
    setConversationId(null);
    setError("");
    setQuestion("");
    queryStateRef.current = null;
  };

  return (
    <aside className={`wms-ai-panel ${expanded ? "wms-ai-panel-expanded" : ""}`} aria-label="AI assistant">
      <div className="wms-ai-panel-header">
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

      <div className="wms-ai-preset-strip">
        <span>Quick start</span>
        {PRESET_STRIP.map(([label, value]) => (
          <button type="button" key={label} onClick={() => pick(value)}>{label}</button>
        ))}
      </div>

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
              <Result response={item.response} question={item.question} onPick={pick} />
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
        <button
          type="button"
          className={`wms-ai-voice-btn ${listening ? "is-listening" : ""}`}
          onClick={toggleVoiceInput}
          disabled={!voiceSupported || busy}
          title={voiceSupported ? (listening ? "Stop listening" : "Ask using your voice") : "Voice input is not supported in this browser"}
          aria-label={listening ? "Stop voice input" : "Start voice input"}
        >
          {listening ? <FiMicOff /> : <FiMic />}
        </button>
        <button type="submit" className="wms-ai-send-btn" disabled={busy || !question.trim()}>
          Ask <FiSend />
        </button>
      </form>
    </aside>
  );
}