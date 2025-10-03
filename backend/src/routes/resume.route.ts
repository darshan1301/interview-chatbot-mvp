import { Router } from "express";
import { handleResumeUpload } from "../controller/resume.controller";
import { isAuthenticated } from "../middleware/auth";
import { uploadResume } from "../utils/uploadFile";

const resumeRouter = Router();

resumeRouter.post("/upload", isAuthenticated, uploadResume, handleResumeUpload);
export default resumeRouter;
