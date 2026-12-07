import { Router } from "express";
import {
  getPlatforms, getPlatformById, createPlatformController,
  updatePlatformController, deletePlatformController
} from "../controllers/platformController.js";
import { createPlatformValidation, updatePlatformValidation } from "../validators/dictionaryValidators.js";
import { idValidation } from "../validators/commonValidators.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", getPlatforms);
router.get("/:id", idValidation, validateRequest, getPlatformById);

router.post("/", requireAuth, requireRole("admin"), createPlatformValidation, validateRequest, createPlatformController);
router.patch("/:id", requireAuth, requireRole("admin"), updatePlatformValidation, validateRequest, updatePlatformController);
router.delete("/:id", requireAuth, requireRole("admin"), idValidation, validateRequest, deletePlatformController);

export default router;
