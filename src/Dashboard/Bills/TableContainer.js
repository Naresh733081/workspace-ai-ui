import React, { useEffect, useMemo, useState } from "react";
import { Col, Row } from "react-bootstrap";
import jsPDF from "jspdf";
import "jspdf-autotable";
// import DashBoardDataTable from "../../utils/RTable/DashBoardDataTable";
import { Tab, Tabs } from "react-bootstrap";
import ExportModal from "../exportData/ExportModal";
import { FiDownload } from "react-icons/fi";
import { ClickableCell, integerFooter, leftCell, numericComputedFooter, numericFooter, rightCell, serialColumnWithoutFooter, slNoColumn, TotalFooterCell } from "../HelperComponents/TableColumnHelpers";
import { buildBillsFilterPayload } from "./BillsSummaryCards";
import useExport from "../exportData/useExport";
// import masterservie from "../../../Services/masterservie";
import DashBoardDataTable from "../HelperComponents/DashBoardDataTable";
import masterservie from "../../Services/masterservie";

export const SLAB_AMOUNT_MAP = {
  1: { from: 0, to: 5_00_000 },
  2: { from: 5_00_000, to: 10_00_000 },
  3: { from: 10_00_000, to: 20_00_000 },
  4: { from: 20_00_000, to: 50_00_000 },
  5: { from: 50_00_000, to: 1_00_00_000 },
  6: { from: 1_00_00_000, to: 5_00_00_000 },
  7: { from: 5_00_00_000, to: 10_00_00_000 },
  8: { from: 10_00_00_000, to: 20_00_00_000 },
  9: { from: 20_00_00_000, to: 50_00_00_000 },
  10: { from: 50_00_00_000, to: 10_00_00_00_000 },
};

export const getAmountRangeBySlabId = (slabId, mode = "NORMAL") => {
  const id = Number(slabId);
  const slab = SLAB_AMOUNT_MAP[id];

  if (!slab) {
    return { from: null, to: null };
  }

  // NORMAL MODE → exact slab range
  if (mode === "NORMAL") {
    return {
      from: slab.from,
      to: slab.to,
    };
  }

  // CUMULATIVE MODE → 0 to selected slab
  if (mode === "CUMULATIVE") {
    return {
      from: 0,
      to: slab.to,
    };
  }

  return { from: null, to: null };
};

