# Завдання: Перенесення вебзастосунку «Служба доставки їжі» з Java на TypeScript (Node.js)

**Вхідні документи**: `specs/005-typescript-port/`

**Передумови**: `plan.md`, `spec.md`; додатково враховано `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, `checklists/`.

**Тестування**: Тести Vitest обов'язкові за специфікацією (FR-009, FR-013, FR-014); запуск однією командою `npm test`.

**Організація**: Завдання згруповано за історіями користувача. Модель, вигляд, контролер і вебсервер потрібні всім історіям, тому їх винесено в основну фазу.

## Формат завдань

Кожне завдання має чекбокс, послідовний ідентифікатор, необов'язкову позначку `[P]` для незалежної паралельної роботи, позначку історії користувача в її фазі та шлях до файлу.

---

## Фаза 1: Підготовка

- [ ] T001 Перенести `src` і `pom.xml` у `legacy-java/` командою `git mv` без зміни вмісту; перевірити `git diff --stat mvc:src individual:legacy-java/src` (FR-001, SC-004)
- [ ] T002 Скопіювати `legacy-java/src/main/resources/public/` (`index.html`, `script.js`, `style.css`) у `public/` без змін (FR-007)
- [ ] T003 Створити `package.json` (`"type": "module"`, залежності express і better-sqlite3, для розробки typescript, vitest, `@types/express`, `@types/better-sqlite3`, `@types/node`; команди `build`, `prestart`, `start`, `test`) і виконати `npm install`, щоб з'явився `package-lock.json` (Конституція IV, research R1–R5)
- [ ] T004 [P] Створити `tsconfig.json`: `rootDir` `src`, `outDir` `dist`, `module`/`moduleResolution` `NodeNext`, `target` ES2023, `strict` (research R1)
- [ ] T005 [P] Доповнити `.gitignore` теками `node_modules/`, `dist/`, `data/` (FR-012)

---

## Фаза 2: Основа (блокує всі історії)

### Модель

- [ ] T006 [P] Створити `src/model/java-text.ts` з функціями `trimText`, `isBlank`, `formatAmount` за правилами Java (FR-013, research R7)
- [ ] T007 [P] Створити переліки `src/model/order-status.ts` (з `orderStatusDisplayName`), `src/model/delivery-status.ts`, `src/model/failure-reason.ts` (К4, К5)
- [ ] T008 [P] Створити `src/model/storage-exception.ts` і `src/model/i-delivery-status.ts` (К4, К6)
- [ ] T009 Створити `src/model/basket-item.ts`: конструктор з R1–R3 і тими самими повідомленнями, `trimText` для назви (К2, R1–R3)
- [ ] T010 Створити `src/model/operation-result.ts` з фабриками `success`, `listed`, `failure` (К4)
- [ ] T011 Створити інтерфейс `src/model/basket-item-storage-service.ts` за `contracts/web-server.md` (К3)
- [ ] T012 Створити `src/model/delivery-participant.ts` зі статичним `requireText` за правилами Java `isBlank`/`trim` (К6, Д3)
- [ ] T013 Створити `src/model/order.ts`: конструктор з впровадженням `BasketItemStorageService` (поле `readonly`), методи кошика з порядком R5 → R6 → R7 → R4, `formatAmount` у повідомленні виправлення, стани й повідомлення `submit`…`cancel`, методи для `Delivery` (К1, R4–R7)
- [ ] T014 [P] Створити `src/model/customer.ts`, `partner-restaurant.ts`, `courier.ts` (К6)
- [ ] T015 [P] Створити `src/model/delivery.ts`, `review.ts`, `mapping-service.ts` (К7)

### Інфраструктура збереження

- [ ] T016 Створити `src/infrastructure/sqlite-basket-item-storage-service.ts`: той самий DDL `basket_items` і ті самі SQL-запити через better-sqlite3; помилки → `StorageException` з тими самими поясненнями (К11, FR-005)

### Вигляд і контролер

- [ ] T017 [P] Створити `src/view/api-response.ts`, `basket-list-body.ts`, `basket-item-row.ts`, `message-body.ts` (К8)
- [ ] T018 Створити `src/view/food-delivery-web-view.ts`: коди 200/201 і 400/404/409/500 (К8)
- [ ] T019 Створити `src/controller/food-delivery-controller.ts`: конструктор `(order, view)`, методи `list`, `add`, `update`, `delete`; відмову `RangeError` з `BasketItem` передає вигляду як `VALIDATION` (К9)

### Вебсервер

- [ ] T020 Створити інтерфейс `src/infrastructure/web-server.ts` без типів Express (К10)
- [ ] T021 Створити `src/infrastructure/express-web-server.ts`: `createApp(controller)` з маршрутами `/api/fooddelivery`, читанням тіла як тексту, перетворенням значень як у `JavalinWebServer`, `express.static(public)`; `start(controller, port)` повертає `Promise` (К10, М1–М5, research R5, R8)

**Контрольна точка**: `npm run build` збирає проєкт без помилок; `express` імпортує лише `express-web-server.ts`.

---

## Фаза 3: Історія користувача 1 — Та сама вебсторінка на новому сервері (P1)

- [ ] T022 [US1] Створити корінь композиції `src/main.ts`: тека `data/`, `new Database('data/fooddelivery.db')`, `SqliteBasketItemStorageService`, замовлення O-001, вигляд, контролер, `ExpressWebServer` на порту 8080; повідомлення запуску й відмов з кодом 1 (К12, М6, FR-008)
- [ ] T023 [US1] Тест `GET /` і `GET /api/fooddelivery` (порожній кошик) у `test/routes.test.ts` (М1, М5)
- [ ] T024 [US1] Запустити `npm start`, перевірити рядок запуску, файл `data/fooddelivery.db` і сторінку; перевірити відмову при зайнятому порту й відмову відкриття бази даних (замість теки `data` — файл з такою назвою) (М6, quickstart §2, §5)

**Контрольна точка**: сторінка відкривається на `http://localhost:8080/` і виглядає так само, як у практичній роботі №4.

