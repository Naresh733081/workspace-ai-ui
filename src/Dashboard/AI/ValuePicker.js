import React, { useEffect, useState } from "react";
import "./upgrades.css";

const withName = (o) => `${o.code} - ${o.name}`;
const self = (o) => String(o);
const K = (label, words, key, value, text, phrase) => ({
  label, key, value, text, phrase,
  // keyword, then optionally a partial code (has a digit) or ":search words"
  re: new RegExp(`(?<!\\b(?:by|each|per|top) )\\b(?:${words})(?:\\s*:\\s*([^:]*)|\\s+(\\w*\\d\\w*))?\\s*$`, "i"),
});
const KINDS = [
  K("HOA", "hoa|head of account", "hoas", self, self, (v) => `hoa ${v}`),
  K("DDO", "ddo(?: code)?", "ddos", (o) => String(o.code), withName, (v) => `ddo ${v}`),
  K("Sanction department", "sanction(?:ing)? (?:department|dept)", "sanctDepts", (o) => String(o.id), withName, (v) => `sanction department ${v}`),
  K("Execution department", "(?:(?:execution|executing|exec) )?(?<!sanction )(?<!sanctioning )(?:department|dept)", "execDepts", (o) => String(o.id), withName, (v) => `execution department ${v}`),
  K("Scheme", "scheme", "schemes", self, self, (v) => `scheme "${v}"`),
  K("Fund type", "fund type", "fundTypes", self, self, (v) => `fund type "${v}"`),
  K("Bill type", "bill type", "billTypes", (o) => String(o.code), (o) => o.name, (v) => `bill type ${v}`),
];
export const detectKind = (t) => KINDS.find((k) => k.re.test(t || ""));

export default function ValuePicker({ kind, filters, text, onChoose }) {
  const [active, setActive] = useState(0);
  const [closed, setClosed] = useState("");
  const m = text.match(kind.re);
  const term = (m?.[1] || m?.[2] || "").trim().toLowerCase();
  const words = term.split(/\s+/);
  const all = (filters?.[kind.key] || []).filter((o) => words.every((w) => kind.text(o).toLowerCase().includes(w)));
  const items = all.slice(0, 100);
  const choose = (o) => onChoose(text.replace(kind.re, () => kind.phrase(kind.value(o))) + " ");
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
      <header><b>{kind.label}: {all.length} matches</b><small>↑↓ to move, Enter to pick, Esc to close. Type “{kind.label.toLowerCase()}: name” to search.</small></header>
      <div>
        {items.map((o, i) => (
          <button type="button" key={kind.value(o)} className={i === active ? "is-active" : ""} onMouseEnter={() => setActive(i)} onClick={() => choose(o)}>{kind.text(o)}</button>
        ))}
        {!items.length && <p>No match. Check the spelling or type the full value.</p>}
        {all.length > 100 && <p>Showing 100. Keep typing to narrow the list.</p>}
      </div>
    </div>
  );
}