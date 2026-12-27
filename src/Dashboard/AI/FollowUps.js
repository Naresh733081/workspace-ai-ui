import React from "react";
import { FiArrowUpRight, FiZap } from "react-icons/fi";
import "./upgrades.css";

export default function FollowUps({ response, onPick }) {
  const items = response?.summary?.followUps;
  if (!Array.isArray(items) || !items.length) return null;
  return (
    <div className="wms-ai-next">
      <h4>
        <FiZap className="wms-ai-next-icon" /> Suggested follow-ups
      </h4>
      <div className="wms-ai-next-grid">
        {items.map((item, index) => (
          <button
            type="button"
            key={item.prompt || index}
            onClick={() => onPick?.(item.prompt)}
          >
            <div className="wms-ai-next-content">
              <b>{item.label}</b>
              <small>{item.prompt}</small>
            </div>
            <span className="wms-ai-next-arrow">
              <FiArrowUpRight />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