export const formatDate = (dateStr) => {
  if (!dateStr || dateStr === "0") return "";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const getReportTitle = (activeTable) => {
  const savedFilters = JSON.parse(sessionStorage.getItem("selectedFilters") || "{}");

  const titles = {
    execDept: "Execution Department",
    sanDept: "Sanction Department",
    fundType: "Fund Type",
    schemes: "Scheme",
    billType: "Bill Type",
    ddoData: "DDO",
    hoaData: "Head of Account",
    budgetExpenditure: "Budget vs Expenditure and UnBilled Mbook",
  };

  const fromDate = formatDate(savedFilters?.fromDate);
  const toDate = formatDate(savedFilters?.toDate);

  const aggFrom = savedFilters?.aggFromDate;
  const aggTo = savedFilters?.aggToDate;

  const formattedAggFrom = formatDate(aggFrom);
  const formattedAggTo = formatDate(aggTo);

  const DEFAULT_AGG_FROM = "2000-04-01";
  const DEFAULT_AGG_TO = new Date().toISOString().split("T")[0];

  const isCustomAggDate =
    aggFrom && aggTo &&
    !(aggFrom === DEFAULT_AGG_FROM && aggTo === DEFAULT_AGG_TO);

  // CASE 1: For normal Title based reports
  if (titles[activeTable]) {
    let title = `${titles[activeTable]} wise Bill Status Report [Bill Creation From ${fromDate} To ${toDate}`;

    if (isCustomAggDate && activeTable !== "budgetExpenditure") {
      title += ` and Aggrement Date From ${formattedAggFrom} To ${formattedAggTo}`;
    }

    return title + "]";
  }

  // CASE 2: amountSlabReport special case
  if (activeTable === "amountSlabReport") {
    return `WFC Bills As on ${formatDate(new Date())} (The Data of TS/Aggrements concluded from ${formattedAggFrom} to ${formattedAggTo})`;
  }

  // DEFAULT
  return `Bill Status Report [Bill Creation From ${fromDate} To ${toDate}]`;
};


export const handlePdfExport = (columns, data, cardTitle) => {
  //const doc = new jsPDF("landscape");
  const today = new Date().toLocaleDateString("en-GB");

  const pdfHeaderLabels = {
    // "Sl.No":"Sl.\nNo",
    "Total Budget(Cr)": "Total\nBudget\n(Cr)",
    "Balance Budget(Cr)": "Balance\nBudget\n(Cr)",
    "Amount(Cr)": 'Amount\n(Cr)',
    "Sanction Dept Code": "Sanction\nDept\nCode",
    "UnBilled Mbook Value(Cr)": "UnBilled\nMbook\nValue\n(Cr)",
    "Head of Account": "Head of\nAccount",
    "Gross Amount (Lakhs)": "Gross Amount\n(Lakhs)",
    "Deduction (Lakhs)": "Deduction\n(Lakhs)",
    "Net Amount (Lakhs)": "Net Amount\n(Lakhs)",
    "Nidhi": "Nidhi\nBillNo",
    "CFMS": "CFMS\nBillNo",
    "Total Budget(Cr) (A)": "Total\nBudget\n(A)",
    "Consumed Budget(Cr) (B)": "Consumed\nBudget\n(B)",
    "Balance Budget(Cr) (C = A - B)": "Balance\nBudget\n(C=A-B)",
    "UnBilled Mbook Value(Cr) (D)": "UnBilled\nMbook\nValue\n(D)",
    "Balance Budget(Cr) (C - D)": "Balance\nBudget\n(C - D)",
    "Bill Approved On": "Bill\nApproved On",
  };

  const activeTable = sessionStorage.getItem("activeTable");

  const doc = (activeTable !== "budgetExpenditure" || cardTitle) ? new jsPDF({ orientation: "landscape", format: "a4" }) : new jsPDF({ orientation: "landscape", format: "a3" });

  const pageWidth = doc.internal.pageSize.getWidth();
  let currentY = 14;

  doc.setFontSize(14);
  doc.setFont(undefined, "bold");
  const wrappedHeader = doc.splitTextToSize(getReportTitle(activeTable), pageWidth - 40);
  doc.text(wrappedHeader, pageWidth / 2, currentY, { align: "center" });

  currentY += wrappedHeader.length * 6;

  if (cardTitle) {
    const selected = JSON.parse(sessionStorage.getItem("selectedSection"));

    if (selected?.active && selected?.title) {
      doc.setFontSize(12);
      doc.setFont(undefined, "normal");

      // Auto-wrap large text to maxWidth
      const wrapped = doc.splitTextToSize(selected.title, pageWidth - 40);

      doc.text(wrapped, pageWidth / 2, currentY, { align: "center" });

      currentY += wrapped.length * 6;
    }

    doc.setFontSize(11);
    doc.setFont(undefined, "normal");
    doc.text(`${cardTitle} bills`, pageWidth / 2, currentY, { align: "center" });

    currentY += 3;
  }

  doc.setFontSize(10);
  doc.setFont(undefined, "normal");
  doc.setTextColor(0, 0, 0);
  doc.text(`Generated on: ${today}`, pageWidth - 14, currentY, { align: "right" });

  currentY += 6;

  const amountLabel = cardTitle ? "[Amount in Lakhs]" : "[Amount in Cr]";

  doc.setFont(undefined, "bold");
  doc.setTextColor(220, 20, 60);

  doc.text(amountLabel, pageWidth - 14, currentY, { align: "right" });

  currentY += 2;

  // Reset styles
  doc.setTextColor(0, 0, 0);
  doc.setFont(undefined, "normal");

  // 1️⃣ Flatten grouped columns and prepare header groups
  const flattenColumns = (cols, parent = null) => {
    const all = [];
    cols.forEach((col) => {
      if (col.columns) {
        all.push(...flattenColumns(col.columns, col));
      } else {
        const parentName = parent?.plainHeader || "";
        const label = parentName ? `${parentName} ${col.Header}` : col.Header;
        all.push({
          ...col,
          exportLabel: label,
          parentHeader: parentName || null,
        });
      }
    });
    return all;
  };

  const flatColumns = flattenColumns(columns);

  // 2️⃣ Filter only exportable columns
  const exportableCols = flatColumns.filter(
    (col) =>
      col.isVisible !== false &&
      col.canExport !== false &&
      !["Action", "VIEW", "Status", "NidhiBillNo", "Vendor"].includes(col.Header)
  );

  // 3️⃣ Build grouped header rows
  const parentRow = [];
  const childRow = [];

  let groupedParents = new Set();

  exportableCols.forEach((col) => {
    if (col.parentHeader) {
      // Add parent header only once
      if (!groupedParents.has(col.parentHeader)) {
        const sameParentCount = exportableCols.filter(
          (c) => c.parentHeader === col.parentHeader
        ).length;
        parentRow.push({
          content: col.parentHeader,
          colSpan: sameParentCount,
          styles: { halign: "center", fillColor: [33, 37, 41], textColor: 255 },
        });
        groupedParents.add(col.parentHeader);
      }

      // Add this column under that parent
      childRow.push({
        //content: col.Header,
        content: pdfHeaderLabels[col.Header] || col.Header,
        styles: { halign: "center", fillColor: [66, 139, 202], textColor: 255 },
      });
    } else {
      // Standalone column → rowSpan = 2, appears only once
      parentRow.push({
        //content: ["Total Budget (Cr)", "Balance Budget(Cr)"].includes(col.Header) ? col.Header.replace(" ", "\n") : col.Header,
        content: pdfHeaderLabels[col.Header] || col.Header,
        rowSpan: 2,
        styles: { halign: "center", fillColor: [33, 37, 41], textColor: 255 },
      });
    }
  });


  // 3️⃣ Build data rows
  const body = data.map((row, index) =>
    exportableCols.map((col) => {
      // 🧾 Serial number
      if (col.id?.toLowerCase().includes("sl") || col.Header === "Sl.No") {
        return index + 1;
      }

      // Accessor value
      let value = "";
      if (typeof col.accessor === "function") {
        value = col.accessor(row);
      } else if (typeof col.accessor === "string") {
        value = row[col.accessor];
      }

      // 🧮 Format numbers smartly
      if (typeof value === "number") {
        const isAmountColumn =
          /amount|value|cost|expenditure|expense|fund|total in cr/i.test(col.Header);

        if (isAmountColumn) {
          // Show with 2 decimal places
          return value.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          });
        } else {
          // Bill counts or integers → no decimals
          return value.toLocaleString("en-IN");
        }
      }

      return value ?? "";
    })
  );

  // 4️⃣ Compute totals
  const totals = exportableCols.map((col) => {
    if (
      ["Sanction Department", "Execution Department", "Scheme", "Fund Type", "Bill Type", "DDO", "Head of Account", "Slab"].includes(
        col.Header
      )
    ) {
      return "Total";
    }

    if (["Cumulative Gross Amount(Cr)", "Cumulative No. of Bills"].includes(col.Header)) {
      return "";
    }

    const numericValues = data
      .map((row) => {
        if (typeof col.accessor === "function") return col.accessor(row);
        if (typeof col.accessor === "string") return row[col.accessor];
        return undefined;
      })
      .filter((v) => typeof v === "number" && !isNaN(v));

    if (numericValues.length > 0) {
      const total = numericValues.reduce((a, b) => a + b, 0);

      // 🧮 Detect "amount" columns
      const isAmountColumn =
        /amount|value|cost|expenditure|expense|fund|total in cr/i.test(col.Header);

      if (isAmountColumn) {
        // Show with 2 decimal places
        return total.toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
      } else {
        // Integer-type → no decimals
        return total.toLocaleString("en-IN");
      }
    }

    return "";
  });


  // 5️⃣ Column alignments
  const leftAlignHeaders = [
    "Sanction Department",
    "Execution Department",
    "Scheme",
    "Fund Type",
    "Bill Type",
    "DDO",
    "Head of Account",
    "Slab"
  ];

  const columnStyles = {};
  exportableCols.forEach((col, idx) => {
    if (leftAlignHeaders.includes(col.Header)) {
      columnStyles[idx] = { halign: "left" };
    } else if (col.id?.toLowerCase().includes("sl")) {
      columnStyles[idx] = { halign: "center" };
    } else {
      columnStyles[idx] = { halign: "right" };
    }
  });

  // Detect if any grouped header exists (child row will be empty if no groups)
  const hasGroupedHeader = childRow.length > 0;

  // Force higher min height for flat headers
  const computedMinHeight = hasGroupedHeader ? 8 : 18;

  // 🧮 AutoTable rendering
  doc.autoTable({
    head: [parentRow, childRow],
    body,
    margin: { left: 5, right: 5 },
    foot: [totals],
    startY: currentY,
    showFoot: "lastPage",
    theme: "grid",
    rowPageBreak: 'avoid',
    styles: {
      fontSize: 9,
      textColor: [0, 0, 0],
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
      cellPadding: 2,
    },
    headStyles: {
      fillColor: [222, 184, 135],
      fontStyle: "bold",
      textColor: [0, 0, 0],
      fontSize: 9,
      cellWidth: 'wrap',
      overflow: 'linebreak',
      minCellHeight: computedMinHeight,
    },
    alternateRowStyles: { fillColor: [247, 249, 252] },
    footStyles: {
      fillColor: [210, 180, 140],
      fontStyle: "bold",
      textColor: [0, 0, 0],
    },
    columnStyles,
    didParseCell(data) {
      // 🎨 Header styling
      if (data.section === "head") {
        if (data.row.index === 0) {
          data.cell.styles.fillColor = [222, 184, 135];
        } else if (data.row.index === 1) {
          data.cell.styles.fillColor = [245, 222, 179];
        }
        data.cell.styles.textColor = [0, 0, 0];
      }

      // 📊 Footer alignment
      if (data.section === "foot") {
        const cellValue = data.cell.text[0];
        if (!cellValue) return;

        // Check if the value is a number (int or float)
        const numeric = /^[\d,.-]+$/.test(cellValue.replace(/,/g, ""));
        if (numeric) {
          data.cell.styles.halign = "right";
        } else {
          data.cell.styles.halign = "left";
        }
      }
    },
  });


  // 🧾 Add Page Numbers
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 20, pageHeight - 8, { align: "right" });
  }

  // 💾 Save PDF
  doc.save(`Dashboard_Report_${today}.pdf`);
};


