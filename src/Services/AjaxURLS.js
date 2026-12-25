
// import { API_URL, BILL_API_URL, MBOOK_API_URL } from "./ConfigService";
export const API_URL = 'http://localhost:8080/api';

//Bills Dashboard
export const GET_ALL_FILTERS = API_URL + "/dashboard/filters/all";
export const GET_DASH_BOARD_DATA = API_URL + "/dashboard/data";
export const GET_ALL_BILLS_DATA = API_URL + "/dashboard/getAllBillsData";
export const GET_SANCT_DEPTS_DATA = API_URL + "/dashboard/getSanctDeptsData";
export const GET_EXEC_DEPTS_DATA = API_URL + "/dashboard/getExecDeptsData";
export const GET_SCHEMES_DATA = API_URL + "/dashboard/getSchemesData";
export const GET_FUNDING_TYPE_DATA = API_URL + "/dashboard/getFundingTypeData";
export const GET_DDO_DATA = API_URL + "/dashboard/getDdoData";
export const GET_HOA_LIST_DATA = API_URL + "/dashboard/getHoaList";
export const GET_BILLS_TABLE_DATA = API_URL + "/dashboard/getBillsTableData";
export const GET_IN_PROCESS_BILLS_TABLE_DATA = API_URL + "/dashboard/getInProcessBillsTableData";
export const EXPORT_CURRENT_FY_BILLS = API_URL + "/dashboard/bills/export";
export const GET_EXCEL_BILLS_REPORT = API_URL + "/dashboard/excelDownload";
export const GET_CSV_BILLS_REPORT = API_URL + "/dashboard/csvDownload";
export const AI_CHAT = API_URL + "/ai/chat";
export const AI_CLOUD_MODEL_CHAT = API_URL + "/ai/model/chat";
export const AI_CLOUD_VOICE_MODEL_TRANSCIBE = API_URL + "/ai/voice/transcribe";
