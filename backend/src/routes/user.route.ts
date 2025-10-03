import { Request, Response, Router } from "express";
import { signup, login, logout } from "../controller/user.controller";
import { isAuthenticated } from "../middleware/auth";

const userRouter = Router();

userRouter.post("/signup", signup);
userRouter.post("/login", login);
userRouter.post("/logout", logout);
userRouter.get("/me", isAuthenticated, (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  res.json({
    user: {
      id: req.user.userId,
      email: req.user.email, // or `req.user.email` depending on payload
      role: req.user.role,
    },
  });
});

export default userRouter;
