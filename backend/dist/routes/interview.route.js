"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const interview_controller_1 = require("../controller/interview.controller");
const InterviewRouter = (0, express_1.Router)();
InterviewRouter.post("/:interviewId", interview_controller_1.handleInterviewMessage);
InterviewRouter.get("/messages/:interviewId", interview_controller_1.getInterviewMessages);
exports.default = InterviewRouter;
