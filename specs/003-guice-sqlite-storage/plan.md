# План реалізації: Збереження позицій кошика в SQLite з інверсією залежностей через Google Guice

**Гілка**: `di` | **Дата**: 2026-12-04 | **Специфікація**: [spec.md](spec.md)

**Вхід**: Специфікація функції `specs/003-guice-sqlite-storage/spec.md`.

## Підсумок

Перетворити прототип практичної роботи №2 на Maven-проєкт `fooddelivery` і зберігати позиції кошика (`BasketItem`, частина композиції з `Order`) у файлі SQLite `target/fooddelivery.db`. `Order` отримує через конструктор з `@Inject` лише інтерфейс `BasketItemStorageService` і після додавання позиції викликає `saveBasketItem(...)`. Модуль `FoodDeliveryModule` прив'язує інтерфейс до `SqliteBasketItemStorageService` і надає `Connection` методом `@Provides`. Кожне замовлення створюється через `Injector.getInstance(Order.class)`. Після сценаріїв `Main` читає позиції через той самий інтерфейс, а `BasketItemsWebPage` записує `target/basket-items.html`.

## Технічний контекст

**Мова/версія**: Java 21 (`maven.compiler.release` 21), JDK Temurin 21.

**Основні залежності**: Maven 3.9.11; Google Guice 7.0.0 (`com.google.inject:guice`); JDBC-драйвер SQLite 3.54.1.0 (`org.xerial:sqlite-jdbc`); плагіни `maven-compiler-plugin` 3.14.0 і `exec-maven-plugin` 3.6.3.

**Зберігання**: Файл SQLite `target/fooddelivery.db`, таблиця `basket_items`, з'єднання за JDBC URL `jdbc:sqlite:target/fooddelivery.db`. Інші об'єкти, як і раніше, живуть лише в пам'яті.

**Тестування**: Тестовий фреймворк не додається. Перевірка за [quickstart.md](quickstart.md): збирання й запуск командою `mvn clean compile exec:java`, порівняння виводу сценаріїв з еталоном практичної роботи №2, перегляд таблиці у SQLite Viewer, перегляд вебсторінки, повторний запуск без `clean` і пошук `new Order(` та SQL-запитів у коді.

**Цільова платформа**: Консоль Windows PowerShell або bash у GitHub Codespace з JDK 21+ і Maven; запуск з кореня репозиторію.

**Тип проєкту**: Одномодульний навчальний Java CLI-застосунок на Maven.

**Цілі продуктивності**: Не застосовуються; кілька записів у локальному файлі.

**Обмеження**: Без мережевих сервісів і серверних СУБД; повідомлення сценаріїв не змінюються; SQL лише в `SqliteBasketItemStorageService`; Guice лише для залежності `Order` від `BasketItemStorageService`.

**Масштаб**: 13 наявних класів переносяться без змін назв і пакета; додаються 5 класів (`BasketItemStorageService`, `SqliteBasketItemStorageService`, `FoodDeliveryModule`, `OrderModule`, `BasketItemsWebPage`), змінюються `Order` і `Main`, оновлюються `pom.xml`, `README.md`, `docs/class.mmd`, `docs/sequence.mmd` і `docs/crc.xlsx`.

## Перевірка конституції

| Принцип | Перевірка для функції | Результат |
|---|---|---|
| I. Мінімальна складність | Одна таблиця, один інтерфейс з двома методами, одна реалізація. Guice лише для однієї залежності; другий модуль `OrderModule` потрібен тільки для передавання значень конструктора `Order` (див. research.md, R4). | Пройдено |
| II. Єдина відповідальність класу | Зберігання даних — `SqliteBasketItemStorageService`, конфігурація Guice — модулі, HTML — `BasketItemsWebPage`, предметні правила лишаються в `Order`. | Пройдено |
| III. Імітація зовнішніх операцій | Маршрут і доставка й далі імітуються повідомленнями; реальне збереження в SQLite дозволено принципом III. | Пройдено |
| IV. Командний рядок, Maven і SQLite | `pom.xml`, запуск `mvn clean compile exec:java`, база даних у файлі без сервера. | Пройдено |
| V. Впровадження через конструктор або setter | Constructor Injection з `@Inject`, поле `final`; статичного доступу до сервісу немає. | Пройдено |
| VI. Мова програмних елементів | Нові ідентифікатори англійською, коментарі й повідомлення українською. | Пройдено |
| VII. Текстові UML-діаграми | Оновлюються `docs/class.mmd` і `docs/sequence.mmd`. | Пройдено |
| VIII. Специфікація українською | Усі документи задачі 003 українською. | Пройдено |
| IX. Інверсія залежностей і модуль Guice | `Order` знає лише `BasketItemStorageService`; прив'язка й `@Provides Connection` у `FoodDeliveryModule`; `Order` створюється через `Injector`. | Пройдено |
| X. SQL лише в класах-сервісах | `CREATE TABLE`, `INSERT … ON CONFLICT`, `SELECT` лише в `SqliteBasketItemStorageService`. | Пройдено |

**Результат початкової перевірки**: порушень немає.

## Структура проєкту

### Документація функції

