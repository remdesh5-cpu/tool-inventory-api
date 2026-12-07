import { body, checkExact, query } from "express-validator";
import { idParam } from "./commonValidators.js";

export const LICENSE_TYPES = ["free", "open_source", "freemium", "paid"];
export const TOOL_STATUSES = ["active", "deprecated"];

const name = (c) => c.isString().withMessage("name must be a string").bail()
  .trim().isLength({ min: 2, max: 150 }).withMessage("name length must be 2..150");
const description = (c) => c.optional({ values: "null" })
  .isString().withMessage("description must be a string or null").bail()
  .isLength({ max: 1000 }).withMessage("description must be at most 1000 characters");
const website = (c) => c.optional({ values: "null" })
  .isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage("website must be http(s) URL")
  .isLength({ max: 255 }).withMessage("website is too long");
const version = (c) => c.optional({ values: "null" })
  .isString().withMessage("version must be a string or null").bail()
  .isLength({ max: 50 }).withMessage("version must be at most 50 characters");
const license = (c) => c.isIn(LICENSE_TYPES).withMessage(`licenseType must be one of: ${LICENSE_TYPES.join(", ")}`);
const seats = (c) => c.optional({ values: "null" })
  .isInt({ min: 1, max: 100000 }).withMessage("seatsTotal must be a positive integer or null").toInt();
const status = (c) => c.isIn(TOOL_STATUSES).withMessage(`status must be one of: ${TOOL_STATUSES.join(", ")}`);
const fk = (c, f) => c.isInt({ min: 1 }).withMessage(`${f} must be a positive integer`).toInt();
const unknown = checkExact([], { locations: ["body"], message: "Unknown field" });

export const toolListValidation = [
  query("licenseType").optional().isIn(LICENSE_TYPES).withMessage(`licenseType must be one of: ${LICENSE_TYPES.join(", ")}`),
  query("categoryId").optional().isInt({ min: 1 }).withMessage("categoryId must be a positive integer").toInt(),
  query("platformId").optional().isInt({ min: 1 }).withMessage("platformId must be a positive integer").toInt(),
  query("search").optional().isString().trim().isLength({ max: 100 }).withMessage("search is too long")
];

export const createToolValidation = [
  name(body("name")),
  fk(body("categoryId"), "categoryId"),
  fk(body("platformId"), "platformId"),
  description(body("description")),
  website(body("website")),
  version(body("version")),
  license(body("licenseType").optional()),
  seats(body("seatsTotal")),
  status(body("status").optional()),
  unknown
];

export const updateToolValidation = [
  idParam,
  name(body("name").optional()),
  fk(body("categoryId").optional(), "categoryId"),
  fk(body("platformId").optional(), "platformId"),
  description(body("description")),
  website(body("website")),
  version(body("version")),
  license(body("licenseType").optional()),
  seats(body("seatsTotal")),
  status(body("status").optional()),
  body().custom((v, { req }) => {
    const fields = ["name", "categoryId", "platformId", "description", "website", "version", "licenseType", "seatsTotal", "status"];
    if (!fields.some((f) => req.body?.[f] !== undefined)) {
      throw new Error(`Provide at least one field: ${fields.join(", ")}`);
    }
    return true;
  }),
  unknown
];
