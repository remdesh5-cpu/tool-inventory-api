# tool-inventory-api

REST API и веб-интерфейс для системы учёта инструментов разработки. Главная функция: подбор инструментов под выбранную задачу (например, «Создать REST API на Node.js») с указанием лицензии, версии, платформы и доступности. Дополнительно: каталог (редакторы, фреймворки, базы данных, тестирование, деплой), справочники и учёт лицензий на платные инструменты с ограниченным числом мест.

## ER-диаграмма

```mermaid
erDiagram
    USERS ||--o{ LOANS : "получает лицензию"
    TOOLS ||--o{ LOANS : "выдаётся"
    CATEGORIES ||--o{ TOOLS : "содержит"
    PLATFORMS ||--o{ TOOLS : "работает на"
    TASKS ||--o{ TASK_TOOLS : "требует"
    TOOLS ||--o{ TASK_TOOLS : "подходит"

    USERS {
        int id PK
        varchar name
        varchar email UK
        text password_hash
        enum role "user | admin"
        timestamp created_at
    }
    CATEGORIES {
        int id PK
        varchar name UK
    }
    PLATFORMS {
        int id PK
        varchar name UK
        varchar description
    }
    TOOLS {
        int id PK
        varchar name UK
        varchar description
        varchar website
        varchar version
        enum license_type "free | open_source | freemium | paid"
        int seats_total "null = без ограничений"
        int seats_used
        enum status "active | deprecated"
        int category_id FK
        int platform_id FK
        timestamp created_at
    }
    LOANS {
        int id PK
        int tool_id FK
        int user_id FK
        timestamp issued_at
        timestamp due_date
        timestamp returned_at
        varchar note
    }
    TASKS {
        int id PK
        varchar name UK
        varchar description
    }
    TASK_TOOLS {
        int task_id PK,FK
        int tool_id PK,FK
        boolean is_required
        varchar note
    }
```

## Матрица прав

| Действие | guest | user | admin |
|---|---|---|---|
| Регистрация, вход | да | да | да |
| Просмотр инструментов, категорий, платформ, задач и подбора | да | да | да |
| Создание, изменение, удаление инструментов, категорий, платформ, задач и состава задач | нет (401) | нет (403) | да |
| Получить лицензию (`POST /api/loans`) | нет (401) | да | да |
| Свои лицензии, возврат своей лицензии | нет (401) | да | да |
| Лицензии всех пользователей | нет (401) | нет (403) | да |

Владелец лицензии всегда берётся из JWT; `userId` из тела запроса не принимается. Публичная регистрация создаёт только роль `user`; администратор создаётся сидом.

## Установка и запуск

### 1. Требования

- Node.js 20 или новее
- PostgreSQL 15 или новее
- Git

### 2. Создание базы данных

В `psql` или pgAdmin:

```sql
CREATE USER tools_user WITH PASSWORD 'change_me';
CREATE DATABASE tools_db OWNER tools_user;
```

Пользователю нужно право создавать схему для миграций (`ALTER USER tools_user CREATEDB;` для shadow database в режиме `migrate dev`).

### 3. Установка зависимостей и настройка окружения

```bash
git clone https://github.com/remdesh5-cpu/tool-inventory-api.git
cd tool-inventory-api
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
```

В `.env` указать `DATABASE_URL` и сгенерировать `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Подготовка Prisma

```bash
npx prisma migrate dev --name init   # создаёт таблицы и папку prisma/migrations
npx prisma generate                  # генерирует клиент в generated/prisma
npx prisma db seed                   # тестовые данные
```

### 5. Запуск

```bash
npm start        # http://localhost:3000
npm run dev      # режим разработки с перезапуском
```

Веб-интерфейс открывается по адресу `http://localhost:3000/` (тот же origin, что и API).

## Веб-интерфейс

