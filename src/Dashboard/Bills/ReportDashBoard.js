import React, { useEffect, useRef, useState } from "react";
import { Container } from "react-bootstrap";
import './ReportDashBoard.css';
import TableContainer from "./TableContainer";
import { FaAngleDoubleRight, FaChartLine, FaCheckCircle, FaRegCalendarAlt, FaRupeeSign } from "react-icons/fa";
// import masterservie from "../../../Services/masterservie";
// import { showNotification } from "../../utils/commonFunctions";
import BillsSummaryCards from "./BillsSummaryCards";
import { createPortal } from "react-dom";
import HoverTooltip from "../HelperComponents/HoverTooltip";
import { FiClock, FiFilter, FiMenu, FiX } from "react-icons/fi";
import FilterSection from "../filters/FilterSection";
import FilterSidebarWrapper from "../filters/FilterSidebarWrapper";
import { HiRefresh } from "react-icons/hi";
import { MdDashboard } from "react-icons/md";
import { useHistory } from "react-router-dom/cjs/react-router-dom.min";
import { showNotification } from "../HelperComponents/commonFunctions";
import masterservie from "../../Services/masterservie";
import AiAssistantPanel from "../AI/AiAssistantPanel";

export const formatDateTime = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    });
};

export const getFinancialYearRange = (year) => {
    if (!year) return {};

    const fyStart = `${year}-04-01`;
    const fyEnd = `${year + 1}-03-31`;

    const today = new Date().toISOString().split("T")[0];

    // current FY check (April → March)
    const currentFYStart = getCurrentFYStartYear();

    const isCurrentFY = Number(year) === currentFYStart;

    const maxDate = isCurrentFY
        ? (today < fyEnd ? today : fyEnd)
        : fyEnd;

    return { fyStart, maxDate };
};

export const getCurrentFYStartYear = () => {
    const today = new Date();
    const month = today.getMonth() + 1;

    return month >= 4 ? today.getFullYear() : today.getFullYear() - 1;
};

// Define outside your component
export const getInitialFilters = () => {
    const today = new Date();

    const { fyStart, maxDate } = getFinancialYearRange(getCurrentFYStartYear());

    return {
        sanctionDept: [0],
        executionDept: [0],
        fundType: ["0"],
        billType: ["0"],
        scheme: ["0"],
        ddo: ["0"],
        hoa: ["0"],
        fromDate: fyStart,
        toDate: maxDate,
        aggFromDate: "2000-04-01",
        aggToDate: today.toISOString().split("T")[0],
        vendorCode: "",
        applyPaidDate: false,
        paidFromDate: null,
        paidToDate: null
    };
};

