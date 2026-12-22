import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import { autoTable } from "jspdf-autotable";

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
// jsPDF's built-in font has no rupee glyph.
const pdfText = (v) => String(v ?? "").replace(/₹/g, "Rs. ");

function saveBlob(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// Rows behind one answer, whatever shape the response has.
function answerRows(response, h) {
  const data = response?.data;
  let rows = h.rowsFrom(data).filter((r) => r && typeof r === "object");
  if (!rows.length) rows = h.chartRowsFromLabels(data);
  if (!rows.length && data && typeof data === "object" && !Array.isArray(data) && Object.keys(data).length) {
    rows = [data];
  }
  return rows;
}

const columnsOf = (rows, h) =>
  [...new Set(rows.flatMap(Object.keys))].filter((k) => rows.length === 1 || !h.hidden.includes(k));

// Turns the chart currently on screen into a PNG (no Highcharts export module needed).
function chartImage(svg) {
  const { width, height } = svg.getBoundingClientRect();
  if (!width || !height) return Promise.resolve(null);
  const copy = svg.cloneNode(true);
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", width);
  copy.setAttribute("height", height);
  const source = new XMLSerializer().serializeToString(copy);

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width * 2;
      canvas.height = height * 2;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve({ url: canvas.toDataURL("image/png"), width, height });
    };
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
  });
}

/** mode: "full" (questions, tables, charts) or "charts" (questions and charts) */
export async function exportPdf(messages, container, helpers, mode = "full", cfg = {}) {
  const doc = new jsPDF({ orientation: cfg.orientation || "landscape", format: cfg.format || "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = cfg.margin ?? 10;
  let y = 16;

  const room = (needed) => {
    if (y + needed > pageH - margin) {
      doc.addPage();
      y = 16;
    }
  };
  const write = (text, size = 10, style = "normal") => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.splitTextToSize(pdfText(text), pageW - margin * 2).forEach((line) => {
      room(size * 0.5);
      doc.text(line, margin, y);
      y += size * 0.5;
    });
    y += 2;
  };

  write("WMS Assistant chat", 16, "bold");
  write(`Exported ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`, 9);

  let number = 0;
  for (let i = 0; i < messages.length; i += 1) {
    const item = messages[i];
    if (item.role === "user") {
      number += 1;
      y += 4;
      room(30); // keep a question with the start of its answer
      write(`Q${number}. ${item.text}`, 12, "bold");
      continue;
    }

    const { response } = item;
    const svg = container?.querySelector(`[data-msg="${i}"] .wms-ai-chart-card .highcharts-root`);
    if (mode === "charts" && !svg) continue;

    if (response?.title) write(helpers.prettyTitle(response.title), 11, "bold");

    if (svg) {
      const image = await chartImage(svg);
      if (image) {
        const scale = Math.min((pageW - margin * 2) / image.width, (pageH - 40) / image.height);
        const w = image.width * scale;
        const h = image.height * scale;
        room(h);
        doc.addImage(image.url, "PNG", margin, y, w, h);
        y += h + 4;
      } else {
        write("The chart could not be captured.", 9, "italic");
      }
    }
    if (mode === "charts") continue;

    const rows = answerRows(response, helpers);
    if (!rows.length) {
      write(response?.message || "No matching records.");
      continue;
    }

    const keys = columnsOf(rows, helpers);
    const single = rows.length === 1;
    room(20);
    autoTable(doc, {
      startY: y,
      margin: margin,
      head: [single ? ["Field", "Value"] : keys.map(helpers.labelFor)],
      body: single
        ? keys.map((k) => [helpers.labelFor(k), pdfText(helpers.formatCell(rows[0][k], k))])
        : rows.map((r) => keys.map((k) => pdfText(helpers.formatCell(r[k], k)))),
      styles: { fontSize: cfg.fontSize || 8, overflow: "linebreak" },
      headStyles: { fillColor: [79, 70, 229] },
      horizontalPageBreak: !single && keys.length > 12,
      horizontalPageBreakRepeat: 0,
    });
    y = doc.lastAutoTable.finalY + 6;

    const total = Number(response?.pagination?.total ?? response?.pagination?.totalRecords) || 0;
    if (total > rows.length) write(`Includes ${rows.length} of ${total} records.`, 8, "italic");
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.text(`Page ${p} of ${pages}`, pageW - margin, pageH - 4, { align: "right" });
  }

  doc.save(`wms-chat-${mode}-${stamp()}.pdf`);
}

export function exportExcel(messages, helpers) {
  const book = XLSX.utils.book_new();
  const index = [];
  let question = "";

  messages.forEach((item) => {
    if (item.role === "user") {
      question = item.text;
      return;
    }
    const rows = answerRows(item.response, helpers);
    const sheetName = rows.length ? `Answer ${index.length + 1}` : "";
    index.push({ Question: question, Sheet: sheetName || "No table" });
    if (!rows.length) return;

    const keys = columnsOf(rows, helpers);
    const table = rows.map((r) =>
      Object.fromEntries(keys.map((k) => {
        const raw = r[k];
        const numeric = /amount|deduction|count/i.test(k) && raw !== null && raw !== "" && Number.isFinite(Number(raw));
        return [helpers.labelFor(k), numeric ? Number(raw) : helpers.formatCell(raw, k)];
      }))
    );
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(table), sheetName);
  });

  const summary = XLSX.utils.json_to_sheet(index);
  summary["!cols"] = [{ wch: 70 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(book, summary, "Questions");
  // Put the question list first.
  book.SheetNames.unshift(book.SheetNames.pop());
  XLSX.writeFile(book, `wms-chat-${stamp()}.xlsx`);
}

export function exportQuestions(messages) {
  const text = messages
    .filter((m) => m.role === "user")
    .map((m, i) => `${i + 1}. ${m.text}`)
    .join("\r\n");
  saveBlob(new Blob(["\ufeff", text], { type: "text/plain;charset=utf-8" }), `wms-questions-${stamp()}.txt`);
}
