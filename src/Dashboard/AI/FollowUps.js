import React from "react";
import { FiCornerDownRight } from "react-icons/fi";
import "./FollowUps.css";

/** Suggestions come from the backend (response.summary.followUps), so they follow whatever was asked.
 *  Clicking puts the full sentence in the input box; the user can edit it, then press Ask. */
export default function FollowUps({ response, onPick }) {
    const items = response?.summary?.followUps;
    if (!Array.isArray(items) || !items.length) return null;
    return (
        <div className="wms-ai-followups">
            <span>Next:</span>
            {items.map((item) => (
                <button type="button" key={item.prompt} title={item.prompt} onClick={() => onPick?.(item.prompt)}>
                    <FiCornerDownRight /> {item.label}
                </button>
            ))}
        </div>
    );
}