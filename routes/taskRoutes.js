import { Router } from "express";
import {
  getTasks, getTaskById, createTaskController, updateTaskController,
  deleteTaskController, linkToolController, unlinkToolController
} from "../controllers/taskController.js";
import {
  taskListValidation, createTaskValidation, updateTaskValidation,
  linkToolValidation, unlinkToolValidation
} from "../validators/taskValidators.js";
import { idValidation } from "../validators/commonValidators.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();
const admin = [requireAuth, requireRole("admin")];

// Подбор инструментов под задачу доступен гостю
router.get("/", taskListValidation, validateRequest, getTasks);
router.get("/:id", idValidation, validateRequest, getTaskById);

router.post("/", ...admin, createTaskValidation, validateRequest, createTaskController);
router.patch("/:id", ...admin, updateTaskValidation, validateRequest, updateTaskController);
router.delete("/:id", ...admin, idValidation, validateRequest, deleteTaskController);

// Состав инструментов задачи
router.post("/:id/tools", ...admin, linkToolValidation, validateRequest, linkToolController);
router.delete("/:id/tools/:toolId", ...admin, unlinkToolValidation, validateRequest, unlinkToolController);

export default router;
