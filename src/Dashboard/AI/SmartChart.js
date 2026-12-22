import React, { useEffect, useRef, useState } from "react";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";

function topN(o, n, type) {
  const pie = type === "pie";
  const cats = pie ? o.series[0].data.map((p) => p.name) : o.xAxis.categories;
  if (type === "line" || !n || cats.length <= n) return o;
  const val = (i) => o.series.reduce((s, x) => s + (pie ? x.data[i].y : x.data[i]), 0);
  const order = cats.map((_, i) => i).sort((a, b) => val(b) - val(a));
  const keep = order.slice(0, n), rest = order.slice(n);
  const sum = (d) => rest.reduce((s, i) => s + (pie ? d[i].y : d[i]), 0);
  const label = `Others (${rest.length})`;
  const series = o.series.map((s) => ({ ...s, data: [...keep.map((i) => s.data[i]), pie ? { name: label, y: sum(s.data) } : sum(s.data)] }));
  return { ...o, series, xAxis: pie ? undefined : { ...o.xAxis, categories: [...keep.map((i) => cats[i]), label] } };
}

export default function SmartChart({ options, type }) {
  const box = useRef(null);
  const [n, setN] = useState(15);
  const [zoom, setZoom] = useState(1);
  const area = useRef(null);
  const [fullHeight, setFullHeight] = useState(0); // 0 = not in full screen
  useEffect(() => {
    const measure = () => setFullHeight(document.fullscreenElement === box.current ? Math.floor(area.current.clientHeight) : 0);
    const observer = new ResizeObserver(measure);
    observer.observe(area.current);
    document.addEventListener("fullscreenchange", measure);
    return () => { observer.disconnect(); document.removeEventListener("fullscreenchange", measure); };
  }, []);
  const view = topN(options, n, type);
  const count = type === "pie" ? view.series[0].data.length : view.xAxis.categories.length;
  // Full screen: fill the screen; scroll only when zoomed in or bars would get thinner than 18px.
  const height = fullHeight
    ? Math.max(fullHeight * (type === "pie" || type === "bar" ? zoom : 1), type === "bar" ? count * 18 * zoom + 80 : 0)
    : type === "bar" ? Math.max(340, count * 30 * zoom + 80) : type === "pie" ? 420 * zoom : 380;
  const minWidth = type === "column" || type === "line" ? count * 48 * zoom : undefined;
  return (
    <div className="wms-ai-smart" ref={box}>
      <div className="wms-ai-smart-bar">
        {type !== "line" && (
          <select className="wms-ai-select" value={n} onChange={(e) => setN(Number(e.target.value))} aria-label="Items shown">
            {[10, 15, 30].map((v) => <option key={v} value={v}>Top {v}</option>)}
            <option value={0}>Show all</option>
          </select>
        )}
        <label>Zoom <input type="range" min="0.7" max="3" step="0.1" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
        <button type="button" className="wms-ai-tool-btn" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current.requestFullscreen?.())}>Full screen</button>
      </div>
      <div className="wms-ai-smart-scroll" ref={area}>
        <div style={{ minWidth }}>
          <HighchartsReact key={`${n}-${zoom}-${height}`} highcharts={Highcharts}
            options={{ ...view, responsive: undefined, chart: { ...view.chart, height, zoomType: "x" } }} />
        </div>
      </div>
    </div>
  );
}