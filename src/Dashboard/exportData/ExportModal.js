import React from "react";
import { Modal, Button } from "react-bootstrap";
import { FaFileCsv } from "react-icons/fa";
import { RiFileExcel2Fill } from "react-icons/ri";

const ExportModal = ({ title, show, onClose, onExport, children }) => {
    return (
        <Modal
            show={show}
            onHide={onClose}
            centered
        // backdrop="static"
        // keyboard={false}
        >
            <Modal.Header closeButton className="border-bottom">
                <Modal.Title className="fw-semibold fs-6">
                    {title}
                </Modal.Title>
            </Modal.Header>

            <Modal.Body className="py-4">
                {children}
                <p className="text-muted mb-3" style={{ fontSize: "0.9rem" }}>
                    Select the file format to export the bills data.
                </p>

                <div className="d-flex flex-column gap-2">
                    <Button
                        variant="outline-success"
                        className="d-flex align-items-center justify-content-between px-3"
                        onClick={() => onExport("excel")}
                    >
                        <div className="d-flex align-items-center gap-2">
                            <RiFileExcel2Fill size={18} />
                            <span>Export as Excel (.xlsx)</span>
                        </div>
                        {/* <span className="text-muted" style={{ fontSize: "0.8rem" }}>
                                    Recommended
                                </span> */}
                    </Button>

                    <Button
                        variant="outline-secondary"
                        className="d-flex align-items-center justify-content-between px-3"
                        onClick={() => onExport("csv")}
                    >
                        <div className="d-flex align-items-center gap-2">
                            <FaFileCsv size={18} />
                            <span>Export as CSV (.csv)</span>
                        </div>
                        <span className="text-muted" style={{ fontSize: "0.8rem" }}>
                            Recommended
                        </span>
                    </Button>
                </div>
            </Modal.Body>

            <Modal.Footer className="py-2">
                <Button
                    variant="light"
                    className="border"
                    onClick={onClose}
                >
                    Cancel
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default ExportModal;