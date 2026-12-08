# Сервіс інвентаризації

Лабораторна робота № 7. Express.js 5, PostgreSQL, Docker.

## Вимоги

- Docker Desktop (запущений)
- Git

## Запуск з нуля

1. Склонувати репозиторій і перейти в його теку.
2. Створити файл `.env` за зразком `.env.sample` і задати власний пароль `DB_PASSWORD`:

   ```
   cp .env.sample .env
   ```

3. Запустити сервер і базу даних:

   ```
   docker compose up --build
   ```

Сервер буде доступний за адресою `http://localhost:3000` (порт задає `SERVER_PORT` у `.env`).

## Параметри командного рядка

Сервер у контейнері отримує їх зі змінних `.env` (див. `command` у `compose.yaml`). Усі три обов'язкові.

| Параметр | Призначення | Змінна в `.env` |
|---|---|---|
| `-H, --host <host>` | адреса, на якій слухає сервер | `SERVER_HOST` |
| `-p, --port <port>` | порт сервера | `SERVER_PORT` |
| `-d, --dir <path>` | директорія для файлів фото (створюється, якщо її немає) | `PHOTO_DIR` |

## Розробка і відлагодження

- Сервер у контейнері запускається через `nodemon` (залежність для розробки). Код підключено в контейнер прив'язаним томом, тому після збереження файлу сервер перезапускається сам, без перезбирання образу. На Windows зміни відстежуються опитуванням (`legacyWatch` у `nodemon.json`).
- Інспектор Node.js слухає порт `9229` (лише `127.0.0.1`). У Chrome відкрити `chrome://inspect`, натиснути **Open dedicated DevTools for Node** і додати з'єднання `localhost:9229`.
- Після зміни `package.json` образ треба перезібрати з оновленням тому `node_modules`: `docker compose up --build -V`.

## Документація і тестування

- Swagger UI: `http://localhost:3000/docs` (будується з `openapi.yaml`).
- Форми: `http://localhost:3000/RegisterForm.html`, `http://localhost:3000/SearchForm.html`.
- Колекція Postman: `collection.json` (File → Import). Адреса сервера задана змінною колекції `baseUrl`. Файли для завантаження лежать у `test-files`; щоб Postman їх знайшов, у Settings → General → Working directory треба вказати корінь репозиторію. Папки запускаються по черзі (Run collection); папку «500» — після `docker compose stop db`.

## Зупинка

- `docker compose down` зупиняє контейнери; дані бази (том `db-data`) і фото (том `photos`) зберігаються.
- `docker compose down --volumes` додатково видаляє томи, тобто всі дані та фото.

## API

Ресурс — річ (`/inventory/{id}`), фото — її підресурс (`/inventory/{id}/photo`). `id` — ціле додатне число, яке призначає база.
Усі помилки повертаються як JSON `{"error": "текст помилки"}` з `Content-Type: application/json`.

### Операції

| Дія | Метод і шлях | Тіло запиту (Content-Type) | Успіх | Помилки |
|---|---|---|---|---|
| Форма реєстрації | `GET /RegisterForm.html` | — | 200, `text/html` | — |
| Форма пошуку | `GET /SearchForm.html` | — | 200, `text/html` | — |
| Зареєструвати річ | `POST /register` | `multipart/form-data`: `inventory_name`, `description`, `photo` | 201, `Location: /inventory/{id}`, Item | 400, 500 |
| Перелік речей | `GET /inventory` | — | 200, масив Item | 500 |
| Одна річ | `GET /inventory/{id}` | — | 200, Item | 400, 404, 500 |
| Змінити назву та/або опис | `PATCH /inventory/{id}` | `application/json`: `inventory_name`, `description` | 200, Item | 400, 404, 500 |
| Видалити річ | `DELETE /inventory/{id}` | — | 204, без тіла | 400, 404, 500 |
| Отримати фото | `GET /inventory/{id}/photo` | — | 200, `image/jpeg` \| `image/png` \| `image/gif` \| `image/webp` | 400, 404, 500 |
| Замінити фото | `PUT /inventory/{id}/photo` | `multipart/form-data`: `photo` | 200, Item | 400, 404, 500 |
| Пошук за id | `POST /search` | `application/x-www-form-urlencoded`: `id`, `includePhoto` | 200, Item (з `photo_url` лише з прапорцем) | 400, 404, 500 |

Для кожного з цих шляхів інший метод дає **405 Method Not Allowed** із заголовком `Allow`, наприклад `Allow: GET, HEAD, PATCH, DELETE`. Невідомий шлях — **404**.

### Дані

| Поле | Тип | Де | Обов'язковість | Хто формує |
|---|---|---|---|---|
| `id` | integer ≥ 1 | шлях `/inventory/{id}`; поле форми пошуку; відповідь Item | обов'язкове | лише сервер (база) |
| `inventory_name` | string, 1–200 символів, не з самих пробілів | форма реєстрації; JSON PATCH; відповідь Item | обов'язкове під час реєстрації, у PATCH необов'язкове | клієнт |
| `description` | string | форма реєстрації; JSON PATCH; відповідь Item | необов'язкове (за замовчуванням `""`) | клієнт |
| `photo` | файл JPEG, PNG, GIF або WebP, до 5 МБ | форма реєстрації; PUT фото | у реєстрації необов'язкове, у PUT обов'язкове | клієнт |
| `photo_url` | string (шлях) або `null` | відповідь Item | завжди є (у пошуку — лише з прапорцем) | лише сервер |
| `includePhoto` | прапорець: поле є (`on`) — увімкнено, поля немає — вимкнено | форма пошуку | необов'язкове | клієнт |
| `error` | string | відповідь з помилкою | — | сервер |

Item: `{"id": 1, "inventory_name": "Ноутбук", "description": "Dell, ауд. 101", "photo_url": "/inventory/1/photo"}`.
У PATCH дозволені лише `inventory_name` і `description` (хоча б одне); інші поля, зокрема `id` і `photo_url`, дають 400.

### Коди стану

| Код | Коли |
|---|---|
| 200 | успішне читання, зміна, заміна фото, пошук |
| 201 | річ зареєстровано; заголовок `Location` містить адресу нової речі |
| 204 | річ видалено, тіла немає |
| 400 | немає назви або назва порожня; `id` не є цілим додатним числом; файл не є зображенням JPEG/PNG/GIF/WebP або завеликий; у PUT немає файлу; тіло не JSON або має зайві поля; запит не в тому Content-Type |
| 404 | речі з таким `id` немає; у речі ще немає фото (`GET .../photo`); невідомий шлях |
| 405 | шлях існує, але метод не підтримується; заголовок `Allow` |
| 500 | внутрішня помилка сервера (наприклад, база недоступна); форми від бази не залежать |