const TableContainer = ({ tableData = {}, mainCardsData, defaultCardsData }) => {
  const [activeTable, setActiveTable] = useState(() => {
    const actTable = sessionStorage.getItem("activeTable");
    return actTable ? actTable : "execDept";
  });
  const [showExportModal, setShowExportModal] = useState(false);

  const { exportData } = useExport();

  useEffect(() => {
    sessionStorage.setItem("activeTable", activeTable);

    return () => sessionStorage.removeItem("activeTable");
  }, [activeTable])

  useEffect(() => {
    sessionStorage.setItem("selectedSection", JSON.stringify({ active: null, value: null, title: null, execDeptId: null }));
  }, [tableData])

  const handleExport = (format) => {

    let payload = buildBillsFilterPayload();

    exportData({
      format,
      api: masterservie.getCurrentFYBillsExport,
      payload,
      filePrefix: "Bills"
    });

    setShowExportModal(false);
  };

  const updateSelectedSection = (active, value, title, execDeptId) => {
    const data = { active, value, title };

    if (execDeptId !== undefined) {
      data.execDeptId = execDeptId;
    }

    sessionStorage.setItem("selectedSection", JSON.stringify(data));
  };

  // Generate dynamic columns based on active table
  const columns = useMemo(() => {

    const handleAmountSlabClick = (slabId, mode = "NORMAL") => {
      sessionStorage.setItem("billStatus", "UNPAID");
      sessionStorage.setItem("applyWfcAmountRange", true);

      const { from, to } = getAmountRangeBySlabId(slabId, mode);

      sessionStorage.setItem("wfcFromAmount", from);
      sessionStorage.setItem("wfcToAmount", to);

      setShowExportModal(true);
    };

    const amountSlabColumns = [
      serialColumnWithoutFooter,
      {
        Header: "Slab",
        accessor: "slab",
        Cell: leftCell,
        Footer: () => <div style={{ textAlign: "left", fontWeight: "bold" }}>Total</div>,
      },
      {
        Header: "No. of Bills",
        accessor: "noOfBills",
        Cell: ({ value, row }) => (
          <ClickableCell
            value={
              <>
                {value} <FiDownload size={14} style={{ marginLeft: 4 }} />
              </>
            }
            onClick={() =>
              handleAmountSlabClick(row.original?.slabId, "NORMAL")
            }
          />
        ),
        Footer: integerFooter("noOfBills"),
      },
      {
        Header: "Gross Amount(Cr)",
        accessor: "grossAmount",
        Cell: rightCell,
        Footer: numericFooter("grossAmount"),
      },
      {
        Header: "Cumulative No. of Bills",
        accessor: "cumulativeBills",
        Cell: ({ value, row }) => (
          <ClickableCell
            value={
              <>{value} <FiDownload size={14} style={{ marginLeft: 4 }} /></>
            }
            onClick={() =>
              handleAmountSlabClick(row.original?.slabId, "CUMULATIVE")
            }
          />
        ),
      },
      {
        Header: "Cumulative Gross Amount(Cr)",
        accessor: "cumulativeGrossAmount",
        Cell: rightCell,
        //Footer: numericFooter("cumulativeGrossAmount"),
      },
    ];
    const budgetVsExpColumns = [
      ...baseColumns.slice(0, 1),
      {
        id: "hoaSanDeptCode",
        Header: "Sanction Dept Code",
        accessor: (row) => row?.deptCode || "",
        Cell: leftCell,
      },
      {
        id: "budgetHoa",
        Header: "Head of Account",
        accessor: (row) => row?.headOfAccount,
        Cell: leftCell,
      },
      {
        id: "budgetScheme",
        Header: "Scheme",
        accessor: (row) => row?.scheme || "",
        Cell: leftCell,
      },
      {
        id: "totalBudgetHoa",
        Header: "Total Budget(Cr) (A)",
        accessor: (row) => row?.totalBudgetvalue,
        Cell: rightCell,
        Footer: numericFooter("totalBudgetvalue"),
      },
      {
        id: "consumedBudgetHoa",
        Header: "Consumed Budget(Cr) (B)",
        accessor: (row) => row?.totalBillsValue,
        Cell: rightCell,
        Footer: numericFooter("totalBillsValue"),
      },
      {
        id: "balanceBudget",
        Header: "Balance Budget(Cr) (C = A - B)",
        accessor: (row) => Number((row?.totalBudgetvalue - row?.totalBillsValue).toFixed(2)),
        Cell: rightCell,
        Footer: numericComputedFooter(),
      },
      {
        id: "unBilledmBookValue",
        Header: "UnBilled Mbook Value(Cr) (D)",
        accessor: (row) => row?.unBilledMBookValue,
        Cell: rightCell,
        Footer: numericFooter("unBilledMBookValue")
      },
      {
        id: "balanceBudgetcD",
        Header: "Balance Budget(Cr) (C - D)",
        accessor: (row) => Number((row?.totalBudgetvalue - row?.totalBillsValue - row?.unBilledMBookValue).toFixed(2)),
        Cell: rightCell,
        Footer: numericComputedFooter(),
      },
      ...baseColumns.slice(1)
    ];

    if (activeTable === "amountSlabReport") {
      return amountSlabColumns;
    }
    if (activeTable === "budgetExpenditure") {
      return budgetVsExpColumns;
    }

    const config = {
      execDept: { id: "execDept", header: "Execution Department", accessorKey: "deptName", codeKey: "deptCode" },
      sanDept: { id: "sanDept", header: "Sanction Department", accessorKey: "deptName", codeKey: "deptCode" },
      fundType: { id: "fundType", header: "Fund Type", accessorKey: "fundingType" },
      schemes: { id: "scheme", header: "Scheme", accessorKey: "scheme" },
      billType: { id: "billType", header: "Bill Type", accessorKey: "billTypeDesc" },
      ddoData: { id: "ddoData", header: "DDO", accessorKey: "ddoName", codeKey: "ddoCode" },
      hoaData: { id: "hoaData", header: "Head of Account", accessorKey: "hoaDesc", codeKey: "headOfAccount" },
    };

    // Decide what value to store when clicked
    const getSelectedValue = (id, row) => {
      switch (id) {
        case "sanDept":
          return { value: row?.deptId, title: `${row?.deptCode}-${row?.deptName}` };

        case "execDept":
          return { value: row?.deptId, title: `${row?.deptCode}-${row?.deptName}` };

        case "scheme":
          return { value: row?.scheme, title: row?.scheme };

        case "fundType":
          return { value: row?.fundingType, title: row?.fundingType };


        case "billType":
          return { value: row?.billType, title: row?.billTypeDesc };

        case "ddoData":
          return { value: row?.ddoCode, title: `${row?.ddoCode}-${row.ddoName}`, execDeptId: row?.deptId };

        case "hoaData":
          return { value: row?.headOfAccount, title: row?.hoaDesc ? `${row.headOfAccount}-${row.hoaDesc}` : row?.headOfAccount, execDeptId: row?.deptId };

        default:
          return { value: null, title: null };
      }
    };

    const createColumn = (id, header, accessorKey, codeKey) => ({
      id,
      Header: header,
      accessor: (row) => {
        if (id === "hoaData") {
          const value =
            row?.[accessorKey] && row[accessorKey].trim() !== ""
              ? row[accessorKey]
              : "NA";

          if (codeKey && row?.[codeKey]) {
            return `${row[codeKey]} - ${value}`;
          }
          return value;
        }

        if (codeKey && row?.[codeKey]) {
          return `${row[codeKey]} - ${row[accessorKey]}`;
        }
        return row?.[accessorKey];
      },
      Cell: ({ value, row }) => (
        <div
          role="button"
          tabIndex={0}
          style={{ color: '#2f4aad', fontWeight: "bold", textAlign: "left", cursor: "pointer" }}
          onClick={() => {
            mainCardsData(row.original);

            const selectedValue = getSelectedValue(id, row.original);

            if (id === "ddoData" || id === "hoaData") {
              updateSelectedSection(id, selectedValue.value, selectedValue.title, selectedValue.execDeptId);
            }
            else {
              updateSelectedSection(id, selectedValue.value, selectedValue.title);
            }

          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              mainCardsData(row.original);

              const selectedValue = getSelectedValue(id, row.original);

              if (id === "ddoData" || id === "hoaData") {
                updateSelectedSection(id, selectedValue.value, selectedValue.title, selectedValue.execDeptId);
              }
              else {
                updateSelectedSection(id, selectedValue.value, selectedValue.title);
              }
            }
          }}
        >
          {value}
        </div>
      ),
      Footer: TotalFooterCell,
    });

    const tableConfig = config[activeTable];
    const extraColsLeft = [];
    const extraColsRight = [];

    if (tableConfig) {
      if (activeTable === "ddoData") {
        extraColsLeft.push({
          id: "ddoDept",
          Header: "Execution Department",
          accessor: (row) => `${row.deptCode || ""}-${row.deptName || ""}`,
          Cell: leftCell,
        });
      }

      if (activeTable === "hoaData") {
        extraColsLeft.push({
          id: "hoaSanctDept",
          Header: "Sanction Department",
          accessor: (row) => `${row.deptCode || ""}-${row.deptName || ""}`,
          Cell: leftCell,
        });
      }

      // Add main column for selected table
      extraColsLeft.push(
        createColumn(tableConfig.id, tableConfig.header, tableConfig.accessorKey, tableConfig.codeKey)
      );

    }

    return [...baseColumns.slice(0, 1), ...extraColsLeft, ...baseColumns.slice(1), ...extraColsRight];
  }, [activeTable, mainCardsData]);

  const data = useMemo(() => {

    if (tableData && Array.isArray(tableData[activeTable])) {
      return tableData[activeTable];
    }
    return [];
  }, [activeTable, tableData]);

  return (
    <div className="mt-3 p-3">

      <div className="d-flex justify-content-start tabs-scroll-wrapper" style={{ width: "100%", paddingTop: "15px" }}>
        <Tabs
          id="department-tabs"
          activeKey={activeTable}
          onSelect={(k) => {
            setActiveTable(k);
            mainCardsData(defaultCardsData);
            updateSelectedSection(null, null, null);
          }}
          className="mb-3"
        >
          <Tab eventKey="execDept" title="Execution Dept." />
          <Tab eventKey="sanDept" title="Sanction Dept." />
          <Tab eventKey="fundType" title="Fund Type" />
          <Tab eventKey="schemes" title="Scheme" />
          <Tab eventKey="billType" title="Bill Type" />
          <Tab eventKey="ddoData" title="DDO" />
          <Tab eventKey="hoaData" title="Head of Account" />
          <Tab eventKey="budgetExpenditure" title="Budget vs Expenditure and UnBilled Mbook" />
          <Tab eventKey="amountSlabReport" title="Amount Slab (WFC)" />
        </Tabs>
      </div>

      <Row className="mt-1">
        <Col xs={12} sm={12} md={12} >
          <DashBoardDataTable columns={columns} data={data} isFooter={true} isPrint={true} printFunction={() => handlePdfExport(columns, data)} tableTitle={getReportTitle(activeTable)} tableHeight="450px" />
        </Col>
      </Row >
      {showExportModal && (<ExportModal
        title="Export Bills Report"
        show={showExportModal}
        onClose={() => setShowExportModal(false)}
        onExport={handleExport}
      />)}

    </div >
  );
};

