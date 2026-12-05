# Контракт: інтерфейси `WebServer` і `BasketItemStorageService` мовою TypeScript

Методи й обов'язки ті самі, що в [004 contracts/web-server.md](../../004-fooddelivery-web-mvc/contracts/web-server.md).

## WebServer (infrastructure)

```ts
export interface WebServer {
  /** Оголошує маршрути, налаштовує статичні файли й запускає вебсервер на порту. */
  start(controller: FoodDeliveryController, port: number): Promise<void>;
}
```

- Типів Express в інтерфейсі немає.
- `start` повертає `Promise`, бо Node.js відкриває порт асинхронно: `Promise` виконується, коли сервер слухає порт, і відхиляється з помилкою, якщо порт зайнятий. У Java `Javalin.start()` кидав виняток синхронно; повідомлення «Відмова: …» в обох версіях формує запускний код (`Main` → `main.ts`).
- Реалізація `ExpressWebServer` створюється один раз у корені композиції `src/main.ts` і зберігається в змінній типу `WebServer`.
- `ExpressWebServer.createApp(controller)` повертає налаштований застосунок Express без запуску; ним користуються `start()` і тести маршрутів (spec.md, З4).

## BasketItemStorageService (model)

```ts
export interface BasketItemStorageService {
  findBasketItems(orderId: string): BasketItem[];
  containsBasketItem(orderId: string, dishName: string): boolean;
  addBasketItem(orderId: string, item: BasketItem): void;
  updateBasketItem(orderId: string, item: BasketItem): boolean;
  deleteBasketItem(orderId: string, dishName: string): boolean;
}
```

- Методи синхронні, як у Java: `DatabaseSync` модуля `node:sqlite` виконує запити синхронно.
- Якщо SQL-запит не виконався, реалізація кидає `StorageException` з тим самим поясненням українською.
- `addBasketItem` використовує той самий запит `INSERT … SELECT ?, COALESCE(MAX(line_number), 0) + 1, …`.
- Підставна реалізація для тестів зберігає позиції в масиві й може імітувати збій бази даних.
