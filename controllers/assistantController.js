import { recommendTools, isAiEnabled } from "../services/assistantService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getStatus = (req, res) => res.json({ enabled: isAiEnabled() });

export const recommend = asyncHandler(async (req, res) => {
  res.json(await recommendTools(req.validated.query));
});