export default TableContainer;

const createColumnGroup = (sectionHeader, sectionSubHeader, billsKey, amountKey) => ({
  id: sectionHeader,
  Header: () => (
    <div className="d-flex justify-content-center align-items-center">
      {sectionHeader}
      <br />
      {sectionSubHeader === "" ? <>&nbsp;</> : <>{sectionSubHeader}</>}
    </div>
  ),
  plainHeader: sectionHeader.replace(/\(\d+\)/, ""),
  columns: [
    {
      Header: "Bills",
      accessor: billsKey,
      Cell: rightCell,
      Footer: integerFooter(billsKey),
    },
    {
      Header: "Amount(Cr)",
      accessor: amountKey,
      Cell: rightCell,
      Footer: numericFooter(amountKey),
    },
  ],
});

export const baseColumns = [
  slNoColumn,
  createColumnGroup("Generated (1)", "1 = 2 + 3", "totalBills", "totalBillsValue"),
  createColumnGroup("In Process (2)", "", "inProcessBills", "inProcessValue"),
  createColumnGroup("Approved (3)", "3 = 4 + 5", "approvedBills", "approvedBillsValue"),
  createColumnGroup("Paid (4)", "", "paidBills", "paidBillsValue"),
  createColumnGroup("WFC (5)", "", "unPaidBills", "unPaidBillsValue"),
];