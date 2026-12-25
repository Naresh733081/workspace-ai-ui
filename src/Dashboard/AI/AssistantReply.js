import React from "react";
import { FiAlertTriangle, FiChevronLeft, FiChevronRight, FiInfo } from "react-icons/fi";

/** The assistant's sentence, shown first. Failures (responseType TEXT, no data) get an error style. */
export function ReplyMessage({ response }) {
  if (!response?.message) return null;
  const failed = response.title === "Unable to answer";
  return (
    <div className={`wms-ai-message ${failed ? "is-failed" : ""}`} role={failed ? "alert" : undefined}>
      {failed ? <FiAlertTriangle /> : <FiInfo />}
      <p>{response.message}</p>
    </div>
  );
}

/** Pages through server results. onPage receives "previous page" or "next page". */
export function ServerPager({ response, onPage }) {
  const { page = 0, pageSize, size, total = 0, totalRecords = 0, hasNext } = response?.pagination || {};
  const rowsPerPage = pageSize || size;
  const totalDataRows = totalRecords || total;
  if (!hasNext && !page) return null;
  return (
    <div className="wms-ai-server-pager">
      <span>
        Page {page + 1}
        {rowsPerPage ? ` of ${Math.ceil(totalDataRows / rowsPerPage)}` : ""} · {totalDataRows.toLocaleString("en-IN")} in total.
        Search, sort and export apply to this page.
      </span>
      <div>
        <button type="button" disabled={!page} onClick={() => onPage("previous page")}>
          <FiChevronLeft /> Previous
        </button>
        <button type="button" disabled={!hasNext} onClick={() => onPage("next page")}>
          Next <FiChevronRight />
        </button>
      </div>
    </div>
  );
}
