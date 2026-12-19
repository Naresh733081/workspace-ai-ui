import axios from 'axios';
import { store } from '../store';
import { failureResponse } from './AjaxService';

const axiosServices = axios.create();
axiosServices.defaults.timeout=90000

axiosServices.interceptors.response.use(async (config) => {

    store.dispatch({ type: "HIDE_LOADER", payload: false })
    return config;
}, function (error) {
    store.dispatch({ type: "HIDE_LOADER", payload: false })

   
    return {
        status: error.response?.status || 500,
        data: null,
        error: error.message || "Something went wrong",
    };});

axiosServices.interceptors.request.use(async (config) => {
    const token = "Bearer" + ' ' + localStorage.getItem("token");
    config.headers.Authorization = token;
    config.timeout=120000
    config.headers["X-POSITION-ID"]= localStorage.getItem("positionId")
    config.headers["X-LOGIN-TYPE"]= localStorage.getItem("loginType")
    store.dispatch({ type: "SHOW_LOADER", payload: true })
    return config;
}, function (error) {
    return {
        status: error.response?.status ||500,
        data: null,
        error: "Request failed",
    };
});

export default axiosServices;
