# Завдання: Вебінтерфейс кошика замовлення за шаблоном «Модель-Вигляд-Контролер»

**Вхідні документи**: `specs/004-fooddelivery-web-mvc/`

**Передумови**: `plan.md`, `spec.md`; додатково враховано `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, `specify-prompt.md`.

**Тестування**: Тестовий фреймворк не додається. Перевірка виконується командами з `quickstart.md`, запитами до маршрутів і діями на вебсторінці.

**Організація**: Завдання згруповано за історіями користувача. Модель, вигляд, контролер і вебсервер потрібні всім історіям, тому їх винесено в основну фазу.

## Формат завдань

Кожне завдання має чекбокс, послідовний ідентифікатор, необов'язкову позначку `[P]` для незалежної паралельної роботи, позначку історії користувача у її фазі та шлях до файлу.

---

## Фаза 1: Підготовка

- [X] T001 Додати до `pom.xml` залежності `io.javalin:javalin:6.7.0`, `com.fasterxml.jackson.core:jackson-databind:2.19.2` і `org.slf4j:slf4j-simple:2.0.17`; перевірити `mvn -q dependency:resolve` (FR-007, FR-013)
- [X] T002 Створити теку `src/main/resources/public` для статичних файлів вебсторінки (FR-009)

---

## Фаза 2: Основа MVC (блокує всі історії)

### Модель

- [X] T003 [P] Створити перелік `FailureReason` (`VALIDATION`, `NOT_FOUND`, `FORBIDDEN`, `STORAGE_ERROR`) у `src/main/java/FailureReason.java` (FR-002)
- [X] T004 [P] Створити клас результату `OperationResult` з фабриками `success`, `listed`, `failure` у `src/main/java/OperationResult.java`; кодів стану HTTP у ньому немає (FR-001, FR-002)
- [X] T005 [P] Створити неперевірюваний виняток `StorageException` у `src/main/java/StorageException.java` (FR-001)
- [X] T006 Замінити методи `BasketItemStorageService` на `findBasketItems`, `containsBasketItem`, `addBasketItem`, `updateBasketItem`, `deleteBasketItem` у `src/main/java/BasketItemStorageService.java` (FR-005)
- [X] T007 Реалізувати нові методи з SQL-запитами й `StorageException` у `src/main/java/SqliteBasketItemStorageService.java`; схема таблиці `basket_items` без змін (FR-005, X)
- [X] T008 Уточнити тексти відмов R2 і R3 у конструкторі `src/main/java/BasketItem.java` (R1–R3)
- [X] T009 Додати до `src/main/java/Order.java` методи `listBasketItems`, `addBasketItem`, `updateBasketItem`, `deleteBasketItem` з перевірками R5 → R6 → R7 → R4, синхронізацією `items` з базою даних і перетворенням `StorageException` на `STORAGE_ERROR`; `addItem(BasketItem)` делегує `addBasketItem` (FR-002–FR-004)

### Вигляд (серверна частина)

- [X] T010 [P] Створити записи `ApiResponse`, `BasketItemRow`, `BasketListBody`, `MessageBody` у `src/main/java/` (FR-008)
- [X] T011 Створити `src/main/java/FoodDeliveryWebView.java`: `list`, `added`, `updated`, `deleted` і відображення `FailureReason` на коди 400, 404, 409, 500; успіх 200 або 201 (FR-008)

### Контролер

- [X] T012 Створити `src/main/java/FoodDeliveryController.java` з конструктором `(Order, FoodDeliveryWebView)` і методами `list`, `add`, `update`, `delete`; створює `BasketItem` зі значень запиту, відмову конструктора передає вигляду як відмову `VALIDATION` (FR-006)

### Вебсервер (інфраструктура)

- [X] T013 Створити інтерфейс `src/main/java/WebServer.java` з методом `start(FoodDeliveryController, int)` без типів Javalin (FR-012)
- [X] T014 Створити `src/main/java/JavalinWebServer.java`: статичні файли `/public`, маршрути `GET`, `POST`, `PUT`, `DELETE` `/api/fooddelivery`, перетворення тіла JSON на значення, запис `ApiResponse` у JSON (FR-007, FR-013)
- [X] T015 Додати до `src/main/java/FoodDeliveryModule.java` прив'язку `WebServer` → `JavalinWebServer` в області Singleton (FR-014)

**Контрольна точка**: `mvn clean compile` збирає проєкт; `io.javalin` і `com.fasterxml.jackson` імпортує лише `JavalinWebServer`.

---

## Фаза 3: Історія користувача 1 — Перегляд кошика на вебсторінці (P1)

- [X] T016 [US1] Переписати `src/main/java/Main.java`: отримати `Order` через `OrderModule` і `Injector` з початковим станом O-001, створити `FoodDeliveryWebView` і `FoodDeliveryController`, отримати `WebServer` з `Injector` і запустити на порту 8080; вивести «Вебсервер запущено: http://localhost:8080»; вилучити консольні сценарії (FR-015–FR-017)
- [X] T017 [US1] Вилучити `src/main/java/BasketItemsWebPage.java` (FR-016)
- [X] T018 [P] [US1] Створити `src/main/resources/public/index.html`: заголовок, номер замовлення, таблиця «Страва», «Кількість», «Ціна одиниці, грн», дії; форма `novalidate`; місце для повідомлення (FR-009)
- [X] T019 [P] [US1] Створити `src/main/resources/public/style.css` у стилі «Ретро-термінал»: моноширинний шрифт, зелений текст на чорному тлі, прості рамки, червона кнопка «Видалити», різне оформлення класів `success` і `failure` (FR-011)
- [X] T020 [US1] Створити `src/main/resources/public/script.js`: читання списку `fetch('/api/fooddelivery')`, показ таблиці або рядка «Кошик порожній…» (FR-009, FR-010)

---

## Фаза 4: Історія користувача 2 — Додавання, виправлення й видалення (P1)

- [X] T021 [US2] Додати до `src/main/resources/public/script.js` надсилання форми (`POST` або `PUT` з `encodeURIComponent`), кнопки «Змінити» й «Видалити», показ повідомлення сервера й повторне читання списку після кожної зміни; без перевірки даних і без стилів у коді (FR-010)

---

## Фаза 5: Історія користувача 3 — Відмова сервера (P1)

- [X] T022 [US3] Перевірити запитами `curl` і на вебсторінці відмови R1–R7 з кодами 400, 404, 409 і незмінною таблицею; перевірити, що після відмови значення форми лишаються (SC-003)

---

## Фаза 6: Історія користувача 4 — Збирання, запуск і документація (P2)

- [X] T023 [US4] Переписати `README.md`: опис класів моделі, вигляду й контролера, команди Maven, адреса `http://localhost:8080/`, маршрути, правила R1–R7, стиль «Ретро-термінал» (FR-018)
- [X] T024 [P] [US4] Оновити `docs/class.mmd`: блоки `namespace` model, view, controller, infrastructure; нові класи й методи; вилучити `BasketItemsWebPage` (FR-019)
- [X] T025 [P] [US4] Оновити `docs/sequence.mmd`: запуск вебсервера й шляхи `GET`, `POST`, `PUT`, `DELETE` від вебсторінки до бази даних з блоками `box` (FR-019)
- [X] T026 [P] [US4] Створити `docs/component.puml`: пакети view, controller, model, infrastructure, actor, node, database, інтерфейси `BasketItemStorageService` і `WebServer` (FR-019)
- [X] T027 [US4] Оновити `docs/crc.xlsx`: картки `FoodDeliveryController`, `FoodDeliveryWebView`, `JavalinWebServer`, `OperationResult`; вилучити `BasketItemsWebPage`; оновити `Order`, `Main`, `FoodDeliveryModule` (FR-020)

