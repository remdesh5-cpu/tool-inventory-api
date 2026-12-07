import { body, checkExact } from "express-validator";

export const assistantValidation = [
  body("query")
    .isString().withMessage("query must be a string").bail()
    .trim()
    .isLength({ min: 3, max: 500 }).withMessage("query length must be 3..500"),
  checkExact([], { locations: ["body"], message: "Unknown field" })
];
