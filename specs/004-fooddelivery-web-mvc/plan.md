# План реалізації: Вебінтерфейс кошика замовлення за шаблоном «Модель-Вигляд-Контролер»

**Гілка**: `mvc` | **Дата**: 2026-12-04 | **Специфікація**: [spec.md](spec.md)

**Вхід**: Специфікація функції `specs/004-fooddelivery-web-mvc/spec.md`.

## Підсумок

Замінити консольні сценарії й статичну сторінку `target/basket-items.html` вебінтерфейсом на Javalin. `Main` отримує замовлення `O-001` з `Injector` (через `OrderModule`), створює вигляд `FoodDeliveryWebView` і контролер `FoodDeliveryController(order, view)`, отримує з `Injector` вебсервер `WebServer` і запускає його на порту 8080. `JavalinWebServer` оголошує маршрути `/api/fooddelivery`, перетворює JSON і віддає статичну сторінку з `src/main/resources/public`. Контролер створює `BasketItem` зі значень запиту й викликає методи `Order`, які перевіряють правила R1–R7 за даними бази даних і повертають `OperationResult`. Вигляд перетворює результат на `ApiResponse` з кодом стану й даними. SQL лишається в `SqliteBasketItemStorageService`, інтерфейс якого доповнюється методами читання, перевірки, додавання, виправлення й видалення.

## Технічний контекст

**Мова/версія**: Java 21 (`maven.compiler.release` 21), JDK Temurin 21.

**Основні залежності**: Maven 3.9.11; Google Guice 7.0.0; sqlite-jdbc 3.54.1.0; нові: Javalin 6.7.0 (`io.javalin:javalin`, вбудований Jetty 11), Jackson 2.19.2 (`com.fasterxml.jackson.core:jackson-databind`), slf4j-simple 2.0.17 (`org.slf4j:slf4j-simple`). Плагіни `maven-compiler-plugin` 3.14.0 і `exec-maven-plugin` 3.6.3 без змін.

**Зберігання**: Той самий файл `target/fooddelivery.db` і таблиця `basket_items` (`order_id`, `line_number`, `dish_name`, `quantity`, `unit_price`, первинний ключ `order_id` + `line_number`). Схема не змінюється.

**Вебсторінка**: HTML, CSS і JavaScript без бібліотек; файли `index.html`, `script.js`, `style.css` у `src/main/resources/public`. CSS- чи JavaScript-бібліотека не використовується (розробник відмовився від Tailwind CSS і Bootstrap, див. research.md, R5).

**Тестування**: Тестовий фреймворк не додається. Перевірка за [quickstart.md](quickstart.md): запуск `mvn clean compile exec:java`, запити `curl` до маршрутів, дії на вебсторінці зі знімками екрана, перевірка бази даних і пошук імпортів `io.javalin`, `com.fasterxml.jackson` та SQL у коді.

**Цільова платформа**: Windows PowerShell або bash у GitHub Codespace з JDK 21+ і Maven; веббраузер на `http://localhost:8080/`.

**Тип проєкту**: Одномодульний навчальний Java-вебзастосунок на Maven.

**Цілі продуктивності**: Не застосовуються; один користувач і кілька записів.

**Обмеження**: Порт 8080 вільний; Javalin і Jackson лише в `JavalinWebServer`; SQL лише в `SqliteBasketItemStorageService`; класи предметної області не Singleton; консоль лише для повідомлень про запуск.

**Масштаб**: Нові класи `OperationResult`, `FailureReason`, `StorageException` (модель), `FoodDeliveryController` (контролер), `FoodDeliveryWebView`, `ApiResponse`, `BasketItemRow`, `BasketListBody`, `MessageBody` (вигляд), `WebServer`, `JavalinWebServer` (інфраструктура); змінюються `Order`, `BasketItem` (тексти відмов), `BasketItemStorageService`, `SqliteBasketItemStorageService`, `FoodDeliveryModule`, `Main`; вилучається `BasketItemsWebPage`; додаються три статичні файли; оновлюються `pom.xml`, `README.md`, `docs/class.mmd`, `docs/sequence.mmd`, `docs/crc.xlsx`, створюється `docs/component.puml`.

## Перевірка конституції

