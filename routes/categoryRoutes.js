import { Router } from "express";
import {
  getCategories, getCategoryById, createCategoryController,
  updateCategoryController, deleteCategoryController
} from "../controllers/categoryController.js";
import { createCategoryValidation, updateCategoryValidation } from "../validators/dictionaryValidators.js";
import { idValidation } from "../validators/commonValidators.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", getCategories);
router.get("/:id", idValidation, validateRequest, getCategoryById);

router.post("/", requireAuth, requireRole("admin"), createCategoryValidation, validateRequest, createCategoryController);
router.patch("/:id", requireAuth, requireRole("admin"), updateCategoryValidation, validateRequest, updateCategoryController);
router.delete("/:id", requireAuth, requireRole("admin"), idValidation, validateRequest, deleteCategoryController);

export default router;
