import React, { useEffect, useRef, useState } from "react";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import { autoTable } from "jspdf-autotable";
import {
  FiBarChart2,
  FiDownload,
  FiFileText,
  FiMic,
  FiMicOff,
  FiPieChart,
  FiTrendingUp,
} from "react-icons/fi";
import { askAiAssistant } from "../../Services/aiAssistantService";
import "./AiAssistantPanel.css";

const titleCase = (value) =>
  String(value || "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
const isObject = (value) => value !== null && typeof value === "object";
const temporalKey = /date|time|createdon|approvedon|paidon|payment/i;
const displayTemporal = (value, key = "") => {
  if (typeof value !== "string") return null;
  const month = value.match(/^(\d{4})-(\d{2})$/);
  if (month && (String(key).toLowerCase() === "category" || /month/i.test(key))) {
    const monthName = new Date(2000, Number(month[2]) - 1, 1).toLocaleString(
      "en-IN",
      { month: "short" }
    );
    return `${month[1]}-${monthName}`;
  }
  if (!temporalKey.test(String(key)) || !/\d{4}-\d{2}-\d{2}/.test(value)) {
    return null;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  const hasTime = /T|\d{2}:\d{2}/.test(value);
  return hasTime
    ? parsed.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    })
    : parsed.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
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
const rowsFrom = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.groups)) return data.groups;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};
const objectEntries = (value) =>
  isObject(value) && !Array.isArray(value) ? Object.entries(value) : [];

function DataTable({ rows }) {
  if (!rows.length) return null;
  const columns = [
    ...new Set(rows.flatMap((row) => (isObject(row) ? Object.keys(row) : []))),
  ];
  if (!columns.length) return null;
  return (
    <div className="wms-ai-table-wrap">
      <table className="wms-ai-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{titleCase(column)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {columns.map((column) => (
                <td key={column}>{displayValue(row?.[column], column)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ExportActions({ rows, title }) {
  if (!rows?.length) return null;
  const exportRows = rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => [
        key,
        isObject(value) ? JSON.stringify(value) : value,
      ])
    )
  );
  const downloadExcel = () => {
    const sheet = XLSX.utils.json_to_sheet(exportRows);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "WMS Data");
    XLSX.writeFile(book, `${title || "wms-report"}.xlsx`);
  };
  const downloadCsv = () => {
    const sheet = XLSX.utils.json_to_sheet(exportRows);
    const csv = XLSX.utils.sheet_to_csv(sheet);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${title || "wms-report"}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const downloadPdf = () => {
    const doc = new jsPDF({ orientation: "landscape" });

    const columns = Object.keys(exportRows[0]);

    doc.text(title || "WMS Report", 14, 12);

    autoTable(doc, {
      head: [columns.map(titleCase)],
      body: exportRows.map((row) =>
        columns.map((column) => displayValue(row[column], column))
      ),
      startY: 18,
      styles: {
        fontSize: 7,
      },
      headStyles: {
        fillColor: [10, 79, 67],
      },
    });

    doc.save(`${title || "wms-report"}.pdf`);
  };
  return (
    <div className="wms-ai-export-actions">
      <span>
        <FiDownload /> Download
      </span>
      <button type="button" onClick={downloadExcel}>
        <FiFileText /> Excel
      </button>
      <button type="button" onClick={downloadCsv}>
        <FiFileText /> CSV
      </button>
      <button type="button" onClick={downloadPdf}>
        <FiFileText /> PDF
      </button>
    </div>
  );
}

