# Швидка перевірка: Вебінтерфейс кошика замовлення

## 1. Збирання й запуск

```powershell
chcp 65001
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
mvn clean compile exec:java
```

Очікування: у консолі журнал Javalin із рядком `Listening on http://localhost:8080/` і рядок `Вебсервер запущено: http://localhost:8080`; консольних сценаріїв немає.

## 2. Вебсторінка

Відкрити `http://localhost:8080/`. Таблиця порожня з рядком «Кошик порожній…», сторінка в стилі «Ретро-термінал».

1. Додати «Борщ український», 1, 150 і «Вареники з картоплею», 2, 95 — повідомлення про успіх, дві позиції в таблиці.
2. Натиснути «Змінити» у рядку вареників, увести кількість 3, «Зберегти» — таблиця показує 3.
3. Додати «Узвар», 1, 40 і натиснути «Видалити» в його рядку — позиції немає.
4. Додати «Борщ український» ще раз — повідомлення про відмову (R4), таблиця без змін.

## 3. Маршрути без вебсторінки

```powershell
curl.exe -s http://localhost:8080/api/fooddelivery
curl.exe -s -X POST -H "Content-Type: application/json" -d '{\"dishName\":\"\",\"quantity\":1,\"unitPrice\":10}' http://localhost:8080/api/fooddelivery
curl.exe -s -X DELETE http://localhost:8080/api/fooddelivery/%D0%A3%D0%B7%D0%B2%D0%B0%D1%80
```

Очікування: 200 зі списком, 400 (R1), 404 (R6).

## 4. Порт зайнятий

Не зупиняючи першу програму, запустити другу: «Відмова: не вдалося запустити вебсервер на порту 8080 …», код завершення 1.

## 5. Перевірка коду

- `io.javalin` і `com.fasterxml.jackson` імпортує лише `JavalinWebServer.java`.
- SQL-запити є лише в `SqliteBasketItemStorageService.java`.
- У коді немає `new Order(` і класу `BasketItemsWebPage`.
- Зупинити програму Ctrl+C; перевірити `target/fooddelivery.db` у SQLite Viewer.
