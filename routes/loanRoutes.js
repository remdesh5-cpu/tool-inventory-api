import { Router } from "express";
import {
  createLoanController, returnLoanController, getMyLoans, getMyLoan, getLoans, getLoanById
} from "../controllers/loanController.js";
import {
  createLoanValidation, loanListValidation, myLoanListValidation, loanIdValidation
} from "../validators/loanValidators.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

// Все операции с выдачами требуют входа
router.use(requireAuth);

// Свои выдачи (ДО "/:id", иначе "my" будет принято за id)
router.get("/my", myLoanListValidation, validateRequest, getMyLoans);
router.get("/my/:id", loanIdValidation, validateRequest, getMyLoan);

// Взять инструмент: владелец = req.user.id
router.post("/", createLoanValidation, validateRequest, createLoanController);

// Вернуть: владелец выдачи или admin (проверка в сервисе)
router.patch("/:id/return", loanIdValidation, validateRequest, returnLoanController);

// Чужие выдачи — только admin
router.get("/", requireRole("admin"), loanListValidation, validateRequest, getLoans);
router.get("/:id", requireRole("admin"), loanIdValidation, validateRequest, getLoanById);

export default router;
