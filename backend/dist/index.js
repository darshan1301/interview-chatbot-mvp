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
const express_1 = __importDefault(require("express"));
const dotenv_1 = __importDefault(require("dotenv"));
const cors_1 = __importDefault(require("cors"));
const morgan_1 = __importDefault(require("morgan"));
const user_route_1 = __importDefault(require("./routes/user.route"));
const resume_route_1 = __importDefault(require("./routes/resume.route"));
const interview_route_1 = __importDefault(require("./routes/interview.route"));
const db_1 = require("./lib/db");
dotenv_1.default.config();
const app = (0, express_1.default)();
const port = process.env.PORT || 5000;
// Middleware
app.use((0, cors_1.default)({
    origin: true,
    credentials: true,
}));
app.use(express_1.default.json({ limit: "1mb" }));
app.use((0, morgan_1.default)("dev"));
app.get("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    //include questions and answers
    let data = yield db_1.prisma.interview.findUnique({
        where: { id: Number(req.params.id) },
        include: { messages: true },
    });
    res.json(data);
}));
app.use("/api/user", user_route_1.default);
app.use("/api/resume", resume_route_1.default);
app.use("/api/interview", interview_route_1.default);
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});
