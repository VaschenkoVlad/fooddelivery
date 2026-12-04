# Модель даних: Збереження позицій кошика в SQLite

**Задача**: `specs/003-guice-sqlite-storage` | **Дата**: 2026-12-04

## Обраний зв'язок

Композиція `Order "1" *-- "0..*" BasketItem : містить`. Ціле — `Order`, частина — `BasketItem`. Зберігаються значення атрибутів частини та ідентифікатор цілого.

## Таблиця `basket_items` (файл `target/fooddelivery.db`)

| Стовпець | Тип SQLite | Обмеження | Джерело в коді |
|---|---|---|---|
| `order_id` | `TEXT` | `NOT NULL`, частина первинного ключа | `Order.getId()` |
| `line_number` | `INTEGER` | `NOT NULL`, частина первинного ключа | номер позиції в кошику, `items.size()` після додавання |
| `dish_name` | `TEXT` | `NOT NULL` | `BasketItem.getDishName()` |
| `quantity` | `INTEGER` | `NOT NULL`, `CHECK (quantity > 0)` | `BasketItem.getQuantity()` |
| `unit_price` | `REAL` | `NOT NULL`, `CHECK (unit_price > 0)` | `BasketItem.getUnitPrice()` |

Первинний ключ: `(order_id, line_number)`. Повторне збереження з тим самим ключем оновлює `dish_name`, `quantity`, `unit_price` (upsert).

Таблицю створює `SqliteBasketItemStorageService` командою `CREATE TABLE IF NOT EXISTS` під час створення об'єкта.

## Очікуваний вміст після одного запуску

| order_id | line_number | dish_name | quantity | unit_price |
|---|---|---|---|---|
| O-001 | 1 | Борщ | 1 | 150.0 |
| O-001 | 2 | Вареники | 2 | 100.0 |
| O-003 | 1 | Піца | 1 | 280.0 |
| O-004 | 1 | Суп | 1 | 120.0 |

Для `O-002` (порожній кошик) записів немає.

## Сутності коду

### BasketItemStorageService (інтерфейс)

- `saveBasketItem(String orderId, int lineNumber, BasketItem item)` — зберегти позицію кошика замовлення.
- `findBasketItemsByOrder()` — повернути `Map<String, List<BasketItem>>`: ідентифікатор замовлення → позиції в порядку номерів.

### SqliteBasketItemStorageService (реалізація)

- Поле `connection: Connection` (`final`, впроваджується конструктором з `@Inject`).
- Єдиний клас з SQL-запитами: `CREATE TABLE IF NOT EXISTS`, `INSERT … ON CONFLICT(order_id, line_number) DO UPDATE`, `SELECT … ORDER BY order_id, line_number`.

### Order (ціле, змінено)

- Нове поле `basketItemStorage: BasketItemStorageService` (`final`).
- Конструктор `@Inject Order(@Named("orderId") String id, Customer customer, PartnerRestaurant restaurant, @Named("requestedDeliveryTime") String requestedDeliveryTime, BasketItemStorageService basketItemStorage)`.
- `addItem(BasketItem item)`: після перевірок і `items.add(item)` викликає `basketItemStorage.saveBasketItem(id, items.size(), item)`. Відхилене додавання нічого не зберігає.
- Переходи станів не змінюються (`docs/state.mmd`).

### FoodDeliveryModule (модуль Guice)

- `configure()`: `bind(BasketItemStorageService.class).to(SqliteBasketItemStorageService.class).in(Singleton.class)`.
- `@Provides @Singleton Connection provideConnection()`: створює теку `target`, відкриває `jdbc:sqlite:target/fooddelivery.db`; у разі помилки кидає `IllegalStateException` з повідомленням «Відмова: …».

### OrderModule (модуль Guice одного замовлення)

- Поля `orderId`, `customer`, `restaurant`, `requestedDeliveryTime` (`final`).
- `configure()`: прив'язує ці значення для конструктора `Order`; служб не прив'язує.

### BasketItemsWebPage

- `write(Map<String, List<BasketItem>> itemsByOrder, Path file)`: записує HTML у UTF-8; SQL і JDBC не використовує.
