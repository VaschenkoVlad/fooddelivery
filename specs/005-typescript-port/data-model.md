# Модель даних: Перенесення на TypeScript (Node.js)

Сутності, атрибути, зв'язки й правила не змінюються: вони описані в [002 data-model.md](../002-food-delivery-prototype/data-model.md), [003 data-model.md](../003-guice-sqlite-storage/data-model.md) і [004 data-model.md](../004-fooddelivery-web-mvc/data-model.md). Тут записано лише те, як вони подаються мовою TypeScript.

## Класи предметної області

| Клас (Java → TypeScript) | Атрибути в TypeScript | Зміни подання |
|---|---|---|
| `Order` | `id`, `customer`, `restaurant`, `requestedDeliveryTime` (`readonly`); `status`, `delivery`, `items` (лише читання ззовні); `basketItemStorage` (`private readonly`, впроваджується через конструктор) | гетери `getX()` → властивості; перевантаження `addItem(item)` / `addItem(dishName, quantity)` → перевантаження сигнатур TypeScript; методи з пакетним доступом (`markInTransit()` тощо) публічні з позначкою в коментарі |
| `BasketItem` | `dishName: string`, `quantity: number`, `unitPrice: number` (`readonly`) | `int` і `double` → `number`; R2 перевіряє `Number.isInteger` |
| `Customer`, `PartnerRestaurant`, `Courier` | як у Java; `id`, `name` — з `DeliveryParticipant` | `extends DeliveryParticipant implements IDeliveryStatus` |
| `Delivery` | `id`, `order`, `mappingService`, `status`, `trackingDetails`, `courier`, `review` | — |
| `Review` | `id`, `customer`, `delivery`, `rating`, `comment` | — |
| `MappingService` | — | — |
| `OrderStatus`, `DeliveryStatus`, `FailureReason` | значення переліку | `enum` TypeScript з рядковими значеннями; `OrderStatus.getDisplayName()` → функція `orderStatusDisplayName(status)` у тому самому модулі |
| `OperationResult` | `success`, `reason`, `message`, `items` (`readonly`) | статичні методи `success()`, `listed()`, `failure()` зберігаються |
| `StorageException` | `message`, `cause` | `extends Error` |

## Записи вигляду

`ApiResponse` (`status`, `body`), `BasketListBody` (`orderId`, `items`), `BasketItemRow` (`dishName`, `quantity`, `unitPrice`), `MessageBody` (`message`): Java-записи → класи з полями `readonly`. Їхні поля задають ключі JSON-відповіді, як і в Java-версії.

## Таблиця бази даних `basket_items`

Схема не змінюється (той самий DDL, що в `SqliteBasketItemStorageService.java`):

| Стовпець | Тип | Обмеження |
|---|---|---|
| `order_id` | TEXT | NOT NULL, первинний ключ разом з `line_number` |
| `line_number` | INTEGER | NOT NULL; нова позиція — `MAX(line_number) + 1` у межах замовлення |
| `dish_name` | TEXT | NOT NULL |
| `quantity` | INTEGER | NOT NULL, `CHECK (quantity > 0)` |
| `unit_price` | REAL | NOT NULL, `CHECK (unit_price > 0)` |

Файл: `data/fooddelivery.db` (замість `target/fooddelivery.db`).

## Правила перевірки даних і стани

Правила R1–R7, порядок перевірки (R1–R3, далі R5, R6, R7, R4) і стани замовлення — як у задачі 004 і `docs/state.mmd`. Тексти повідомлень переносяться дослівно; суми форматуються функцією `formatAmount()` за правилами Java (див. [research.md](research.md), R7).
