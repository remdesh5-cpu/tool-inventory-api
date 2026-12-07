import {
  createLoan, returnLoan, findLoansByUser, findOwnLoan, findAllLoans, findLoanById
} from "../services/loanService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// POST /api/loans — владелец выдачи = req.user.id (из JWT), не из body
export const createLoanController = asyncHandler(async (req, res) => {
  const { toolId, dueDate, note } = req.validated;
  res.status(201).json(await createLoan(req.user.id, { toolId, dueDate, note }));
});

// PATCH /api/loans/:id/return
export const returnLoanController = asyncHandler(async (req, res) => {
  res.json(await returnLoan(req.validated.id, req.user));
});

// GET /api/loans/my
export const getMyLoans = asyncHandler(async (req, res) => {
  res.json(await findLoansByUser(req.user.id, { active: req.validated.active }));
});

// GET /api/loans/my/:id — чужая и несуществующая выдача дают одинаковый 404
export const getMyLoan = asyncHandler(async (req, res) => {
  const loan = await findOwnLoan(req.validated.id, req.user.id);
  if (!loan) throw new AppError("Loan not found", 404);
  res.json(loan);
});

// GET /api/loans (admin)
export const getLoans = asyncHandler(async (req, res) => {
  const { active, toolId, userId } = req.validated;
  res.json(await findAllLoans({ active, toolId, userId }));
});

// GET /api/loans/:id (admin)
export const getLoanById = asyncHandler(async (req, res) => {
  const loan = await findLoanById(req.validated.id);
  if (!loan) throw new AppError("Loan not found", 404);
  res.json(loan);
});
