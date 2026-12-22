import React, { useState } from "react";
import { FiDownload } from "react-icons/fi";
import { exportExcel, exportPdf, exportQuestions } from "./exportChat";
import "./ExportChatMenu.css";
import "./upgrades.css";

const SETTINGS = [
  ["format", "Paper", [["a4", "A4"], ["a3", "A3"], ["a2", "A2"], ["legal", "Legal"], ["letter", "Letter"]]],
  ["orientation", "Layout", [["landscape", "Landscape"], ["portrait", "Portrait"]]],
  ["margin", "Margins", [[10, "Normal"], [5, "Narrow"], [20, "Wide"]]],
  ["fontSize", "Table text", [[8, "Medium"], [6, "Small"], [10, "Large"]]],
];

export default function ExportChatMenu({ messages, containerRef, helpers, disabled }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("Export");
  const [cfg, setCfg] = useState({ format: "a4", orientation: "landscape", margin: 10, fontSize: 8 });
  const run = async (task) => {
    setOpen(false);
    setStatus("Exporting…");
    try { await task(); setStatus("Export"); } catch (e) { console.error(e); setStatus("Export failed"); }
  };
  const pdf = (mode) => () => exportPdf(messages, containerRef.current, helpers, mode, cfg);
  return (
    <div className="wms-ai-export">
      <button type="button" className="wms-ai-header-btn" disabled={disabled || status === "Exporting…"} onClick={() => setOpen(!open)}>
        <FiDownload /> <span className="wms-ai-btn-label">{status}</span>
      </button>
      {open && (
        <div className="wms-ai-export-menu" style={{ color: "#172036" }}>
          {SETTINGS.map(([key, label, opts]) => (
            <label key={key}>{label}
              <select value={cfg[key]} onChange={(e) => setCfg({ ...cfg, [key]: typeof cfg[key] === "number" ? Number(e.target.value) : e.target.value })}>
                {opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </label>
          ))}
          {[["Full chat (PDF)", pdf("full")], ["Charts only (PDF)", pdf("charts")], ["Tables (Excel)", () => exportExcel(messages, helpers)], ["Questions (text)", () => exportQuestions(messages)]]
            .map(([l, t]) => <button type="button" key={l} onClick={() => run(t)}>{l}</button>)}
        </div>
      )}
    </div>
  );
}