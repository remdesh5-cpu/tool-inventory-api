import {
  getAllCategories, findCategoryById, createCategory, updateCategoryById, deleteCategoryById
} from "../services/categoryService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getCategories = asyncHandler(async (req, res) => {
  res.json(await getAllCategories());
});

export const getCategoryById = asyncHandler(async (req, res) => {
  const category = await findCategoryById(req.validated.id);
  if (!category) throw new AppError("Category not found", 404);
  res.json(category);
});

export const createCategoryController = asyncHandler(async (req, res) => {
  res.status(201).json(await createCategory(req.validated));
});

export const updateCategoryController = asyncHandler(async (req, res) => {
  const category = await updateCategoryById(req.validated.id, req.validated);
  if (!category) throw new AppError("Category not found", 404);
  res.json(category);
});

export const deleteCategoryController = asyncHandler(async (req, res) => {
  const category = await deleteCategoryById(req.validated.id);
  if (!category) throw new AppError("Category not found", 404);
  res.json(category);
});
