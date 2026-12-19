import { Tooltip } from 'react-bootstrap';
import { BiRupee } from 'react-icons/bi';
import { BsChevronDoubleDown, BsChevronDoubleUp, BsEyeFill } from 'react-icons/bs';
import { FaFilePdf } from 'react-icons/fa';
import { ImFirst, ImLast } from 'react-icons/im';
import { RiFileExcel2Fill } from 'react-icons/ri';
import Swal from 'sweetalert2/dist/sweetalert2.js';
import { ToWords } from 'to-words';

export function amountFormat(value) {
    let amount = (parseFloat(value) || 0).toFixed(2);
    return parseFloat(amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export const toWords = new ToWords({
    localeCode: 'en-IN',
    converterOptions: {
        currency: true,
        ignoreDecimal: false,
        ignoreZeroCurrency: false,
        doNotAddOnly: false,
    }
});

export function convertAmount(value) {
    return toWords.convert((value || 0));
}

export const CommonTooltip = (props) => {
    return (
        <Tooltip title={props?.dataTip}>{props?.value}</Tooltip>
    )
}

export const CommonAmountTooltip = (props) => {
    return (
        <Tooltip title={convertAmount(props?.value)}><RUPEE_ICON />{amountFormat(props?.value)}</Tooltip>
    )
}

export const showNotification = (type, message) => {
    if (type === "success") {
        Swal.fire('Success', message, 'success');
        // NotificationManager.success(message);
    } else if (type === "error") {
        Swal.fire('Error', message, 'error');
        // NotificationManager.error(message);
    } else if (type === "warning") {
        Swal.fire('Warning', message, 'warning');
        // NotificationManager.warning(message);
    } else if (type === "info") {
        Swal.fire('info', message, 'info');
        // NotificationManager.warning(message);
    }
}

export const RUPEE_ICON = (props) => <BiRupee {...props} />;

export const DOUBLE_DOWN_ICON = (props) => <BsChevronDoubleDown {...props} />
export const DOUBLE_UP_ICON = (props) => <BsChevronDoubleUp  {...props} />
export const EXECEL_ICON = (props) => <RiFileExcel2Fill {...props} />;
export const PDF_ICON = (props) => <FaFilePdf {...props} />;
export const FIRST_ICON = (props) => <ImFirst {...props} />;
export const LAST_ICON = (props) => <ImLast {...props} />;
export const VIEW_ICON = (props) => <Tooltip title={props["data-tip"] || "View"}> <BsEyeFill {...props} /></Tooltip>;
