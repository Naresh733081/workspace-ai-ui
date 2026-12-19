import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import './HoverTooltip.css';

const HoverTooltip = ({ text, position = "top", variant = "light", children }) => {

    const [visible, setVisible] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0 });
    const ref = useRef();


    const showTooltip = () => {
        const rect = ref.current.getBoundingClientRect();
        const gap = 8;

        let top = 0;
        let left = 0;

        switch (position) {
            case "top":
                top = rect.top - gap;
                left = rect.left + rect.width / 2;
                break;

            case "bottom":
                top = rect.bottom + gap;
                left = rect.left + rect.width / 2;
                break;

            case "left":
                top = rect.top + rect.height / 2;
                left = rect.left - gap;
                break;

            case "right":
                top = rect.top + rect.height / 2;
                left = rect.right + gap;
                break;

            default:
                top = rect.top - gap;
                left = rect.left + rect.width / 2;
                break;
        }

        setCoords({
            top: top,
            left: left
        });

        setVisible(true);
    };

    const hideTooltip = () => setVisible(false);

    const themeStyles = {
        light: {
            background: "#111",
            color: "#fff"
        },
        dark: {
            background: "#e2e8f0",
            color: "#111"
        }
    };

    const currentTheme = themeStyles[variant] || themeStyles.light;

    return (
        <>
            <span
                ref={ref}
                onMouseEnter={showTooltip}
                onMouseLeave={hideTooltip}
                style={{ display: "inline-flex" }}
            >
                {children}
            </span>

            {visible &&
                createPortal(
                    <div
                        className={`portal-tooltip ${position} ${visible ? "show" : ""}`}
                        style={{
                            top: coords.top,
                            left: coords.left,
                            background: currentTheme.background,
                            color: currentTheme.color,
                            "--tooltip-bg": currentTheme.background //for arrow bg
                        }}
                    >
                        {text}
                    </div>,
                    document.body
                )}
        </>
    );
};

export default HoverTooltip;