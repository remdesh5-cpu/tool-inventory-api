import { Router } from "express";
import {
  getLocations, getLocationById, createLocationController,
  updateLocationController, deleteLocationController
} from "../controllers/locationController.js";
import { createLocationValidation, updateLocationValidation } from "../validators/dictionaryValidators.js";
import { idValidation } from "../validators/commonValidators.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", getLocations);
router.get("/:id", idValidation, validateRequest, getLocationById);

router.post("/", requireAuth, requireRole("admin"), createLocationValidation, validateRequest, createLocationController);
router.patch("/:id", requireAuth, requireRole("admin"), updateLocationValidation, validateRequest, updateLocationController);
router.delete("/:id", requireAuth, requireRole("admin"), idValidation, validateRequest, deleteLocationController);

export default router;
