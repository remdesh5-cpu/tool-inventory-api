import { body, checkExact } from "express-validator";
import { idParam } from "./commonValidators.js";

const nameRule = (chain) =>
  chain.isString().withMessage("name must be a string").bail()
    .trim().isLength({ min: 2, max: 100 }).withMessage("name length must be 2..100");

const descRule = (chain) =>
  chain.optional({ values: "null" })
    .isString().withMessage("description must be a string or null").bail()
    .isLength({ max: 255 }).withMessage("description must be at most 255 characters");

const unknown = checkExact([], { platforms: ["body"], message: "Unknown field" });

// ---- категории ----
export const createCategoryValidation = [nameRule(body("name")), unknown];
export const updateCategoryValidation = [idParam, nameRule(body("name")), unknown];

// ---- места хранения ----
export const createPlatformValidation = [nameRule(body("name")), descRule(body("description")), unknown];
export const updatePlatformValidation = [
  idParam,
  nameRule(body("name").optional()),
  descRule(body("description")),
  body().custom((value, { req }) => {
    if (req.body?.name === undefined && req.body?.description === undefined) {
      throw new Error("Provide at least one field: name, description");
    }
    return true;
  }),
  unknown
];
