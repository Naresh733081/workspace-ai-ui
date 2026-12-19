import React from "react";
import { Collapse, Form, Button } from "react-bootstrap";
import { BsChevronDown } from "react-icons/bs";
import { BiEraser } from "react-icons/bi";
import HoverTooltip from "../HelperComponents/HoverTooltip";

const DateRangeFilter = ({
    filter,
    selectedFilters,
    openFilter,
    toggle,
    handlers,
}) => {

    const isOpen = openFilter === filter.key;

    const fromDate = selectedFilters[filter.fromKey];
    const toDate = selectedFilters[filter.toKey];

    const formatDate = (date) =>
        date ? new Date(date).toLocaleDateString("en-GB") : "";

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

                <Button
                    size="sm"
                    variant="link"
                    className="clear-filter-btn"
                    onClick={(e) => {
                        e.stopPropagation();

                        handlers.date(filter.fromKey, filter.toKey, {
                            reset: true,
                            from: filter?.defaultFrom || "",
                            to: filter?.defaultTo || ""
                        });
                    }}
                >
                    <div className="clear-section-filter-icon">
                        <HoverTooltip text={`Clear ${filter.label} Filters`}>
                            <BiEraser size={16} />
                        </HoverTooltip>
                    </div>
                </Button>
            </div>

            {/* Collapsed Summary */}
            {!isOpen && (
                <div
                    role="button"
                    tabIndex={0}
                    onClick={() => toggle(filter.key)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                            toggle(filter.key);
                        }
                    }}
                    className="d-flex justify-content-between align-items-center px-2 pb-1 cursor-pointer"
                    style={{ fontSize: "0.75rem", color: "#6c757d" }}
                >
                    <div>
                        {(fromDate && toDate)
                            ? `${formatDate(fromDate)} to ${formatDate(toDate)}`
                            : `Select ${filter.label}`}
                    </div>

                    <div
                        className="text-secondary d-flex align-items-center justify-content-center"
                        style={{ minWidth: "24px", height: "24px" }}
                    >
                        <BsChevronDown size={14} />
                    </div>
                </div>
            )}

            {/* Expanded */}
            <Collapse in={isOpen}>
                <div className="p-2">

                    {/* From Date */}
                    <Form.Group>
                        <Form.Label className="small fw-bold text-secondary">
                            From Date:
                        </Form.Label>

                        <Form.Control
                            type="date"
                            min={filter?.min || ""}
                            max={filter?.max || new Date().toISOString().split("T")[0]}
                            value={fromDate || ""}
                            onChange={(e) =>
                                handlers.date(filter.fromKey, filter.toKey, {
                                    from: e.target.value
                                })
                            }
                        />
                    </Form.Group>

                    {/* To Date */}
                    <Form.Group className="mt-2">
                        <Form.Label className="small fw-bold text-secondary">
                            To Date:
                        </Form.Label>

                        <Form.Control
                            type="date"
                            min={fromDate || filter?.min}
                            max={filter?.max || new Date().toISOString().split("T")[0]}
                            value={toDate || ""}
                            onChange={(e) =>
                                handlers.date(filter.fromKey, filter.toKey, {
                                    to: e.target.value
                                })
                            }
                        />
                    </Form.Group>

                </div>
            </Collapse>
        </div>
    );
};

export default DateRangeFilter;