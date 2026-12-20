import axiosLoaderServices from "./axiosLoaderService";
import { AI_CHAT } from "./AjaxURLS";

export function askAiAssistant(question, context = {}) {
  return axiosLoaderServices.post(AI_CHAT, {
    question,
    conversationId: context.conversationId || null,
    queryState: context.queryState || null,
  });
}
