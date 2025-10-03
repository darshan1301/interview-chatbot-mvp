import { Request, Response } from "express";
import fs from "fs";
import fsPromises from "fs/promises";
import path from "path";
import OpenAI from "openai";
import { prisma } from "../lib/db";
import { InterviewStatus } from "../../generated/prisma";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Upload a resume, extract candidate info, and create interview entry
 */
export const handleResumeUpload = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const filePath = path.resolve(req.file.path);

    // ✅ Upload file to OpenAI
    const file = await client.files.create({
      file: fs.createReadStream(filePath),
      purpose: "user_data",
    });

    // cleanup uploaded file
    await fsPromises.unlink(filePath);

    // ✅ Ask OpenAI to parse resume
    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "user",
          content: [
            { type: "input_file", file_id: file.id },
            {
              type: "input_text",
              text: `Extract candidate details. Respond strictly in JSON:
{"name":"...","email":"...","phone":"..."}
              `,
            },
          ],
        },
      ],
    });

    let rawText = response.output_text?.trim();

    if (rawText?.startsWith("```")) {
      rawText = rawText.replace(/```(json)?/g, "").trim();
    }
    console.log("LLM raw:", rawText);

    let parsed: { name?: string; email?: string; phone?: string } = {};
    try {
      parsed = JSON.parse(rawText || "{}");
    } catch {
      return res
        .status(500)
        .json({ message: "Failed to parse resume fields", raw: rawText });
    }

    // ✅ Validate required fields
    const required: (keyof typeof parsed)[] = ["name", "email", "phone"];
    const missing = required.filter((f) => !parsed[f]);
    if (missing.length > 0) {
      return res.status(400).json({ message: "Missing fields", missing });
    }

    // ✅ Find current logged-in user
    const user = await prisma.user.findUnique({
      where: { id: req.user?.userId },
    });

    if (!user) {
      return res.status(404).json({ message: "No logged-in user found" });
    }

    // ✅ Check if this user already has an interview
    const existingInterview = await prisma.interview.findFirst({
      where: { userId: user.id },
    });

    if (existingInterview) {
      return res.status(200).json({
        status: existingInterview.status,
        message: "You already have an interview scheduled",
        interviewId: existingInterview.id,
      });
    }

    // ✅ Create interview record with candidate details
    const interview = await prisma.interview.create({
      data: {
        userId: user.id,
        candidate: {
          name: parsed.name,
          email: parsed.email,
          phone: parsed.phone,
        },
        status: InterviewStatus.PENDING,
      },
    });

    return res.json({
      message: "Resume parsed and interview created successfully",
      interviewId: interview.id,
      candidate: parsed,
    });
  } catch (err) {
    console.error("❌ Resume upload error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};
