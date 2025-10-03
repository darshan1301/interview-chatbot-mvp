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
exports.Difficulty = void 0;
exports.generateInterviewQuestions = generateInterviewQuestions;
const openai_1 = __importDefault(require("openai"));
const dotenv_1 = __importDefault(require("dotenv"));
const zod_1 = require("openai/helpers/zod");
const v3_1 = require("zod/v3");
dotenv_1.default.config();
const openai = new openai_1.default({ apiKey: process.env.OPENAI_API_KEY });
exports.Difficulty = {
    EASY: "easy",
    MEDIUM: "medium",
    HARD: "hard",
};
const QuestionSchema = v3_1.z.object({
    id: v3_1.z.number(),
    text: v3_1.z.string(),
    difficulty: v3_1.z.enum(["easy", "medium", "hard"]),
    type: v3_1.z.enum(["opinion"]),
    count: v3_1.z.boolean().optional(),
});
function generateInterviewQuestions(opts) {
    return __awaiter(this, void 0, void 0, function* () {
        const { candidateInfo, askedQuestions = [] } = opts;
        // ✅ Step 1: check candidate info first
        if (!(candidateInfo === null || candidateInfo === void 0 ? void 0 : candidateInfo.name) || !(candidateInfo === null || candidateInfo === void 0 ? void 0 : candidateInfo.email) || !(candidateInfo === null || candidateInfo === void 0 ? void 0 : candidateInfo.phone)) {
            return {
                text: "Before we begin, please provide your full name, email, and phone number.",
                difficulty: exports.Difficulty.EASY,
                type: "opinion",
                count: false,
            };
        }
        try {
            // ✅ Only include context if we actually have askedQuestions
            const userContent = askedQuestions && askedQuestions.length > 0
                ? `Previously asked questions:\n${askedQuestions
                    .map((q) => `- (${q.difficulty}/${q.type}) ${q.text}`)
                    .join("\n")}\n\nNow generate 1 new question.`
                : `Generate 1 new question.`;
            const completion = yield openai.chat.completions.parse({
                model: "gpt-5-mini-2025-08-07",
                messages: [
                    {
                        role: "system",
                        content: `You are an AI interview assistant. Generate exactly 1 new interview question for a full stack (React/Node) role.
            
            Rules:
            - Avoid repeating or being too similar to previously asked questions (if provided).
            - Maintain a mix of difficulties and types.
            - Questions should be answerable within 1-2 minutes.
            - Use 'mcq' for multiple choice (with exactly 4 options).
            - Use 'opinion' for open-ended.
            `,
                    },
                    {
                        role: "user",
                        content: userContent,
                    },
                ],
                text: {
                    format: (0, zod_1.zodTextFormat)(QuestionSchema, "question"),
                },
            });
            // Directly return the parsed single question
            const question = completion.choices[0].message.parsed;
            return question;
        }
        catch (error) {
            console.error("❌ Error generating question:", error);
            return null;
        }
    });
}