---

## Фаза 4: Історія користувача 2 — Зміна даних з тими самими кодами й повідомленнями (P1)

- [ ] T025 [P] [US2] Тест `test/infrastructure/sqlite-basket-item-storage-service.test.ts` з базою `:memory:`: порядок позицій, номер `MAX + 1` після видалення, результати `update`/`delete` (К11)
- [ ] T026 [US2] Тести успіху `POST` (201), `PUT` (200), `DELETE` (200) з перевіркою повідомлень і списку в `test/routes.test.ts`; `{id}` з кирилицею й пробілами передається закодованим (`encodeURIComponent`) (М2–М4, граничні випадки)
- [ ] T027 [US2] Ручна перевірка на сторінці: додавання, виправлення, видалення зі знімками екрана; повторний запуск — дані збережено (quickstart §3, §4)

---

## Фаза 5: Історія користувача 3 — Відмови за правилами R1–R7 (P1)

- [ ] T028 [P] [US3] Тести `test/model/basket-item.test.ts`: R1–R3 (повідомлення `RangeError`), обробка пробілів за Java (R1–R3, FR-013)
- [ ] T029 [P] [US3] Тести `test/model/order.test.ts` з підставною реалізацією `BasketItemStorageService` у пам'яті: успішні операції, R4–R7 (причина, повідомлення, сховище без змін), `STORAGE_ERROR`, суми за Java (R4–R7, FR-009, FR-014)
- [ ] T030 [P] [US3] Тест `test/model/java-text.test.ts`: значення з research R7 (FR-013)
- [ ] T031 [US3] Тести відмов маршрутів у `test/routes.test.ts`: `POST` 400 (R1–R4, некоректний JSON, `quantity` 2.5 і 3000000000, рядок замість числа), 409 (R5); `PUT` 400 (R7), 404 (R6), 409; `DELETE` 404, 409; `GET` 500 при збої бази даних; після кожної відмови список не змінено (М1–М4, R1–R7)
- [ ] T032 [US3] Ручна перевірка відмови на сторінці (R4) зі знімком екрана (quickstart §3 п. 5)

---

## Фаза 6: Історія користувача 4 — Тести, README і діаграми (P2)

- [ ] T033 [P] [US4] Тест `test/model/domain-lifecycle.test.ts`: повідомлення `Customer`, `PartnerRestaurant`, `Order`, `Courier`, `Delivery`, `MappingService`, `Review` у сценарії від подання до відгуку й відмовах станів (К1, К5–К7)
- [ ] T034 [US4] Оновити `README.md`: команди `npm install`, `npm test`, `npm start`; класи й файли нової версії; маршрути, правила, стиль, тека `data/`, діаграми — звірено з кодом (FR-010)
- [ ] T035 [P] [US4] Актуалізувати `docs/class.mmd` за новим кодом (блоки `namespace`, `ExpressWebServer`, корінь композиції `main`) (FR-011)
- [ ] T036 [P] [US4] Актуалізувати `docs/sequence.mmd` (учасники в блоках `box`, запуск через `main.ts`, запит додавання через `ExpressWebServer`) (FR-011)
- [ ] T037 [P] [US4] Звірити `docs/state.mmd` з `src/model/order.ts` і `delivery.ts` та внести зміни, якщо є (FR-011)
- [ ] T038 [P] [US4] Актуалізувати `docs/component.puml` (Express, better-sqlite3, `main.ts`, `data/fooddelivery.db`) і перевірити на сайті PlantUML (FR-011, quickstart §7)
- [ ] T039 [P] [US4] Створити `docs/crc.md` — таблиця «клас — обов'язки — співвиконавці» для всіх класів нової версії (FR-011)

---

## Фаза 7: Завершення й перевірка відповідності

- [ ] T040 Запустити `npm test` і зберегти лог; усі тести проходять (SC-001)
- [ ] T041 Перевірити кожен рядок таблиці відповідності поведінки (К1–К12, М1–М6, R1–R7): тест проходить або ручна перевірка виконана (SC-003)
- [ ] T042 Перевірити ізоляцію: пошук `express`, `better-sqlite3` і SQL-запитів у `src/` (SC-005, quickstart §6)
- [ ] T043 Перевірити незмінність `legacy-java` (SC-004)

---

## Залежності й порядок

- Фаза 1 → Фаза 2 → історії. T013 залежить від T006–T012; T016 від T009, T011; T019 від T013, T018; T021 від T019, T020; T022 від T016, T021.
- Тести T025, T028–T030, T033 можна писати паралельно після фази 2; T023, T026, T031 потребують T021.
- Фаза 7 — після всіх історій.
