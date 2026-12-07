import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import authRoutes from "./routes/authRoutes.js";
import toolRoutes from "./routes/toolRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import platformRoutes from "./routes/platformRoutes.js";
import assistantRoutes from "./routes/assistantRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import loanRoutes from "./routes/loanRoutes.js";
import { apiLimiter } from "./middleware/rateLimiters.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 3000;

// Явное значение по умолчанию: при origin: undefined пакет cors разрешил бы "*"
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5500";

app.use(helmet());
app.use(
  cors({
    origin: FRONTEND_ORIGIN,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);
app.use(express.json({ limit: "100kb" }));

// Frontend отдаётся с того же origin (http://localhost:3000/), CORS ему не нужен
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.static(path.join(__dirname, "public")));

app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/tools", toolRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/platforms", platformRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/loans", loanRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server started: http://localhost:${PORT}`);
});
