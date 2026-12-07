import {
  getAllPlatforms, findPlatformById, createPlatform, updatePlatformById, deletePlatformById
} from "../services/platformService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getPlatforms = asyncHandler(async (req, res) => {
  res.json(await getAllPlatforms());
});

export const getPlatformById = asyncHandler(async (req, res) => {
  const platform = await findPlatformById(req.validated.id);
  if (!platform) throw new AppError("Platform not found", 404);
  res.json(platform);
});

export const createPlatformController = asyncHandler(async (req, res) => {
  res.status(201).json(await createPlatform(req.validated));
});

export const updatePlatformController = asyncHandler(async (req, res) => {
  const { id, name, description } = req.validated;
  const changes = {};
  if (name !== undefined) changes.name = name;
  if (description !== undefined) changes.description = description;

  const platform = await updatePlatformById(id, changes);
  if (!platform) throw new AppError("Platform not found", 404);
  res.json(platform);
});

export const deletePlatformController = asyncHandler(async (req, res) => {
  const platform = await deletePlatformById(req.validated.id);
  if (!platform) throw new AppError("Platform not found", 404);
  res.json(platform);
});