```text
specs/003-guice-sqlite-storage/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── basket-item-storage-service.md
│   └── basket-items-web-page.md
├── checklists/
│   ├── requirements.md
│   └── di-storage.md
└── tasks.md            # створює /speckit-tasks
```

### Код і артефакти

```text
pom.xml
src/main/java/
├── BasketItem.java
├── BasketItemStorageService.java        # новий: інтерфейс класу-сервісу
├── SqliteBasketItemStorageService.java  # новий: SQL-запити до SQLite
├── FoodDeliveryModule.java              # новий: bind(...).to(...), @Provides Connection
├── OrderModule.java                     # новий: значення конструктора Order
├── BasketItemsWebPage.java              # новий: target/basket-items.html
├── Order.java                           # змінено: @Inject-конструктор, saveBasketItem(...)
├── Main.java                            # змінено: Injector, getInstance(Order.class), вебсторінка
├── Courier.java, Customer.java, Delivery.java, DeliveryParticipant.java,
├── DeliveryStatus.java, IDeliveryStatus.java, MappingService.java,
└── OrderStatus.java, PartnerRestaurant.java, Review.java   # без змін

docs/
├── class.mmd       # оновлено
├── sequence.mmd    # оновлено
├── state.mmd
├── usecase.puml
└── crc.xlsx        # нові картки

README.md           # команди Maven, шлях до вебсторінки
.gitignore          # target/ уже є
```

**Рішення щодо структури**: Класи переносяться з `src/` до `src/main/java/` у тому самому типовому пакеті (FR-001); нові класи теж у типовому пакеті, бо з іменованого пакета неможливо звернутися до класів типового пакета. Каталог `src/main/resources` не потрібен.

## Підхід до реалізації

1. Додати `pom.xml` (Java 21, UTF-8, Guice, sqlite-jdbc, `exec.mainClass` = `Main`) і перенести 13 файлів до `src/main/java/` через `git mv`.
2. Створити `BasketItemStorageService` з методами `saveBasketItem(String orderId, int lineNumber, BasketItem item)` і `findBasketItemsByOrder()` (контракт: [contracts/basket-item-storage-service.md](contracts/basket-item-storage-service.md)).
3. Створити `SqliteBasketItemStorageService`: `@Inject`-конструктор з `Connection`, `CREATE TABLE IF NOT EXISTS`, upsert за `(order_id, line_number)`, `SELECT … ORDER BY order_id, line_number`; помилки запису — повідомлення «Відмова: …».
4. Створити `FoodDeliveryModule extends AbstractModule`: `bind(BasketItemStorageService.class).to(SqliteBasketItemStorageService.class).in(Singleton.class)` і `@Provides @Singleton Connection provideConnection()`, що створює теку `target`.
5. Створити `OrderModule extends AbstractModule`, який прив'язує значення конструктора одного замовлення (`@Named("orderId")`, `Customer`, `PartnerRestaurant`, `@Named("requestedDeliveryTime")`).
6. Змінити `Order`: `@Inject`-конструктор з параметром `BasketItemStorageService`, поле `final`, виклик `saveBasketItem(id, items.size(), item)` у `addItem(BasketItem)`.
7. Змінити `Main`: один `Injector` з `FoodDeliveryModule`; замовлення сценаріїв створюються через `injector.createChildInjector(new OrderModule(...)).getInstance(Order.class)`; після сценаріїв читання позицій і `BasketItemsWebPage`; повідомлення сценаріїв не змінюються.
8. Створити `BasketItemsWebPage` (контракт: [contracts/basket-items-web-page.md](contracts/basket-items-web-page.md)).
9. Оновити `README.md`, `docs/class.mmd`, `docs/sequence.mmd`, `docs/crc.xlsx`; перевірити `.gitignore`.
10. Виконати перевірки з [quickstart.md](quickstart.md).

## Зовнішні контракти

- [contracts/basket-item-storage-service.md](contracts/basket-item-storage-service.md) — інтерфейс класу-сервісу та його поведінка.
- [contracts/basket-items-web-page.md](contracts/basket-items-web-page.md) — формат вебсторінки й підсумкового блоку в консолі.

## Перевірка конституції після проєктування

Модель даних ([data-model.md](data-model.md)) має одну таблицю для атрибутів частини композиції. Доменний клас `Order` залежить від інтерфейсу, реалізація прив'язується в модулі, SQL зосереджено в одному класі-сервісі, генератор сторінки отримує вже прочитані об'єкти `BasketItem`. `MappingService` залишається імітаційним класом без зовнішніх ресурсів, що відповідає винятку принципу IX. **Порушень немає.**

## Відстеження складності

| Відхилення від мінімального рішення | Навіщо потрібне | Чому простіша альтернатива не підходить |
|---|---|---|
| Другий модуль `OrderModule` і дочірній `Injector` для кожного замовлення | `Injector` має отримати значення конструктора `Order`, різні для чотирьох сценаріїв | Окремий `Injector` на кожне замовлення відкривав би нове з'єднання з базою; `AssistedInject` потребує ще однієї бібліотеки й створює `Order` через фабрику, а не `getInstance(...)` |
