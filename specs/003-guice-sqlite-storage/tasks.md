# Завдання: Збереження позицій кошика в SQLite з інверсією залежностей через Google Guice

**Вхідні документи**: `specs/003-guice-sqlite-storage/`

**Передумови**: `plan.md`, `spec.md`; додатково враховано `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, `checklists/` і документи `docs/`.

**Покриття FR-003**: перелік зв'язків і вибір уже записано в `spec.md` (розділ «Обраний зв'язок і спосіб впровадження залежності»), окреме завдання не потрібне.

**Тестування**: Тестовий фреймворк не додається. Перевірка виконується командами з `quickstart.md` і окремим завданням порівняння виводу сценаріїв з еталоном практичної роботи №2.

**Організація**: Завдання згруповано за історіями користувача. Історію 3 (Maven) виконують першою, бо без `pom.xml` неможливо підключити Google Guice і драйвер SQLite.

## Формат завдань

Кожне завдання має чекбокс, послідовний ідентифікатор, необов'язкову позначку `[P]` для незалежної паралельної роботи, позначку історії користувача у її фазі та шлях до файлу.

---

## Фаза 1: Підготовка

**Мета**: Перетворити проєкт на Maven-проєкт і зафіксувати еталон виводу.

- [X] T001 Зберегти еталонний вивід прототипу практичної роботи №2 (компіляція `javac` з `src/`) у тимчасовий файл поза репозиторієм для порівняння в T019
- [X] T002 [US3] Перенести 13 наявних файлів з `src/` до `src/main/java/` командою `git mv`, не змінюючи назв класів і типового пакета (FR-001)
- [X] T003 [US3] Створити `pom.xml` з `groupId` `ua.fooddelivery`, `artifactId` `fooddelivery`, Java 21, кодуванням UTF-8, залежностями `com.google.inject:guice:7.0.0` і `org.xerial:sqlite-jdbc:3.54.1.0`, плагінами `maven-compiler-plugin` 3.14.0 і `exec-maven-plugin` 3.6.3 (`mainClass` = `Main`) (FR-001, FR-002)
- [X] T004 [US3] Перевірити, що `.gitignore` містить `target/`, і що `mvn clean compile` збирає перенесені класи без змін коду

**Контрольна точка**: `mvn clean compile exec:java` виводить ті самі чотири сценарії, що й практична робота №2.

---

## Фаза 2: Основа збереження даних

**Мета**: Створити абстракцію, її реалізацію з SQL і модуль Google Guice.

- [X] T005 [P] Створити інтерфейс `src/main/java/BasketItemStorageService.java` з методами `saveBasketItem(String orderId, int lineNumber, BasketItem item)` і `findBasketItemsByOrder()` за `contracts/basket-item-storage-service.md`
- [X] T006 Створити `src/main/java/SqliteBasketItemStorageService.java`: `@Inject`-конструктор з `Connection`, `CREATE TABLE IF NOT EXISTS basket_items`, upsert за `(order_id, line_number)`, `SELECT … ORDER BY order_id, line_number`, повідомлення «Відмова: …» у разі помилки (FR-004, FR-005, FR-015)
- [X] T007 Створити `src/main/java/FoodDeliveryModule.java`, що успадковує `AbstractModule`: `bind(BasketItemStorageService.class).to(SqliteBasketItemStorageService.class).in(Singleton.class)` і `@Provides @Singleton Connection provideConnection()` з `jdbc:sqlite:target/fooddelivery.db` (FR-008)

**Контрольна точка**: SQL-запити є лише в `SqliteBasketItemStorageService`.

---

## Фаза 3: Історія користувача 1 — Збереження позицій кошика (P1)

**Мета**: `Order` зберігає кожну додану позицію через інтерфейс і створюється через `Injector`.

**Незалежна перевірка**: Після запуску таблиця `basket_items` у `target/fooddelivery.db` містить 4 позиції з `data-model.md`.

- [X] T008 [US1] Змінити `src/main/java/Order.java`: поле `final BasketItemStorageService basketItemStorage`, конструктор з `@Inject` і `@Named` для ідентифікатора й часу, виклик `basketItemStorage.saveBasketItem(id, items.size(), item)` після успішного додавання в `addItem(BasketItem)`; перевантаження `addItem(dishName, quantity)` і далі делегує до `addItem(BasketItem)`, тому теж зберігає позицію (FR-006, FR-007, US1 сценарії 2–3)
- [X] T009 [P] [US1] Створити `src/main/java/OrderModule.java`, що успадковує `AbstractModule` і прив'язує значення конструктора одного замовлення без прив'язки служб (FR-008)
- [X] T010 [US1] Змінити `src/main/java/Main.java`: створити `Injector` викликом `Guice.createInjector(new FoodDeliveryModule())`, отримувати кожне `Order` через `injector.createChildInjector(new OrderModule(...)).getInstance(Order.class)`, не змінюючи повідомлень сценаріїв (FR-008, FR-010)
- [X] T011 [US1] Обробити в `src/main/java/Main.java` неможливість відкрити з'єднання з базою даних: вивести повідомлення «Відмова: …» і завершити програму (FR-015)

**Контрольна точка**: У коді немає `new Order(`; позиції всіх сценаріїв, крім порожнього кошика, є в базі даних.

---

## Фаза 4: Історія користувача 2 — Вебсторінка з даними (P1)

**Мета**: Після сценаріїв прочитати позиції з бази даних і записати статичну вебсторінку.

**Незалежна перевірка**: `target/basket-items.html` показує ті самі 4 позиції, що й таблиця `basket_items`.

- [X] T012 [P] [US2] Створити `src/main/java/BasketItemsWebPage.java`, який записує `target/basket-items.html` у UTF-8 за `contracts/basket-items-web-page.md` без SQL і JDBC (FR-009)
- [X] T013 [US2] Додати в `src/main/java/Main.java` після сценаріїв читання `findBasketItemsByOrder()` через `injector.getInstance(BasketItemStorageService.class)`, запис вебсторінки та підсумковий блок у консолі (FR-009, FR-010)

**Контрольна точка**: Вебсторінка відкривається в браузері, українські назви страв без спотворень.

---

## Фаза 5: Історія користувача 3 — Збирання, запуск і документація (P2)

**Мета**: Описати запуск Maven і показати роботу Google Guice на діаграмах.

**Незалежна перевірка**: Команди з `README.md` збирають і запускають проєкт; діаграми відповідають коду.

- [X] T014 [US3] Переписати `README.md`: опис функції, вимоги (JDK 21, Maven), команди `chcp 65001`, `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8`, `mvn clean compile exec:java`, шлях до `target/basket-items.html` і `target/fooddelivery.db` (FR-011)
- [X] T015 [P] [US3] Оновити `docs/class.mmd`: `BasketItemStorageService`, `SqliteBasketItemStorageService`, `FoodDeliveryModule` і `OrderModule` як нащадки `AbstractModule`, `Injector`, `BasketItemsWebPage`, новий конструктор `Order`, змінені методи `Main` (параметр `Injector`, `createOrder(...)`, `publishBasketItemsPage(...)`), зв'язки реалізації та залежності (FR-012)
- [X] T016 [P] [US3] Оновити `docs/sequence.mmd`: `Guice.createInjector`, `configure()` і `bind(...).to(...)`, `createChildInjector`, `getInstance(Order.class)`, `provideConnection()`, створення `SqliteBasketItemStorageService` і `Order` з впровадженою залежністю, виклик `saveBasketItem(...)`, читання й запис вебсторінки (FR-013)
- [X] T017 [P] [US3] Додати до `docs/crc.xlsx` картки нових класів і оновити картки `Order` та `Main` (FR-016)

---

## Фаза 6: Перевірка

**Мета**: Підтвердити критерії успіху за `quickstart.md`.

- [X] T018 Виконати `mvn clean compile exec:java` командами з `README.md` і переконатися в `BUILD SUCCESS` (SC-004)
- [X] T019 Порівняти вивід чотирьох сценаріїв з еталоном T001 рядок у рядок (SC-003)
- [X] T020 Перевірити вміст `target/fooddelivery.db` (4 записи) і `target/basket-items.html` (SC-001, SC-002)
- [X] T021 Повторно запустити `mvn compile exec:java` без `clean` і переконатися, що записів залишилось 4 (SC-006)
- [X] T022 Перевірити пошуком у `src/main/java`, що `new Order(` відсутній, а SQL-запити є лише в `SqliteBasketItemStorageService.java`; `git status` не показує файлів з `target` (SC-005, FR-014)

---

## Залежності та порядок виконання

- Фаза 1 → Фаза 2 → Фаза 3 → Фаза 4 → Фаза 5 → Фаза 6.
- T005 перед T006, T007, T008; T006 і T007 перед T010; T008 і T009 перед T010; T012 перед T013.
- T015–T017 виконуються після T013, бо відображають остаточний код.

### Паралельні можливості

```text
T005 [P] BasketItemStorageService.java
T009 [P] OrderModule.java
T012 [P] BasketItemsWebPage.java
T015 [P] docs/class.mmd   T016 [P] docs/sequence.mmd   T017 [P] docs/crc.xlsx
```

## Стратегія реалізації

### MVP

Фази 1–3: Maven-проєкт, абстракція збереження, модуль Guice і створення `Order` через `Injector`. Цього достатньо, щоб позиції кошика з'явилися в базі даних.

### Інкрементальна доставка

1. Перенести код у Maven і переконатися, що вивід не змінився.
2. Додати інтерфейс, клас-сервіс і модуль Google Guice.
3. Впровадити залежність у `Order` і створювати замовлення через `Injector`.
4. Додати вебсторінку.
5. Оновити README, діаграми й CRC-картки, виконати перевірки.
