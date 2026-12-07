import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";

export async function getAllLocations() {
  return prisma.location.findMany({
    select: { id: true, name: true, description: true, _count: { select: { tools: true } } },
    orderBy: { id: "asc" }
  });
}

export async function findLocationById(id) {
  return prisma.location.findUnique({
    where: { id },
    include: {
      tools: { select: { id: true, name: true, inventoryNumber: true, status: true }, orderBy: { id: "asc" } }
    }
  });
}

export async function createLocation({ name, description }) {
  return prisma.location.create({ data: { name, description: description ?? null } });
}

export async function updateLocationById(id, changes) {
  const existing = await prisma.location.findUnique({ where: { id } });
  if (!existing) return null;
  return prisma.location.update({ where: { id }, data: changes });
}

export async function deleteLocationById(id) {
  const existing = await prisma.location.findUnique({ where: { id } });
  if (!existing) return null;

  const count = await prisma.tool.count({ where: { locationId: id } });
  if (count > 0) {
    throw new AppError("Location contains tools and cannot be deleted", 409);
  }
  return prisma.location.delete({ where: { id } });
}
