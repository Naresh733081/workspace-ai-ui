import React, { useMemo, useState } from "react";
import { buildPresets } from "./presetData";
import "./upgrades.css";

const RECENT_KEY = "wms-ai-recent";
const readRecent = () => {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch { return []; }
};

/** Call this when a question is sent; the last 10 different questions show up under "Recent". */
export const rememberQuestion = (question) => {
  try {
    const next = [question, ...readRecent().filter((q) => q !== question)].slice(0, 10);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch { /* storage blocked: Recent just stays empty */ }
};

export default function Presets({ onPick }) {
  const [tab, setTab] = useState("Look up");
  const presets = useMemo(() => buildPresets(), []);
  const recent = tab === "Recent" ? readRecent() : [];
  const items = tab === "Recent" ? recent.map((q) => [q.length > 34 ? `${q.slice(0, 34)}…` : q, q]) : presets[tab] || [];
  return (
    <nav className="wms-ai-presets" aria-label="Quick questions">
      <div role="tablist">
        {[...Object.keys(presets), "Recent"].map((t) => (
          <button type="button" role="tab" aria-selected={t === tab} key={t} className={t === tab ? "is-active" : ""} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      <div className="wms-ai-presets-items">
        {items.map(([label, prompt]) => (
          <button type="button" key={`${label}-${prompt}`} title={prompt} onClick={() => onPick(prompt)}>{label}</button>
        ))}
        {!items.length && <span className="wms-ai-presets-empty">Questions you send will appear here.</span>}
      </div>
    </nav>
  );
}