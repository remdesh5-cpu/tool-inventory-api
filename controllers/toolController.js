import {
  getAllTools, findToolById, createTool, updateToolById, deleteToolById
} from "../services/toolService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// includeOptionals даёт ключи со значением undefined — оставляем только переданные
const onlyDefined = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

export const getTools = asyncHandler(async (req, res) => {
  res.json(await getAllTools(req.validated));
});

export const getToolById = asyncHandler(async (req, res) => {
  const tool = await findToolById(req.validated.id);
  if (!tool) throw new AppError("Tool not found", 404);
  res.json(tool);
});

export const createToolController = asyncHandler(async (req, res) => {
  const tool = await createTool(onlyDefined(req.validated));
  res.status(201).json(tool);
});

export const updateToolController = asyncHandler(async (req, res) => {
  const { id, ...fields } = req.validated;
  const tool = await updateToolById(id, onlyDefined(fields));
  if (!tool) throw new AppError("Tool not found", 404);
  res.json(tool);
});

export const deleteToolController = asyncHandler(async (req, res) => {
  const tool = await deleteToolById(req.validated.id);
  if (!tool) throw new AppError("Tool not found", 404);
  res.json(tool);
});
