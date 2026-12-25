import { useEffect, useRef, useState } from "react";
import { askAiVoiceTranscibe } from "../../Services/aiAssistantService";

const MAX_SECONDS = 60;

/**
 * Records from the microphone and sends the audio for transcription.
 * mode "dictate" calls onDictate(text); mode "ask" calls onAsk(text).
 */
export default function useVoiceRecorder({ onDictate, onAsk, onError }) {
  const [status, setStatus] = useState("idle"); // idle | starting | recording | transcribing
  const [mode, setMode] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef(null);
  const cancelledRef = useRef(false);
  const sessionRef = useRef(0); // a reply from a cancelled recording must be ignored
  const mountedRef = useRef(true);
  // Callbacks change on every render; the recorder must call the latest ones.
  const callbacksRef = useRef({});
  callbacksRef.current = { onDictate, onAsk, onError };

  const supported = Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

  const stop = () => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  };

  const cancel = () => {
    cancelledRef.current = true;
    sessionRef.current += 1;
    stop();
    setStatus("idle");
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelledRef.current = true;
      stop();
    };
  }, []);

  useEffect(() => {
    if (status !== "recording") return undefined;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    if (seconds >= MAX_SECONDS) stop();
  }, [seconds]);

  const transcribe = async (blob, recordedMode) => {
    const session = sessionRef.current;
    const isStale = () => !mountedRef.current || session !== sessionRef.current;
    setStatus("transcribing");
    try {
      const { data } = await askAiVoiceTranscibe(blob);
      if (isStale()) return;
      if (!data.text) {
        callbacksRef.current.onError(data.message || "I could not hear anything. Please try again.");
      } else if (recordedMode === "ask") {
        callbacksRef.current.onAsk(data.text);
      } else {
        callbacksRef.current.onDictate(data.text);
      }
    } catch {
      if (!isStale()) {
        callbacksRef.current.onError("Voice could not be processed. Please try again or type your question.");
      }
    } finally {
      if (!isStale()) setStatus("idle");
    }
  };

  const start = async (recordedMode) => {
    if (status !== "idle") return;
    setStatus("starting");
    setMode(recordedMode);
    setSeconds(0);
    cancelledRef.current = false;
    callbacksRef.current.onError("");
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current || cancelledRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop()); // releases the microphone
        if (!cancelledRef.current) transcribe(new Blob(chunks, { type: recorder.mimeType }), recordedMode);
      };
      recorderRef.current = recorder;
      recorder.start();
      setStatus("recording");
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      setStatus("idle");
      callbacksRef.current.onError(
        error.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow microphone access and try again."
          : "The microphone could not be started."
      );
    }
  };

  return { status, mode, seconds, supported, start, stop, cancel };
}