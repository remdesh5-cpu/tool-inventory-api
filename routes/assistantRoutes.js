import { Router } from "express";
import { getStatus, recommend } from "../controllers/assistantController.js";
import { assistantValidation } from "../validators/assistantValidators.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { assistantLimiter } from "../middleware/rateLimiters.js";

const router = Router();

// Включён ли помощник (нужно frontend, чтобы показать блок)
router.get("/status", getStatus);

// Только для вошедших, с жёстким лимитом: каждый запрос стоит денег
router.post("/", requireAuth, assistantLimiter, assistantValidation, validateRequest, recommend);

export default router;
