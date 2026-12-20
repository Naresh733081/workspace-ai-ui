import React, { useEffect, useMemo, useState } from "react";
import CountUp from "react-countup";
// import { RUPEE_ICON, VIEW_ICON } from "../../utils/commonFunctions";
// import DashBoardDataTable from "../../utils/RTable/DashBoardDataTable";
import { handlePdfExport } from "./TableContainer";
// import { CommonTooltip } from "../../utils/INRinWords";
import { useHistory } from "react-router-dom/cjs/react-router-dom.min";
import { FiFilter } from "react-icons/fi";
import Select from "react-select";
import { integerFooter, leftCell, leftCellDash, numericFooter, rightCell, serialColumnWithoutFooter, slNoColumn, TotalFooterCell } from "../HelperComponents/TableColumnHelpers";
import DashBoardDataTable from "../HelperComponents/DashBoardDataTable";
import { CommonTooltip, RUPEE_ICON, VIEW_ICON } from "../HelperComponents/commonFunctions";
import { Button, Col, Modal, Row } from "react-bootstrap";

export const createNumericColumn = (header, accessor) => ({
    Header: header,
    accessor,
    Cell: rightCell,
    Footer: numericFooter(accessor),
});

export const blmSlabColumns = [
    serialColumnWithoutFooter,
    {
        Header: "Bills With Whom",
        accessor: "blmStatusDesc",
        Cell: leftCell,
        Footer: TotalFooterCell,
    },
    {
        Header: "No of Bills",
        accessor: "noOfBills",
        Cell: rightCell,
        Footer: integerFooter("noOfBills")
    },
    createNumericColumn("Gross Amount (Lakhs)", "grossAmount"),
]

