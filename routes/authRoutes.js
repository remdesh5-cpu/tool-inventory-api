import { Router } from "express";
import { register, login, getCurrentUser } from "../controllers/authController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { registerValidation, loginValidation } from "../validators/authValidators.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { loginLimiter } from "../middleware/rateLimiters.js";

const router = Router();

router.post("/register", registerValidation, validateRequest, register);
router.post("/login", loginLimiter, loginValidation, validateRequest, login);
router.get("/me", requireAuth, getCurrentUser);

export default router;
