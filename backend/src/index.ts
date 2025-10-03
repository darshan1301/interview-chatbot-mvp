import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import morgan from "morgan";
import userRouter from "./routes/user.route";
import resumeRouter from "./routes/resume.route";
import InterviewRouter from "./routes/interview.route";
import { prisma } from "./lib/db";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.get("/:id", async (req, res) => {
  //include questions and answers
  let data = await prisma.interview.findUnique({
    where: { id: Number(req.params.id) },
    include: { messages: true },
  });
  res.json(data);
});

app.use("/api/user", userRouter);
app.use("/api/resume", resumeRouter);
app.use("/api/interview", InterviewRouter);

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
