import React, { useState } from "react";
import { Row, Card } from "react-bootstrap";
// import { RUPEE_ICON } from "../../utils/commonFunctions";
import CountUp from "react-countup";
import generatedIcon from "../../assets/images/generated.png";
import inprocessIcon from "../../assets/images/Inprocess.png";
import approvedIcon from "../../assets/images/approved.png";
import paidIcon from "../../assets/images/paid.png";
import wfcIcon from "../../assets/images/unPaid.png";
import BillsDataModal from "./BillsDataModal";
// import masterservie from "../../../Services/masterservie";
import { FiDownload } from "react-icons/fi";
import ExportModal from "../exportData/ExportModal";
import { FaEye } from "react-icons/fa";
import HoverTooltip from "../HelperComponents/HoverTooltip";
import useExport from "../exportData/useExport";
import { RUPEE_ICON } from "../HelperComponents/commonFunctions";
import masterservie from "../../Services/masterservie";

const normalizeBillStatus = (status) => {
    if (status === "IN PROCESS") return "INPROCESS";
    if (status === "WFC") return "UNPAID";
    return status;
};

export const buildBillsFilterPayload = () => {
    const filters = JSON.parse(sessionStorage.getItem("selectedFilters")) || {};
    const selectedSection = JSON.parse(sessionStorage.getItem("selectedSection")) || {};
    const billStatus = normalizeBillStatus(sessionStorage.getItem("billStatus") || "");

    const applyWfcAmountRange = sessionStorage.getItem("applyWfcAmountRange") === "true";
    const wfcFromAmount = applyWfcAmountRange ? Number(sessionStorage.getItem("wfcFromAmount")) : 0;
    const wfcToAmount = applyWfcAmountRange ? Number(sessionStorage.getItem("wfcToAmount")) : 0;

    const obj = {
        sanctionDept: filters.sanctionDept,
        executionDept: filters.executionDept,
        fundType: filters.fundType,
        scheme: filters.scheme,
        ddo: filters.ddo,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        status: billStatus,
        billType: filters.billType,
        hoa: filters.hoa,
        aggFromDate: filters.aggFromDate,
        aggToDate: filters.aggToDate,
        vendorCode: filters.vendorCode,
        applyFilters: true,
        applyWfcAmountRange,
        wfcFromAmount,
        wfcToAmount,
        applyPaidDate: filters.applyPaidDate,
        paidFromDate: filters.paidFromDate,
        paidToDate: filters.paidToDate,
    }

    if (selectedSection.active && selectedSection.value !== null) {
        switch (selectedSection.active) {
            case "sanDept":
                obj.sanctionDept = [selectedSection.value];
                break;

            case "execDept":
                obj.executionDept = [selectedSection.value];
                break;

            case "fundType":
                obj.fundType = [selectedSection.value];
                break;

            case "billType":
                obj.billType = [selectedSection.value];
                break;

            case "scheme":
                obj.scheme = [selectedSection.value];
                break;

            case "ddoData":
                obj.ddo = [selectedSection.value];
                if (selectedSection.execDeptId && selectedSection.execDeptId !== null) {
                    obj.executionDept = [selectedSection.execDeptId];
                }
                break;

            case "hoaData":
                obj.hoa = [selectedSection.value];
                if (selectedSection.execDeptId && selectedSection.execDeptId !== null) {
                    obj.sanctionDept = [selectedSection.execDeptId];//its actually sanction Id (in hoaData)
                }
                break;

            default:
                break;
        }
    }

    return obj;
};


