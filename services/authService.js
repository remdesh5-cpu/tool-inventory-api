import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import { hashPassword, verifyPassword } from "./passwordService.js";

const publicUserSelect = { id: true, name: true, email: true, role: true };

// Публичная регистрация ВСЕГДА создаёт роль user (role из запроса игнорируется)
export async function registerUser({ name, email, password }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError("Email already registered", 409);
  }

  const passwordHash = await hashPassword(password);

  return prisma.user.create({
    data: { name, email, passwordHash, role: "user" },
    select: publicUserSelect
  });
}

export async function authenticateUser(email, password) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return null;

  const valid = await verifyPassword(user.passwordHash, password);
  if (!valid) return null;

  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function findPublicUserById(id) {
  return prisma.user.findUnique({ where: { id }, select: publicUserSelect });
}
