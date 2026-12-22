import React from "react";
import { FiArrowUpRight } from "react-icons/fi";
import "./upgrades.css";

export default function FollowUps({ response, onPick }) {
  const items = response?.summary?.followUps;
  if (!Array.isArray(items) || !items.length) return null;
  return (
    <div className="wms-ai-next">
      <h4>Ask next</h4>
      {items.map((item) => (
        <button type="button" key={item.prompt} onClick={() => onPick?.(item.prompt)}>
          <span><b>{item.label}</b><small>{item.prompt}</small></span>
          <FiArrowUpRight />
        </button>
      ))}
    </div>
  );
}