function BillsSummaryCards({ dashboardBillsList }) {
    const [showModal, setShowModal] = useState(false);
    const [showExportModal, setShowExportModal] = useState(false);
    const [selectedCard, setSelectedCard] = useState({
        title: "",
        bills: 0,
        value: 0
    });
    const [tableData, setTableData] = useState([]);
    const [blmTableData, setBlmTableData] = useState([]);

    const { exportData } = useExport();

    const cards = [
        {
            title: "Generated",
            icon: generatedIcon,
            bills: dashboardBillsList.totalBills,
            value: dashboardBillsList.totalBillsValue,
            theme: "generated"
        },
        {
            title: "In Process",
            icon: inprocessIcon,
            bills: dashboardBillsList.inProcessBills,
            value: dashboardBillsList.inProcessValue,
            theme: "inprocess"
        },
        {
            title: "Approved",
            icon: approvedIcon,
            bills: dashboardBillsList.approvedBills,
            value: dashboardBillsList.approvedBillsValue,
            theme: "approved"
        },
        {
            title: "Paid",
            icon: paidIcon,
            bills: dashboardBillsList.paidBills,
            value: dashboardBillsList.paidBillsValue,
            theme: "paid"
        },
        {
            title: "WFC",
            icon: wfcIcon,
            bills: dashboardBillsList.unPaidBills,
            value: dashboardBillsList.unPaidBillsValue,
            theme: "unpaid"
        }
    ];

    const getData = async () => {
        const obj = buildBillsFilterPayload();
        const billStatus = obj.status;
        try {
            const response = await masterservie.getBillsTableData(obj);
            setTableData(response?.data);

            if (billStatus === "INPROCESS") {
                const res = await masterservie.getInProcessBillsTableData(obj);
                setBlmTableData(res?.data)
            }

            setShowModal(true);
        } catch (error) {
            console.error("Error fetching bills data:", error);
        }

    }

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

    return (
        <Row className="g-0 justify-content-center" style={{ rowGap: "10px", paddingLeft: "10px", paddingRight: "10px" }}>
            {cards.map((card, index) => (
                <div className="card-wrapper">
                    <Card
                        className={`gov-card card-${card.theme}`}
                        style={{
                            borderRadius: "18px",
                            padding: "1.2rem",
                            height: "100%",
                            display: "flex",
                            flexDirection: "column",
                        }}
                    >
                        {/* Icon */}
                        <div
                            style={{
                                backgroundColor: `var(--card-${card.theme}-text)`,
                                borderRadius: "50%",
                                width: "45px",
                                height: "45px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                marginBottom: "0.75rem",
                                overflow: "hidden",
                            }}
                        >
                            <img
                                src={card.icon}
                                alt={card.title}
                                style={{
                                    width: "24px",
                                    height: "24px",
                                    objectFit: "contain",
                                    filter: "brightness(0) invert(1)",
                                }}
                            />
                        </div>

                        {/* Title */}
                        <h6
                            style={{
                                fontWeight: 600,
                                color: "var(--text)",
                                marginBottom: "1rem",
                            }}
                        >
                            {card.title}
                        </h6>

                        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                            {/* Bills */}
                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "60px 10px 1fr auto",
                                    alignItems: "center",
                                    fontSize: "0.9rem",
                                    columnGap: "6px"
                                }}
                            >
                                <span>Bills</span>
                                <span>:</span>

                                <span
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "6px",
                                        color: `var(--card-${card.theme}-text)`,
                                        fontWeight: 600,
                                    }}
                                >
                                    <CountUp end={card.bills || 0} duration={1.5} separator="," />

                                    <span
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => {
                                            sessionStorage.setItem("billStatus", card.title.toUpperCase());
                                            sessionStorage.setItem("applyWfcAmountRange", false);
                                            setSelectedCard({
                                                title: card.title,
                                                bills: card.bills,
                                                value: card.value,
                                            });
                                            getData();
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" || e.key === " ") {
                                                sessionStorage.setItem("billStatus", card.title.toUpperCase());
                                                sessionStorage.setItem("applyWfcAmountRange", false);
                                                setSelectedCard({
                                                    title: card.title,
                                                    bills: card.bills,
                                                    value: card.value
                                                });
                                                getData();
                                            }
                                        }}
                                        style={{ cursor: "pointer", display: "flex", alignItems: "center" }}
                                    >
                                        <HoverTooltip text="View bills">
                                            <FaEye size={16} />
                                        </HoverTooltip>
                                    </span>

                                    {/* DOWNLOAD ACTION */}
                                    <span
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => {
                                            sessionStorage.setItem("billStatus", card.title.toUpperCase());
                                            sessionStorage.setItem("applyWfcAmountRange", false);
                                            setShowExportModal(true);
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" || e.key === " ") {
                                                sessionStorage.setItem("billStatus", card.title.toUpperCase());
                                                sessionStorage.setItem("applyWfcAmountRange", false);
                                                setShowExportModal(true);
                                            }
                                        }}
                                        style={{ cursor: "pointer", display: "flex", alignItems: "center" }}
                                    >
                                        <HoverTooltip text="Download bills">
                                            <FiDownload size={18} />
                                        </HoverTooltip>
                                    </span>
                                </span>
                            </div>

                            {/* Amount */}
                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "60px 10px auto",
                                    fontSize: "0.9rem",
                                    alignItems: "center",
                                }}
                            >
                                <span>Amount</span>
                                <span>:</span>
                                <span
                                    style={{
                                        color: `var(--card-${card.theme}-text)`,
                                        fontWeight: 600,
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "4px",
                                    }}
                                >
                                    <RUPEE_ICON />
                                    <CountUp
                                        end={card.value || 0}
                                        duration={1.5}
                                        decimals={2}
                                        separator=","
                                    />{" "}
                                    Cr
                                </span>
                            </div>
                        </div>
                    </Card>
                </div>
            ))
            }
            <BillsDataModal show={showModal} onHide={() => setShowModal(false)} selectedCard={selectedCard} tableData={tableData} blmTableData={blmTableData} />
            {showExportModal && (<ExportModal
                title="Export Bills Report"
                show={showExportModal}
                onClose={() => setShowExportModal(false)}
                onExport={handleExport}
            />)}
        </Row >
    );
}

export default BillsSummaryCards;
