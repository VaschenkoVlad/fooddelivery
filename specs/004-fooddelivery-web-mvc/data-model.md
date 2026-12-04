# Модель даних: Вебінтерфейс кошика замовлення за шаблоном MVC

## Модель (model)

### Order (клас-ціле, змінюється)

| Елемент | Опис |
|---|---|
| `id`, `customer`, `restaurant`, `requestedDeliveryTime`, `status` | Як у задачах 002–003; у вебінтерфейсі `O-001`, Олена, «Ресторан «Смак»», 18:30, `Draft` |
| `items: List<BasketItem>` | Колекція позицій; після читання й кожної зміни дорівнює позиціям замовлення в базі даних |
| `basketItemStorage: BasketItemStorageService` (`final`) | Впроваджується через `@Inject`-конструктор, як у задачі 003 |
| `listBasketItems(): OperationResult` | Читає позиції з бази даних; успіх зі списком або `STORAGE_ERROR` |
| `addBasketItem(BasketItem): OperationResult` | R5 → R4 → додавання |
| `updateBasketItem(String dishName, BasketItem): OperationResult` | R5 → R6 → R7 → виправлення `quantity` і `unitPrice` |
| `deleteBasketItem(String dishName): OperationResult` | R5 → R6 → видалення |
| `addItem(BasketItem): Order` | Метод задач 002–003 зберігається; делегує `addBasketItem` і кидає `IllegalStateException`, якщо модель відмовила |

### BasketItem (клас-частина, без змін структури)

| Атрибут | Тип | Правило |
|---|---|---|
| `dishName` | `String` | R1: обов'язкова, без пробілів по краях; ідентифікатор позиції в кошику (R4) |
| `quantity` | `int` | R2: більше 0 |
| `unitPrice` | `double` | R3: скінченне, більше 0 |

Конструктор кидає `IllegalArgumentException` з поясненням українською, якщо порушено R1–R3.

### OperationResult (новий)

| Елемент | Опис |
|---|---|
| `success: boolean` | Успіх чи відмова |
| `reason: FailureReason` | Причина відмови; `null` для успіху |
| `message: String` | Пояснення українською |
| `items: List<BasketItem>` | Позиції для результату читання; порожній список для інших результатів |
| `success(String)`, `listed(List<BasketItem>)`, `failure(FailureReason, String)` | Фабричні методи |

### FailureReason (новий перелік)

`VALIDATION` (дані не пройшли перевірку), `NOT_FOUND` (позицію не знайдено), `FORBIDDEN` (зміна заборонена), `STORAGE_ERROR` (помилка бази даних).

### StorageException (новий)

Неперевірюваний виняток моделі; реалізація класу-сервісу кидає його, коли SQL-запит не виконався. `Order` перетворює його на відмову `STORAGE_ERROR`.

### BasketItemStorageService (інтерфейс моделі, змінюється)

| Метод | Опис |
|---|---|
| `findBasketItems(String orderId): List<BasketItem>` | Позиції замовлення за зростанням номера позиції |
| `containsBasketItem(String orderId, String dishName): boolean` | Чи є страва в кошику замовлення |
| `addBasketItem(String orderId, BasketItem item): void` | Нова позиція з номером, на одиницю більшим за найбільший |
| `updateBasketItem(String orderId, BasketItem item): boolean` | Нові `quantity` і `unitPrice` позиції з назвою `item.dishName`; `false`, якщо позиції немає |
| `deleteBasketItem(String orderId, String dishName): boolean` | Видаляє позицію; `false`, якщо її немає |

Методи задачі 003 `saveBasketItem(...)` і `findBasketItemsByOrder()` замінено цими методами, бо статичної сторінки більше немає, а номер позиції обчислює сервіс.

## Вигляд (view)

| Клас | Опис |
|---|---|
| `FoodDeliveryWebView` | `list(String orderId, OperationResult)`, `added(...)`, `updated(...)`, `deleted(...)` → `ApiResponse` |
| `ApiResponse(int status, Object body)` | Код стану й дані відповіді |
| `BasketItemRow(String dishName, int quantity, double unitPrice)` | Рядок таблиці в JSON |
| `BasketListBody(String orderId, List<BasketItemRow> items)` | Відповідь читання |
| `MessageBody(String message)` | Повідомлення про успіх чи відмову |

## Контролер (controller)

`FoodDeliveryController(Order order, FoodDeliveryWebView view)`: `list()`, `add(String dishName, int quantity, double unitPrice)`, `update(String id, String dishName, int quantity, double unitPrice)`, `delete(String id)` → `ApiResponse`.

## Інфраструктура (infrastructure)

| Клас | Опис |
|---|---|
| `WebServer` | `start(FoodDeliveryController controller, int port)` |
| `JavalinWebServer` | Маршрути, JSON, статичні файли `/public` |
| `SqliteBasketItemStorageService` | SQL до таблиці `basket_items` |
| `FoodDeliveryModule` | `BasketItemStorageService` → `SqliteBasketItemStorageService` (Singleton), `WebServer` → `JavalinWebServer` (Singleton), `@Provides @Singleton Connection` |
| `OrderModule` | Значення конструктора `Order` для дочірнього `Injector` |

## Таблиця бази даних (без змін)

`basket_items(order_id TEXT, line_number INTEGER, dish_name TEXT, quantity INTEGER > 0, unit_price REAL > 0, PRIMARY KEY (order_id, line_number))`.

## Переходи стану

Стан замовлення у вебінтерфейсі не змінюється й лишається «Чернетка»; за іншого стану (наприклад, після `submit()` у коді предметної області) зміни позицій заборонені (R5).
