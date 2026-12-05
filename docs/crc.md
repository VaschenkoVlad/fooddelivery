# CRC-картки: TypeScript-версія

Картки повторюють `crc.xlsx` Java-версії. Змінено картки, яких торкнулося перенесення: замість `Main`, `FoodDeliveryModule`, `OrderModule` тепер корінь композиції `main.ts`, замість `JavalinWebServer` клас `ExpressWebServer`, додано модуль `java-text.ts`.

| Клас | Обов'язки | Співвиконавці |
|---|---|---|
| `DeliveryParticipant` | Спільні ідентифікатор і ім'я учасника (`readonly`), перевірка тексту `requireText()` за правилами Java, контракт статусу доставки. | `IDeliveryStatus`, `Customer`, `Courier`, `PartnerRestaurant`, `java-text.ts` |
| `IDeliveryStatus` | Інтерфейс: текстовий статус доставки учасника. | `DeliveryParticipant`, `Customer`, `Courier`, `PartnerRestaurant` |
| `Customer` | Формує замовлення з позиціями й часом доставки; відстежує доставку та залишає один відгук після Delivered. | `Order`, `BasketItem`, `Delivery`, `Review` |
| `Courier` | Приймає готову доставку, оновлює її статус, фіксує неможливість забору чи перешкоду. | `Delivery`, `Order`, `Customer` |
| `PartnerRestaurant` | Підтверджує або відхиляє замовлення, починає його приготування та позначає готовим. | `Order`, `Delivery`, `Courier` |
| `Order` | Клас-ціле моделі: зберігає замовника, ресторан, час і позиції кошика, веде стан замовлення. Читає, додає, виправляє й видаляє позиції кошика, сам перевіряє правила R4–R7 і повертає `OperationResult` без кодів HTTP; з базою даних працює лише через `BasketItemStorageService`, отриманий через конструктор, після кожної зміни читає позиції з бази даних. | `Customer`, `PartnerRestaurant`, `BasketItem`, `Delivery`, `BasketItemStorageService`, `OperationResult`, `FailureReason`, `StorageException`, `java-text.ts` |
| `BasketItem` | Клас-частина моделі: страва замовлення з назвою, кількістю й ціною одиниці; у конструкторі перевіряє правила R1–R3 і кидає `RangeError`. | `Order`, `FoodDeliveryController`, `SqliteBasketItemStorageService`, `java-text.ts` |
| `Delivery` | Веде статус і відстеження від забору до Delivered; повідомляє про перешкоди, не маскуючи невдачу. | `Order`, `Courier`, `MappingService`, `Customer`, `Review` |
| `MappingService` | Надає імітовані відомості маршруту без підключення до зовнішнього сервісу. | `Delivery` |
| `Review` | Зберігає коментар та одну цілу оцінку 1–5 для успішно завершеної доставки. | `Customer`, `Delivery` |
| `OrderStatus` | Перелічує стани замовлення від Draft до Delivered, а також Rejected, Cancelled і PickupFailed; функція `orderStatusDisplayName()` дає їхні українські назви. | `Order`, `Delivery` |
| `DeliveryStatus` | Перелічує стани доставки: очікування кур'єра, у дорозі, доставлено, невдалий забір. | `Delivery` |
| `BasketItemStorageService` | Інтерфейс моделі для збереження позицій кошика: читання, перевірка наявності страви, додавання, виправлення й видалення. | `Order`, `SqliteBasketItemStorageService` |
| `OperationResult` | Результат операції моделі: успіх з повідомленням або списком позицій чи відмова з причиною `FailureReason` і поясненням українською. | `Order`, `FailureReason`, `FoodDeliveryWebView`, `FoodDeliveryController` |
| `FailureReason` | Перелічує причини відмови: VALIDATION, NOT_FOUND, FORBIDDEN, STORAGE_ERROR. | `OperationResult`, `FoodDeliveryWebView` |
| `StorageException` | Виняток збою бази даних; `Order` перетворює його на відмову STORAGE_ERROR. | `SqliteBasketItemStorageService`, `Order` |
| `java-text.ts` | Модуль функцій: `formatAmount()` форматує суму як Java `%.2f`, `trimText()` і `isBlank()` обробляють пробіли як Java `trim()` і `isBlank()`, `requireNonNull()` перевіряє обов'язкові значення. | `Order`, `BasketItem`, `DeliveryParticipant` |
| `FoodDeliveryController` | Контролер: на запит вебсервера створює `BasketItem` зі значень запиту, викликає метод `Order` і передає результат `FoodDeliveryWebView`; `RangeError` конструктора стає відмовою VALIDATION. Не містить SQL і не залежить від Express. | `Order`, `BasketItem`, `FoodDeliveryWebView`, `ExpressWebServer` |
| `FoodDeliveryWebView` | Вигляд: перетворює `OperationResult` на `ApiResponse` з кодом стану (200, 201, 400, 404, 409, 500) і даними: список позицій або повідомлення. | `OperationResult`, `FailureReason`, `ApiResponse`, `BasketListBody`, `BasketItemRow`, `MessageBody`, `FoodDeliveryController` |
| `ApiResponse` | Відповідь вигляду: код стану HTTP і дані (`BasketListBody` або `MessageBody`), які вебсервер записує в JSON. | `FoodDeliveryWebView`, `ExpressWebServer` |
| `BasketListBody` | Дані відповіді зі списком: ідентифікатор замовлення й рядки позицій. | `FoodDeliveryWebView`, `BasketItemRow` |
| `BasketItemRow` | Один рядок списку позицій: назва, кількість, ціна одиниці. | `BasketListBody`, `FoodDeliveryWebView` |
| `MessageBody` | Дані відповіді з повідомленням українською. | `FoodDeliveryWebView` |
| `WebServer` | Інтерфейс інфраструктури: запуск вебсервера з контролером і портом, без типів вебфреймворку; `start()` повертає `Promise`. | `main.ts`, `ExpressWebServer` |
| `ExpressWebServer` | Інфраструктура: віддає статичні файли `public`, оголошує маршрути GET, POST, PUT, DELETE `/api/fooddelivery`, перетворює JSON на значення як `JavalinWebServer` і записує `ApiResponse` у JSON. Єдиний модуль з Express. | `WebServer`, `FoodDeliveryController`, `ApiResponse` |
| `SqliteBasketItemStorageService` | Інфраструктура: створює таблицю `basket_items`, читає, перевіряє наявність, додає, виправляє й видаляє позиції кошика SQL-запитами через `DatabaseSync` модуля `node:sqlite`; помилку SQL перетворює на `StorageException`. Єдиний клас проєкту з SQL. | `BasketItemStorageService`, `BasketItem`, `StorageException`, `main.ts` |
| `main.ts` | Корінь композиції: відкриває з'єднання з `data/fooddelivery.db`, створює `SqliteBasketItemStorageService`, замовлення O-001 у стані «Чернетка», `FoodDeliveryWebView`, `FoodDeliveryController` і `ExpressWebServer`, запускає вебсервер на порту 8080; відмови пише в консоль і завершується з кодом 1. | `Customer`, `PartnerRestaurant`, `Order`, `SqliteBasketItemStorageService`, `FoodDeliveryWebView`, `FoodDeliveryController`, `ExpressWebServer`, `WebServer` |
