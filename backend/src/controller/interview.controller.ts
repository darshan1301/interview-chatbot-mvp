import { Request, Response } from "express";
import { prisma } from "../lib/db";
import { generateInterviewQuestions } from "../utils/generator.openai";
import { InterviewStatus, Sender } from "../../generated/prisma";
import { BaseQuestion } from "../utils/types";

export const handleInterviewMessage = async (req: Request, res: Response) => {
  try {
    const { text } = req.body;
    const interviewId = parseInt(req.params.interviewId, 10);

    if (!interviewId || !text) {
      return res.status(400).json({ message: "Missing interviewId or text" });
    }

    const normalizedText = text.trim().toLowerCase();

    // ✅ Check interview exists
    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: { user: true, messages: true },
    });

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    // ✅ Step 1: Save candidate’s message
    await prisma.message.create({
      data: {
        userId: interview.userId,
        interviewId: interview.id,
        sender: Sender.CANDIDATE,
        text,
      },
    });

    // ✅ Step 2: Count already asked questions
    const askedQuestions: BaseQuestion[] = interview.messages
      .filter((m) => m.sender === Sender.BOT)
      .map((m) => {
        try {
          return JSON.parse(m.text) as BaseQuestion;
        } catch {
          return null;
        }
      })
      .filter((q): q is BaseQuestion => q !== null);

    const countedQuestions = askedQuestions.filter((q) => q.count !== false);

    // ✅ If already completed
    if (countedQuestions.length >= 6) {
      await prisma.interview.update({
        where: { id: interview.id },
        data: { status: InterviewStatus.COMPLETED },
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
    const nextQ = await generateInterviewQuestions(askedQuestions);

    if (!nextQ) {
      console.error("❌ Failed to generate next question");
      return res.status(500).json({ message: "Failed to generate question" });
    }

    if (nextQ.count === undefined) {
      nextQ.count = true;
    }

    // ✅ Step 5: Store BOT message
    await prisma.message.create({
      data: {
        userId: interview.userId,
        interviewId: interview.id,
        sender: Sender.BOT,
        text: JSON.stringify(nextQ),
      },
    });

    console.log(
      isFirstQuestion
        ? "FIRST INTERVIEW QUESTION GENERATED"
        : "NEXT INTERVIEW QUESTION",
      nextQ
    );

    return res.json({
      message: isFirstQuestion
        ? "First interview question generated"
        : "Next interview question generated",

      candidateMessage: {
        id: Date.now(), // temp client-side ID (or return prisma id if you want real one)
        text,
        sender: "CANDIDATE",
        createdAt: new Date().toISOString(),
      },

      botMessage: {
        id: Date.now() + 1, // or prisma id
        text: nextQ, // 👈 already parsed object
        sender: "BOT",
        createdAt: new Date().toISOString(),
      },

      countSoFar: countedQuestions.length + (nextQ.count ? 1 : 0),
    });
  } catch (err) {
    console.error("❌ Interview error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getInterviewMessages = async (req: Request, res: Response) => {
  try {
    const interviewId = parseInt(req.params.interviewId, 10);

    if (!interviewId) {
      return res
        .status(400)
        .json({ message: "Missing or invalid interviewId" });
    }

    // ✅ Check interview exists
    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
      select: { id: true },
    });

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    // ✅ Fetch all messages
    const messages = await prisma.message.findMany({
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

    const parsedMessages = messages.map((m) => {
      if (m.sender === Sender.BOT) {
        try {
          return { ...m, text: JSON.parse(m.text) };
        } catch {
          return m; // if parsing fails, keep original
        }
      }
      return m;
    });

    return res.json(parsedMessages);
  } catch (err) {
    console.error("❌ Error fetching messages:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};
