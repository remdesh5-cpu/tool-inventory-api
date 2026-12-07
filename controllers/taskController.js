import {
  getAllTasks, findTaskById, createTask, updateTaskById, deleteTaskById,
  addToolToTask, removeToolFromTask
} from "../services/taskService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getTasks = asyncHandler(async (req, res) => res.json(await getAllTasks(req.validated)));

export const getTaskById = asyncHandler(async (req, res) => {
  const task = await findTaskById(req.validated.id);
  if (!task) throw new AppError("Task not found", 404);
  res.json(task);
});

export const createTaskController = asyncHandler(async (req, res) => {
  const { name, description } = req.validated;
  res.status(201).json(await createTask({ name, description: description ?? null }));
});

export const updateTaskController = asyncHandler(async (req, res) => {
  const { id, name, description } = req.validated;
  const changes = {};
  if (name !== undefined) changes.name = name;
  if (description !== undefined) changes.description = description;
  const task = await updateTaskById(id, changes);
  if (!task) throw new AppError("Task not found", 404);
  res.json(task);
});

export const deleteTaskController = asyncHandler(async (req, res) => {
  const task = await deleteTaskById(req.validated.id);
  if (!task) throw new AppError("Task not found", 404);
  res.json(task);
});

export const linkToolController = asyncHandler(async (req, res) => {
  const { id, toolId, isRequired, note } = req.validated;
  res.status(201).json(await addToolToTask(id, { toolId, isRequired, note }));
});

export const unlinkToolController = asyncHandler(async (req, res) => {
  const link = await removeToolFromTask(req.validated.id, req.validated.toolId);
  if (!link) throw new AppError("Link not found", 404);
  res.json(link);
});
