import React from "react";
import { Collapse, Form, Button } from "react-bootstrap";
import { BsChevronDown } from "react-icons/bs";
import { BiEraser } from "react-icons/bi";
import HoverTooltip from "../HelperComponents/HoverTooltip";

const TextInputFilter = ({
    filter,
    selectedFilters,
    openFilter,
    toggle,
    handlers,
    errors
}) => {

    const isOpen = openFilter === filter.key;
    const value = selectedFilters[filter.key] || "";

    return (
        <div className="border rounded mb-2">

            {/* Header */}
            <div
                role="button"
                tabIndex={0}
                className="d-flex justify-content-between align-items-center p-2 bg-light cursor-pointer"
                onClick={() => toggle(filter.key)}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        toggle(filter.key);
                    }
                }}
            >
                <span className="fw-bold small" style={{ color: "#0a4f43" }}>
                    {filter.label}
                </span>

                {/* Clear Button */}
                <Button
                    size="sm"
                    variant="link"
                    className="clear-filter-btn"
                    onClick={(e) => {
                        e.stopPropagation();
                        handlers.text(filter.key, "");
                    }}
                >
                    <div className="clear-section-filter-icon">
                        <HoverTooltip text={`Clear ${filter.label} Filters`}>
                            <BiEraser size={16} />
                        </HoverTooltip>
                    </div>
                </Button>
            </div>

            {/* Collapsed View */}
            {!isOpen && (
                <div
                    role="button"
                    tabIndex={0}
                    className="d-flex justify-content-between align-items-center px-2 pb-1 cursor-pointer"
                    onClick={() => toggle(filter.key)}
                    style={{ fontSize: "0.75rem", color: "#6b747c" }}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                            toggle(filter.key);
                        }
                    }}
                >
                    <div>
                        {value || `Type ${filter.label.toLowerCase()}`}
                    </div>
                    <BsChevronDown size={14} />
                </div>
            )}

            {/* Expanded */}
            <Collapse in={isOpen}>
                <div className="p-2">
                    <Form.Control
                        type="text"
                        placeholder={`Enter ${filter.label}`}
                        value={value}
                        onChange={(e) =>
                            handlers.text(filter.key, e.target.value)
                        }
                        size="sm"
                        inputMode={filter.numeric ? "numeric" : "text"}
                        pattern={filter.numeric ? "[0-9]*" : undefined}
                        maxLength={filter.maxLength || undefined}
                        isInvalid={!!errors?.[filter.key]}
                        style={{
                            height: "26px",
                            fontSize: "0.75rem",
                        }}
                    />

                    <Form.Control.Feedback type="invalid">
                        {errors?.[filter.key]}
                    </Form.Control.Feedback>
                </div>
            </Collapse>
        </div>
    );
};

export default TextInputFilter;