const BillsDataModal = ({ show, onHide, selectedCard, tableData, blmTableData }) => {

    const [modalText, setModalText] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [showBlmModal, setBlmShowModal] = useState(false);
    const history = useHistory();
    const [filters, setFilters] = useState({ amountRange: [], billWithWhom: [] });

    const billOptions = useMemo(() => {
        if (!tableData) return [];
        const uniqueValues = Array.from(new Set(tableData.map(row => row.blmStatusDesc)));
        return uniqueValues.map(value => ({ value, label: value }));
    }, [tableData]);

    const rangeOptions = useMemo(() => {
        if (!tableData) return [];
        const map = new Map();
        tableData.forEach(row => {
            if (!map.has(row.slabId)) { map.set(row.slabId, row.slab); }
        });
        return Array.from(map.entries()).map(([slabId, slab]) => ({ value: slabId, label: slab }))
            .sort((a, b) => Number(a.value) - Number(b.value));
    }, [tableData]);

    useEffect(() => {
        setFilters({ amountRange: [], billWithWhom: [] });
    }, [tableData]);

    const processVendor = (str) => {
        str = str.replaceAll('{', '');
        str = str.replaceAll('}', '');
        str = str.replaceAll('"', '');
        const arr = str.split(', ').map(x => x.trim())
        return arr;
    }

    const onClickBtn = (seqId) => {
        history.push({ pathname: `/billview`, state: { billSeqId: seqId, type: 6, outbox: true } })
    }

    const baseColumns = [
        slNoColumn,
        {
            Header: "CFMS Bill ID",
            accessor: "sapBillNo",
            Cell: leftCellDash,
        },
        {
            Header: "Nidhi Bill ID",
            accessor: "billNo",
            Cell: ({ row: { original }, cell: { value } }) =>
                <div style={{ textAlign: "left" }}>
                    {original?.billSeqId > 0 ? <>
                        <button
                            className="card-button"
                            style={{ cursor: "pointer", color: '#2f4aad' }}
                            onClick={() => onClickBtn(original?.billSeqId)}
                        >
                            <b>
                                {value}
                            </b>
                        </button>
                    </> : <><b>{value}</b></>
                    }
                </div>,
        },
        {
            Header: "DDO",
            accessor: row => `${row.billDdocode} - ${row.billDdoName}`,
            Cell: leftCell,
        },
        {
            Header: "Vendor",
            accessor: (row) => {
                const vendorId = row?.vendorId;
                const contractorName = row?.contractorName;

                if (!vendorId || vendorId.trim() === "") {
                    return "-";
                }
                if (vendorId.includes(",")) {
                    return "Multiple";
                }
                if (!contractorName || contractorName.trim() === "") {
                    return "-";
                }
                return contractorName
                    .replace(/[{}"]/g, "")
                    .split(",")[0]
                    .trim() || "-";
            },
            Cell: ({ row }) => {
                const fullVendor = row?.original?.contractorName ? processVendor(row.original.contractorName).join(", ") : "No Vendor Data";

                return (
                    <div style={{ textAlign: "center" }}>
                        {fullVendor !== "No Vendor Data" ? (
                            <Button size="sm" variant="success" onClick={() => { setModalText(fullVendor); setShowModal(true); }} >
                                <VIEW_ICON />
                            </Button>
                        ) : (fullVendor)
                        }
                    </div>
                );
            }
            //accessor: (originalRow, i) => (originalRow?.contractorName ? processVendor(originalRow?.contractorName).join(", ") : 'No Vendor Data'),
            // Cell: ({ value }) => <div style={{ textAlign: "center" }}>
            //     {
            //         value !== 'No Vendor Data' ? <>
            //             <Button size='sm' variant="success" onClick={() => { setModalText(value); setShowModal(true); }}>
            //                 <VIEW_ICON />
            //             </Button>
            //         </> : <>{value}</>
            //     }
            // </div>,
        },
        createNumericColumn("Gross Amount (Lakhs)", "grossAmount"),
        createNumericColumn("Deduction (Lakhs)", "totalDeduction"),
        createNumericColumn("Net Amount (Lakhs)", "netAmount"),
        {
            Header: "Bill Status",
            accessor: "billStatusDesc",
            Cell: leftCell,
        },
        {
            Header: "Bill Approved On",
            accessor: "billApprovedOn",
            Cell: leftCellDash,
        },
        {
            Header: "Head Of Account",
            accessor: "billHeadOfAccount",
            Cell: ({ row: { original }, value }) => (
                <div style={{ textAlign: "left" }}>
                    <CommonTooltip
                        dataTip={original?.hoaDesc === "-" ? "" : original?.hoaDesc}
                        value={
                            <span
                                style={{
                                    fontWeight: "bold",
                                    cursor: original?.hoaDesc !== "-" ? "pointer" : "default"
                                }}
                            >
                                <b>{value}</b>
                            </span>
                        }
                    />
                </div>
            ),
        },
        {
            Header: "Source Head",
            accessor: "sourceHead",
            Cell: leftCellDash,
        },
        {
            Header: "Scheme",
            accessor: "scheme",
            Cell: leftCell,
        },
        {
            Header: "Aggrement/Bill Name",
            accessor: "aggBillName",
            Cell: leftCell,
        },
    ];

    const showBlmColumn = selectedCard?.title === "In Process";

    const columns = [
        ...baseColumns.slice(0, 8),
        ...(showBlmColumn ? [{
            Header: "Bill with Whom",
            accessor: "blmStatusDesc",
            Cell: leftCell,
        }] : []),
        ...baseColumns.slice(8),
    ];

    const filteredData = useMemo(() => {
        let data = tableData;

        // Amount Range filter
        if (filters.amountRange.length) {
            const rangeValues = filters.amountRange.map(opt => opt.value);
            data = data.filter(row =>
                rangeValues.includes(row.slabId)
            );
        }

        // Bill With Whom filter
        if (filters.billWithWhom.length) {
            const billValues = filters.billWithWhom.map(opt => opt.value);
            data = data.filter(row =>
                billValues.includes(row.blmStatusDesc)
            );
        }

        return data;
    }, [tableData, filters]);

    const blmData = blmTableData;

    const tabTitle = {
        execDept: "Execution Department", sanDept: "Sanction Department",
        fundType: "Fund Type", schemes: "Scheme",
        billType: "Bill Type", ddoData: "DDO", hoaData: "Head of Account"
    };
    const activeTable = sessionStorage.getItem("activeTable");

    // const modalTitle = tabTitle[activeTable]
    //     ? `${selectedCard.title}-${tabTitle[activeTable]}`
    //     : "Bills Summary";
    let modalTitle = "";

    const selected = JSON.parse(sessionStorage.getItem("selectedSection"));

    if (selected?.active && selected?.title) {
        modalTitle = selected.title;
    }
    else {
        modalTitle = tabTitle[activeTable];
    }

    const tableTitle = `Status - ${selectedCard.title} Bills`;

    return (
        <>
            <Modal
                show={show}
                onHide={onHide}
                centered
                fullscreen
                backdrop="static"
                keyboard={false}
            >
                {/* Header */}
                <Modal.Header
                    style={{
                        backgroundColor: "#e8f5e9",
                        borderBottom: "2px solid #c8e6c9",
                        display: "flex",
                        alignItems: "right",
                        justifyContent: "space-between",
                        padding: "0.8rem 1rem",
                    }}
                >
                    <Modal.Title
                        className="fs-5 fw-bold text-dark mb-0"
                        style={{
                            maxWidth: "70%",
                            whiteSpace: "normal",
                            wordBreak: "break-word"
                        }}
                    >
                        {modalTitle}
                    </Modal.Title>
                    <div className="d-flex align-items-center gap-3">
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={onHide}
                            className="fw-semibold"
                            style={{ minWidth: "70px" }}
                        >
                            Back
                        </Button>
                        <span
                            className="fw-semibold text-white px-3 py-1 "
                            style={{
                                backgroundColor: "#198754",
                                fontSize: "0.85rem",
                            }}
                        >
                            Amount in Lakhs
                        </span>
                    </div>
                </Modal.Header>

                {/* Body */}
                <Modal.Body style={{ backgroundColor: "#f7fcfa" }}>
                    {/* Summary Cards */}
                    <div className="d-flex justify-content-start gap-3 mb-4 flex-wrap">
                        <div
                            style={{
                                backgroundColor: "#f0ecff",
                                borderRadius: "12px",
                                padding: "1.5rem 2rem",
                                textAlign: "center",
                                minWidth: "200px",
                                minHeight: "120px",
                                boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
                            }}

                        >
                            <h6 style={{ fontWeight: "bold", marginBottom: "0.8rem", }}>
                                Bills
                            </h6>
                            <h4 style={{ color: "#5a4ff2", fontWeight: "700", marginBottom: 0, }}>
                                <span>
                                    <CountUp
                                        end={selectedCard.bills || 0}
                                        duration={1.5}
                                        separator=","
                                    />
                                </span>
                            </h4>
                        </div>
                        <div
                            style={{
                                backgroundColor: "#f0ecff",
                                borderRadius: "12px",
                                padding: "1.5rem 2rem",
                                textAlign: "center",
                                minWidth: "200px",
                                minHeight: "120px",
                                boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
                            }}

                        >
                            <h6 style={{ fontWeight: "bold", marginBottom: "0.8rem", }}>
                                Gross Amount
                            </h6>
                            <h4 style={{ color: "#e26a00", fontWeight: "700", marginBottom: 0, }}>
                                <span>
                                    <RUPEE_ICON />
                                    <CountUp
                                        end={selectedCard.value || 0}
                                        duration={1.5}
                                        decimals={2}
                                        separator=","
                                    /> Cr
                                </span>
                            </h4>
                        </div>
                        {selectedCard.title === "In Process" && (
                            <button
                                onClick={() => setBlmShowModal(true)}
                                style={{
                                    backgroundColor: "#f0ecff",
                                    color: "rgba(50, 138, 238, 1)",
                                    borderRadius: "12px",
                                    padding: "1.5rem 2rem",
                                    border: "none",
                                    fontWeight: "600",
                                    letterSpacing: "0.4px",
                                    cursor: "pointer",
                                }}
                                title="View Abstract of Bills with Whom"
                            >
                                View Abstract of<br /> Bills with Whom
                            </button>
                        )}

                        {/* Bill with Whom Filter */}
                        {selectedCard.title === "In Process" && (
                            <Col xs={12} md={2} className="ms-auto">
                                <label htmlFor="billFilter" className="d-block mb-2">
                                    <b><FiFilter size={18} />&nbsp;&nbsp;Bill with Whom</b>
                                </label>
                                <Select
                                    name="billFilter"
                                    isMulti
                                    closeMenuOnSelect={false}
                                    options={billOptions}
                                    value={filters.billWithWhom}
                                    onChange={(selectedOptions) => {
                                        setFilters(prev => ({
                                            ...prev,
                                            billWithWhom: selectedOptions || []
                                        }));
                                    }}
                                />
                            </Col>
                        )}

                        {/* Amount Range */}
                        <Col xs={12} md={2} className="ms-auto">
                            <label htmlFor="rangeAmountFilter" className="d-block mb-2">
                                <b><FiFilter size={18} />&nbsp;&nbsp;Range Amount</b>
                            </label>
                            <Select
                                name="rangeAmountFilter"
                                isMulti
                                closeMenuOnSelect={false}
                                options={rangeOptions}
                                value={filters.amountRange}
                                onChange={(selectedOptions) => {
                                    setFilters(prev => ({
                                        ...prev,
                                        amountRange: selectedOptions || []
                                    }));
                                }}
                            />
                        </Col>
                    </div>

                    {/* Table */}
                    <div className="table-responsive" style={{ maxHeight: "600px", overflowY: "auto" }}>
                        <DashBoardDataTable
                            columns={columns}
                            data={filteredData}
                            tableTitle={tableTitle}
                            isFooter={true}
                            isPrint={true}
                            printFunction={() => handlePdfExport(columns, filteredData, selectedCard.title)}
                            tableHeight="400px"
                            isPagination={true}
                        />
                    </div>
                </Modal.Body>
            </Modal >

            {/* Vendor Modal */}
            <Modal
                size="xl"
                aria-labelledby="contained-modal-title-vcenter"
                centered
                show={showModal}
            >
                {/* <Modal.Header className='custom-modal-header'> */}
                <Modal.Header style={{
                    backgroundColor: "#cae8e3",
                }}>

                    <Modal.Title style={{ color: "#0c2152" }}>Vendors</Modal.Title>
                    <Row>
                        <Col>
                            <Button variant="warning" style={{ float: 'right', color: "#0c2152" }} onClick={() => { setShowModal(false); setModalText('') }}>Close</Button>
                        </Col>
                    </Row>
                </Modal.Header>

                <Modal.Body>
                    {modalText}
                </Modal.Body>
            </Modal>

            {/* Blm Slab Modal */}
            <Modal
                size="xl"
                centered
                show={showBlmModal}
                onHide={() => setBlmShowModal(false)}
            >
                <Modal.Header
                    closeButton
                    style={{
                        backgroundColor: "#cae8e3",
                        color: "#0c2152",
                        borderBottom: "2px solid #b2d6d0",
                        padding: "1rem 1.5rem"
                    }}
                >
                    <Modal.Title style={{ fontWeight: 600, color: "#0c2152" }}>
                        Abstract of Bills with Whom
                    </Modal.Title>
                </Modal.Header>

                <Modal.Body style={{ padding: "1rem 1.5rem" }}>
                    <div
                        className="table-responsive"
                        style={{
                            maxHeight: "65vh",
                            overflowY: "auto",
                            border: "1px solid #e5e5e5",
                            borderRadius: "8px",
                            padding: "1rem",
                            background: "#fafafa"
                        }}
                    >
                        <DashBoardDataTable
                            columns={blmSlabColumns}
                            data={blmData}
                            tableTitle={tableTitle}
                            isFooter={true}
                            tableHeight="400px"
                        // isPrint={true}
                        // printFunction={() => handlePdfExport(blmSlabColumns, blmData, selectedCard.title)}
                        />
                    </div>
                </Modal.Body>
            </Modal>
        </>
    );
};

export default BillsDataModal;
