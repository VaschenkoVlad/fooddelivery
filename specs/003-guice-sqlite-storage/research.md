# Дослідження: Збереження позицій кошика в SQLite з Google Guice

**Задача**: `specs/003-guice-sqlite-storage` | **Дата**: 2026-12-04

## R1. Версії JDK і Maven

- **Рішення**: JDK 21 (Eclipse Temurin 21.0.13.1, LTS), Maven 3.9.11; `maven.compiler.release` = 21.
- **Обґрунтування**: Вимога задачі — JDK 21 або новіший. Maven 3.9.11 — стабільна гілка 3.x, сумісна з усіма обраними плагінами. На локальній машині команди `mvn` немає, тому Maven 3.9.11 встановлюється з архіву Apache без зміни системних налаштувань; у GitHub Codespace Maven уже є.
- **Розглянуті альтернативи**: Java 17 з практичної роботи №2 — не відповідає вимозі задачі. Maven 4.0 — ще має бета-плагіни за замовчуванням.

## R2. Google Guice

- **Рішення**: `com.google.inject:guice:7.0.0`.
- **Обґрунтування**: Остання стабільна версія в Maven Central; підтримує `com.google.inject.Inject` і `jakarta.inject.Inject`, працює на Java 21. Використовуються `AbstractModule`, `bind(...).to(...)`, `@Provides`, `@Singleton`, `@Named`, `Guice.createInjector(...)`, `createChildInjector(...)`, `getInstance(...)`.
- **Розглянуті альтернативи**: Guice 6.x (простір імен `javax.inject`) — застаріла; ручне впровадження без фреймворку — суперечить вимозі задачі.

## R3. Драйвер SQLite

- **Рішення**: `org.xerial:sqlite-jdbc:3.54.1.0`, JDBC URL `jdbc:sqlite:target/fooddelivery.db`.
- **Обґрунтування**: Містить рушій SQLite і нативні бібліотеки для Windows і Linux, тому окремий сервер чи встановлення не потрібні. Підтримує `INSERT … ON CONFLICT … DO UPDATE` (upsert), що дає змогу повторно запускати програму без дублікатів (уточнення 2026-12-04). Залежність `slf4j-api` у драйвері необов'язкова, тому попереджень SLF4J немає.
- **Розглянуті альтернативи**: H2 — інша СУБД, не відповідає вимозі; файли CSV — не база даних.

## R4. Як `Injector` отримує значення конструктора `Order`

- **Рішення**: Один кореневий `Injector` з `FoodDeliveryModule`; для кожного замовлення — дочірній `Injector` з `OrderModule`, який прив'язує `@Named("orderId")`, `Customer`, `PartnerRestaurant` і `@Named("requestedDeliveryTime")`; `Order` отримується викликом `getInstance(Order.class)`.
- **Обґрунтування**: У чотирьох сценаріях різні замовлення, тому значення конструктора не можна задати один раз. Дочірній `Injector` успадковує прив'язку `BasketItemStorageService` і одиночне з'єднання з базою даних, а `OrderModule` передає лише дані замовлення, не служби. Отже Guice керує однією залежністю — `BasketItemStorageService`.
- **Розглянуті альтернативи**: Окремий `Guice.createInjector(...)` на кожне замовлення — кожен відкривав би власне з'єднання; `AssistedInject` — додаткова бібліотека, і `Order` створювався б фабрикою, а не `getInstance(...)`; setter-метод — однаково потребує `@Inject`-конструктора або конструктора без параметрів, а поле не могло б бути `final`.

## R5. Спосіб впровадження залежності

- **Рішення**: Constructor Injection (`@Inject` на конструкторі `Order`, поле `basketItemStorage` — `final`, перевірка `Objects.requireNonNull`).
- **Обґрунтування**: Замовлення без сервісу збереження не має сенсу, а `final` гарантує, що залежність не зміниться після створення. Порядок дій `Injector` простіший: спочатку створюється `SqliteBasketItemStorageService`, потім `Order`.
- **Розглянуті альтернативи**: Method Injection через `setBasketItemStorage(...)` — поле не `final`, потрібна перевірка перед кожним збереженням.

## R6. Ключ запису та читання для вебсторінки

- **Рішення**: Первинний ключ `(order_id, line_number)`, де `line_number` — номер позиції в кошику після додавання (`items.size()`). Читання — `findBasketItemsByOrder()` повертає `Map<String, List<BasketItem>>` у порядку `order_id, line_number`.
- **Обґрунтування**: Без нового класу-запису передаються і ціле (ідентифікатор замовлення), і частини; номер позиції відновлюється з індексу в списку.
- **Розглянуті альтернативи**: Автоінкрементний ідентифікатор — дублікати під час повторного запуску; ідентифікатор запуску (UUID) — зайва складність.

## R7. Плагіни збирання й кодування

- **Рішення**: `maven-compiler-plugin` 3.14.0, `exec-maven-plugin` 3.6.3 з `mainClass` = `Main`; `project.build.sourceEncoding` = UTF-8; вебсторінка з `<meta charset="UTF-8">`. У Windows перед запуском `chcp 65001` і `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8`.
- **Обґрунтування**: `exec:java` запускає `Main` у тому самому процесі Maven, тому одна команда `mvn clean compile exec:java` і збирає, і запускає. Явні версії плагінів роблять збирання відтворюваним.
- **Розглянуті альтернативи**: `maven-shade-plugin` і запуск `java -jar` — довша інструкція без потреби.
