import axios from 'axios';
import { showNotification } from '../Dashboard/HelperComponents/commonFunctions';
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
    config.timeout = 120000
    return config;
}, function (error) {
    failureResponse(error)
    return Promise.reject(error);
});

export default axiosLoaderServices;
