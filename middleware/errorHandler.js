export function notFound(req, res) {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
}

export function errorHandler(err, req, res, next) {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body too large" });
  }

  // Ошибки Prisma
  if (err.code === "P2002") {
    return res.status(409).json({ error: "Record with this unique value already exists" });
  }
  if (err.code === "P2003") {
    return res.status(400).json({ error: "Related record does not exist" });
  }
  if (err.code === "P2025") {
    return res.status(404).json({ error: "Record not found" });
  }

  const status = err.statusCode ?? err.status ?? 500;

  // Подробности (stack, Prisma, строки подключения) — только в лог сервера
  if (status >= 500) console.error(err);

  res.status(status).json({
    error: status >= 500 ? "Internal server error" : err.message
  });
}