| Страница | Что делает |
|---|---|
| Подбор по задаче (`#/`) | поиск задачи, список задач |
| Задача (`#/task/:id`) | обязательные и желательные инструменты со статусами, вердикт «Можно начинать» или «Не хватает», кнопки «Получить лицензию» и «Сайт» |
| Каталог (`#/tools`) | фильтры по названию, типу лицензии, категории |
| Инструмент (`#/tool/:id`) | карточка, лицензия, у кого сейчас лицензии, для каких задач подходит |
| Мои лицензии (`#/loans`) | свои лицензии и возврат; admin видит лицензии всех |
| Вход (`#/login`) | вход и регистрация |

Администратор на странице задачи добавляет и убирает инструменты, на главной создаёт задачи.

## Тестовые учётные записи (после seed)

| Роль | Email | Пароль |
|---|---|---|
| admin | admin@example.com | Admin12345! |
| user | user@example.com | User12345! |

Учётные записи предназначены только для разработки.

## Проверка работы

Готовые запросы находятся в `requests.http` (расширение REST Client для VS Code или HTTP Client в WebStorm).

1. Получение JWT: `POST /api/auth/login`, из ответа взять `accessToken`.
2. Передача токена: заголовок `Authorization: Bearer <accessToken>`.
3. CRUD: запросы к `/api/tools` (GET, GET по id, POST, PATCH, DELETE).
4. Связанная выборка: `GET /api/tools/2` возвращает категорию, платформу, задачи и держателей лицензий; `GET /api/tasks/1` возвращает подбор инструментов под задачу.
5. Права: `POST /api/tools` без токена даёт 401, с токеном user даёт 403, с токеном admin даёт 201.

## Структура проекта

```
app.js                  точка входа, подключение middleware и маршрутов
public/                 веб-интерфейс (index.html, styles.css, app.js)
config/prisma.js        экземпляр PrismaClient
routes/                 маршруты и порядок middleware
controllers/            обработка HTTP-запросов и ответов
services/               бизнес-логика и запросы Prisma
middleware/             requireAuth, requireRole, валидация, ошибки, rate limit
validators/             правила express-validator
utils/                  AppError, asyncHandler
prisma/schema.prisma    структура БД
prisma/seed.js          тестовые данные
requests.http           примеры запросов
```


## ИИ-помощник

На главной странице, если помощник настроен, появляется блок «ИИ-помощник»: пользователь описывает задачу словами, а сервер подбирает инструменты из каталога. Без настройки блок скрыт, остальная система работает как обычно.

Настройка в `.env` (подробные варианты в `.env.example`):

```
AI_PROVIDER=anthropic          # или openai
AI_API_KEY=<ключ>
AI_MODEL=claude-sonnet-5-5     # название модели у провайдера
```

Для бесплатной локальной модели через Ollama: `AI_PROVIDER=openai`, `AI_BASE_URL=http://localhost:11434/v1`, `AI_MODEL=llama3.1`, ключ не нужен. После изменения `.env` перезапустите сервер.

Как это устроено: сервер передаёт модели список активных инструментов из БД и текст запроса, модель возвращает JSON с id и пояснениями. Сервер оставляет только id, которые есть в каталоге, и берёт данные об инструментах из БД, а не из ответа модели. Ключ хранится только на сервере, эндпоинт требует JWT и ограничен 10 запросами в час на пользователя.

## Безопасность

- Пароли хешируются Argon2id, `passwordHash` не возвращается ни одним endpoint-ом.
- JWT проверяется через `jwt.verify` (подпись, срок, issuer, audience), секрет хранится только в `.env`.
- Входные данные проверяются express-validator, лишние поля отклоняются (`checkExact`).
- Включены Helmet, CORS с одним разрешённым origin, rate limit (общий и строгий для входа).
- Получение лицензии выполняется транзакцией с атомарным занятием места (условие в самом UPDATE), последняя лицензия не может быть выдана дважды.

## Документация API

