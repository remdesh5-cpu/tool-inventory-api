import { body, checkExact, query } from "express-validator";
import { idParam } from "./commonValidators.js";

export const createLoanValidation = [
  body("toolId").isInt({ min: 1 }).withMessage("toolId must be a positive integer").toInt(),
  body("dueDate")
    .isISO8601().withMessage("dueDate must be ISO date (YYYY-MM-DD)").bail()
    .toDate()
    .custom((value) => {
      if (value.getTime() <= Date.now()) {
        throw new Error("dueDate must be in the future");
      }
      return true;
    }),
  body("note")
    .optional({ values: "null" })
    .isString().withMessage("note must be a string or null").bail()
    .isLength({ max: 255 }).withMessage("note must be at most 255 characters"),
  // userId из клиента не принимается: владелец берётся из JWT
  checkExact([], { locations: ["body"], message: "Unknown field" })
];

export const loanListValidation = [
  query("active").optional().isBoolean().withMessage("active must be boolean").toBoolean(),
  query("toolId").optional().isInt({ min: 1 }).withMessage("toolId must be a positive integer").toInt(),
  query("userId").optional().isInt({ min: 1 }).withMessage("userId must be a positive integer").toInt()
];

export const myLoanListValidation = [
  query("active").optional().isBoolean().withMessage("active must be boolean").toBoolean()
];

export const loanIdValidation = [idParam];
