# Контракт: інтерфейси `WebServer` і `BasketItemStorageService`

## WebServer (infrastructure)

```java
public interface WebServer {
    /** Оголошує маршрути, налаштовує статичні файли й запускає вебсервер на порту. */
    void start(FoodDeliveryController controller, int port);
}
```

- Типів Javalin, Jetty і Jackson в інтерфейсі немає.
- Реалізація `JavalinWebServer` прив'язується в `FoodDeliveryModule` в області видимості Singleton.
- Якщо порт зайнятий, `start` кидає неперевірюваний виняток; повідомлення «Відмова: …» формує `Main`.

## BasketItemStorageService (model)

```java
public interface BasketItemStorageService {
    List<BasketItem> findBasketItems(String orderId);
    boolean containsBasketItem(String orderId, String dishName);
    void addBasketItem(String orderId, BasketItem item);
    boolean updateBasketItem(String orderId, BasketItem item);
    boolean deleteBasketItem(String orderId, String dishName);
}
```

- Методи названо мовою предметної області; SQL — лише в `SqliteBasketItemStorageService`.
- Якщо SQL-запит не виконався, реалізація кидає `StorageException` з поясненням українською.
- `addBasketItem` обчислює номер позиції як найбільший номер замовлення плюс 1 одним запитом `INSERT … SELECT COALESCE(MAX(line_number), 0) + 1`.
