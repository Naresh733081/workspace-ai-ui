
// import { API_URL, BILL_API_URL, MBOOK_API_URL } from "./ConfigService";
export const API_URL = 'http://localhost:8080';
export const BILL_API_URL = 'http://localhost:8080';
export const MBOOK_API_URL = 'http://localhost:8080';

//Bills Dashboard
export const GET_DASHBOARD_ACTIVE_FIN_YEARS = API_URL + "/sascii/dashboard/getActiveFinYears";
export const GET_ALL_FILTERS = API_URL + "/filters/all";
export const GET_DASH_BOARD_DATA = API_URL + "/dashBoard/data";
export const GET_ALL_BILLS_DATA = API_URL + "/getAllBillsData";
export const GET_SANCT_DEPTS_DATA = API_URL + "/getSanctDeptsData";
export const GET_EXEC_DEPTS_DATA = API_URL + "/getExecDeptsData";
export const GET_SCHEMES_DATA = API_URL + "/getSchemesData";
export const GET_FUNDING_TYPE_DATA = API_URL + "/getFundingTypeData";
export const GET_DDO_DATA = API_URL + "/getDdoData";
export const GET_HOA_LIST_DATA = API_URL + "/getHoaList";
export const GET_BILLS_TABLE_DATA = API_URL + "/getBillsTableData";
export const GET_IN_PROCESS_BILLS_TABLE_DATA = API_URL + "/getInProcessBillsTableData";
export const EXPORT_CURRENT_FY_BILLS = API_URL + "/dashboard/bills/export";
export const GET_EXCEL_BILLS_REPORT = API_URL + "/dashboard/excelDownload";
export const GET_CSV_BILLS_REPORT = API_URL + "/dashboard/csvDownload";