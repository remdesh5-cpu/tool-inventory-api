import { prisma } from "../config/prisma.js";
import { hashPassword } from "../services/passwordService.js";

// Тестовые учётные данные (только для разработки!)
const ADMIN = { name: "Admin", email: "admin@example.com", password: "Admin12345!" };
const USER = { name: "Aidar", email: "user@example.com", password: "User12345!" };

async function main() {
  // --- пользователи (роль admin выставляется только здесь, а не через регистрацию) ---
  await prisma.user.upsert({
    where: { email: ADMIN.email },
    update: {},
    create: { name: ADMIN.name, email: ADMIN.email, passwordHash: await hashPassword(ADMIN.password), role: "admin" }
  });
  const user = await prisma.user.upsert({
    where: { email: USER.email },
    update: {},
    create: { name: USER.name, email: USER.email, passwordHash: await hashPassword(USER.password), role: "user" }
  });

  // --- справочники (name уникален -> upsert) ---
  const catNames = ["Редакторы и IDE", "Среда выполнения и фреймворки", "Базы данных", "Тестирование и API",
    "Контроль версий", "Дизайн интерфейсов", "Контейнеризация и деплой"];
  const cat = {};
  for (const name of catNames) cat[name] = await prisma.category.upsert({ where: { name }, update: {}, create: { name } });

  const platNames = [["Desktop", "Устанавливается на компьютер"], ["Web", "Работает в браузере"],
    ["CLI", "Командная строка"], ["Cloud", "Облачный сервис"]];
  const plat = {};
  for (const [name, description] of platNames) {
    plat[name] = await prisma.platform.upsert({ where: { name }, update: {}, create: { name, description } });
  }

  // --- инструменты: [название, категория, платформа, лицензия, версия, сайт, мест, описание] ---
  const E = "Редакторы и IDE", F = "Среда выполнения и фреймворки", D = "Базы данных", T = "Тестирование и API",
    V = "Контроль версий", G = "Дизайн интерфейсов", K = "Контейнеризация и деплой";
  const tools = [
    ["Visual Studio Code", E, "Desktop", "free", "1.95", "https://code.visualstudio.com", null, "Редактор кода с расширениями"],
    ["WebStorm", E, "Desktop", "paid", "2025.2", "https://www.jetbrains.com/webstorm/", 5, "IDE для JavaScript и TypeScript"],
    ["DataGrip", D, "Desktop", "paid", "2025.2", "https://www.jetbrains.com/datagrip/", 3, "IDE для работы с базами данных"],
    ["Node.js", F, "CLI", "open_source", "22 LTS", "https://nodejs.org", null, "Среда выполнения JavaScript на сервере"],
    ["Express.js", F, "CLI", "open_source", "4.x", "https://expressjs.com", null, "Веб-фреймворк для Node.js"],
    ["React", F, "Web", "open_source", "18", "https://react.dev", null, "Библиотека для интерфейсов"],
    ["Vite", F, "CLI", "open_source", "6", "https://vitejs.dev", null, "Сборщик и сервер разработки фронтенда"],
    ["Prisma ORM", D, "CLI", "open_source", "7", "https://www.prisma.io", null, "ORM для работы с базой из JavaScript"],
    ["PostgreSQL", D, "Desktop", "open_source", "16", "https://www.postgresql.org", null, "Реляционная база данных"],
    ["pgAdmin", D, "Desktop", "open_source", "8", "https://www.pgadmin.org", null, "Графический клиент PostgreSQL"],
    ["Postman", T, "Desktop", "freemium", "11", "https://www.postman.com", null, "Отправка и проверка HTTP-запросов"],
    ["Jest", T, "CLI", "open_source", "29", "https://jestjs.io", null, "Фреймворк модульного тестирования"],
    ["Swagger UI", T, "Web", "open_source", "5", "https://swagger.io/tools/swagger-ui/", null, "Интерактивная документация API"],
    ["Git", V, "CLI", "open_source", "2.47", "https://git-scm.com", null, "Система контроля версий"],
    ["GitHub", V, "Cloud", "freemium", null, "https://github.com", null, "Хостинг репозиториев и совместная работа"],
    ["Figma", G, "Web", "freemium", null, "https://www.figma.com", null, "Проектирование макетов интерфейсов"],
    ["Docker Desktop", K, "Desktop", "freemium", "4.35", "https://www.docker.com", null, "Запуск приложений в контейнерах"],
    ["Adobe XD", G, "Desktop", "paid", "57", "https://helpx.adobe.com/xd/", 2, "Устаревший редактор макетов", "deprecated"]
  ];
  for (const [name, c, p, licenseType, version, website, seatsTotal, description, status] of tools) {
    await prisma.tool.upsert({
      where: { name }, update: {},
      create: { name, description, version, website, licenseType, seatsTotal, status: status ?? "active",
        categoryId: cat[c].id, platformId: plat[p].id }
    });
  }

  // --- одна лицензия WebStorm у пользователя (только если выдач ещё нет) ---
  const loansCount = await prisma.loan.count({ where: { userId: user.id } });
  const ws = await prisma.tool.findUnique({ where: { name: "WebStorm" } });
  if (loansCount === 0 && ws.seatsUsed === 0) {
    await prisma.$transaction([
      prisma.loan.create({ data: { toolId: ws.id, userId: user.id, dueDate: new Date(Date.now() + 30 * 864e5), note: "Курсовая работа ПМ4" } }),
      prisma.tool.update({ where: { id: ws.id }, data: { seatsUsed: { increment: 1 } } })
    ]);
  }

  // --- задачи и подбор инструментов (isRequired: обязателен или желателен) ---
  const byName = async (n) => (await prisma.tool.findUnique({ where: { name: n } })).id;
  const tasks = [
    { name: "Создать REST API на Node.js", description: "Серверное приложение с маршрутами, базой данных и авторизацией.",
      links: [["Node.js", true, "Среда выполнения"], ["Express.js", true, "Маршруты и middleware"], ["PostgreSQL", true, "Хранение данных"],
        ["Prisma ORM", true, "Схема и запросы к БД"], ["Git", true, null], ["Visual Studio Code", false, "Бесплатный редактор"],
        ["WebStorm", false, "Платная IDE с отладчиком"], ["Postman", false, "Проверка endpoint-ов"]] },
    { name: "Сделать интерфейс веб-приложения", description: "Клиентская часть: вёрстка, компоненты, запросы к API.",
      links: [["Visual Studio Code", true, null], ["React", true, null], ["Vite", true, "Сборка и dev-сервер"], ["Git", true, null],
        ["Figma", false, "Макеты перед вёрсткой"], ["Adobe XD", false, "Устарел, лучше Figma"]] },
    { name: "Спроектировать базу данных", description: "ER-диаграмма, таблицы, связи и тестовые данные.",
      links: [["PostgreSQL", true, null], ["pgAdmin", true, "Просмотр и запросы"], ["Prisma ORM", false, "Миграции из схемы"], ["DataGrip", false, "Платный клиент с подсказками"]] },
    { name: "Протестировать и описать API", description: "Проверка endpoint-ов, автотесты, документация.",
      links: [["Postman", true, null], ["Jest", false, "Автотесты"], ["Swagger UI", false, "Документация"]] },
    { name: "Запустить приложение в контейнере", description: "Упаковка сервера и базы данных в Docker.",
      links: [["Docker Desktop", true, null], ["Git", true, null], ["GitHub", false, "Хранение кода и образов"]] },
    { name: "Организовать работу в команде над кодом", description: "Ветки, pull request, рецензирование.",
      links: [["Git", true, null], ["GitHub", true, "Pull request"], ["Visual Studio Code", false, "Встроенная работа с Git"]] }
  ];
  for (const t of tasks) {
    const task = await prisma.task.upsert({ where: { name: t.name }, update: {}, create: { name: t.name, description: t.description } });
    for (const [n, isRequired, note] of t.links) {
      const toolId = await byName(n);
      await prisma.taskTool.upsert({
        where: { taskId_toolId: { taskId: task.id, toolId } }, update: {}, create: { taskId: task.id, toolId, isRequired, note }
      });
    }
  }

  console.log("Seed completed");
  console.log(`Admin: ${ADMIN.email} / ${ADMIN.password}`);
  console.log(`User:  ${USER.email} / ${USER.password}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
