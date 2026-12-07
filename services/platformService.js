import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";

export async function getAllPlatforms() {
  return prisma.platform.findMany({
    select: { id: true, name: true, description: true, _count: { select: { tools: true } } },
    orderBy: { id: "asc" }
  });
}

export async function findPlatformById(id) {
  return prisma.platform.findUnique({
    where: { id },
    include: {
      tools: { select: { id: true, name: true, version: true, licenseType: true }, orderBy: { id: "asc" } }
    }
  });
}

export async function createPlatform({ name, description }) {
  return prisma.platform.create({ data: { name, description: description ?? null } });
}

export async function updatePlatformById(id, changes) {
  const existing = await prisma.platform.findUnique({ where: { id } });
  if (!existing) return null;
  return prisma.platform.update({ where: { id }, data: changes });
}

export async function deletePlatformById(id) {
  const existing = await prisma.platform.findUnique({ where: { id } });
  if (!existing) return null;

  const count = await prisma.tool.count({ where: { platformId: id } });
  if (count > 0) {
    throw new AppError("Platform has tools and cannot be deleted", 409);
  }
  return prisma.platform.delete({ where: { id } });
}
