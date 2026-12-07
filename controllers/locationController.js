import {
  getAllLocations, findLocationById, createLocation, updateLocationById, deleteLocationById
} from "../services/locationService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getLocations = asyncHandler(async (req, res) => {
  res.json(await getAllLocations());
});

export const getLocationById = asyncHandler(async (req, res) => {
  const location = await findLocationById(req.validated.id);
  if (!location) throw new AppError("Location not found", 404);
  res.json(location);
});

export const createLocationController = asyncHandler(async (req, res) => {
  res.status(201).json(await createLocation(req.validated));
});

export const updateLocationController = asyncHandler(async (req, res) => {
  const { id, name, description } = req.validated;
  const changes = {};
  if (name !== undefined) changes.name = name;
  if (description !== undefined) changes.description = description;

  const location = await updateLocationById(id, changes);
  if (!location) throw new AppError("Location not found", 404);
  res.json(location);
});

export const deleteLocationController = asyncHandler(async (req, res) => {
  const location = await deleteLocationById(req.validated.id);
  if (!location) throw new AppError("Location not found", 404);
  res.json(location);
});
