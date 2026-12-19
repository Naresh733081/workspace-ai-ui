import axios from "axios";
import axiosLoaderServices from "./axiosLoaderService";

import { EXPORT_CURRENT_FY_BILLS, GET_ALL_BILLS_DATA, GET_ALL_FILTERS, GET_BILLS_TABLE_DATA, GET_CSV_BILLS_REPORT, GET_DASH_BOARD_DATA, GET_DASHBOARD_ACTIVE_FIN_YEARS, GET_DDO_DATA, GET_EXCEL_BILLS_REPORT, GET_EXEC_DEPTS_DATA, GET_FUNDING_TYPE_DATA, GET_HOA_LIST_DATA, GET_IN_PROCESS_BILLS_TABLE_DATA, GET_SANCT_DEPTS_DATA, GET_SCHEMES_DATA } from "./AjaxURLS";

class MasterService {

  //Bills Dashboard
  getDashboardActiveFinYears() {
    return axiosLoaderServices.get(GET_DASHBOARD_ACTIVE_FIN_YEARS);
  }
  getAllFilters() {
    return axiosLoaderServices.get(GET_ALL_FILTERS);
  }
  getDashBoardData(filters) {
    return axiosLoaderServices.post(GET_DASH_BOARD_DATA, filters);
  }
  getAllBillsData(filters) {
    return axiosLoaderServices.post(GET_ALL_BILLS_DATA, filters);
  }
  getSanctDeptsData() {
    return axiosLoaderServices.get(GET_SANCT_DEPTS_DATA);
  }
  getExecDeptsData() {
    return axiosLoaderServices.get(GET_EXEC_DEPTS_DATA);
  }
  getSchemesData() {
    return axiosLoaderServices.get(GET_SCHEMES_DATA);

  }
  getFundingTypeData() {
    return axiosLoaderServices.get(GET_FUNDING_TYPE_DATA);

  }
  getBillDdoData() {
    return axiosLoaderServices.get(GET_DDO_DATA);
  }
  getHoaListData() {
    return axiosLoaderServices.get(GET_HOA_LIST_DATA);
  }
  getBillsTableData(obj) {
    return axiosLoaderServices.post(GET_BILLS_TABLE_DATA, obj);
  }
  getInProcessBillsTableData(obj) {
    return axiosLoaderServices.post(GET_IN_PROCESS_BILLS_TABLE_DATA, obj);
  }
  getCurrentFYBillsExport(filters, format) {
    return axiosLoaderServices.post(EXPORT_CURRENT_FY_BILLS, filters, {
      params: { format },
      responseType: "blob",
    });
  }
  getExcelBillsReport(filters) {
    return axiosLoaderServices.post(GET_EXCEL_BILLS_REPORT, filters, {
      responseType: "blob",
    });
  }
  getCsvBillsReport(filters) {
    return axiosLoaderServices.post(GET_CSV_BILLS_REPORT, filters, {
      responseType: "blob",
    });
  }


}
export default new MasterService();



