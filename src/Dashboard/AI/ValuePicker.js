import React, { useEffect, useState } from "react";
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
  K("Bill type", "bill type", "billTypes", (o) => String(o.code), (o) => o.name, (v) => `bill type ${v}`),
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
  const term = (m?.[1] || m?.[2] || "").trim().toLowerCase();
  const words = term.split(/\s+/);
  const all = (filters?.[kind.key] || []).filter((o) => words.every((w) => kind.text(o).toLowerCase().includes(w)));
  const items = all.slice(0, 100);
  const choose = (o) => {
    const next = text.replace(kind.re, () => kind.phrase(kind.value(o))) + " ";
    setClosed(next);   // the chosen value ends in a word that looks like a partial code, so do not reopen on it
    onChoose(next);
  };
  useEffect(() => setActive(0), [term, kind]);
  useEffect(() => {
    const key = (e) => {
      if (closed === text || !e.target.closest?.(".wms-ai-composer")) return;
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step && items.length) { e.preventDefault(); setActive((a) => (a + step + items.length) % items.length); }
      else if (e.key === "Enter" && term && items[active]) { e.preventDefault(); choose(items[active]); }
      else if (e.key === "Escape") setClosed(text);
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  });
  useEffect(() => { document.querySelector(".wms-ai-pick .is-active")?.scrollIntoView({ block: "nearest" }); }, [active]);
  if (closed === text) return null;
  return (
    <div className="wms-ai-pick">
      <header>
        <b>{kind.label}: {all.length} matches</b>
        <small>↑↓ to move, Enter to pick, Esc to close. Type “{kind.label.toLowerCase()}: name” to search.</small>
      </header>
      <div>
        {items.map((o, i) => (
          <button type="button" key={`${i}-${kind.text(o)}`} className={i === active ? "is-active" : ""} onMouseEnter={() => setActive(i)} onClick={() => choose(o)}>{kind.text(o)}</button>
        ))}
        {!items.length && <p>No match. Check the spelling or type the full value.</p>}
        {all.length > 100 && <p>Showing 100. Keep typing to narrow the list.</p>}
      </div>
    </div>
  );
}