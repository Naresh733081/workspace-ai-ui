import React, { useEffect, useRef, useState } from "react";
import { FiDownload } from "react-icons/fi";
import { exportExcel, exportPdf, exportQuestions } from "./exportChat";
import "./ExportChatMenu.css";

export default function ExportChatMenu({ messages, containerRef, helpers, disabled }) {
  const [open, setOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const run = async (task) => {
    setOpen(false);
    setWorking(true);
    setFailed(false);
    try {
      await task();
    } catch (error) {
      console.error("Chat export failed", error);
      setFailed(true);
    } finally {
      setWorking(false);
    }
  };

  const hasCharts = () => Boolean(containerRef.current?.querySelector(".wms-ai-chart-card"));
  const options = [
    ["Full chat (PDF)", () => exportPdf(messages, containerRef.current, helpers, "full")],
    ["Charts only (PDF)", () => exportPdf(messages, containerRef.current, helpers, "charts"), !open || !hasCharts()],
    ["Tables (Excel)", () => exportExcel(messages, helpers)],
    ["Questions only (text)", () => exportQuestions(messages)],
  ];

  return (
    <div className="wms-ai-export" ref={ref}>
      <button
        type="button"
        className="wms-ai-header-btn"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled || working}
        aria-expanded={open}
        title={failed ? "Export failed. Try again." : "Export chat"}
      >
        <FiDownload />
        <span className="wms-ai-btn-label">
          {working ? "Exporting…" : failed ? "Export failed" : "Export"}
        </span>
      </button>
      {open && (
        <div className="wms-ai-export-menu">
          {options.map(([label, task, off]) => (
            <button type="button" key={label} disabled={off} onClick={() => run(task)}>{label}</button>
          ))}
        </div>
      )}
    </div>
  );
}
