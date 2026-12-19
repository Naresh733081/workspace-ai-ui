import axios from 'axios';
import { showNotification } from '../Dashboard/HelperComponents/commonFunctions';
// import { SweetAlert } from 'sweetalert2/dist/sweetalert2';
// import { failureResponse } from './AjaxService';
export async function failureResponse(res) {

    let errorMessage = "Something Went Wrong. Please Try again";
    if (res.request !== undefined) { fireErrorMessage(errorMessage) }
    // else { 
    //     alert(3)
    //     errorMessage = "Something Went Wrong. Please Try Again"; 
    // }
    // alert(4)

}

function fireErrorMessage(errorMessage) {
    showNotification('warning', errorMessage)
}

const axiosLoaderServices = axios.create();
axiosLoaderServices.defaults.timeout = 90000

axiosLoaderServices.interceptors.response.use(async (config) => {

    return config;
}, function (error) {
    // if(error?.response?.status === 403){
    //  if(error?.response?.data?.errorMessage === "INVALID_SESSION_POSITION"){
    //     // showNotification("error", "Please select position")
    //  }
    // }else{

    // }
    failureResponse(error)

    return Promise.reject(error);
});

axiosLoaderServices.interceptors.request.use(async (config) => {
    const token = "Bearer" + ' ' + localStorage.getItem("token");
    config.headers.Authorization = token;
    config.timeout = 120000
    config.headers["X-POSITION-ID"] = localStorage.getItem("positionId")
    config.headers["X-LOGIN-TYPE"] = localStorage.getItem("loginType")
    config.headers["X-Content-Type-Options"] = "nosniff";
    config.headers["X-XSS-Protection"] = "1; mode=block";
    config.headers["X-Frame-Options"] = "DENY";
    config.headers["Content-Security-Policy"] = "default-src 'self'; img-src 'self'; style-src 'self'";
    config.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload";
    config.headers["Cache-Control"] = "no-cache, no-store";
    config.headers["Pragma"] = "no-cache";
    return config;
}, function (error) {
    failureResponse(error)
    return Promise.reject(error);
});

export default axiosLoaderServices;
