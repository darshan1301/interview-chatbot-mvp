import { Request, Response } from "express";
import { prisma } from "../lib/db"; // adjust path to your prisma client
import bcrypt from "bcryptjs";
import { createToken } from "../middleware/auth";
import { Role } from "../../generated/prisma";

const ADMIN_SECRET = process.env.ADMIN_SECRET || "supersecret"; // set in .env

// ✅ Signup
export const signup = async (req: Request, res: Response) => {
  try {
    const { email, password, adminSecret } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Role assignment
    let role: Role = Role.CANDIDATE;
    if (adminSecret && adminSecret === ADMIN_SECRET) {
      role = Role.INTERVIEWER;
    }

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role,
      },
    });

    // Create token
    const token = createToken({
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
  } catch (err: any) {
    console.error("Signup error:", err);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

// ✅ Login
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = createToken({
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
  } catch (err: any) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

// ✅ Logout
export const logout = async (req: Request, res: Response) => {
  res.clearCookie("token");
  return res.json({ message: "Logged out successfully" });
};
