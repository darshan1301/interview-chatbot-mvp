import { atom } from "recoil";
import { InterviewManager } from "./InterviewManager";

export const interviewManagerState = atom<InterviewManager | null>({
  key: "interviewManagerState",
  default: null,
});

export const interviewStatusState = atom<string>({
  key: "interviewStatusState",
  default: "PENDING",
});

export type Message = {
  id: number;
  sender: "CANDIDATE" | "BOT";
  text: string;
  createdAt: Date;
};

export const messagesState = atom<Message[]>({
  key: "messagesState",
  default: [],
});
