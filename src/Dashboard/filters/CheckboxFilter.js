import React from "react";
import { Collapse, Form, Button } from "react-bootstrap";
import { BsChevronDown } from "react-icons/bs";
import { BiEraser } from "react-icons/bi";
import { FaSearch } from "react-icons/fa";
import HoverTooltip from "../HelperComponents/HoverTooltip";

export const getSelectionText = (list = [], label = "item") => {
    if (!list || list.length === 0) return `No ${label}s selected`;
    if (list.includes(0) || list.includes("0")) return "All";
    if (list.length === 1) return `1 ${label} selected`;
    return `${list.length} ${label}s selected`;
};

const CheckboxFilter = ({
    filter,
    selectedFilters,
    openFilter,
    toggle,
    handlers,
    filterSearch,
    setFilterSearch
}) => {

    const selectedValues = selectedFilters[filter.key] || [];
    const searchValue = filterSearch[filter.key] || "";

    const normalize = (v) => String(v);
    const allValue = filter.allValue ?? "0";

    const isOpen = openFilter === filter.key;

    const isAllSelected = selectedValues.some(v => normalize(v) === normalize(allValue));

    const isChecked = (val) => selectedValues.some(v => normalize(v) === normalize(val));

    const getVal = (opt) => filter.getValue?.(opt) ?? (opt != null && typeof opt === "object" ? opt[filter.valueKey] : opt);

    const getLabel = (opt) => filter.getLabel?.(opt) ?? (opt != null && typeof opt === "object" ? opt[filter.labelKey] : opt ?? "--");

    const filteredOptions = filter.options?.filter(opt => {
        const search = searchValue.toLowerCase();

        // 1. Custom search (highest priority)
        if (filter.searchFn) {
            return filter.searchFn(opt, search);
        }

        // 2. Object with searchKeys
        if (opt != null && typeof opt === "object") {
            if (filter.searchKeys) {
                return filter.searchKeys.some(key =>
                    String(opt[key] ?? "")
                        .toLowerCase()
                        .includes(search)
                );
            }

            // fallback to label
            return String(getLabel(opt) ?? "")
                .toLowerCase()
                .includes(search);
        }

        // 3. Primitive (string/number)
        return String(opt ?? "")
            .toLowerCase()
            .includes(search);
    });

    const renderSearchBox = (key, placeholder) => (
        <div className="mb-2 position-relative">
            <FaSearch className="search-icon" />
            <input
                type="text"
                placeholder={placeholder}
                value={filterSearch[key] || ""}
                onChange={(e) =>
                    setFilterSearch(prev => ({
                        ...prev,
                        [key]: e.target.value,
                    }))
                }
                className="custom-search-input"
            />
        </div>
    );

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
                        handlers.checkbox(filter.key, allValue);
                    }}
                >
                    <div className="clear-section-filter-icon">
                        <HoverTooltip text={`Clear ${filter.label} Filters`}>
                            <BiEraser size={16} />
                        </HoverTooltip>
                    </div>
                </Button>
            </div>

            {/* Collapsed */}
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
                    <div>{getSelectionText(selectedValues, filter.label.toLowerCase())}</div>
                    <BsChevronDown size={14} />
                </div>
            )}

            {/* Expanded */}
            <Collapse in={isOpen}>
                <div className="p-2">

                    {renderSearchBox(filter.key, `Search ${filter.label}...`)}

                    <div style={{ maxHeight: "150px", overflowY: "auto" }}>
                        <Form.Check
                            className="d-flex align-items-start mb-1"
                            style={{ whiteSpace: "normal" }}
                        >
                            <Form.Check.Input
                                id={`${filter.key}-all`}
                                type="checkbox"
                                checked={isAllSelected}
                                onChange={() =>
                                    handlers.checkbox(filter.key, allValue)
                                }
                                style={{
                                    width: "12px",
                                    height: "12px",
                                    flexShrink: 0,
                                    marginTop: "2px",
                                }}
                            />
                            <Form.Check.Label
                                htmlFor={`${filter.key}-all`}
                                className="ms-2 small fw-semibold"
                                style={{
                                    cursor: "pointer",
                                    userSelect: "none",
                                    whiteSpace: "normal",
                                    lineHeight: "1.2",
                                    flex: 1,
                                }}
                            >
                                All
                            </Form.Check.Label>
                        </Form.Check>

                        {/* Options */}
                        {filteredOptions?.map((opt, i) => {
                            const val = getVal(opt);
                            const label = getLabel(opt);

                            const id = `${filter.key}-${String(label)}-${i}`;

                            return (
                                <Form.Check
                                    key={id}
                                    className="d-flex align-items-start mb-1"
                                    style={{ whiteSpace: "normal" }}
                                >
                                    <Form.Check.Input
                                        id={id}
                                        type="checkbox"
                                        checked={isChecked(val)}
                                        onChange={() =>
                                            handlers.checkbox(filter.key, val)
                                        }
                                        style={{
                                            width: "12px",
                                            height: "12px",
                                            flexShrink: 0,
                                            marginTop: "2px",
                                        }}
                                    />
                                    <Form.Check.Label
                                        htmlFor={id}
                                        className="ms-2 small"
                                        style={{
                                            cursor: "pointer",
                                            userSelect: "none",
                                            whiteSpace: "normal",
                                            lineHeight: "1.2",
                                            flex: 1,
                                        }}
                                    >
                                        {label}
                                    </Form.Check.Label>
                                </Form.Check>
                            );
                        })}
                    </div>
                </div>
            </Collapse>
        </div>
    );
};

export default CheckboxFilter;