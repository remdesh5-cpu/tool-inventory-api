import { body, checkExact } from "express-validator";

export const registerValidation = [
  body("name")
    .isString().withMessage("name must be a string").bail()
    .trim()
    .isLength({ min: 1, max: 100 }).withMessage("name length must be 1..100"),
  body("email")
    .isString().withMessage("email must be a string").bail()
    .trim().toLowerCase()
    .isEmail().withMessage("email is invalid")
    .isLength({ max: 150 }).withMessage("email is too long"),
  body("password")
    .isString().withMessage("password must be a string").bail()
    // верхний предел защищает от дорогого хеширования огромных строк
    .isLength({ min: 8, max: 128 }).withMessage("password length must be 8..128")
  // поле role намеренно не описано и не попадает в req.validated:
  // роль при регистрации всегда user. Лишние поля отбрасываются.
];

export const loginValidation = [
  body("email")
    .isString().withMessage("email must be a string").bail()
    .trim().toLowerCase()
    .isEmail().withMessage("email is invalid"),
  body("password")
    .isString().withMessage("password must be a string").bail()
    .isLength({ min: 1, max: 128 }).withMessage("password is required"),
  checkExact([], { locations: ["body"], message: "Unknown field" })
];