Пример заголовка для защищённых маршрутов (токен условный, настоящий приходит в ответе `POST /api/auth/login`):

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoidXNlciJ9.signature
```

Базовый URL: `http://localhost:3000`. Все запросы и ответы в формате JSON (`Content-Type: application/json`).
Защищённые endpoint-ы требуют заголовок `Authorization: Bearer <accessToken>`.

Формат ошибки: `{ "error": "сообщение" }`. Ошибки валидации: `{ "error": "Validation failed", "details": [{ "field": "...", "msg": "..." }] }`.
Общие коды: 400 ошибка валидации, 401 нет или неверный токен, 403 недостаточно прав, 404 не найдено, 409 конфликт, 429 слишком много запросов, 500 внутренняя ошибка.

В ответах по инструментам есть вычисляемые поля: `seatsFree` (свободные лицензии или null) и `availability`:
`open` (без ограничений), `available` (есть свободные лицензии), `full` (лицензий нет), `deprecated` (устарел).

### 1. Аутентификация

#### POST /api/auth/register
Регистрация. Роль всегда `user`. Доступ: guest.
Request Body: `{ "name": "Aidar", "email": "aidar@example.com", "password": "Strong123!" }` (name 1..100, email валидный, password 8..128).
Response 201: `{ "user": { "id": 3, "name": "Aidar", "email": "aidar@example.com", "role": "user" } }`
Ошибки: 400; 409 email уже зарегистрирован.

#### POST /api/auth/login
Вход и получение JWT. Доступ: guest. Лимит: 10 попыток за 15 минут.
Request Body: `{ "email": "admin@example.com", "password": "Admin12345!" }`
Response 200: `{ "user": { "id": 1, "name": "Admin", "email": "admin@example.com", "role": "admin" }, "accessToken": "eyJ..." }`
Ошибки: 400; 401 неверный email или пароль; 429.

#### GET /api/auth/me
Текущий пользователь. Доступ: user, admin. Заголовок: `Authorization`.
Response 200: `{ "user": { "id": 1, "name": "Admin", "email": "admin@example.com", "role": "admin" } }`. Ошибки: 401.

### 2. Инструменты (/api/tools)

#### GET /api/tools
Список инструментов. Доступ: guest, user, admin.
Query (необязательные): `search` (часть названия), `licenseType` (free, open_source, freemium, paid), `categoryId`, `platformId`.
Response 200:
```json
[ { "id": 2, "name": "WebStorm", "version": "2025.2", "licenseType": "paid", "status": "active",
    "seatsTotal": 5, "seatsUsed": 1, "seatsFree": 4, "availability": "available",
    "category": { "id": 1, "name": "Редакторы и IDE" }, "platform": { "id": 1, "name": "Desktop" } } ]
```
Ошибки: 400 неверные параметры.

#### GET /api/tools/:id
Один инструмент со связанными данными: категория, платформа, задачи, текущие держатели лицензий. Доступ: guest, user, admin.
Response 200:
```json
{ "id": 2, "name": "WebStorm", "description": "IDE для JavaScript и TypeScript", "website": "https://www.jetbrains.com/webstorm/",
  "version": "2025.2", "licenseType": "paid", "seatsTotal": 5, "seatsUsed": 1, "seatsFree": 4, "availability": "available", "status": "active",
  "category": { "id": 1, "name": "Редакторы и IDE" }, "platform": { "id": 1, "name": "Desktop", "description": "Устанавливается на компьютер" },
  "tasks": [ { "isRequired": false, "note": "Платная IDE с отладчиком", "task": { "id": 1, "name": "Создать REST API на Node.js" } } ],
  "loans": [ { "id": 1, "issuedAt": "2026-12-01T10:05:00.000Z", "dueDate": "2027-01-01T00:00:00.000Z", "user": { "id": 2, "name": "Aidar" } } ] }
```
Ошибки: 400; 404.

