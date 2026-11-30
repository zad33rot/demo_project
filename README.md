# СтепМаркет — интернет-магазин обуви (client + server)

React + Vite (клиент) и Express + Sequelize + PostgreSQL (сервер, папка `server`).
Клиент больше не использует mockData.json и не хранит товары/заказы в localStorage —
всё берётся с сервера. В localStorage лежит только текущий пользователь
(id, login, fullName, role), чтобы после F5 не выкидывало на экран входа.

## Запуск

1. Сервер (подробности в `server/README.md`):

       cd server
       npm install
       cp .env.example .env      # впишите пароль от PostgreSQL
       npm run seed              # заполнить БД из mockData.json
       npm start                 # http://localhost:5000

2. Клиент (в корне проекта):

       npm install
       cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
       npm run dev               # http://localhost:5173

Логины для входа (пароля нет): `client1`, `client2`, `manager1`, `admin1`.

## Что где лежит

- `src/services/api.js` — все fetch-запросы, проверка `response.ok`, единый `ApiError`.
- `src/services/storage.js` — только текущий пользователь.
- `src/pages/` — каталог, карточка товара, вход, заказы.
- `src/utils/catalogLogic.js` — картинка (заглушка `/picture.png`) и статусы остатка от `product.stock`.

## Правила интерфейса

- Гость видит каталог, но без поиска, фильтров, сортировки и оформления заказа.
- Каталог: поиск, категория и сортировка уходят на сервер
  (`GET /api/products?search=...&categoryId=...&sort=...`).
  Скидка и итоговая цена (`discountPercent`, `finalPrice`) приходят с сервера.
- Остаток: `stock > 5` — «много», `stock <= 5` — «мало», `stock <= 3` — красная подсветка.
- Заказ оформляется только из карточки товара (`POST /api/orders`, заголовок `x-user-id`).
- Экран «Заказы» доступен всем вошедшим: клиент видит свои заказы, менеджер и админ — все.
  - «Отменить» (`PATCH` со статусом `cancelled`) — скрыта у уже отменённых, остаток возвращается;
  - «Выполнен» (`PATCH` со статусом `completed`) — только менеджер и админ;
  - «Удалить» (`DELETE`) — только админ.
- Пока идёт запрос — «Загрузка...» и заблокированная кнопка (защита от дублей).
- Ошибки сервера (401/403/404/500, сервер выключен) показываются текстом, а не белым экраном.
