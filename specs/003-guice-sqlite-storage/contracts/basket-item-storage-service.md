# Контракт: BasketItemStorageService

Інтерфейс класу-сервісу збереження позицій кошика. Методи названо мовою предметної області; SQL-запити є лише в реалізації `SqliteBasketItemStorageService`.

## `void saveBasketItem(String orderId, int lineNumber, BasketItem item)`

- **Призначення**: зберегти позицію кошика замовлення.
- **Вхід**: непорожній `orderId`; `lineNumber` ≥ 1 — номер позиції в кошику; валідний `item`.
- **Результат**: у базі даних є запис з ключем `(orderId, lineNumber)` і значеннями `dishName`, `quantity`, `unitPrice`. Якщо запис уже існує, його значення оновлюються.
- **Помилка запису**: виводиться повідомлення українською, що починається з «Відмова:»; виняток не передається викликачу, сценарій продовжується.
- **Викликач**: лише `Order.addItem(BasketItem)` після успішного додавання позиції.

## `Map<String, List<BasketItem>> findBasketItemsByOrder()`

- **Призначення**: отримати всі збережені позиції кошика, згруповані за замовленнями.
- **Результат**: впорядкований за `order_id` словник; у кожному списку позиції йдуть за зростанням `line_number`. Якщо записів немає — порожній словник.
- **Помилка читання**: повідомлення «Відмова: …» і порожній словник.
- **Викликач**: `Main` після завершення сценаріїв.

## Прив'язка в Google Guice

`FoodDeliveryModule.configure()`: `bind(BasketItemStorageService.class).to(SqliteBasketItemStorageService.class).in(Singleton.class)`. Якщо прибрати цю прив'язку, `Injector` не зможе створити `Order`, бо для інтерфейсу немає реалізації, і кине `ConfigurationException`.
