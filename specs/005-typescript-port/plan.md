# План реалізації: Перенесення вебзастосунку «Служба доставки їжі» з Java на TypeScript (Node.js)

**Гілка**: `individual` | **Дата**: 2026-12-05 | **Специфікація**: [spec.md](spec.md)

**Вхід**: Специфікація функції `specs/005-typescript-port/spec.md`; остання виконана задача 004.

## Підсумок

Перенести Java-проєкт гілки `mvc` у теку `legacy-java` і відтворити його мовою TypeScript для Node.js з тією самою поведінкою. Класи моделі, вигляду, контролера й інфраструктури зберігають назви й обов'язки; Google Guice замінюється коренем композиції `src/main.ts`, sqlite-jdbc — вбудованим модулем `node:sqlite`, Javalin і Jackson — Express і вбудованим JSON. Вебсторінка переноситься без змін у `public/`. Поведінку підтверджують тести Vitest (правила R1–R7, маршрути, `Order` з підставною реалізацією сервісу збереження, повідомлення класів предметної області) і ручна перевірка сторінки.

## Технічний контекст

**Мова/версія**: TypeScript 7.0 (компілятор `tsc`), середовище виконання Node.js 24 LTS (на робочому комп'ютері 24.16.0), модулі ECMAScript (`"type": "module"`, `module`/`moduleResolution` `NodeNext`).

**Основні залежності**: Express 5.3 (вебфреймворк); SQLite — вбудований модуль Node.js `node:sqlite` (`DatabaseSync`, рушій SQLite 3.53.0; у Java-версії sqlite-jdbc 3.54.1.0). Для розробки: typescript 7.0, vitest 5.1, `@types/express` 5.0, `@types/node` 24. Пакет better-sqlite3 13.2, обраний на цьому кроці, замінено під час реалізації (research.md, R4). Обґрунтування — [research.md](research.md).

**Зберігання**: Файл `data/fooddelivery.db`, таблиця `basket_items` з тими самими стовпцями й обмеженнями, що в Java-версії (див. [data-model.md](data-model.md)); тека `data/` у `.gitignore`.

**Вебсторінка**: Файли `index.html`, `script.js`, `style.css` з `legacy-java/src/main/resources/public`, скопійовані без змін у `public/`; Express віддає їх через `express.static`.

**Тестування**: Vitest, команда `npm test` (`vitest run`). Тести моделі працюють з підставною реалізацією `BasketItemStorageService` у пам'яті; тести сервісу збереження й маршрутів — з базою даних SQLite `:memory:`; вебсервер у тестах запускається на вільному порту. Ручна перевірка — за [quickstart.md](quickstart.md).

**Цільова платформа**: Windows PowerShell або bash у GitHub Codespace з Node.js 24; веббраузер на `http://localhost:8080/`.

**Тип проєкту**: Однопакетний навчальний вебзастосунок Node.js.

**Цілі продуктивності**: Не застосовуються; один користувач і кілька записів.

**Обмеження**: Порт 8080; Express лише в `ExpressWebServer`; SQL лише в `SqliteBasketItemStorageService`; з'єднання з базою даних і всі реалізації створює лише корінь композиції; тека `legacy-java` не змінюється.

**Масштаб**: 28 Java-файлів переносяться в 26 модулів TypeScript (`FoodDeliveryModule`, `OrderModule` і `Main` об'єднано в `main.ts`, `JavalinWebServer` замінено на `ExpressWebServer`), плюс модуль функцій `java-text.ts` для правил тексту й форматування сум за Java; 6 файлів тестів.

## Перевірка конституції

| Принцип | Перевірка для функції | Результат |
|---|---|---|
| I. Мінімальна складність | Один runtime-пакет (Express), SQLite вбудований у Node.js; без контейнера залежностей, ORM і бібліотек сторінки; збирання лише `tsc`. | Пройдено |
| II. Єдина відповідальність класу | Обов'язки класів ті самі, що в Java-версії; правила тексту й форматування сум винесено в окремий модуль функцій. | Пройдено |
| III. Імітація зовнішніх операцій | Повідомлення `MappingService`, `Delivery`, `Courier` тощо виводяться через `console.log` з тими самими текстами. | Пройдено |
| IV. npm, SQLite, локальний вебсервер | `package.json` і `package-lock.json`; команди `npm install`, `npm test`, `npm start`; один вебсервер на порту 8080; файл бази даних без сервера. | Пройдено |
| V. Впровадження через конструктор або setter | `Order` отримує `BasketItemStorageService` через конструктор (поле `readonly`); контролер — `Order` і вигляд; `SqliteBasketItemStorageService` — з'єднання. | Пройдено |
| VI. Мова програмних елементів | Ідентифікатори англійською, коментарі й повідомлення українською. | Пройдено |
| VII. Текстові UML-діаграми | `docs/class.mmd`, `sequence.mmd`, `state.mmd`, `component.puml`, `crc.md`. | Пройдено |
| VIII. Специфікація українською | Усі документи задачі 005 українською. | Пройдено |
| IX. Інверсія залежностей і корінь композиції | `Order` знає лише інтерфейс `BasketItemStorageService`; `main.ts` створює `SqliteBasketItemStorageService` і `ExpressWebServer` по одному екземпляру, а `Order` — для замовлення O-001. | Пройдено |
| X. SQL лише в класах-сервісах | SQL лише в `SqliteBasketItemStorageService`; `new Database(...)` лише в `main.ts`. | Пройдено |
| XI. MVC | Модель повертає `OperationResult` без кодів HTTP; контролер і вигляд не імпортують Express і драйвер. | Пройдено |
| XII. Обробка на сервері й оформлення | Сторінка переноситься без змін (сценарій без перевірок, оформлення в `style.css`). | Пройдено |
| XIII. Вебфреймворк в одному класі | `import express` лише в `express-web-server.ts`; `WebServer` без типів Express; прив'язка в `main.ts`. | Пройдено |
| XIV. Вебінтерфейс замість консолі | `main.ts` лише запускає вебсервер; консоль — рядок запуску або відмови. | Пройдено |

**Результат початкової перевірки**: порушень немає.

## Структура проєкту

### Документація функції

```text
specs/005-typescript-port/
├── spec.md
├── specify-prompt.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── rest-api.md
│   └── web-server.md
├── checklists/
│   ├── requirements.md
│   └── migration.md
└── tasks.md
```

### Код і артефакти

```text
legacy-java/                         # Java-проєкт гілки mvc, лише для читання
├── pom.xml
└── src/main/…
package.json                         # залежності й команди npm
package-lock.json
tsconfig.json                        # tsc: src → dist, NodeNext, strict
public/                              # вебсторінка без змін
├── index.html
├── script.js
└── style.css
src/
├── main.ts                          # корінь композиції (Main + FoodDeliveryModule + OrderModule)
├── model/
│   ├── order.ts                     # Order: ціле композиції, правила R4–R7, стани
│   ├── basket-item.ts               # BasketItem: частина, правила R1–R3
│   ├── basket-item-storage-service.ts # інтерфейс сервісу збереження
│   ├── operation-result.ts          # OperationResult
│   ├── failure-reason.ts            # FailureReason
│   ├── storage-exception.ts         # StorageException
│   ├── java-text.ts                 # trimText, isBlank, formatAmount за правилами Java
│   ├── order-status.ts              # OrderStatus + orderStatusDisplayName()
│   ├── delivery-status.ts           # DeliveryStatus
│   ├── i-delivery-status.ts         # IDeliveryStatus
│   ├── delivery-participant.ts      # DeliveryParticipant
│   ├── customer.ts                  # Customer
│   ├── partner-restaurant.ts        # PartnerRestaurant
│   ├── courier.ts                   # Courier
│   ├── delivery.ts                  # Delivery
│   ├── review.ts                    # Review
│   └── mapping-service.ts           # MappingService
├── view/
│   ├── food-delivery-web-view.ts    # FoodDeliveryWebView: результат → код стану й дані
│   ├── api-response.ts              # ApiResponse
│   ├── basket-list-body.ts          # BasketListBody
│   ├── basket-item-row.ts           # BasketItemRow
│   └── message-body.ts              # MessageBody
├── controller/
│   └── food-delivery-controller.ts  # FoodDeliveryController
└── infrastructure/
    ├── web-server.ts                # інтерфейс WebServer
    ├── express-web-server.ts        # ExpressWebServer (замість JavalinWebServer)
    └── sqlite-basket-item-storage-service.ts # єдиний модуль із SQL
test/
├── model/
│   ├── basket-item.test.ts          # R1–R3, trim/isBlank за Java
│   ├── order.test.ts                # R4–R7 з підставною реалізацією, суми за Java
│   ├── java-text.test.ts            # trimText, isBlank, formatAmount проти значень Java
│   └── domain-lifecycle.test.ts     # повідомлення класів предметної області
├── infrastructure/
│   └── sqlite-basket-item-storage-service.test.ts # SQL з базою :memory:
└── routes.test.ts                   # кожен маршрут: успіх і відмова з кодом стану
docs/class.mmd, sequence.mmd, state.mmd, component.puml, crc.md
README.md, .gitignore
```

## Корінь композиції

`src/main.ts` — єдине місце, де інтерфейси прив'язуються до реалізацій (замість `FoodDeliveryModule`, `OrderModule` і `Main`):

1. створює теку `data/` і відкриває `new Database('data/fooddelivery.db')`; у разі помилки виводить «Відмова: не вдалося відкрити з'єднання з базою даних data/fooddelivery.db - …» і завершується з кодом 1;
2. створює `SqliteBasketItemStorageService(connection)` і зберігає його в змінній типу `BasketItemStorageService`;
3. створює `Customer`, `PartnerRestaurant` і `Order('O-001', customer, restaurant, '18:30', storage)` — впровадження через конструктор, як `@Inject`-конструктор у Java;
4. створює `FoodDeliveryController(order, new FoodDeliveryWebView())`;
5. створює `ExpressWebServer` у змінній типу `WebServer` і викликає `await server.start(controller, 8080)`; у разі помилки виводить «Відмова: не вдалося запустити вебсервер на порту 8080 (можливо, порт зайнятий іншою програмою).» і завершується з кодом 1, інакше — «Вебсервер запущено: http://localhost:8080».

## Підхід до реалізації

1. Перенести `src` і `pom.xml` командою `git mv` у `legacy-java/`; скопіювати `public/`.
2. Налаштування: `package.json`, `tsconfig.json`, `.gitignore` (`node_modules/`, `dist/`, `data/`).
3. Модель: переліки, `java-text.ts`, `BasketItem`, `OperationResult`, `FailureReason`, `StorageException`, інтерфейс сервісу збереження, `Order`, класи предметної області.
4. Інфраструктура збереження: `SqliteBasketItemStorageService` з тими самими SQL-запитами.
5. Вигляд і контролер.
6. Вебсервер `ExpressWebServer` з методами `createApp()` і `start()`; корінь композиції.
7. Тести Vitest; запуск `npm test`, `npm start`, ручна перевірка сторінки.
8. `README.md`, діаграми, `docs/crc.md`.

## Зовнішні контракти

- [contracts/rest-api.md](contracts/rest-api.md) — маршрути, коди стану, приклади JSON (ті самі, що в Java-версії).
- [contracts/web-server.md](contracts/web-server.md) — інтерфейси `WebServer` і `BasketItemStorageService` мовою TypeScript.

## Перевірка конституції після проєктування

Порушень не виявлено: Express ізольовано в `ExpressWebServer`, SQL у `SqliteBasketItemStorageService`, драйвер відкривається лише в корені композиції, модель не знає про HTTP.

## Відстеження складності

| Відхилення | Чому потрібне | Чому простіша альтернатива не підходить |
|---|---|---|
| Модуль функцій `java-text.ts` | Повідомлення й правила R1 мають збігатися з Java (`%.2f`, `trim()`, `isBlank()`) | Вбудовані `toFixed(2)` і `trim()` дають інший результат для 1.005, 2.675, U+00A0 (див. research.md) |
| Метод `createApp(controller)` в `ExpressWebServer` | Тести маршрутів запускають той самий застосунок на вільному порту | Тести на порту 8080 залежали б від того, чи вільний порт, і заважали б запущеній програмі |
| Збирання `tsc` перед запуском | Перевірка типів і звичайний JavaScript у `dist/` | Запуск `.ts` напряму обмежив би мову (без `enum`) або потребував би ще одного пакета |