| Принцип | Перевірка для функції | Результат |
|---|---|---|
| I. Мінімальна складність | Одна сторінка без бібліотек, один контролер, один вигляд, одна реалізація вебсервера; таблиця бази даних не змінюється. | Пройдено |
| II. Єдина відповідальність класу | Правила — `Order` і `BasketItem`; SQL — `SqliteBasketItemStorageService`; коди стану — `FoodDeliveryWebView`; маршрути й JSON — `JavalinWebServer`; посередництво — `FoodDeliveryController`. | Пройдено |
| III. Імітація зовнішніх операцій | Доставка й картографічна служба лишаються імітованими; вебсервер і база даних працюють реально. | Пройдено |
| IV. Maven, SQLite і локальний вебсервер | Нові бібліотеки в `pom.xml`; один вебсервер на порту 8080. | Пройдено |
| V. Впровадження через конструктор або setter | `Order` отримує `BasketItemStorageService` через `@Inject`-конструктор (поле `final`); контролер отримує модель і вигляд через конструктор (поля `final`); `JavalinWebServer` створює Guice. | Пройдено |
| VI. Мова програмних елементів | Ідентифікатори англійською, коментарі й повідомлення українською. | Пройдено |
| VII. Текстові UML-діаграми | `docs/class.mmd`, `docs/sequence.mmd`, `docs/component.puml`. | Пройдено |
| VIII. Специфікація українською | Усі документи задачі 004 українською. | Пройдено |
| IX. Інверсія залежностей і модуль Guice | `WebServer` → `JavalinWebServer` (Singleton) і `BasketItemStorageService` → `SqliteBasketItemStorageService` у `FoodDeliveryModule`; `Order` не Singleton і створюється через `Injector`. | Пройдено |
| X. SQL лише в класах-сервісах | Нові SQL-запити (`SELECT`, `INSERT … SELECT MAX`, `UPDATE`, `DELETE`) лише в `SqliteBasketItemStorageService`. | Пройдено |
| XI. MVC | Модель повертає `OperationResult` без кодів HTTP; контролер без SQL і Javalin; вигляд без правил і Javalin. | Пройдено |
| XII. Обробка на сервері й оформлення | `script.js` лише надсилає запити й показує відповіді, форма `novalidate`; оформлення лише в `style.css`. | Пройдено |
| XIII. Вебфреймворк в одному класі | Імпорти `io.javalin` і `com.fasterxml.jackson` лише в `JavalinWebServer`; `WebServer` без типів Javalin. | Пройдено |
| XIV. Вебінтерфейс замість консолі | Сценарії й `BasketItemsWebPage` вилучено; `Main` лише запускає вебсервер. | Пройдено |

**Результат початкової перевірки**: порушень немає.

## Структура проєкту

### Документація функції

```text
specs/004-fooddelivery-web-mvc/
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
│   └── requirements.md
└── tasks.md
```

### Код і артефакти

```text
pom.xml                               # + javalin, jackson-databind, slf4j-simple
src/main/java/
├── Order.java                        # model: listBasketItems, addBasketItem, updateBasketItem, deleteBasketItem
├── BasketItem.java                   # model: тексти відмов R1–R3
├── BasketItemStorageService.java     # model: нові методи мовою предметної області
├── OperationResult.java              # model (новий)
├── FailureReason.java                # model (новий)
├── StorageException.java             # model (новий)
├── FoodDeliveryController.java       # controller (новий)
├── FoodDeliveryWebView.java          # view (новий)
├── ApiResponse.java                  # view (новий)
├── BasketItemRow.java                # view (новий)
├── BasketListBody.java               # view (новий)
├── MessageBody.java                  # view (новий)
├── WebServer.java                    # infrastructure (новий)
├── JavalinWebServer.java             # infrastructure (новий)
├── SqliteBasketItemStorageService.java # infrastructure: нові SQL-запити
├── FoodDeliveryModule.java           # infrastructure: + WebServer → JavalinWebServer
├── OrderModule.java                  # infrastructure: без змін
├── Main.java                         # запуск вебсервера замість сценаріїв
└── … класи предметної області задач 002–003 без змін
src/main/resources/public/
├── index.html
├── script.js
└── style.css
docs/class.mmd, docs/sequence.mmd, docs/component.puml, docs/crc.xlsx
README.md
```

`BasketItemsWebPage.java` вилучається.

## Підхід до реалізації

1. `pom.xml`: додати три залежності.
2. Модель: `OperationResult`, `FailureReason`, `StorageException`; нові методи `BasketItemStorageService`; методи `Order` з порядком перевірки R5 → R6 → R7 → R4 і синхронізацією `items` з базою даних; уточнити тексти відмов `BasketItem`.
3. Інфраструктура збереження: нові методи `SqliteBasketItemStorageService`; помилки SQL перетворюються на `StorageException`.
4. Вигляд: записи `ApiResponse`, `BasketItemRow`, `BasketListBody`, `MessageBody` і клас `FoodDeliveryWebView` з відображенням `FailureReason` на коди.
5. Контролер: `FoodDeliveryController` з методами `list()`, `add(...)`, `update(...)`, `delete(...)`.
6. Вебсервер: `WebServer`, `JavalinWebServer`, прив'язка в `FoodDeliveryModule`.
7. `Main`: запуск без сценаріїв, вилучення `BasketItemsWebPage`.
8. Вебсторінка: `index.html`, `script.js`, `style.css` у стилі «Ретро-термінал».
9. Документація: `README.md`, діаграми, CRC-картки.

## Зовнішні контракти

- [contracts/rest-api.md](contracts/rest-api.md) — маршрути, дані запиту, коди стану й приклади JSON.
- [contracts/web-server.md](contracts/web-server.md) — інтерфейс `WebServer` і нові методи `BasketItemStorageService`.

## Перевірка конституції після проєктування

Після проєктування моделі даних і контрактів порушень не виявлено: вебфреймворк і JSON ізольовано в `JavalinWebServer`, SQL у `SqliteBasketItemStorageService`, модель не знає про HTTP.

## Відстеження складності

| Відхилення | Чому потрібне | Чому простіша альтернатива не підходить |
|---|---|---|
| Окремі записи `BasketItemRow`, `BasketListBody`, `MessageBody` | Задають форму JSON у вигляді, щоб Jackson не серіалізував доменні класи напряму | Серіалізація `BasketItem` напряму зробила б модель залежною від формату відповіді |
| Код 500 для помилки бази даних | Збій бази даних не є порушенням правила | Код 400 чи 409 вводив би користувача в оману |
