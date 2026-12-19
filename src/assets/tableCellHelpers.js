import React from "react";
/* ===============================
   AMOUNT BUTTON CELL
================================ */
export const TableAmountButton = ({value,displayValue,onClick,align = "right",width = "100px",}) => {
    if (!value || value <= 0) {
        return (<div style={{ textAlign: align, fontWeight: "bold" }}>{displayValue}</div>);}
    return (
        <div style={{ textAlign: align }}>
            <button type="button" onClick={onClick}
                style={{background: "none",border: "none",padding: 0,width,color: "rgba(47, 74, 173, 1)",cursor: "pointer",fontWeight: "bold",}}>{displayValue}</button>
        </div>
    );
};
/* ===============================
   COUNT BUTTON CELL
================================ */
export const TableCountButton = ({value,displayValue,onClick,align = "center",width = "100px",}) => {
    if (!value || value <= 0) {
        return (<div style={{ textAlign: align, fontWeight: "bold" }}>{displayValue}</div>);}
    return (
        <div style={{ textAlign: align }}>
            <button type="button" onClick={onClick}
                style={{background: "none",border: "none",padding: 0,width,color: "rgba(47, 74, 173, 1)",cursor: "pointer",fontWeight: "bold",}}>{displayValue}</button></div>
    );
};
export const TableCellButton = ({
    value,
    displayValue,
    onClick,
    align = "center",
    width = "100px",
    bold = true,
}) => {
    if (!value || value <= 0) {
        return (
            <div style={{ textAlign: align, fontWeight: bold ? "bold" : "normal" }}>
                {displayValue}
            </div>
        );
    }
    return (
        <div style={{ textAlign: align }}>
            <button
                type="button"
                onClick={onClick}
                style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    width,
                    color: "rgba(47, 74, 173, 1)",
                    cursor: "pointer",
                    fontWeight: bold ? "bold" : "normal",
                    textAlign: align,
                }}
            >
                {displayValue}
            </button>
        </div>
    );
};
