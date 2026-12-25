import React from "react";
import { FiMic, FiSquare, FiZap } from "react-icons/fi";
import useVoiceRecorder from "./useVoiceRecorder";

const BUTTONS = [
  { mode: "dictate", icon: FiMic, title: "Dictate: speak, check the text, then press Ask" },
  { mode: "ask", icon: FiZap, title: "Voice ask: speak and get the answer directly" },
];

export default function VoiceControls({ busy, onDictate, onAsk, onError }) {
  const voice = useVoiceRecorder({ onDictate, onAsk, onError });
  const recording = voice.status === "recording";

  return (
    <>
      {voice.status !== "idle" && (
        <div className="wms-ai-recording" role="status">
          <span className={recording ? "wms-ai-rec-dot" : "wms-ai-rec-dot is-waiting"} />
          <span>
            {voice.status === "starting" && "Waiting for the microphone…"}
            {voice.status === "transcribing" && "Converting your voice to text…"}
            {recording && `Listening 0:${String(voice.seconds).padStart(2, "0")} · ${
              voice.mode === "ask" ? "stop to ask" : "stop to insert text"
            }`}
          </span>
          <button type="button" onClick={voice.cancel}>Cancel</button>
        </div>
      )}
      {BUTTONS.map(({ mode, icon: Icon, title }) => {
        const active = recording && voice.mode === mode;
        return (
          <button
            key={mode}
            type="button"
            className={`wms-ai-voice-btn ${active ? "is-listening" : ""}`}
            onClick={() => (active ? voice.stop() : voice.start(mode))}
            disabled={!voice.supported || (!active && (busy || voice.status !== "idle"))}
            title={voice.supported ? title : "Voice recording is not supported in this browser"}
            aria-label={active ? "Stop recording" : title}
          >
            {active ? <FiSquare /> : <Icon />}
          </button>
        );
      })}
    </>
  );
}
