import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import { withAvailability } from "../utils/availability.js";

// READ: список с фильтрами; вложенный select связанных сущностей
export async function getAllTools({ licenseType, categoryId, platformId, search }) {
  const where = {};
  if (licenseType) where.licenseType = licenseType;
  if (categoryId) where.categoryId = categoryId;
  if (platformId) where.platformId = platformId;
  if (search) where.name = { contains: search, mode: "insensitive" };

  const tools = await prisma.tool.findMany({
    where,
    select: {
      id: true, name: true, version: true, licenseType: true, status: true,
      seatsTotal: true, seatsUsed: true,
      category: { select: { id: true, name: true } },
      platform: { select: { id: true, name: true } }
    },
    orderBy: { id: "asc" }
  });
  return tools.map(withAvailability);
}

// READ: один инструмент + категория + платформа + задачи + кто держит лицензии
export async function findToolById(id) {
  const tool = await prisma.tool.findUnique({
    where: { id },
    include: {
      category: true,
      platform: true,
      tasks: { select: { isRequired: true, note: true, task: { select: { id: true, name: true } } } },
      loans: {
        where: { returnedAt: null },
        select: { id: true, issuedAt: true, dueDate: true, user: { select: { id: true, name: true } } }
      }
    }
  });
  return tool && withAvailability(tool);
}

export async function createTool(data) {
  const tool = await prisma.tool.create({ data, include: { category: true, platform: true } });
  return withAvailability(tool);
}

export async function updateToolById(id, changes) {
  const existing = await prisma.tool.findUnique({ where: { id } });
  if (!existing) return null;

  // Нельзя уменьшить число лицензий ниже числа выданных
  if (changes.seatsTotal != null && changes.seatsTotal < existing.seatsUsed) {
    throw new AppError(`Licenses in use: ${existing.seatsUsed}. Return them first`, 409);
  }

  const tool = await prisma.tool.update({
    where: { id },
    data: changes,
    include: { category: true, platform: true }
  });
  return withAvailability(tool);
}

export async function deleteToolById(id) {
  const existing = await prisma.tool.findUnique({ where: { id } });
  if (!existing) return null;

  // История выдач сохраняется: удалять инструмент с выдачами нельзя
  const loansCount = await prisma.loan.count({ where: { toolId: id } });
  if (loansCount > 0) {
    throw new AppError("Tool has license history and cannot be deleted", 409);
  }
  return prisma.tool.delete({ where: { id } });
}
