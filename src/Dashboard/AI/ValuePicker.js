import React, { useEffect, useState } from "react";
import { FiTag, FiX, FiSearch } from "react-icons/fi";
import "./upgrades.css";

// true: the prompt shows the department NAME (the backend resolves it from its own list).
// false: the prompt shows the numeric ID. Use false if the dashboard names differ from the names in the bills table.
const DEPT_BY_NAME = true;
const deptValue = (o) => (DEPT_BY_NAME ? String(o.name) : String(o.id));
const withName = (o) => `${o.code} - ${o.name}`;
const self = (o) => String(o);

// A filter keyword only opens the picker when it is asking for a VALUE ("bills for ddo").
// It stays closed when the word names a dimension: "by ddo", "each department", "top 5 ddo", "ddo wise".
const DIMENSION_CUE = "by|each|per|top|against|across|every|rank|ranking|compare|vs|versus|of each|\\d+";
const K = (label, words, key, value, text, phrase) => ({
  label, key, value, text, phrase,
  // keyword, then optionally a partial code (has a digit) or ":search words"
  re: new RegExp(`(?<!\\b(?:${DIMENSION_CUE}) )\\b(?:${words})(?:\\s*:\\s*([^:]*)|\\s+(\\w*\\d\\w*))?\\s*$`, "i"),
});
const KINDS = [
  K("HOA", "hoa|head of account", "hoas", self, self, (v) => `hoa ${v}`),
  K("DDO", "ddo(?: code)?", "ddos", (o) => String(o.code), withName, (v) => `ddo ${v}`),
  K("Sanction department", "sanction(?:ing)? (?:department|dept)", "sanctDepts", deptValue, withName, (v) => `sanction department ${v}`),
  K("Execution department", "(?:(?:execution|executing|exec) )?(?<!sanction )(?<!sanctioning )(?:department|dept)", "execDepts", deptValue, withName, (v) => `execution department ${v}`),
  K("Scheme", "scheme", "schemes", self, self, (v) => `scheme "${v}"`),
  K("Fund type", "fund type", "fundTypes", self, self, (v) => `fund type "${v}"`),
  K("Bill type", "bill type", "billTypes", (o) => String(o.name), (o) => o.name, (v) => `bill type ${v}`),
];

// Words that mean the question is about grouping or comparing, not about one value.
const GROUPING = /\b(?:chart|pie|bar|line|trend|distribution|breakdown|group|grouped|compare|comparison|versus|vs|rank|ranking|top|wise)\b/i;

export const detectKind = (t) => {
  const text = t || "";
  const kind = KINDS.find((k) => k.re.test(text));
  if (!kind) return undefined;
  const forced = kind.re.exec(text)[0].includes(":");   // "ddo: name" always opens the list
  return forced || !GROUPING.test(text) ? kind : undefined;
};

export default function ValuePicker({ kind, filters, text, onChoose }) {
  const [active, setActive] = useState(0);
  const [closed, setClosed] = useState("");
  
  const m = text.match(kind.re);
  const promptTerm = (m?.[1] || m?.[2] || "").trim().toLowerCase();
  
  const [localSearch, setLocalSearch] = useState(promptTerm);
  useEffect(() => {
    setLocalSearch(promptTerm);
  }, [promptTerm]);

  const words = localSearch.toLowerCase().split(/\s+/).filter(Boolean);
  const all = (filters?.[kind.key] || []).filter((o) => words.every((w) => kind.text(o).toLowerCase().includes(w)));
  const items = all.slice(0, 100);

  const choose = (o) => {
    const next = text.replace(kind.re, () => kind.phrase(kind.value(o))) + " ";
    setClosed(next);   // the chosen value ends in a word that looks like a partial code, so do not reopen on it
    onChoose(next);
  };

  useEffect(() => setActive(0), [localSearch, kind]);

  useEffect(() => {
    const key = (e) => {
      if (closed === text || (!e.target.closest?.(".wms-ai-composer") && !e.target.closest?.(".wms-ai-pick"))) return;
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step && items.length) { 
        e.preventDefault(); 
        setActive((a) => (a + step + items.length) % items.length); 
      }
      else if (e.key === "Enter" && items[active]) { 
        e.preventDefault(); 
        choose(items[active]); 
      }
      else if (e.key === "Escape") {
        setClosed(text);
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [closed, text, items, active]);

  useEffect(() => { 
    document.querySelector(".wms-ai-pick .is-active")?.scrollIntoView({ block: "nearest" }); 
  }, [active]);

  if (closed === text) return null;

  return (
    <div className="wms-ai-pick">
      <div className="wms-ai-pick-header">
        <div className="wms-ai-pick-title-area">
          <span className="wms-ai-pick-icon"><FiTag /></span>
          <span className="wms-ai-pick-label">{kind.label}</span>
          <span className="wms-ai-pick-badge">{all.length} {all.length === 1 ? "match" : "matches"}</span>
        </div>
        <button 
          type="button" 
          className="wms-ai-pick-close" 
          onClick={() => setClosed(text)}
          title="Close picker (Esc)"
        >
          <FiX />
        </button>
      </div>

      <div className="wms-ai-pick-search-bar">
        <FiSearch className="wms-ai-pick-search-icon" />
        <input
          type="text"
          className="wms-ai-pick-search-input"
          placeholder={`Search ${kind.label.toLowerCase()} by name or code...`}
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
        />
        {localSearch && (
          <button 
            type="button" 
            className="wms-ai-pick-clear-search" 
            onClick={() => setLocalSearch("")}
            title="Clear search"
          >
            <FiX />
          </button>
        )}
      </div>

      <div className="wms-ai-pick-list">
        {items.map((o, i) => (
          <button 
            type="button" 
            key={`${i}-${kind.text(o)}`} 
            className={`wms-ai-pick-item ${i === active ? "is-active" : ""}`} 
            onMouseEnter={() => setActive(i)} 
            onClick={() => choose(o)}
          >
            <span className="wms-ai-pick-item-dot" />
            <span className="wms-ai-pick-item-text">{kind.text(o)}</span>
          </button>
        ))}
        {!items.length && (
          <div className="wms-ai-pick-empty">
            <FiSearch className="wms-ai-pick-empty-icon" />
            <p>No matching {kind.label.toLowerCase()} found.</p>
            <small>Try clearing your search or typing a different keyword.</small>
          </div>
        )}
        {all.length > 100 && (
          <div className="wms-ai-pick-notice">
            Showing first 100 matches. Continue typing to narrow down.
          </div>
        )}
      </div>

      <div className="wms-ai-pick-footer">
        <span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
        <span><kbd>↵</kbd> Select</span>
        <span><kbd>Esc</kbd> Close</span>
      </div>
    </div>
  );
}
