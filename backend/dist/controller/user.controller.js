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
exports.logout = exports.login = exports.signup = void 0;
const db_1 = require("../lib/db"); // adjust path to your prisma client
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const auth_1 = require("../middleware/auth");
const prisma_1 = require("../../generated/prisma");
const ADMIN_SECRET = process.env.ADMIN_SECRET || "supersecret"; // set in .env
// ✅ Signup
const signup = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email, password, adminSecret } = req.body;
        if (!email || !password) {
            return res
                .status(400)
                .json({ message: "Email and password are required" });
        }
        // Check if user already exists
        const existingUser = yield db_1.prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }
        // Hash password
        const hashedPassword = yield bcryptjs_1.default.hash(password, 10);
        // Role assignment
        let role = prisma_1.Role.CANDIDATE;
        if (adminSecret && adminSecret === ADMIN_SECRET) {
            role = prisma_1.Role.INTERVIEWER;
        }
        // Create user
        const user = yield db_1.prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                role,
            },
        });
        // Create token
        const token = (0, auth_1.createToken)({
            userId: user.id,
            email: user.email,
            role: user.role,
        });
        // Send as cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
        });
        return res.status(201).json({
            message: "Signup successful",
            user: { id: user.id, email: user.email, role: user.role },
        });
    }
    catch (err) {
        console.error("Signup error:", err);
        return res.status(500).json({ message: "Something went wrong" });
    }
});
exports.signup = signup;
// ✅ Login
const login = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res
                .status(400)
                .json({ message: "Email and password are required" });
        }
        const user = yield db_1.prisma.user.findUnique({ where: { email } });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        const validPassword = yield bcryptjs_1.default.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        const token = (0, auth_1.createToken)({
            userId: user.id,
            email: user.email,
            role: user.role,
        });
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            maxAge: 365 * 24 * 60 * 60 * 1000,
        });
        return res.json({
            message: "Login successful",
            user: { id: user.id, email: user.email, role: user.role },
        });
    }
    catch (err) {
        console.error("Login error:", err);
        return res.status(500).json({ message: "Something went wrong" });
    }
});
exports.login = login;
// ✅ Logout
const logout = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    res.clearCookie("token");
    return res.json({ message: "Logged out successfully" });
});
exports.logout = logout;
