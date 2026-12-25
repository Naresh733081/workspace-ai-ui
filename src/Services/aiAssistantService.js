import axiosLoaderServices from "./axiosLoaderService";
import { AI_CHAT, AI_CLOUD_MODEL_CHAT, AI_CLOUD_VOICE_MODEL_TRANSCIBE } from "./AjaxURLS";

export function askAiAssistant(question, context = {}) {
  return axiosLoaderServices.post(AI_CLOUD_MODEL_CHAT, {
    question,
    conversationId: context.conversationId || null,
    queryState: context.queryState || null,
  });
}

export function askAiVoiceTranscibe(blob) {
  return axiosLoaderServices.post(AI_CLOUD_VOICE_MODEL_TRANSCIBE, blob, {
    headers: { "Content-Type": blob.type || "audio/webm" },
    timeout: 90000,
  });
}

