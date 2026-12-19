import React from "react";
import CheckboxFilter from "./CheckboxFilter";
import DateRangeFilter from "./DateRangeFilter";
import TextInputFilter from "./TextInputFilter";

const FilterSection = ({
    config,
    selectedFilters,
    errors,
    openFilter,
    toggle,
    handlers,
    filterSearch,
    setFilterSearch
}) => {

    return (

        <>
            {config.map((filter) => {
                const commonProps = {
                    filter,
                    value: selectedFilters[filter.key],
                    selectedFilters,
                    errors,
                    openFilter,
                    toggle,
                    handlers,
                    filterSearch,
                    setFilterSearch
                };

                switch (filter.type) {
                    case "checkbox":
                        return <CheckboxFilter key={filter.key} {...commonProps} />;
                    case "input":
                        return <TextInputFilter key={filter.key} {...commonProps} />;
                    case "dateRange":
                        return <DateRangeFilter key={filter.key} {...commonProps} />;
                    default:
                        return null;
                }
            })}
        </>

    );
};

export default FilterSection;