import React from "react";
import * as HERBUI from "react-bootstrap";
import {
    useGlobalFilter,
    usePagination,
    useRowSelect,
    useSortBy,
    useTable,
} from "react-table";
import { useExportData } from "react-table-plugins";
// import XLSX from "xlsx";
import * as XLSX from 'xlsx';
// import {
//     DOUBLE_DOWN_ICON,
//     DOUBLE_UP_ICON,
//     EXECEL_ICON,
//     FIRST_ICON,
//     LAST_ICON,
//     PDF_ICON,
// } from "../commonFunctions";
import "../../Dashboard/Bills/ReportDashBoard.css";
import { FaSearch } from "react-icons/fa";
import {
    DOUBLE_DOWN_ICON,
    DOUBLE_UP_ICON,
    EXECEL_ICON,
    FIRST_ICON,
    LAST_ICON,
    PDF_ICON,
} from "./commonFunctions";

function DashBoardDataTable({ columns, data, hiddenColumns, skipReset, notExport, isFooter, updateMyDate, isPrint, printFunction, tableTitle, isPagination = false, fileNameVar, noFooterInExcel, basicHeadings, tableHeight = "500px" }) {
    const {
        getTableProps, getTableBodyProps, headerGroups, footerGroups, prepareRow,
        setGlobalFilter, page, rows, exportData,
        canPreviousPage, canNextPage, pageOptions, pageCount,
        gotoPage, nextPage, previousPage, setPageSize,
        state: { pageIndex, pageSize, globalFilter },
    } = useTable(
        {
            columns, data, updateMyDate, getExportFileBlob,
            autoResetPage: true,
            autoResetSelectedRows: false,
            autoResetGlobalFilter: !skipReset,
            initialState: { hiddenColumns: hiddenColumns || [], pageSize: 100 },
        },
        useGlobalFilter, useSortBy,
        usePagination, useExportData, useRowSelect
    );

    function getExportFileBlob({ columns, data, fileType, fileName }) {
        if (fileType !== "xlsx") return false;

        // Helper: pick plainHeader > Header > id
        const getHeaderKey = (col) => {
            if (col.plainHeader) return col.plainHeader;

            if (typeof col.Header === "string") return col.Header;

            if (typeof col.Header === "function") return col.id || "";

            return col.id || "";
        };

        // Flatten nested columns
        const flattenColumns = (cols) => {
            const all = [];

            cols.forEach((col) => {
                if (col.columns) {
                    all.push(...flattenColumns(col.columns));
                } else {
                    const parentName = col.parent ? getHeaderKey(col.parent) : "";
                    const selfName = getHeaderKey(col);

                    const label = parentName
                        ? `${parentName} ${selfName}`
                        : selfName;

                    if (basicHeadings) {
                        all.push({
                            ...col,
                            exportLabel: selfName,
                        });
                    } else {
                        all.push({
                            ...col,
                            exportLabel: label,
                        });
                    }
                }
            });

            return all;
        };

        const flatColumns = flattenColumns(columns);

        // Pick only exportable columns ---
        const exportableCols = flatColumns.filter((col) => {
            const key = getHeaderKey(col);

            return (
                col.isVisible !== false &&
                col.canExport !== false &&
                !["Action", "VIEW", "Status"].includes(key)
            );
        });

        // Headers to export
        const headers = exportableCols.map((col) => col.exportLabel);

        //Row data mapping by index
        const exportData = data.map((row, rowIndex) => {
            const obj = {};

            exportableCols.forEach((col, colIndex) => {
                let value = "";

                // Sl.No logic
                if (
                    col.id?.toLowerCase() === "slno" ||
                    getHeaderKey(col) === "Sl.No"
                ) {
                    value = rowIndex + 1;
                } else {
                    value = row[colIndex];
                }

                obj[col.exportLabel] = value ?? "";
            });
            return obj;
        });

        if (!noFooterInExcel) {
            const footerRow = {};
            exportableCols.forEach((col, colIndex) => {
                const label = col.exportLabel;
                const key = getHeaderKey(col);

                if (col.id == "slno") {
                    footerRow[label] = "";
                    return;
                }

                const totalHeaders = ["Execution Department", "Sanction Department", "Scheme", "Fund Type", "Bill Type", "DDO", "Head of Account", "Slab", "Bills With Whom"];

                if (totalHeaders.includes(key)) {
                    footerRow[label] = "Total";
                    return;
                }
                if (["Cumulative Gross Amount(Cr)", "Cumulative No. of Bills"].includes(col.Header)) {
                    footerRow[label] = "";
                    return;
                }

                const values = data
                    .map((row) => row[colIndex])
                    .filter((v) => typeof v === "number" && !isNaN(v));

                if (values.length > 0) {
                    const total = values.reduce((a, b) => a + b, 0);
                    footerRow[label] = Number.isInteger(total) ? total : Number(total.toFixed(2));
                } else {
                    footerRow[label] = "";
                }
            });

            exportData.push(footerRow);
        }

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(exportData, { header: headers });
        XLSX.utils.book_append_sheet(wb, ws, "Exported Data");
        XLSX.writeFile(wb, `${fileNameVar || 'Bills_report'}.xlsx`);

        return false;
    }

    return (
        <>
            <HERBUI.Row
                className="align-items-center mb-3"
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                }}
            >
                {/* 🏷️ Left: Table Title */}
                <HERBUI.Col xs="auto">
                    <span className="text- fw-bold fs-6" style={{ color: "#0a4f43" }}>{tableTitle}</span>
                </HERBUI.Col>

                {/* 🔍 Right: Search + Buttons */}
                <HERBUI.Col xs="auto" className="d-flex align-items-center gap-2">
                    <div className="search-wrapper">
                        <input
                            type="text"
                            placeholder="Search"
                            value={globalFilter || ""}
                            onChange={(e) => setGlobalFilter(e.target.value)}
                            className="custom-search-input"
                        />
                        <FaSearch className="search-icon" />
                    </div>

                    {/* Excel Button */}
                    {!notExport && (
                        <button
                            className="btn btn-success btn-sm"
                            title="Download Excel"
                            onClick={() => exportData("xlsx", true)}
                        >
                            <EXECEL_ICON />
                        </button>
                    )}

                    {(isPrint || false) && (
                        <button
                            className="btn btn-danger btn-sm"
                            onClick={() => printFunction()}
                            title="Download PDF"
                        >
                            <PDF_ICON />
                        </button>
                    )}
                </HERBUI.Col>
            </HERBUI.Row>
            <div className='table-responsive' style={{ maxHeight: tableHeight }}>
                <table
                    className="table table-striped table-borderless table-hover"
                    style={{
                        borderLeft: "0.25px  #dee2e6",
                        borderRight: "0.25px  #dee2e6",
                    }}
                    {...getTableProps()}
                >
                    <thead
                        className="pt-0"
                        style={{
                            position: "sticky",
                            top: "0px",
                            zIndex: "initial",
                            backgroundColor: "#cae8e3"
                        }}
                    >
                        {headerGroups.map((headerGroup) => (
                            <tr {...headerGroup.getHeaderGroupProps()} key={headerGroup.id}>
                                {headerGroup.headers.map((column) => (
                                    <th
                                        {...column.getHeaderProps(column.getSortByToggleProps)}
                                        key={column.id}
                                        style={{
                                            border: "1px solid #e4e1e1",
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                flexDirection: "row",
                                                justifyContent: "center",
                                                alignItems: "center",
                                            }}
                                        >
                                            {column.render("Header")}
                                            {column.canSort && (
                                                <div style={{ marginLeft: "6px", width: "16px", display: "flex", justifyContent: "center" }}>
                                                    {column.isSorted ? (
                                                        column.isSortedDesc ? <DOUBLE_DOWN_ICON /> : <DOUBLE_UP_ICON />
                                                    ) : null}
                                                </div>
                                            )}
                                        </div>
                                    </th>
                                ))}
                            </tr>
                        ))}
                    </thead>

                    <tbody {...getTableBodyProps()}>
                        {(isPagination ? page : rows).map((row) => {
                            prepareRow(row);
                            return (
                                <tr {...row.getRowProps()}>
                                    {row.cells.map((cell) => (
                                        <td {...cell.getCellProps()} style={{ border: "1px solid #e4e1e1de", }}>
                                            {cell.render("Cell")}
                                        </td>
                                    ))}
                                </tr>
                            );
                        })}
                    </tbody>
                    {isFooter && footerGroups?.length > 0 && (
                        <tfoot
                            style={{
                                position: "sticky",
                                bottom: "0",              // Stick to the bottom of the scrollable container
                                zIndex: 2,                // Keep above body rows
                                backgroundColor: "#f8f9fa", // Ensure it's not transparent
                            }}
                        >
                            <tr
                                {...footerGroups[0].getFooterGroupProps()}
                                style={{
                                    border: "1px solid #e4e1e1de",
                                }}
                            >
                                {footerGroups[0].headers.map((column) => (
                                    <td
                                        {...column.getFooterProps()}
                                        style={{
                                            fontWeight: "bold",
                                            textAlign: "right",
                                            backgroundColor: "#0a4f43",
                                            color: "#fff",
                                            padding: "6px 8px",
                                            position: "sticky",   // make each cell sticky too
                                            bottom: "0",          // ensures alignment in multi-row footers
                                            zIndex: 2,
                                        }}
                                    >
                                        {column.Footer ? column.render("Footer") : null}
                                    </td>
                                ))}
                            </tr>
                        </tfoot>
                    )}

                </table>
            </div>
            {isPagination && (
                <ul
                    className="pagination"
                    style={{ float: "right", cursor: "pointer", marginTop: "2em" }}
                >
                    <li className={`page-item ${!canPreviousPage ? "disabled" : ""}`}>
                        <button
                            className="page-link"
                            onClick={() => gotoPage(0)}
                            disabled={!canPreviousPage}
                            title="go to first page"
                        >
                            <FIRST_ICON />
                        </button>
                    </li>

                    <li className={`page-item ${!canPreviousPage ? "disabled" : ""}`}>
                        <button
                            className="page-link"
                            onClick={() => previousPage()}
                            disabled={!canPreviousPage}
                            title="go to prev page"
                        >
                            Previous
                        </button>
                    </li>

                    <li className={`page-item ${!canNextPage ? "disabled" : ""}`}>
                        <button
                            className="page-link"
                            onClick={() => nextPage()}
                            disabled={!canNextPage}
                            title="go to next page"
                        >
                            Next
                        </button>
                    </li>

                    <li className={`page-item ${!canNextPage ? "disabled" : ""}`}>
                        <button
                            className="page-link"
                            onClick={() => gotoPage(pageCount - 1)}
                            disabled={!canNextPage}
                            title="go to last page"
                        >
                            <LAST_ICON />
                        </button>
                    </li>

                    <li className="page-item disabled">
                        <span className="page-link">
                            Page <strong>{pageIndex + 1} of {pageOptions?.length}</strong>
                        </span>
                    </li>

                    <select
                        className="form-control"
                        value={pageSize}
                        onChange={(e) => setPageSize(Number(e.target.value))}
                        style={{ width: "100px", height: "35px", cursor: "pointer" }}
                    >
                        {[10, 20, 30, 40, 50, 100, 200].map((pagesize) => (
                            <option key={pagesize} value={pagesize}>
                                Show {pagesize}
                            </option>
                        ))}
                    </select>
                </ul>
            )}

        </>
    );
}

export default DashBoardDataTable;
