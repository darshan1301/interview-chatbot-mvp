import {
  InterviewStatus,
  type BaseQuestion,
  type User,
  type InterviewStatusType,
} from "../../../../backend/src/utils/types";
import { setInterviewSession } from "./interviewSession";

export const difficultyTime: Record<string, number> = {
  easy: 20,
  medium: 60,
  hard: 120,
};

export class InterviewManager {
  questions: BaseQuestion[];
  user: User;
  status: InterviewStatusType;
  currentIndex: number;
  id: number | string;

  constructor(user: User, id: number | string, questions: BaseQuestion[]) {
    this.questions = questions.map((q) => ({
      ...q,
      timeLeft: q.timeLeft ?? difficultyTime[q.difficulty],
    }));
    this.user = user;
    this.id = id;
    this.status = InterviewStatus.PENDING;
    this.currentIndex = 0;

    // Save immediately on creation
    setInterviewSession(id, this);
  }

  private persist() {
    setInterviewSession(this.id, this);
  }

  answer(answer: string) {
    const question = this.questions[this.currentIndex];
    if (!question) return false;
    question.answer = answer;
    question.timeLeft = 0;
    this.persist();
    return true;
  }

  nextQuestion() {
    if (this.currentIndex < this.questions.length - 1) {
      this.currentIndex++;
    } else {
      this.status = InterviewStatus.COMPLETED;
    }
    this.persist();
  }

  tick() {
    const q = this.questions[this.currentIndex];
    if (!q || this.status !== InterviewStatus.ONGOING) return;

    if (q.timeLeft > 0) {
      q.timeLeft -= 1;
    } else {
      this.answer("");
      this.nextQuestion();
    }
    this.persist();
  }

  getCurrentQuestion() {
    if (this.status === InterviewStatus.COMPLETED) return null;

    if (this.status === InterviewStatus.PENDING) {
      this.status = InterviewStatus.ONGOING;
      this.persist();
    }

    return this.questions[this.currentIndex] ?? null;
  }

  submit() {
    this.status = InterviewStatus.COMPLETED;
    this.persist();
  }

  addQuestion(question: BaseQuestion) {
    const exists = this.questions.some((q) => q.id === question.id);
    if (exists) return;

    if (this.questions.length >= 6) return null;

    const enriched = {
      ...question,
      timeLeft: question.timeLeft ?? difficultyTime[question.difficulty],
    };

    this.questions.push(enriched);
    this.currentIndex = this.questions.length - 1;
    this.persist();

    return enriched;
  }

  reset() {
    this.questions = [];
    this.status = InterviewStatus.PENDING;
    this.currentIndex = 0;
    this.persist();
  }
}
