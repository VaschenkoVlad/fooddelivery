# Служба доставки їжі: вебінтерфейс кошика (MVC, TypeScript)

Навчальний проєкт служби доставки їжі, перенесений з Java на TypeScript для Node.js. Програма одразу запускає вебсервер на порту 8080 і показує вебсторінку з позиціями кошика замовлення O-001. На сторінці позиції можна переглянути, додати, виправити й видалити. Дані зберігаються в базі даних SQLite. Консольних сценаріїв немає.

Вебінтерфейс побудовано за шаблоном «Модель-Вигляд-Контролер» (MVC). Попередня Java-версія (практична робота №4) лежить без змін у теці `legacy-java`, специфікація перенесення в `specs/005-typescript-port`.

## Класи й файли

Модель (`src/model`):

- `Order` (`order.ts`): клас-ціле. Методи `listBasketItems()`, `addBasketItem(item)`, `updateBasketItem(dishName, item)`, `deleteBasketItem(dishName)` читають і змінюють позиції кошика, самі перевіряють правила R4–R7 і повертають `OperationResult`. З базою даних `Order` працює лише через інтерфейс `BasketItemStorageService`, отриманий через конструктор;
- `BasketItem` (`basket-item.ts`): клас-частина з назвою страви, кількістю й ціною одиниці; конструктор перевіряє правила R1–R3 і кидає `RangeError`;
- `BasketItemStorageService` (`basket-item-storage-service.ts`): інтерфейс збереження позицій кошика;
- `OperationResult`, `FailureReason`, `StorageException`: результат операції, причина відмови й виняток бази даних;
- `java-text.ts`: функції `formatAmount`, `trimText`, `isBlank` повторюють правила Java для сум (`%.2f`) і пробілів у назві, щоб повідомлення збігалися з Java-версією;
- класи предметної області з попередніх задач: `Customer`, `PartnerRestaurant`, `Courier`, `Delivery`, `Review`, `MappingService`, `OrderStatus`, `DeliveryStatus`, `DeliveryParticipant`, `IDeliveryStatus`.

Вигляд (`src/view`):

- `FoodDeliveryWebView`: перетворює `OperationResult` на `ApiResponse` з кодом стану HTTP і даними (список позицій або повідомлення);
- класи `ApiResponse`, `BasketListBody`, `BasketItemRow`, `MessageBody` з полями `readonly`;
- вебсторінка `public`: `index.html`, `script.js`, `style.css` (скопійовано з Java-версії без змін). Сценарій лише надсилає запити й показує відповіді сервера, дані не перевіряє.

Контролер (`src/controller`):

- `FoodDeliveryController`: отримує `Order` і `FoodDeliveryWebView` через конструктор, на запит вебсервера викликає метод моделі й повертає відповідь, підготовлену виглядом.

Інфраструктура (`src/infrastructure`):

- `WebServer` і `ExpressWebServer`: інтерфейс вебсервера та його реалізація на Express; лише в `express-web-server.ts` використовується Express;
- `SqliteBasketItemStorageService`: єдиний клас із SQL, працює через вбудований модуль Node.js `node:sqlite`.

Корінь композиції `src/main.ts` замість модулів Google Guice: відкриває з'єднання з базою даних, створює сервіс збереження, замовлення, вигляд, контролер і `ExpressWebServer` та запускає вебсервер.

Тести (`test`): Vitest, база даних `:memory:` і вільний порт, файл `data/fooddelivery.db` тести не створюють. `domain-lifecycle.test.ts` порівнює повідомлення класів предметної області з виводом Java-версії (`test/fixtures/domain-lifecycle.java.txt`).

## Вимоги

- Node.js 24 LTS або новіший разом з npm (Express, TypeScript і Vitest npm завантажує сам, SQLite вбудований у Node.js);
- вільний порт 8080;
- JDK і Maven не потрібні.

## Встановлення, тести й запуск

З кореня репозиторію у Windows PowerShell:

```powershell
chcp 65001
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
npm install
npm test
npm start
```

У GitHub Codespace (bash) ті самі команди `npm install`, `npm test`, `npm start`.

`npm start` спершу збирає TypeScript у теку `dist` (`tsc`), далі запускає `node dist/main.js`. Після рядка `Вебсервер запущено: http://localhost:8080` відкрийте у веббраузері адресу http://localhost:8080/. Зупинити програму: Ctrl+C.

Якщо порт 8080 зайнятий іншою програмою, програма пише «Відмова: не вдалося запустити вебсервер на порту 8080…» і завершується з кодом 1. Якщо базу даних відкрити не можна, програма пише «Відмова: не вдалося відкрити з'єднання з базою даних data/fooddelivery.db - …» і також завершується з кодом 1.

## Маршрути

| Запит | Дія | Код успіху |
|---|---|---|
| `GET /api/fooddelivery` | читання позицій кошика | 200 |
| `POST /api/fooddelivery` | додавання позиції | 201 |
| `PUT /api/fooddelivery/{id}` | виправлення кількості й ціни | 200 |
| `DELETE /api/fooddelivery/{id}` | видалення позиції | 200 |

`{id}`: назва страви (`dishName`). Тіло запитів `POST` і `PUT` у форматі JSON: `{"dishName": "Борщ український", "quantity": 1, "unitPrice": 150}`. Відповідь: список `{"orderId": "O-001", "items": [...]}` або повідомлення `{"message": "..."}` українською.

Коди відмови: 400: дані не пройшли перевірку, 404: позиції немає, 409: зміна заборонена, 500: збій бази даних.

## Правила перевірки даних

- R1: назва страви обов'язкова, код 400;
- R2: кількість має бути цілим числом, більшим за 0, код 400;
- R3: ціна одиниці має бути числом, більшим за 0, код 400;
- R4: страва не повторюється в кошику (перевіряється за даними бази даних), код 400;
- R5: змінювати кошик можна лише для замовлення у стані «Чернетка», код 409;
- R6: виправлення або видалення відсутньої позиції, код 404;
- R7: назву страви змінювати не можна, назва в тілі `PUT` має збігатися з `{id}`, код 400.

Порядок перевірки: R1–R3 (конструктор `BasketItem`), далі R5, R6, R7, R4.

## Стиль вебсторінки

«Ретро-термінал»: моноширинний шрифт, зелений текст на чорному тлі, прості рамки, прямі кути, без тіней і анімацій. Кнопка «Видалити» червона, повідомлення про успіх і відмову оформлені по-різному. Оформлення задається лише у `style.css`.

## Результати запуску

- база даних: `data/fooddelivery.db`, таблиця `basket_items` (відкривається у VS Code розширенням SQLite Viewer). Під час першого запуску таблиця порожня, після перезапуску позиції лишаються;
- теки `data`, `dist` і `node_modules` записані в `.gitignore`; щоб почати з порожнім кошиком, видаліть теку `data`.

## Діаграми

- `docs/class.mmd`: діаграма класів, згрупованих блоками `namespace` model, view, controller, infrastructure, і корінь композиції `main.ts`;
- `docs/sequence.mmd`: діаграма послідовності: запуск через `main.ts` і шляхи запитів `GET`, `POST`, `PUT`, `DELETE` від вебсторінки до бази даних, учасники в блоках `box`;
- `docs/state.mmd`: стани замовлення й доставки;
- `docs/component.puml`: діаграма компонентів PlantUML (переглядається на https://www.plantuml.com/plantuml/uml/);
- `docs/crc.md`: CRC-картки класів TypeScript-версії; `docs/crc.xlsx` лишився від Java-версії.
