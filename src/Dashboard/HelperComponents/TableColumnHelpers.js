
//REACT-TABLE COLUMN HELPER FUNCTIONS

//serial column with footer (No excel export)
export const slNoColumn = {
    Header: "Sl.No",
    id: "slno",
    Cell: ({ row }) => <div style={{ textAlign: "center" }}>{row.index + 1}</div>,
    Footer: ({ rows }) => (
        <div style={{ textAlign: "center", fontWeight: "bold" }}>{rows.length}</div>
    ),
}

//serial column without footer (No excel export)
export const slNoColumnWithoutFooter = {
    Header: "Sl.No",
    id: "slno",
    Cell: ({ row }) => <div style={{ textAlign: "center" }}>{row.index + 1}</div>,
}

//serial column with footer (excel export | accessor used)
export const serialColumn = {
    Header: "Sl.No",
    id: "slno",
    accessor: (originalRow, index) => (index + 1),
    Cell: ({ value }) => <div style={{ textAlign: "center" }}>{value}</div>,
    Footer: ({ rows }) => (
        <div style={{ textAlign: "center", fontWeight: "bold" }}>{rows.length}</div>
    ),
};

//serial column without footer (excel export)
export const serialColumnWithoutFooter = {
    Header: "Sl.No",
    id: "slno",
    accessor: (originalRow, index) => (index + 1),
    Cell: ({ value }) => <div style={{ textAlign: "center" }}>{value}</div>,
};

//rounding to 2 decimals
export const round2 = (num) => Math.round(num * 100) / 100;

//rounding to 3 decimals
export const round3 = (num) => Math.round(num * 1000) / 1000;

//align cell in column
export const alignCell = (alignment = "left") => ({ value }) => <div style={{ textAlign: alignment }}>{value}</div>;

//left align text in column
export const leftCell = ({ value }) => <div style={{ textAlign: "left" }}>{value}</div>;

//left align with - if value is null | undefined | empty
export const leftCellDash = ({ value }) => (<div style={{ textAlign: "left" }}> {value || "-"} </div>);

//right align numbers in column
export const rightCell = ({ value }) => <div style={{ textAlign: "right" }}>{value}</div>;

//center align text in column
export const centerCell = ({ value }) => <div style={{ textAlign: "center" }}>{value}</div>;

//Total (text) in column footer
export const TotalFooterCell = () => <div style={{ textAlign: "left", fontWeight: "bold" }}>Total</div>;

//column footer with 2 decimals
export const numericFooter = (key) => ({ rows }) => {
    const total = rows.reduce(
        (sum, row) => sum + Number(row.original[key] || 0),
        0
    );
    return <div style={{ textAlign: "right" }}><b>{total.toFixed(2)}</b></div>;
};

//column footer (integer)
export const integerFooter = (key) => ({ rows }) => {
    const total = rows.reduce(
        (sum, row) => sum + Number(row.original[key] || 0),
        0
    );
    return (
        <div style={{ textAlign: "right" }}>
            <b>{total}</b>
        </div>
    );
};

//Numeric Column footer calculates by using accesor(use it for derived columns (i.e cols which doesnt exist directly in data))
export const numericComputedFooter = () => ({ rows, column }) => {
    const total = rows.reduce(
        (sum, row) => sum + Number(row.values[column.id] || 0),
        0
    );

    return (
        <div style={{ textAlign: "right" }}>
            <b>{total.toFixed(2)}</b>
        </div>
    );
};

export const integerComputedFooter = () => ({ rows, column }) => {
    const total = rows.reduce(
        (sum, row) => sum + Number(row.values[column.id] || 0),
        0
    );

    return (
        <div style={{ textAlign: "right" }}>
            <b>{total}</b>
        </div>
    );
};

//generic onClick Cell
export const ClickableCell = ({ value, onClick }) => (
    <div
        role="button"
        tabIndex={0}
        style={{
            color: "#2f4aad", fontWeight: "bold",
            textAlign: "right", cursor: "pointer",
        }}
        onClick={onClick}
        onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
                onClick();
            }
        }}
    >
        {value}
    </div>
);

//CONVERTING AMOUNT INTO REQUIRED UNIT
// export const convertAmountByUnit = (value, amountUnit) => {
//     if (!value || !amountUnit) return value;

//     const round2 = (num) => Math.round(num * 100) / 100;

//     switch (amountUnit) {
//         case "crore":
//             return round2(value / 10000000);
//         case "lakh":
//             return round2(value / 100000);
//         case "thousand":
//             return round2(value / 1000);
//         case "rupee":
//         default:
//             return round2(value);
//     }
// };

// export const convertRowAmounts = (row, amountUnit, amountColumns) => {
//     if (!amountUnit || amountUnit === "rupee") return row;

//     const updated = { ...row };

//     amountColumns.forEach(col => {
//         if (row[col] != null) {
//             updated[col] = convertAmountByUnit(row[col], amountUnit);
//         }
//     });

//     return updated;
// };