#### POST /api/tools
Создание. Доступ: admin.
Request Body:
```json
{ "name": "Insomnia", "categoryId": 4, "platformId": 1, "description": "Клиент для HTTP-запросов",
  "website": "https://insomnia.rest", "version": "10", "licenseType": "freemium", "seatsTotal": null, "status": "active" }
```
Обязательные: name (2..150, уникальное), categoryId, platformId. Необязательные: description (до 1000), website (http/https URL), version (до 50), licenseType (по умолчанию free), seatsTotal (целое от 1 или null: без ограничений), status (active, deprecated).
Response 201: созданный инструмент. Ошибки: 400 (в том числе несуществующие categoryId, platformId); 401; 403; 409 название занято.

#### PATCH /api/tools/:id
Частичное изменение. Доступ: admin. Тело: любое подмножество полей POST (минимум одно).
Response 200. Ошибки: 400; 401; 403; 404; 409 (название занято или seatsTotal меньше числа выданных лицензий).

#### DELETE /api/tools/:id
Удаление инструмента без истории выдач. Доступ: admin. Response 200: удалённый инструмент.
Ошибки: 400; 401; 403; 404; 409 есть история лицензий.

### 3. Категории (/api/categories)

- `GET /api/categories`: список с числом инструментов (`_count.tools`). Доступ: все.
- `GET /api/categories/:id`: категория со списком инструментов. Ошибки: 400; 404.
- `POST /api/categories`: admin. Тело `{ "name": "Безопасность" }` (2..100, уникальное). Response 201. Ошибки: 400; 401; 403; 409.
- `PATCH /api/categories/:id`: admin. Тело `{ "name": "..." }`. Response 200. Ошибки: 400; 401; 403; 404; 409.
- `DELETE /api/categories/:id`: admin. Response 200. Ошибки: 400; 401; 403; 404; 409 в категории есть инструменты.

Пример ответа `GET /api/categories/1`:
```json
{ "id": 1, "name": "Редакторы и IDE", "tools": [ { "id": 1, "name": "Visual Studio Code", "version": "1.95", "licenseType": "free" } ] }
```

### 4. Платформы (/api/platforms)

- `GET /api/platforms`: список с числом инструментов. Доступ: все.
- `GET /api/platforms/:id`: платформа со списком инструментов. Ошибки: 400; 404.
- `POST /api/platforms`: admin. Тело `{ "name": "Mobile", "description": "Мобильные приложения" }`. Response 201. Ошибки: 400; 401; 403; 409.
- `PATCH /api/platforms/:id`: admin. Тело: `name` и/или `description`. Ошибки: 400; 401; 403; 404; 409.
- `DELETE /api/platforms/:id`: admin. Ошибки: 400; 401; 403; 404; 409 есть инструменты.

### 5. Задачи и подбор инструментов (/api/tasks)

#### GET /api/tasks
Список задач. Доступ: все. Query: `search`. Response 200:
`[ { "id": 1, "name": "Создать REST API на Node.js", "description": "...", "_count": { "tools": 8 } } ]`

#### GET /api/tasks/:id
Подбор инструментов под задачу. Обязательные идут первыми. Доступ: все.
Response 200:
```json
{ "id": 1, "name": "Создать REST API на Node.js", "description": "Серверное приложение с маршрутами, базой данных и авторизацией.",
  "tools": [ { "id": 4, "name": "Node.js", "version": "22 LTS", "website": "https://nodejs.org", "licenseType": "open_source",
      "status": "active", "seatsTotal": null, "seatsUsed": 0, "seatsFree": null, "availability": "open",
      "category": { "id": 2, "name": "Среда выполнения и фреймворки" }, "platform": { "id": 3, "name": "CLI" },
      "isRequired": true, "note": "Среда выполнения" } ],
  "ready": true, "missingRequired": [] }
```
`ready` равно true, если все обязательные инструменты имеют `availability` open или available. `missingRequired` содержит id недоступных обязательных. Ошибки: 400; 404.

