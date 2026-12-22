import React, { useState } from "react";
import "./upgrades.css";

const PRESETS = {
  "Look up": [["By DDO", "Show bills for DDO "], ["By HOA", "Show bills for HOA "], ["By department", "Show bills for execution department "], ["By scheme", "Show bills for scheme "], ["By vendor", "Show bills for vendor "]],
  "Follow up": [["Pending", "Show pending bills"], ["Approved, unpaid", "Show approved but unpaid bills"], ["Unpaid by district", "Show approved but unpaid bills by district"], ["Above ₹10 lakh", "Show bills above 10 lakh"]],
  Compare: [["DDOs", "Show bills against each DDO"], ["Top departments", "Show top execution departments by bill count"], ["Districts (bar)", "Show district-wise bill count as a bar chart"]],
  Trends: [["Monthly bills", "Show line chart for bills by month"], ["Monthly amounts", "Show monthly gross and net bill amount"], ["Monthly by status", "Show monthly bills by bill status as a line chart"], ["Status share", "Show bills by bill status as a pie chart"]],
};

export default function Presets({ onPick }) {
  const [tab, setTab] = useState("Look up");
  return (
    <nav className="wms-ai-presets">
      <div>{Object.keys(PRESETS).map((t) => <button type="button" key={t} className={t === tab ? "is-active" : ""} onClick={() => setTab(t)}>{t}</button>)}</div>
      <div>{PRESETS[tab].map(([l, q]) => <button type="button" key={l} title={q} onClick={() => onPick(q)}>{l}</button>)}</div>
    </nav>
  );
}
