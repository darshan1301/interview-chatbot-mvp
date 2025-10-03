import { Router } from "express";
import {
  getInterviewMessages,
  handleInterviewMessage,
} from "../controller/interview.controller";

const InterviewRouter = Router();
InterviewRouter.post("/:interviewId", handleInterviewMessage);
InterviewRouter.get("/messages/:interviewId", getInterviewMessages);
export default InterviewRouter;