#### POST /api/tasks
Admin. Тело `{ "name": "Настроить CI", "description": "..." }` (name 2..150 уникальное, description до 500). Response 201. Ошибки: 400; 401; 403; 409.

#### PATCH /api/tasks/:id и DELETE /api/tasks/:id
Admin. PATCH: `name` и/или `description`. DELETE удаляет задачу вместе со связями. Ошибки: 400; 401; 403; 404; 409 (имя занято).

#### POST /api/tasks/:id/tools
Добавить инструмент в подбор. Admin. Тело `{ "toolId": 11, "isRequired": false, "note": "Проверка endpoint-ов" }` (isRequired по умолчанию true).
Response 201: `{ "taskId": 1, "toolId": 11, "isRequired": false, "note": "Проверка endpoint-ов" }`.
Ошибки: 400; 401; 403; 404 задача или инструмент не найдены; 409 уже добавлен.

#### DELETE /api/tasks/:id/tools/:toolId
Убрать инструмент из подбора. Admin. Response 200. Ошибки: 400; 401; 403; 404.

### 6. ИИ-помощник (/api/assistant)

#### GET /api/assistant/status
Включён ли помощник. Доступ: guest, user, admin. Response 200: `{ "enabled": true }`.

#### POST /api/assistant
Подбор инструментов по описанию задачи. Доступ: user, admin. Заголовки: `Authorization`, `Content-Type`. Лимит: 10 запросов в час на пользователя.
Request Body: `{ "query": "Нужен чат с авторизацией и хранением сообщений в базе" }` (3..500 символов).
Response 200:
```json
{ "summary": "Для чата понадобятся серверная часть, база данных и средство проверки API.",
  "tools": [ { "id": 4, "name": "Node.js", "version": "22 LTS", "website": "https://nodejs.org", "licenseType": "open_source",
      "availability": "open", "seatsFree": null, "category": "Среда выполнения и фреймворки", "platform": "CLI",
      "isRequired": true, "reason": "Среда выполнения для сервера" } ] }
```
В `tools` попадают только инструменты, существующие в каталоге.
Ошибки: 400 запрос слишком короткий или длинный; 401; 429 лимит исчерпан; 502 ИИ-сервис недоступен или вернул неверный ответ; 503 помощник не настроен.

### 7. Лицензии (/api/loans)

Выдача лицензии нужна только для инструментов с ограниченным числом мест (`seatsTotal` не null). Все endpoint-ы требуют `Authorization`.

#### POST /api/loans
Получить лицензию. Доступ: user, admin. Владелец берётся из JWT.
Request Body: `{ "toolId": 2, "dueDate": "2027-01-15", "note": "Курсовая работа" }` (dueDate в будущем; note до 255; поле `userId` отклоняется).
Response 201:
```json
{ "id": 2, "toolId": 2, "userId": 2, "issuedAt": "2026-12-06T11:00:00.000Z", "dueDate": "2027-01-15T00:00:00.000Z",
  "returnedAt": null, "note": "Курсовая работа",
  "tool": { "id": 2, "name": "WebStorm", "version": "2025.2" }, "user": { "id": 2, "name": "Aidar", "email": "user@example.com" } }
```
Ошибки: 400; 401; 404 инструмент не найден; 409 (лицензии закончились, инструмент устарел, лицензия не нужна, лицензия у пользователя уже есть).

#### PATCH /api/loans/:id/return
Вернуть лицензию. Доступ: владелец или admin. Тело не нужно. Response 200: запись с `returnedAt`.
Ошибки: 400; 401; 404 (нет записи или она чужая для user); 409 уже возвращена.

#### GET /api/loans/my и GET /api/loans/my/:id
Свои лицензии. Query для списка: `active=true|false`. Ошибки: 400; 401; 404 (для чужой записи тоже).

#### GET /api/loans и GET /api/loans/:id
Все лицензии. Доступ: admin. Query: `active`, `toolId`, `userId`. Ошибки: 400; 401; 403; 404.
