import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // tsx нужен, потому что Prisma 7 генерирует клиент в виде .ts-файлов
    seed: "tsx prisma/seed.js"
  },
  datasource: {
    url: env("DATABASE_URL")
  }
});
