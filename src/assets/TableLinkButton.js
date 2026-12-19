import React from "react";

const TableLinkButton = React.memo(
    ({ onClick, children, align = "right", disabled = false }) => {
        return (
            <div style={{ textAlign: align, }}>
                <button
                    type="button"
                    onClick={onClick}
                    disabled={disabled}
                    style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        color: disabled ? "#999" : "#2f4aad",
                        cursor: disabled ? "default" : "pointer",
                        fontWeight: "bold",
                        textDecoration: "none"
                    }}
                >
                    {children}
                </button>
            </div>
        );
    }
);

export default TableLinkButton;
