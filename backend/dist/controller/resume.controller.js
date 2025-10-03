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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleResumeUpload = void 0;
const fs_1 = __importDefault(require("fs"));
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const openai_1 = __importDefault(require("openai"));
const db_1 = require("../lib/db");
const prisma_1 = require("../../generated/prisma");
const client = new openai_1.default({ apiKey: process.env.OPENAI_API_KEY });
/**
 * Upload a resume, extract candidate info, and create interview entry
 */
const handleResumeUpload = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }
        const filePath = path_1.default.resolve(req.file.path);
        // ✅ Upload file to OpenAI
        const file = yield client.files.create({
            file: fs_1.default.createReadStream(filePath),
            purpose: "user_data",
        });
        // cleanup uploaded file
        yield promises_1.default.unlink(filePath);
        // ✅ Ask OpenAI to parse resume
        const response = yield client.responses.create({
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
        let rawText = (_a = response.output_text) === null || _a === void 0 ? void 0 : _a.trim();
        if (rawText === null || rawText === void 0 ? void 0 : rawText.startsWith("```")) {
            rawText = rawText.replace(/```(json)?/g, "").trim();
        }
        console.log("LLM raw:", rawText);
        let parsed = {};
        try {
            parsed = JSON.parse(rawText || "{}");
        }
        catch (_c) {
            return res
                .status(500)
                .json({ message: "Failed to parse resume fields", raw: rawText });
        }
        // ✅ Validate required fields
        const required = ["name", "email", "phone"];
        const missing = required.filter((f) => !parsed[f]);
        if (missing.length > 0) {
            return res.status(400).json({ message: "Missing fields", missing });
        }
        // ✅ Find current logged-in user
        const user = yield db_1.prisma.user.findUnique({
            where: { id: (_b = req.user) === null || _b === void 0 ? void 0 : _b.userId },
        });
        if (!user) {
            return res.status(404).json({ message: "No logged-in user found" });
        }
        // ✅ Check if this user already has an interview
        const existingInterview = yield db_1.prisma.interview.findFirst({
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
        const interview = yield db_1.prisma.interview.create({
            data: {
                userId: user.id,
                candidate: {
                    name: parsed.name,
                    email: parsed.email,
                    phone: parsed.phone,
                },
                status: prisma_1.InterviewStatus.PENDING,
            },
        });
        return res.json({
            message: "Resume parsed and interview created successfully",
            interviewId: interview.id,
            candidate: parsed,
        });
    }
    catch (err) {
        console.error("❌ Resume upload error:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
});
exports.handleResumeUpload = handleResumeUpload;
