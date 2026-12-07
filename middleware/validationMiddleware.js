import { matchedData, validationResult } from "express-validator";

// Собирает ошибки express-validator и кладёт в req.validated ТОЛЬКО проверенные данные.
// Controller и Service используют req.validated, а не req.body.
export function validateRequest(req, res, next) {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    return res.status(400).json({
      error: "Validation failed",
      details: result.array().map((e) => ({ field: e.path ?? e.param, msg: e.msg }))
    });
  }

  req.validated = matchedData(req, { includeOptionals: true });
  next();
}
