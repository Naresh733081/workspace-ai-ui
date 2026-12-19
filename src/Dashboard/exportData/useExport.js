// import { showNotification } from "../../utils/commonFunctions";

import { showNotification } from "../HelperComponents/commonFunctions";

const useExport = () => {

    const downloadFile = (response, fileName) => {
        const url = window.URL.createObjectURL(
            new Blob([response.data], {
                type: response.headers["content-type"],
            })
        );

        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        link.click();

        window.URL.revokeObjectURL(url);
    };

    const exportData = async ({ format, api, payload, filePrefix }) => {

        const extension = format === "excel" ? "xlsx" : (format === "csv" ? "csv" : "pdf")
        try {

            const res = await api(payload, format);

            if (res.status === 204) {
                showNotification("warning", "No Data");
                return;
            }

            const fileName = `${filePrefix}_${new Date().toISOString().split("T")[0]}.${extension}`;
            downloadFile(res, fileName);

            showNotification("success", `${format.charAt(0).toUpperCase() + format.slice(1).toLowerCase()} downloaded`);
        } catch (e) {
            showNotification("error", `Failed to download ${format}`);
        }
    };

    return { exportData };
};

export default useExport;
