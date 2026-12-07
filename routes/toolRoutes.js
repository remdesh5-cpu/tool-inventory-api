import { Router } from "express";
import {
  getTools, getToolById, createToolController, updateToolController, deleteToolController
} from "../controllers/toolController.js";
import {
  toolListValidation, createToolValidation, updateToolValidation
} from "../validators/toolValidators.js";
import { idValidation } from "../validators/commonValidators.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

// Чтение каталога доступно гостю
router.get("/", toolListValidation, validateRequest, getTools);
router.get("/:id", idValidation, validateRequest, getToolById);

// Порядок: authentication -> role -> validation -> controller
router.post("/", requireAuth, requireRole("admin"), createToolValidation, validateRequest, createToolController);
router.patch("/:id", requireAuth, requireRole("admin"), updateToolValidation, validateRequest, updateToolController);
router.delete("/:id", requireAuth, requireRole("admin"), idValidation, validateRequest, deleteToolController);

export default router;
