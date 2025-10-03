"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const resume_controller_1 = require("../controller/resume.controller");
const auth_1 = require("../middleware/auth");
const uploadFile_1 = require("../utils/uploadFile");
const resumeRouter = (0, express_1.Router)();
resumeRouter.post("/upload", auth_1.isAuthenticated, uploadFile_1.uploadResume, resume_controller_1.handleResumeUpload);
exports.default = resumeRouter;