function MetricCards({ value, heading = "Summary" }) {
  const entries = objectEntries(value);
  if (!entries.length) return null;
  return (
    <section className="wms-ai-metrics">
      <h3>{heading}</h3>
      <div className="wms-ai-metric-grid">
        {entries.map(([key, item]) => (
          <div className="wms-ai-metric" key={key}>
            <span>{titleCase(key)}</span>
            <strong>{displayValue(item)}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function chartPoints(data) {
  if (Array.isArray(data?.labels) && Array.isArray(data?.values))
    return data.labels.map((label, index) => ({
      label,
      value: Number(data.values[index]) || 0,
    }));
  return rowsFrom(data).map((row) => {
    const labelKey = [
      "category",
      "label",
      "name",
      "district",
      "ddo",
      "executingDepartment",
      "sanctionDepartment",
      "status",
    ].find((key) => row?.[key] !== undefined);
    const valueKey = [
      "value",
      "count",
      "billCount",
      "total",
      "amount",
      "grossAmount",
      "netAmount",
    ].find((key) => row?.[key] !== undefined);
    return {
      label: row?.[labelKey] ?? "Unknown",
      value: Number(row?.[valueKey]) || 0,
    };
  });
}

function Chart({ type, data }) {
  const points = chartPoints(data);
  if (!points.length)
    return <div className="wms-ai-empty">No chart data was returned.</div>;
  const chartType =
    type === "PIE_CHART" ? "pie" : type === "LINE_CHART" ? "line" : "bar";
  const options = {
    chart: {
      type: chartType,
      height: Math.min(520, Math.max(330, points.length * 22)),
      backgroundColor: "transparent",
      style: { fontFamily: "Inter, Segoe UI, sans-serif" },
    },
    title: { text: null },
    credits: { enabled: false },
    exporting: { enabled: false },
    xAxis:
      chartType === "pie"
        ? {}
        : {
          categories: points.map((point) => displayValue(point.label, "category")),
          labels: { style: { fontSize: "11px", color: "#486276" } },
          title: { text: null },
        },
    yAxis:
      chartType === "pie"
        ? {}
        : {
          min: 0,
          title: { text: null },
          labels: { style: { color: "#718096" } },
          gridLineColor: "#e7eef3",
        },
    legend: {
      enabled: chartType === "pie",
      itemStyle: { color: "#31546d", fontSize: "11px" },
    },
    tooltip: {
      shared: chartType !== "pie",
      valueDecimals: 0,
      valuePrefix: "",
      pointFormat:
        chartType === "pie"
          ? "<b>{point.y:,.0f}</b> ({point.percentage:.1f}%)"
          : "<b>{point.y:,.0f}</b>",
    },
    plotOptions: {
      series: {
        animation: true,
        borderRadius: 4,
        dataLabels: {
          enabled: chartType === "pie",
          format: "{point.name}: {point.y:,.0f}",
          style: { textOutline: "none", fontSize: "10px" },
        },
      },
      bar: { colorByPoint: true, pointPadding: 0.08, groupPadding: 0.08 },
      pie: {
        allowPointSelect: true,
        cursor: "pointer",
        innerSize: "42%",
        showInLegend: true,
      },
    },
    series:
      chartType === "pie"
        ? [
          {
            name: "Bills",
            data: points.map((point) => ({
              name: displayValue(point.label, "category"),
              y: point.value,
            })),
          },
        ]
        : [
          {
            name: "Bills",
            color: "#1976d2",
            data: points.map((point) => point.value),
          },
        ],
    responsive: {
      rules: [
        {
          condition: { maxWidth: 620 },
          chartOptions: {
            chart: { height: 360 },
            legend: { enabled: chartType === "pie" },
          },
        },
      ],
    },
  };
  return (
    <section className={`wms-ai-chart wms-ai-chart-${type.toLowerCase()}`}>
      <HighchartsReact highcharts={Highcharts} options={options} />
    </section>
  );
}

function Result({ response, question = "" }) {
  const requestedChart = question.toLowerCase().includes("pie")
    ? "PIE_CHART"
    : question.toLowerCase().includes("line") ||
      question.toLowerCase().includes("trend")
      ? "LINE_CHART"
      : question.toLowerCase().includes("bar") ||
        question.toLowerCase().includes("chart")
        ? "BAR_CHART"
        : null;
  const modelType = String(response?.responseType || "TEXT").toUpperCase();
  const rows = rowsFrom(response?.data);
  const responseType = ["BAR_CHART", "PIE_CHART", "LINE_CHART"].includes(
    modelType
  )
    ? modelType
    : requestedChart && rows.length > 1
      ? requestedChart
      : modelType;
  const chart = ["BAR_CHART", "PIE_CHART", "LINE_CHART"].includes(responseType);
  const detail =
    responseType === "DETAIL" &&
    isObject(response?.data) &&
    !Array.isArray(response.data);
  const tableResult = responseType === "TABLE";
  const summaryEntries = objectEntries(response?.summary).filter(
    ([key, value]) =>
      key.toLowerCase() !== "rows" && !Array.isArray(value) && !isObject(value)
  );
  const summaryKeys = summaryEntries
    .map(([key]) => key)
    .sort()
    .join(",");
  const firstRowKeys =
    rows.length && isObject(rows[0])
      ? Object.keys(rows[0]).sort().join(",")
      : "";
  const onlySummaryRow =
    rows.length === 1 && summaryKeys && summaryKeys === firstRowKeys;
  const rawMessage = String(response?.message || "");
  const noisyMessage = /groups?|rows?|\[\s*\{|\|.*\|/.test(
    rawMessage.toLowerCase()
  );
  return (
    <div className="wms-ai-result">
      {response?.title && (
        <h2 className="wms-ai-result-title">{response.title}</h2>
      )}
      {response?.message &&
        !(
          (tableResult || chart || modelType === "SUMMARY") &&
          noisyMessage
        ) && <p className="wms-ai-message">{response.message}</p>}
      {typeof response?.summary === "string" && (
        <p className="wms-ai-summary">{response.summary}</p>
      )}
      {summaryEntries.length > 0 && (
        <div className="wms-ai-result-meta">
          {summaryEntries.map(([key, value]) => (
            <span key={key}>
              <b>{displayValue(value)}</b> {titleCase(key)}
            </span>
          ))}
        </div>
      )}
      {!tableResult && summaryEntries.length > 0 && !onlySummaryRow && (
        <MetricCards
          value={Object.fromEntries(summaryEntries)}
          heading="Summary"
        />
      )}
      {responseType === "KPI" && (
        <MetricCards value={response?.data} heading="Key metrics" />
      )}
      {detail && (
        <div className="wms-ai-detail">
          {objectEntries(response.data).map(([key, value]) => (
            <div className="wms-ai-detail-row" key={key}>
              <span>{titleCase(key)}</span>
              <strong>{displayValue(value, key)}</strong>
            </div>
          ))}
        </div>
      )}
      {chart && (
        <>
          <Chart type={responseType} data={response?.data} />
          <div className="wms-ai-data-section">
            <div className="wms-ai-section-heading">
              <h3>Underlying data</h3>
              <span>{rows.length} groups</span>
            </div>
            <ExportActions
              rows={
                rows.length
                  ? rows
                  : chartPoints(response?.data).map((point) => ({
                    category: point.label,
                    value: point.value,
                  }))
              }
              title={response?.title || "wms-chart-data"}
            />
            <DataTable
              rows={
                rows.length
                  ? rows
                  : chartPoints(response?.data).map((point) => ({
                    category: point.label,
                    value: point.value,
                  }))
              }
            />
          </div>
        </>
      )}
      {!chart && !detail && rows.length > 0 && !onlySummaryRow && (
        <>
          <DataTable rows={rows} />
          <ExportActions rows={rows} title={response?.title || "wms-data"} />
        </>
      )}
      {!chart &&
        !detail &&
        !rows.length &&
        responseType !== "KPI" &&
        isObject(response?.data) && (
          <MetricCards value={response.data} heading="Result" />
        )}
      {response?.pagination && (
        <div className="wms-ai-pagination">
          Showing page {displayValue(response.pagination.page + 1)} ·{" "}
          {displayValue(response.pagination.totalRecords)} total records
        </div>
      )}
    </div>
  );
}

const PRESETS = [
  ["Pending bills", "Show pending bills"],
  ["Bills by DDO", "Show bills against each DDO"],
  ["District chart", "Show district-wise bill count as a bar chart"],
  [
    "Status by department",
    "Show bills against execution department 183 by bill status in pie chart",
  ],
  ["Status chart", "Show bill count by bill status as a bar chart"],
  ["Monthly trend", "Show line chart for bills by month"],
  ["Monthly status", "Show monthly bills by bill status as a line chart"],
  ["Monthly amount", "Show monthly gross and net bill amount"],
  ["Top departments", "Show top execution departments by bill count"],
  ["Approved unpaid", "Show approved but unpaid bills by district"],
];

function PresetStrip({ setQuestion }) {
  const templates = [
    ["DDO bills", "Show bills for DDO code "],
    ["HOA bills", "Show bills for HOA "],
    ["Department bills", "Show bills for execution department "],
    ["Monthly trend", "Show line chart for bills by month"],
    ["Monthly status", "Show monthly bills by bill status as a line chart"],
    ["Status pie", "Show bills by bill status as a pie chart"],
    ["District bar", "Show district-wise bill count as a bar chart"],
  ];
  return (
    <div className="wms-ai-preset-strip">
      <span>Presets</span>
      {templates.map(([label, value]) => (
        <button type="button" key={label} onClick={() => setQuestion(value)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export default function AiAssistantPanel({ onClose }) {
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

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    setVoiceSupported(Boolean(SpeechRecognition));
    return () => recognitionRef.current?.abort();
  }, []);

  const toggleVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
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
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript || "")
        .join(" ")
        .trim();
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

  const submit = async (event) => {
    event.preventDefault();
    const value = question.trim();
    if (!value || busy) return;
    setBusy(true);
    setError("");
    setMessages((items) => [...items, { role: "user", text: value }]);
    try {
      const result = await askAiAssistant(value, { conversationId });
      setMessages((items) => [
        ...items,
        { role: "assistant", response: result.data, question: value },
      ]);
      if (result.data?.conversationId)
        setConversationId(result.data.conversationId);
      setQuestion("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        "Unable to reach the AI service."
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <aside
      className={`wms-ai-panel ${expanded ? "wms-ai-panel-expanded" : ""}`}
      aria-label="AI assistant"
    >
      <div className="wms-ai-panel-header">
        <div className="wms-ai-brand">
          <div className="wms-ai-brand-mark">✦</div>
          <div>
            <strong>WMS Assistant</strong>
            <span>Bill intelligence · PostgreSQL backed</span>
          </div>
        </div>
        <div className="wms-ai-header-actions">
          <button
            type="button"
            className="wms-ai-header-btn"
            onClick={() => setExpanded((value) => !value)}
            aria-label={
              expanded ? "Restore assistant size" : "Open assistant full screen"
            }
          >
            {expanded ? "↙" : "↗"}
          </button>
          <button
            type="button"
            className="wms-ai-close"
            onClick={onClose}
            aria-label="Close AI assistant"
          >
            ×
          </button>
        </div>
      </div>
      <PresetStrip setQuestion={setQuestion} />
      <div className="wms-ai-panel-body">
        {messages.length === 0 && !busy && (
          <div className="wms-ai-welcome">
            <div className="wms-ai-welcome-icon">✦</div>
            <h2>Ask your WMS data</h2>
            <p>
              Search bills, compare departments, analyse pending amounts, or
              explore district-wise distributions.
            </p>
            <div className="wms-ai-suggestions">
              {PRESETS.map(([label, value], index) => (
                <button
                  type="button"
                  key={label}
                  onClick={() => setQuestion(value)}
                >
                  {index === 2 || index === 4 ? (
                    <FiBarChart2 />
                  ) : index === 3 ? (
                    <FiPieChart />
                  ) : index === 5 || index === 6 ? (
                    <FiTrendingUp />
                  ) : (
                    <FiFileText />
                  )}
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((item, index) =>
          item.role === "user" ? (
            <div className="wms-ai-user-message" key={index}>
              {item.text}
            </div>
          ) : (
            <div className="wms-ai-assistant-message" key={index}>
              <Result response={item.response} question={item.question} />
            </div>
          )
        )}
        {busy && (
          <div className="wms-ai-loading">
            <span className="wms-ai-spinner" />
            Analysing the bill data…
          </div>
        )}
        {error && <div className="wms-ai-error">{error}</div>}
      </div>
      <form className="wms-ai-composer" onSubmit={submit}>
        <input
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
          title={
            voiceSupported
              ? listening
                ? "Stop listening"
                : "Ask using your voice"
              : "Voice input is not supported in this browser"
          }
          aria-label={listening ? "Stop voice input" : "Start voice input"}
        >
          {listening ? <FiMicOff /> : <FiMic />}
        </button>
        <button type="submit" disabled={busy || !question.trim()}>
          Ask <span>→</span>
        </button>
      </form>
    </aside>
  );
}
