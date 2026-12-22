import React, { useMemo, useState } from "react";
import { FiSearch } from "react-icons/fi";

/* When the question ends with a filter name ("... hoa", "... ddo", "... scheme"), show the dashboard's own
   list for that filter. Picking a row completes the sentence in the input box; the user then presses Ask. */
const str = (o) => String(o);
const code = (o) => str(o.code);
const idOf = (o) => str(o.id);
const withName = (o) => `${o.code} - ${o.name}`;
const KINDS = [
  { label: "HOA", re: /\b(?:hoa|head of account)\s*$/i, list: (f) => f.hoas, value: str, text: str, phrase: (v) => `hoa ${v}` },
  { label: "DDO", re: /\bddo(?: code)?\s*$/i, list: (f) => f.ddos, value: code, text: withName, phrase: (v) => `ddo ${v}` },
  { label: "Sanction department", re: /\bsanction(?:ing)? (?:department|dept)\s*$/i, list: (f) => f.sanctDepts, value: idOf, text: withName, phrase: (v) => `sanction department ${v}` },
  { label: "Execution department", re: /(?<!sanction )(?<!sanctioning )\b(?:(?:execution|executing|exec) )?(?:department|dept)\s*$/i, list: (f) => f.execDepts, value: idOf, text: withName, phrase: (v) => `execution department ${v}` },
  { label: "Scheme", re: /\bscheme\s*$/i, list: (f) => f.schemes, value: str, text: str, phrase: (v) => `scheme "${v}"` },
  { label: "Fund type", re: /\bfund type\s*$/i, list: (f) => f.fundTypes, value: str, text: str, phrase: (v) => `fund type "${v}"` },
  { label: "Bill type", re: /\bbill type\s*$/i, list: (f) => f.billTypes, value: code, text: (o) => o.name, phrase: (v) => `bill type ${v}` },
];

export const detectKind = (text) => KINDS.find((kind) => kind.re.test(text || ""));

export default function ValuePicker({ kind, filters, text, onChoose }) {
  const [query, setQuery] = useState("");
  const items = useMemo(() => {
    const all = Array.isArray(kind.list(filters || {})) ? kind.list(filters) : [];
    const q = query.trim().toLowerCase();
    return all.filter((o) => !q || kind.text(o).toLowerCase().includes(q)).slice(0, 60);
  }, [kind, filters, query]);

  return (
    <div className="wms-ai-picker">
      <div className="wms-ai-picker-head">
        <b>Pick a {kind.label.toLowerCase()}</b>
        <label><FiSearch /><input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Type to search…" /></label>
      </div>
      <div className="wms-ai-picker-list">
        {items.map((o) => (
          <button type="button" key={kind.value(o)} onClick={() => onChoose(text.replace(kind.re, kind.phrase(kind.value(o))))}>
            {kind.text(o)}
          </button>
        ))}
        {!items.length && <span className="wms-ai-picker-empty">Nothing matches. You can also type the value yourself.</span>}
      </div>
    </div>
  );
}