const ReportDashboard = () => {
    const [defaultDashboardBillsList, setDefaultDashboardBillsList] = useState({});
    const [dashboardBillsList, setDashboardBillsList] = useState({}); //---->copied version
    const [allBillsList, setAllBillsList] = useState({});
    const [allFilters, setAllFiltersList] = useState({ sanctDepts: [], execDepts: [], schemes: [], fundTypes: [], billTypes: [], ddos: [], hoas: [], lastUpdatedOn: [] });
    const [openFilter, setOpenFilter] = useState(null);
    const [errors, setErrors] = useState({});
    const [filterSearch, setFilterSearch] = useState({ sanctionDept: "", executionDept: "", fundType: "", billType: "", scheme: "", ddo: "", hoa: "" })
    const [selectedFilters, setSelectedFilters] = useState(getInitialFilters());
    const [loading, setLoading] = useState(false);

    const [currentFinYear, setCurrentFinStartYear] = useState(getCurrentFYStartYear());

    const [isFySelectionOpened, setIsFySelectionOpened] = useState(false);
    const fyTriggerRef = useRef(null);
    const [fyMenuStyle, setFyMenuStyle] = useState({});

    const containerRef = useRef(null);
    const [height, setHeight] = useState(0);
    const [headerHeight, setHeaderHeight] = useState(0);

    const [isFilterscollapsed, setIsFiltersCollapsed] = useState(false);

    const [mobileOpen, setMobileOpen] = useState(false);
    const [aiOpen, setAiOpen] = useState(false);

    const history = useHistory();


    const loadDashboardData = async (forceRefresh = false, selFilters = selectedFilters) => {
        setLoading(true);

        const storedDate = sessionStorage.getItem("lastUpdatedOn");
        const today = new Date().toISOString().split("T")[0];

        const isCacheValid = storedDate === today && !forceRefresh;

        //  Check if data already exists in sessionStorage
        const cachedAllTables = JSON.parse(sessionStorage.getItem("all_tables_data"));
        const cachedCards = JSON.parse(sessionStorage.getItem("cardsData"));
        const allFilters = JSON.parse(sessionStorage.getItem("allFilters") || "{}");

        if (!forceRefresh && isCacheValid && Object.keys(allFilters).length > 0 && cachedAllTables && cachedCards) {
            setAllFiltersList(allFilters);
            setAllBillsList(cachedAllTables);
            setDashboardBillsList(cachedCards);
            setDefaultDashboardBillsList(cachedCards);

            setLoading(false);
            return;
        }

        try {
            const [filters, allBills, dashboard] = await Promise.all([
                masterservie.getAllFilters(),
                masterservie.getAllBillsData(selFilters),
                masterservie.getDashBoardData(selFilters)
            ]);

            setAllFiltersList(filters?.data || {});
            setAllBillsList(allBills?.data || {});
            setDashboardBillsList(dashboard?.data || {});
            setDefaultDashboardBillsList(dashboard?.data || {});

            sessionStorage.setItem("allFilters", JSON.stringify(filters?.data));
            sessionStorage.setItem("all_tables_data", JSON.stringify(allBills?.data));
            sessionStorage.setItem("cardsData", JSON.stringify(dashboard?.data));
            sessionStorage.setItem("lastUpdatedOn", today);

        } catch (error) {
            // showNotification("warning", error?.data?.errorMessage)
        }
        finally {
            setLoading(false);
        }
    };

    // const loadFinancialYears = async () => {
    //     try {
    //         const cached = sessionStorage.getItem("dashboardFinYears");

    //         if (cached) {
    //             setFinYearsList(JSON.parse(cached));
    //             return;
    //         }

    //         const res = await masterservie.getDashboardActiveFinYears();
    //         const data = res?.data ?? [];

    //         sessionStorage.setItem("dashboardFinYears", JSON.stringify(data));

    //         setFinYearsList(data);
    //     } catch (err) {
    //         console.error("Error loading financial years", err);
    //         setFinYearsList([]);
    //     }
    // };

    useEffect(() => {
        sessionStorage.setItem("selectedFilters", JSON.stringify(selectedFilters));
        loadDashboardData();
        //loadFinancialYears();

        return () => {
            sessionStorage.removeItem("selectedFilters");
        };
    }, []);


    const fyRange = getFinancialYearRange(currentFinYear);
    const DEFAULT_FILTERS = getInitialFilters();

    const filterConfig = React.useMemo(() => [
        {
            key: "sanctionDept",
            type: "checkbox",
            label: "Sanction Department",
            options: allFilters.sanctDepts,
            getValue: (opt) => opt.id,
            getLabel: (opt) => `${opt.code} - ${opt.name}`,
            searchKeys: ["code", "name"],
            allValue: 0
        },
        {
            key: "executionDept",
            type: "checkbox",
            label: "Execution Department",
            options: allFilters.execDepts,
            getValue: (opt) => opt.id,
            getLabel: (opt) => `${opt.code} - ${opt.name}`,
            searchKeys: ["code", "name"],
            allValue: 0
        },
        {
            key: "scheme",
            type: "checkbox",
            label: "Scheme",
            options: allFilters.schemes,
            allValue: "0"
        },
        {
            key: "fundType",
            type: "checkbox",
            label: "Fund Type",
            options: allFilters.fundTypes,
            allValue: "0"
        },
        {
            key: "billType",
            type: "checkbox",
            label: "Bill Type",
            options: allFilters.billTypes,
            getValue: (opt) => opt.code,
            getLabel: (opt) => opt.name,
            searchKeys: ["name"],
            allValue: "0"
        },
        {
            key: "hoa",
            type: "checkbox",
            label: "HOA",
            options: allFilters.hoas,
            allValue: "0"
        },
        {
            key: "ddo",
            type: "checkbox",
            label: "DDO",
            options: allFilters.ddos,
            getValue: (opt) => opt.code,
            getLabel: (opt) => `${opt.code} - ${opt.name}`,
            searchKeys: ["code", "name"],
            allValue: "0"
        },
        {
            key: "dateRange",
            type: "dateRange",
            label: "Bill Creation Date",
            fromKey: "fromDate",
            toKey: "toDate",
            min: fyRange?.fyStart,
            max: fyRange?.maxDate,
            defaultFrom: DEFAULT_FILTERS?.fromDate,
            defaultTo: DEFAULT_FILTERS?.toDate,
        },
        {
            key: "paidDateRange",
            type: "dateRange",
            label: "Bill Payment Date",
            fromKey: "paidFromDate",
            toKey: "paidToDate",
            min: fyRange?.fyStart,
            max: fyRange?.maxDate,
            defaultFrom: DEFAULT_FILTERS?.paidFromDate,
            defaultTo: DEFAULT_FILTERS?.paidToDate,
        },
        {
            key: "aggDateRange",
            type: "dateRange",
            label: "Agreement Date",
            fromKey: "aggFromDate",
            toKey: "aggToDate",
            min: "2000-01-01",
            defaultFrom: DEFAULT_FILTERS?.aggFromDate,
            defaultTo: DEFAULT_FILTERS?.aggToDate,
        },
        {
            key: "vendorCode",
            type: "input",
            label: "Vendor Code",
            numeric: true,
            maxLength: 10
        },
    ], [allFilters]);

    const toggleFilter = (key) => {
        setOpenFilter(openFilter === key ? null : key);
    };

    const normalize = (val) => String(val);

    const handleCheckboxChange = (filterType, value) => {
        setSelectedFilters((prev) => {
            const prevValues = prev[filterType] || [];

            const filter = filterConfig.find(f => f.key === filterType);
            const allValue = filter?.allValue ?? "0";

            const normalizedVal = normalize(value);
            const normalizedAll = normalize(allValue);

            let newValues;

            const isAllValue = normalizedVal === normalizedAll;

            if (isAllValue) {
                newValues = [allValue];
            } else {
                const exists = prevValues.some(v => normalize(v) === normalizedVal);

                if (exists) {
                    newValues = prevValues.filter(v => normalize(v) !== normalizedVal);
                } else {
                    newValues = prevValues
                        .filter(v => normalize(v) !== normalizedAll)
                        .concat(value);
                }

                // fallback to ALL
                if (newValues.length === 0) {
                    newValues = [allValue];
                }
            }

            return { ...prev, [filterType]: newValues };
        });
    };

    const handleDateRangeChange = (fromKey, toKey, payload) => {
        setSelectedFilters((prev) => {
            let updated = { ...prev };

            // ✅ Reset case
            if (payload.reset) {
                return {
                    ...updated,
                    [fromKey]: payload.from ?? "",
                    [toKey]: payload.to ?? ""
                };
            }

            // ✅ From change
            if (payload.from !== undefined) {
                updated[fromKey] = payload.from;

                if (updated[toKey] && updated[toKey] < payload.from) {
                    updated[toKey] = payload.from;
                }
            }

            // ✅ To change
            if (payload.to !== undefined) {
                updated[toKey] = payload.to;

                if (updated[fromKey] && updated[fromKey] > payload.to) {
                    updated[fromKey] = payload.to;
                }
            }

            return updated;
        });
    };

    const validateDates = () => {
        const newErrors = {};
        const { fromDate, toDate } = selectedFilters;

        // Case 1: both "0" → valid (all data)
        if (fromDate === "0" && toDate === "0") {
            setErrors({});
            return true;
        }

        // Case 2: only one date selected → invalid
        if (fromDate === "0" && toDate !== "0") {
            newErrors.fromDate = "Please select From Date";
        } else if (toDate === "0" && fromDate !== "0") {
            newErrors.toDate = "Please select To Date";
        }

        // Case 3: invalid range
        if (
            fromDate !== "0" &&
            toDate !== "0" &&
            new Date(fromDate) > new Date(toDate)
        ) {
            newErrors.toDate = "To Date must be after From Date";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const validatePaidDate = (filters) => {
        const { paidFromDate, paidToDate } = filters;

        if ((paidFromDate && !paidToDate) || (!paidFromDate && paidToDate)) {
            showNotification("warning", "Please select both Paid From and To dates");
            return false;
        }

        return true;
    };

    const buildPaidDatePayload = (filters) => {
        const { paidFromDate, paidToDate } = filters;

        if (paidFromDate && paidToDate) {
            return {
                applyPaidDate: true,
                paidFromDate,
                paidToDate
            };
        }

        return {
            applyPaidDate: false,
            paidFromDate: null,
            paidToDate: null
        };
    };

    const handleApplyFilters = async () => {

        const filters = selectedFilters;

        if (!validateVendorCode()) return;

        const validationResult = validateDates();

        if (!validatePaidDate(filters)) return;

        const finalFilters = {
            ...filters,
            ...buildPaidDatePayload(filters),
            applyFilters: true
        };

        if (validationResult === true) {
            sessionStorage.setItem("selectedFilters", JSON.stringify(finalFilters));

            setLoading(true);

            try {
                const [billsRes, dashboardRes] = await Promise.all([
                    masterservie.getAllBillsData(finalFilters),
                    masterservie.getDashBoardData(finalFilters)
                ]);

                setAllBillsList(billsRes?.data || {});
                setDashboardBillsList(dashboardRes?.data || {});
                setDefaultDashboardBillsList(dashboardRes?.data || {});

                // Showing success message after both calls finish successfully
                showNotification("success", "Filters applied successfully");

            } catch (err) {
                console.error("Error fetching dashboard data:", err);
                showNotification("error", "Failed to apply filters. Please try again.");
            }
            finally {
                setLoading(false);
            }
        } else {
            showNotification("warning", "Please select a valid date range before applying filters.");
        }
    };

    const handleTextChange = (key, value) => {
        let finalValue = value;

        // numeric restriction
        if (key === "vendorCode") {
            finalValue = value.replace(/\D/g, "").slice(0, 10);
        }

        setSelectedFilters(prev => ({
            ...prev,
            [key]: finalValue
        }));

        // clear error
        setErrors(prev => ({
            ...prev,
            [key]: ""
        }));
    };

    const validateVendorCode = () => {
        const { vendorCode } = selectedFilters;

        if (!vendorCode) {
            return true; // optional field
        }

        if (!/^\d{10}$/.test(vendorCode)) {
            setErrors((prev) => ({
                ...prev,
                vendorCode: "Vendor Code must be exactly 10 digits",
            }));
            showNotification("warning", "Vendor Code must be exactly 10 digits");
            return false;
        }

        return true;
    };

    const clearCachedItems = () => {
        //on refresh we dont care about cached fy data
        sessionStorage.removeItem("allFilters");
        sessionStorage.removeItem("all_tables_data");
        sessionStorage.removeItem("cardsData");
        sessionStorage.removeItem("cachedFY");
    }

    const handleRefresh = () => {
        clearCachedItems();
        const initialFilters = getInitialFilters();
        setSelectedFilters(initialFilters);

        sessionStorage.setItem("selectedFilters", JSON.stringify(initialFilters));
        loadDashboardData(true, initialFilters);
    };

    // const handleFYChange = (newFY) => {

    //     if (newFY == finStartYear) {
    //         return;
    //     }

    //     sessionStorage.setItem("financialStartYear", newFY);
    //     setFinStartYear(newFY);

    //     const initialFilters = getInitialFilters();
    //     setSelectedFilters(initialFilters);

    //     sessionStorage.setItem("selectedFilters", JSON.stringify(initialFilters));

    //     //auto-refresh dashboard on FY change
    //     loadDashboardData(false, initialFilters);
    // };

    const handleToggle = () => {
        setIsFySelectionOpened((prev) => {
            const next = !prev;

            if (!prev && fyTriggerRef.current) {
                const rect = fyTriggerRef.current.getBoundingClientRect();

                setFyMenuStyle({
                    position: "absolute",
                    top: rect.bottom + window.scrollY + 6,
                    left: rect.left + window.scrollX,
                    width: Math.max(rect.width, 290),
                    zIndex: 9999,
                });
            }

            return next;
        });
    };

    useEffect(() => {
        if (!isFySelectionOpened) return;

        const handleClickOutside = (e) => {
            if (
                !e.target.closest(".current-fy-dropdown") &&
                !e.target.closest(".current-fy-menu")
            ) {
                setIsFySelectionOpened(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isFySelectionOpened]);

    useEffect(() => {
        // const header = document.querySelector('.HERB-Top-Nav');
        const headerHeight = 0;

        setHeaderHeight(headerHeight);

        const calculateHeight = () => {
            setHeight(window.innerHeight - headerHeight - 50); // -50 for footer 
        };

        calculateHeight();

        window.addEventListener("resize", calculateHeight);
        return () => window.removeEventListener("resize", calculateHeight);
    }, []);

    const renderControls = () => (
        <>
            <div className="control-group">

                <button className="refresh-btn ai-launch-btn" onClick={() => setAiOpen(true)} type="button">
                    Ask AI
                </button>

                <div className="current-fy-dropdown">
                    <button
                        ref={fyTriggerRef}
                        className="current-fy-trigger"
                        onClick={handleToggle}
                    >
                        <span className="current-fy-left">
                            <FaRegCalendarAlt className="current-fy-icon" />
                            <span className="current-fy-text">
                                {`${currentFinYear}-${String(currentFinYear + 1).slice(2)}`}
                            </span>
                        </span>
                        <span className={`current-fy-arrow ${isFySelectionOpened ? "open" : ""}`}>▾</span>
                    </button>

                    {isFySelectionOpened &&
                        createPortal(
                            <div className="current-fy-menu" style={fyMenuStyle}>
                                <div className="current-fy-item active">
                                    <div className="current-fy-item-left">
                                        <FaCheckCircle className="current-fy-item-icon current-fy-active-icon" />
                                        <span>
                                            Current FY ({currentFinYear}-
                                            {String(currentFinYear + 1).slice(2)})
                                        </span>
                                    </div>
                                </div>

                                <div
                                    role="button"
                                    tabIndex={0}
                                    className="current-fy-item"
                                    onClick={() => {
                                        setIsFySelectionOpened(false);
                                        history.push("/finYearsSummaryDashboard");
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            setIsFySelectionOpened(false);
                                            history.push("/finYearsSummaryDashboard");
                                        }
                                    }}
                                >
                                    <div className="current-fy-item-left">
                                        <FaChartLine className="current-fy-item-icon" />
                                        <span>Previous FY Dashboard</span>
                                    </div>

                                    <span className="current-fy-hover-arrow">→</span>
                                </div>
                            </div>,
                            document.body
                        )}
                </div>

                <button
                    className="refresh-btn"
                    onClick={handleRefresh}
                >
                    <HiRefresh size={14} />
                    Refresh
                </button>
            </div>

            <div className="meta-wrapper">
                <div className="last-updated">
                    <span className="lu-label"><FiClock size={12} className="lu-icon" />UPDATED ON</span>
                    <span className="lu-value">
                        {allFilters.lastUpdatedOn?.length
                            ? formatDateTime(allFilters.lastUpdatedOn[0])
                            : "-"}
                    </span>
                </div>

                <div className="info-card">
                    <span className="info-label">AMOUNT IN</span>
                    <span className="info-value">
                        <FaRupeeSign className="info-icon" />
                        Crores
                    </span>
                </div>
            </div>
        </>
    );


    return (
        <div ref={containerRef} style={{
            height: height,
            marginTop: headerHeight,
            overflow: "auto",
        }}
            className="bills-dashboard-theme"
        >
            {loading && (
                <div className="app-loader-overlay">
                    <div className="app-loader-spinner"></div>
                    <div className="app-loader-text">Loading, please wait...</div>
                </div>
            )}

            {aiOpen && <AiAssistantPanel onClose={() => setAiOpen(false)} filters={allFilters} />}

            <div className="modern-header" style={{ minHeight: "75px", maxHeight: "75px" }}>

                <div className="mh-left">
                    <h1 className="mh-title"><MdDashboard /> Works Bills Status Report</h1>
                    <span className="mh-context">  FY <b>{currentFinYear}-{String(currentFinYear + 1).slice(2)}</b> | View, Filter & Export Bills Data</span>
                </div>

                <div
                    role="button"
                    tabIndex={0}
                    className={`mobile-toggle ${mobileOpen ? "open" : ""}`}
                    onClick={() => setMobileOpen(prev => !prev)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                            setMobileOpen(prev => !prev);
                        }
                    }}
                >
                    {mobileOpen ? <HoverTooltip text="Close Menu"><FiX size={22} /></HoverTooltip> : <HoverTooltip text="Open Menu"><FiMenu size={22} /></HoverTooltip>}
                </div>

                {/* DESKTOP RIGHT */}
                {!mobileOpen && (<div className="mh-right">
                    {renderControls()}
                </div>)}

            </div>

            {mobileOpen && (
                <>
                    <div className={`mobile-collapse ${mobileOpen ? "open" : ""}`}>
                        <div className="mobile-content">
                            {renderControls()}
                        </div>
                    </div>
                </>
            )}

            <div className="report-body d-flex flex-grow-1 g-0" style={{ height: height - 75 }}>

                <div className={`sidebar-container ${isFilterscollapsed ? "collapsed" : ""}`}>

                    {/* TOGGLE BUTTON */}
                    {isFilterscollapsed && (
                        <div className="sidebar-collapsed">

                            <button
                                className="icon-btn"
                                onClick={() => setIsFiltersCollapsed(false)}
                            >

                                <HoverTooltip text="Open Filter Section" position="right">
                                    <FaAngleDoubleRight size={20} />
                                </HoverTooltip>
                            </button>

                            <div className="collapsed-divider" />

                            <HoverTooltip text="Filters" position="right">
                                <FiFilter size={18} />
                            </HoverTooltip>

                        </div>
                    )}

                    {/* CONTENT (hide when collapsed) */}
                    {!isFilterscollapsed && (
                        <FilterSidebarWrapper
                            onApply={handleApplyFilters}
                            onClear={() => {
                                const resetFilters = getInitialFilters();
                                setSelectedFilters(resetFilters);
                                sessionStorage.setItem("selectedFilters", JSON.stringify(resetFilters));

                                const allData = sessionStorage.getItem("all_tables_data");
                                const cardsData = sessionStorage.getItem("cardsData");

                                setAllBillsList(JSON.parse(allData));
                                setDashboardBillsList(JSON.parse(cardsData));
                                setDefaultDashboardBillsList(JSON.parse(cardsData));
                            }}
                            collapsed={isFilterscollapsed}
                            setCollapsed={setIsFiltersCollapsed}
                        >
                            <FilterSection
                                config={filterConfig}
                                selectedFilters={selectedFilters}
                                errors={errors}
                                openFilter={openFilter}
                                filterSearch={filterSearch}
                                setFilterSearch={setFilterSearch}
                                toggle={toggleFilter}
                                handlers={{
                                    checkbox: handleCheckboxChange,
                                    text: handleTextChange,
                                    date: handleDateRangeChange
                                }}
                            />
                        </FilterSidebarWrapper>
                    )}
                </div>

                <div className="main-content flex-grow-1">
                    <div className="content-scroll">
                        <Container fluid className="py-4 px-0">

                            <BillsSummaryCards dashboardBillsList={dashboardBillsList} />
                            <TableContainer tableData={allBillsList} mainCardsData={setDashboardBillsList} defaultCardsData={defaultDashboardBillsList} />
                            {/* </Col>
                            </Row> */}
                        </Container>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default ReportDashboard;
