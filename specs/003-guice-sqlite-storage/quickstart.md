# Швидка перевірка: Збереження позицій кошика в SQLite з Google Guice

## Передумови

- JDK 21 або новіший (`java -version`).
- Maven 3.9+ (`mvn -version`). Якщо команди немає, встановити Maven і додати його теку `bin` до `PATH`.
- Робоча тека — корінь репозиторію `fooddelivery`, гілка `di`.

## 1. Збирання й запуск

Windows PowerShell:

```powershell
chcp 65001
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
mvn clean compile exec:java
```

GitHub Codespace (bash):

```bash
mvn clean compile exec:java
```

**Очікувано**: `BUILD SUCCESS`; спершу чотири сценарії з тим самим виводом, що й у практичній роботі №2, потім блок «Збережені позиції кошика» з числом 4 і шляхом `target/basket-items.html` (див. [contracts/basket-items-web-page.md](contracts/basket-items-web-page.md)).

## 2. Вміст бази даних

Відкрити у VS Code файл `target/fooddelivery.db` розширенням SQLite Viewer.

**Очікувано**: таблиця `basket_items` з 4 рядками з [data-model.md](data-model.md).

## 3. Вебсторінка

Відкрити `target/basket-items.html` через Live Server («Open with Live Server») або напряму в браузері.

**Очікувано**: таблиця з тими самими 4 позиціями, українські назви без спотворень.

## 4. Повторний запуск без очищення

```powershell
mvn compile exec:java
```

**Очікувано**: у таблиці `basket_items` знову 4 рядки, дублікатів немає.

## 5. Інверсія залежностей у коді

```powershell
Select-String -Path src\main\java\*.java -Pattern "new Order\("
Select-String -Path src\main\java\*.java -Pattern "SELECT |INSERT |CREATE TABLE" | Select-Object Filename -Unique
```

**Очікувано**: перша команда нічого не знаходить; друга знаходить лише `SqliteBasketItemStorageService.java`.

## 6. Репозиторій

`git status` після запуску не показує файлів із теки `target`.
