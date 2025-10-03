import { InterviewManager } from "./InterviewManager";
import { type InterviewStatusType } from "../../../../backend/src/utils/types";

const STORAGE_KEY = "interview:session";

// ✅ Save session
export function setInterviewSession(
  id: number | string,
  manager: InterviewManager
) {
  const state = {
    id,
    questions: manager.questions,
    user: manager.user,
    status: manager.status,
    currentIndex: manager.currentIndex,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ✅ Get session (rehydrate InterviewManager)
export function getInterviewSession(): InterviewManager | null {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return null;

  const parsed = JSON.parse(data);
  const mgr = new InterviewManager(parsed.user, parsed.id, parsed.questions);
  mgr.status = parsed.status as InterviewStatusType;
  mgr.currentIndex = parsed.currentIndex;
  return mgr;
}

// ✅ Clear session
export function deleteInterviewSession() {
  localStorage.removeItem(STORAGE_KEY);
}

// ✅ Check if interview exists
export function hasInterviewSession(): boolean {
  return !!localStorage.getItem(STORAGE_KEY);
}
