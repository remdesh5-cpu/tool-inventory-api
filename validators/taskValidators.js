import { body, checkExact, param, query } from "express-validator";
import { idParam } from "./commonValidators.js";

const name = (c) => c.isString().withMessage("name must be a string").bail()
  .trim().isLength({ min: 2, max: 150 }).withMessage("name length must be 2..150");
const desc = (c) => c.optional({ values: "null" }).isString().withMessage("description must be a string or null").bail()
  .isLength({ max: 500 }).withMessage("description must be at most 500 characters");
const unknown = checkExact([], { locations: ["body"], message: "Unknown field" });

export const taskListValidation = [query("search").optional().isString().trim().isLength({ max: 100 })];
export const createTaskValidation = [name(body("name")), desc(body("description")), unknown];
export const updateTaskValidation = [
  idParam, name(body("name").optional()), desc(body("description")),
  body().custom((v, { req }) => {
    if (req.body?.name === undefined && req.body?.description === undefined) {
      throw new Error("Provide at least one field: name, description");
    }
    return true;
  }),
  unknown
];
export const linkToolValidation = [
  idParam,
  body("toolId").isInt({ min: 1 }).withMessage("toolId must be a positive integer").toInt(),
  body("isRequired").optional().isBoolean().withMessage("isRequired must be boolean").toBoolean(),
  body("note").optional({ values: "null" }).isString().withMessage("note must be a string or null").bail()
    .isLength({ max: 255 }).withMessage("note must be at most 255 characters"),
  unknown
];
export const unlinkToolValidation = [
  idParam,
  param("toolId").isInt({ min: 1 }).withMessage("toolId must be a positive integer").toInt()
];
