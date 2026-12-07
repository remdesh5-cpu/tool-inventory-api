import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import { withAvailability, isUsable } from "../utils/availability.js";

export async function getAllTasks({ search }) {
  return prisma.task.findMany({
    where: search ? { name: { contains: search, mode: "insensitive" } } : {},
    select: { id: true, name: true, description: true, _count: { select: { tools: true } } },
    orderBy: { name: "asc" }
  });
}

// Задача + подобранные инструменты с актуальным статусом.
// ready = true, если все обязательные инструменты доступны (есть лицензии, не устарели).
export async function findTaskById(id) {
  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      tools: {
        orderBy: [{ isRequired: "desc" }, { toolId: "asc" }],
        include: {
          tool: {
            select: {
              id: true, name: true, version: true, website: true, licenseType: true,
              status: true, seatsTotal: true, seatsUsed: true,
              category: { select: { id: true, name: true } },
              platform: { select: { id: true, name: true } }
            }
          }
        }
      }
    }
  });
  if (!task) return null;

  const tools = task.tools.map(({ tool, isRequired, note }) => ({ ...withAvailability(tool), isRequired, note }));
  const required = tools.filter((t) => t.isRequired);

  return {
    id: task.id,
    name: task.name,
    description: task.description,
    tools,
    ready: required.every((t) => isUsable(t.availability)),
    missingRequired: required.filter((t) => !isUsable(t.availability)).map((t) => t.id)
  };
}

export const createTask = (data) => prisma.task.create({ data });

export async function updateTaskById(id, changes) {
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) return null;
  return prisma.task.update({ where: { id }, data: changes });
}

export async function deleteTaskById(id) {
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) return null;
  return prisma.task.delete({ where: { id } }); // связи удаляются каскадом
}

export async function addToolToTask(taskId, { toolId, isRequired, note }) {
  const [task, tool] = await Promise.all([
    prisma.task.findUnique({ where: { id: taskId } }),
    prisma.tool.findUnique({ where: { id: toolId } })
  ]);
  if (!task) throw new AppError("Task not found", 404);
  if (!tool) throw new AppError("Tool not found", 404);

  const exists = await prisma.taskTool.findUnique({ where: { taskId_toolId: { taskId, toolId } } });
  if (exists) throw new AppError("Tool is already linked to this task", 409);

  return prisma.taskTool.create({
    data: { taskId, toolId, isRequired: isRequired ?? true, note: note ?? null }
  });
}

export async function removeToolFromTask(taskId, toolId) {
  const link = await prisma.taskTool.findUnique({ where: { taskId_toolId: { taskId, toolId } } });
  if (!link) return null;
  return prisma.taskTool.delete({ where: { taskId_toolId: { taskId, toolId } } });
}
