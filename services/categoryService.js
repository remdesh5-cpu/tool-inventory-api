import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";

// _count: сколько инструментов в категории
export async function getAllCategories() {
  return prisma.category.findMany({
    select: { id: true, name: true, _count: { select: { tools: true } } },
    orderBy: { id: "asc" }
  });
}

export async function findCategoryById(id) {
  return prisma.category.findUnique({
    where: { id },
    include: {
      tools: { select: { id: true, name: true, version: true, licenseType: true }, orderBy: { id: "asc" } }
    }
  });
}

export async function createCategory({ name }) {
  return prisma.category.create({ data: { name } });
}

export async function updateCategoryById(id, { name }) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) return null;
  return prisma.category.update({ where: { id }, data: { name } });
}

export async function deleteCategoryById(id) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) return null;

  const count = await prisma.tool.count({ where: { categoryId: id } });
  if (count > 0) {
    throw new AppError("Category contains tools and cannot be deleted", 409);
  }
  return prisma.category.delete({ where: { id } });
}
