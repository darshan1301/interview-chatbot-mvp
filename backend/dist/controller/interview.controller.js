"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getInterviewMessages = exports.handleInterviewMessage = void 0;
const db_1 = require("../lib/db");
const generator_openai_1 = require("../utils/generator.openai");
const prisma_1 = require("../../generated/prisma");
const handleInterviewMessage = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { text } = req.body;
        const interviewId = parseInt(req.params.interviewId, 10);
        if (!interviewId || !text) {
            return res.status(400).json({ message: "Missing interviewId or text" });
        }
        const normalizedText = text.trim().toLowerCase();
        // ✅ Check interview exists
        const interview = yield db_1.prisma.interview.findUnique({
            where: { id: interviewId },
            include: { user: true, messages: true },
        });
        if (!interview) {
            return res.status(404).json({ message: "Interview not found" });
        }
        // ✅ Step 1: Save candidate’s message
        yield db_1.prisma.message.create({
            data: {
                userId: interview.userId,
                interviewId: interview.id,
                sender: prisma_1.Sender.CANDIDATE,
                text,
            },
        });
        // ✅ Step 2: Count already asked questions
        const askedQuestions = interview.messages
            .filter((m) => m.sender === prisma_1.Sender.BOT)
            .map((m) => {
            try {
                return JSON.parse(m.text);
            }
            catch (_a) {
                return null;
            }
        })
            .filter((q) => q !== null);
        const countedQuestions = askedQuestions.filter((q) => q.count !== false);
        // ✅ If already completed
        if (countedQuestions.length >= 6) {
            yield db_1.prisma.interview.update({
                where: { id: interview.id },
                data: { status: prisma_1.InterviewStatus.COMPLETED },
            });
            return res.json({
                message: "Interview completed. ✅",
                done: true,
            });
        }
        // ✅ Step 3: Handle very first message
        const isFirstQuestion = countedQuestions.length === 0;
        if (isFirstQuestion && normalizedText !== "start") {
            return res.json({
                message: "Please type 'start' to begin your interview.",
                waiting: true,
            });
        }
        // ✅ Step 4: Generate next question (returns single Question or null)
        const nextQ = yield (0, generator_openai_1.generateInterviewQuestions)({
            candidateInfo: interview.candidate,
            askedQuestions,
        });
        if (!nextQ) {
            console.error("❌ Failed to generate next question");
            return res.status(500).json({ message: "Failed to generate question" });
        }
        if (nextQ.count === undefined) {
            nextQ.count = true;
        }
        // ✅ Step 5: Store BOT message
        yield db_1.prisma.message.create({
            data: {
                userId: interview.userId,
                interviewId: interview.id,
                sender: prisma_1.Sender.BOT,
                text: JSON.stringify(nextQ),
            },
        });
        console.log(isFirstQuestion
            ? "FIRST INTERVIEW QUESTION GENERATED"
            : "NEXT INTERVIEW QUESTION", nextQ);
        return res.json({
            message: isFirstQuestion
                ? "First interview question generated"
                : "Next interview question generated",
            question: nextQ,
            countSoFar: countedQuestions.length + (nextQ.count ? 1 : 0),
        });
    }
    catch (err) {
        console.error("❌ Interview error:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
});
exports.handleInterviewMessage = handleInterviewMessage;
const getInterviewMessages = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const interviewId = parseInt(req.params.interviewId, 10);
        if (!interviewId) {
            return res
                .status(400)
                .json({ message: "Missing or invalid interviewId" });
        }
        // ✅ Check interview exists
        const interview = yield db_1.prisma.interview.findUnique({
            where: { id: interviewId },
            select: { id: true },
        });
        if (!interview) {
            return res.status(404).json({ message: "Interview not found" });
        }
        // ✅ Fetch all messages
        const messages = yield db_1.prisma.message.findMany({
            where: { interviewId },
            orderBy: { id: "asc" }, // chronological
            select: {
                id: true,
                text: true,
                sender: true,
                createdAt: true,
            },
        });
        if (messages.length === 0) {
            // ✅ No messages yet
            return res.json({
                message: "Starting your interview, please wait...",
                empty: true,
            });
        }
        return res.json(messages);
    }
    catch (err) {
        console.error("❌ Error fetching messages:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
});
exports.getInterviewMessages = getInterviewMessages;
