// Difficulty levels
export const Difficulty = {
  EASY: "easy",
  MEDIUM: "medium",
  HARD: "hard",
} as const;

export type DifficultyType = (typeof Difficulty)[keyof typeof Difficulty];

export type BaseQuestion = {
  id: number;
  text: string;
  difficulty: DifficultyType; // ✅ use DifficultyType
  answer?: string;
  timeLeft: number;
  type: "opinion";
  count?: boolean; // Optional count field
};

export type User = {
  id: number;
  name: string;
  email: string;
  phoneNo: string;
};

export const InterviewStatus = {
  PENDING: "PENDING",
  ONGOING: "ONGOING",
  COMPLETED: "COMPLETED",
} as const;

export type InterviewStatusType =
  (typeof InterviewStatus)[keyof typeof InterviewStatus];
