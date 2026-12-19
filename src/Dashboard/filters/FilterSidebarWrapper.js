import { Button } from "react-bootstrap";
import { BiEraser } from "react-icons/bi";
import { FaAngleDoubleLeft, FaFilter } from "react-icons/fa";
import HoverTooltip from "../HelperComponents/HoverTooltip";

const FilterSidebarWrapper = ({
    children,
    onApply,
    onClear,
    collapsed,
    setCollapsed
}) => {

    return (
        <div className="filter-sidebar-wrapper d-flex flex-column">

            {/* Header */}
            <div className="sidebar-header">

                {/* LEFT */}
                <div className="sidebar-title">Filters Section</div>

                {/* RIGHT ACTIONS */}
                <div className="sidebar-actions">

                    {/* Clear */}
                    <button
                        className="icon-btn-clear"
                        onClick={onClear}
                    >
                        <HoverTooltip text="Clear All filters">
                            <BiEraser size={16} />
                        </HoverTooltip>
                    </button>

                    {/* Collapse */}
                    <button
                        className="icon-btn"
                        onClick={() => setCollapsed(prev => !prev)}
                    >
                        <HoverTooltip text="Close Filter Section">
                            <FaAngleDoubleLeft size={18} />
                        </HoverTooltip>
                    </button>

                </div>
            </div>

            {/* Scrollable filters */}
            <div className="filter-body flex-grow-1 p-1">
                {children}
            </div>

            {/* Sticky Apply Button */}
            <div className="filter-footer p-2 border-top">
                <Button
                    size="sm"
                    className="filter-btn-apply"
                    onClick={onApply}
                >
                    <FaFilter size={16} />
                    <span>Apply Filters</span>
                </Button>
            </div>
        </div >
    );
};

export default FilterSidebarWrapper;