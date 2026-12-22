import { useEffect, useRef, useState } from "react";
const KEY = "wms-ai-window";
export default function useFloatingWindow(disabled) {
  const ref = useRef(null);
  const [box, setBox] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } });
  const off = disabled || window.innerWidth <= 700;
  const clamp = (v, max) => Math.max(0, Math.min(v, max));
  const save = (patch) => setBox((b) => {
    const next = { ...b, ...patch };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
    return next;
  });
  const onPointerDown = (e) => {
    if (off || e.button !== 0 || e.target.closest("button,.wms-ai-export")) return;
    const r = ref.current.getBoundingClientRect();
    const dx = e.clientX - r.left, dy = e.clientY - r.top;
    const move = (m) => save({
      left: clamp(m.clientX - dx, window.innerWidth - r.width),
      top: clamp(m.clientY - dy, window.innerHeight - 68), right: "auto",
    });
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  useEffect(() => {
    const el = ref.current;
    if (off || !window.ResizeObserver) return undefined;
    const ro = new ResizeObserver(() => {
      if (el.style.width && el.style.height) save({ width: el.style.width, height: el.style.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [off]);
  const reset = () => { try { localStorage.removeItem(KEY); } catch {} ref.current.removeAttribute("style"); setBox({}); };
  const style = off ? undefined : { ...box, left: box.left === undefined ? undefined : clamp(box.left, window.innerWidth - 360) };
  return { ref, style, handle: { onPointerDown, onDoubleClick: (e) => !e.target.closest("button") && reset() } };
}