---

## Фаза 7: Перевірка

- [X] T028 Запустити `mvn clean compile exec:java`, перевірити журнал і рядок про запуск, відсутність консольних сценаріїв (SC-001, SC-005)
- [X] T029 На вебсторінці додати дві позиції, виправити одну, видалити одну, спричинити відмову; звірити таблицю з `target/fooddelivery.db` (SC-002, SC-003)
- [X] T030 Перевірити, що порт, зайнятий іншою програмою, дає «Відмова: …» і код 1 (FR-017)
- [X] T031 Перевірити пошуком у коді: Javalin і Jackson лише в `JavalinWebServer`, SQL лише в `SqliteBasketItemStorageService`, немає `new Order(` і `BasketItemsWebPage` (SC-004)
- [X] T032 Зупинити програму й переконатися, що порт 8080 вільний

---

## Залежності та порядок виконання

- Фаза 1 → Фаза 2 → Фази 3–6 → Фаза 7.
- T006 → T007 → T009; T003–T005 → T009; T010 → T011 → T012; T012 → T013 → T014 → T015 → T016.
- T020 → T021.

### Паралельні можливості

- T003, T004, T005, T010 — різні нові файли.
- T018 і T019 — різні статичні файли.
- T024, T025, T026 — різні файли діаграм.

## Стратегія реалізації

### MVP

Фази 1–3: вебсервер віддає сторінку й показує позиції з бази даних.

### Інкрементальна доставка

Далі зміна даних (Фаза 4), перевірка відмов (Фаза 5), документація й діаграми (Фаза 6) і загальна перевірка (Фаза 7).
