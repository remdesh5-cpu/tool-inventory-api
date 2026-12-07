import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";

const loanInclude = {
  tool: { select: { id: true, name: true, version: true } },
  user: { select: { id: true, name: true, email: true } }
};

// Фильтр "активные" (active=true -> не возвращены, active=false -> возвращены)
function activeFilter(active) {
  if (active === undefined) return {};
  return { returnedAt: active ? null : { not: null } };
}

// Получение лицензии: userId приходит из JWT. Транзакция: занять место + создать Loan.
export async function createLoan(userId, { toolId, dueDate, note }) {
  return prisma.$transaction(async (tx) => {
    const tool = await tx.tool.findUnique({ where: { id: toolId } });
    if (!tool) throw new AppError("Tool not found", 404);
    if (tool.status === "deprecated") throw new AppError("Tool is deprecated", 409);
    if (tool.seatsTotal == null) throw new AppError("Tool has no license limit: no need to request it", 409);

    const mine = await tx.loan.findFirst({ where: { toolId, userId, returnedAt: null } });
    if (mine) throw new AppError("You already have a license for this tool", 409);

    // Атомарный захват места: условие проверяется в самом UPDATE,
    // поэтому два одновременных запроса не займут последнюю лицензию дважды.
    const taken = await tx.$executeRaw`
      UPDATE tools SET seats_used = seats_used + 1
      WHERE id = ${toolId} AND seats_total IS NOT NULL AND seats_used < seats_total`;
    if (taken === 0) throw new AppError("No free licenses left (tool is not available)", 409);

    return tx.loan.create({
      data: { toolId, userId, dueDate, note: note ?? null },
      include: loanInclude
    });
  });
}

// Возврат: владелец выдачи или admin. Чужая выдача для user -> как несуществующая (404).
export async function returnLoan(loanId, actor) {
  return prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({ where: { id: loanId } });

    if (!loan || (actor.role !== "admin" && loan.userId !== actor.id)) {
      throw new AppError("Loan not found", 404);
    }
    if (loan.returnedAt) {
      throw new AppError("License is already returned", 409);
    }

    await tx.tool.update({ where: { id: loan.toolId }, data: { seatsUsed: { decrement: 1 } } });

    return tx.loan.update({
      where: { id: loanId },
      data: { returnedAt: new Date() },
      include: loanInclude
    });
  });
}

// Свои выдачи (userId из JWT)
export async function findLoansByUser(userId, { active }) {
  return prisma.loan.findMany({
    where: { userId, ...activeFilter(active) },
    include: { tool: { select: { id: true, name: true, version: true } } },
    orderBy: { id: "desc" }
  });
}

export async function findOwnLoan(loanId, userId) {
  return prisma.loan.findFirst({
    where: { id: loanId, userId },
    include: { tool: { select: { id: true, name: true, version: true } } }
  });
}

// Все выдачи (admin)
export async function findAllLoans({ active, toolId, userId }) {
  const where = { ...activeFilter(active) };
  if (toolId) where.toolId = toolId;
  if (userId) where.userId = userId;

  return prisma.loan.findMany({ where, include: loanInclude, orderBy: { id: "desc" } });
}

export async function findLoanById(id) {
  return prisma.loan.findUnique({ where: { id }, include: loanInclude });
}
