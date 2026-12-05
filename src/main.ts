import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { FoodDeliveryController } from './controller/food-delivery-controller.js';
import { ExpressWebServer } from './infrastructure/express-web-server.js';
import { SqliteBasketItemStorageService } from './infrastructure/sqlite-basket-item-storage-service.js';
import type { WebServer } from './infrastructure/web-server.js';
import type { BasketItemStorageService } from './model/basket-item-storage-service.js';
import { Customer } from './model/customer.js';
import { Order } from './model/order.js';
import { PartnerRestaurant } from './model/partner-restaurant.js';
import { FoodDeliveryWebView } from './view/food-delivery-web-view.js';

/*
 * Корінь композиції (замість модулів Google Guice FoodDeliveryModule, OrderModule і класу Main):
 * єдине місце, де інтерфейси прив'язуються до реалізацій і відкривається з'єднання з базою даних.
 * Запускає вебінтерфейс кошика замовлення; консольних сценаріїв немає.
 */
const PORT = 8080;
const DATABASE_FILE = 'data/fooddelivery.db';

/** З'єднання з файлом бази даних у теці data (у Java - метод @Provides модуля FoodDeliveryModule). */
function openConnection(): DatabaseSync {
    try {
        mkdirSync('data', { recursive: true });
        return new DatabaseSync(DATABASE_FILE);
    } catch (e) {
        throw new Error("Відмова: не вдалося відкрити з'єднання з базою даних " + DATABASE_FILE + ' - '
            + (e instanceof Error ? e.message : String(e)), { cause: e });
    }
}

/** Замовлення O-001 у стані «Чернетка»; сервіс збереження впроваджується через конструктор. */
function createOrder(storage: BasketItemStorageService): Order {
    const customer = new Customer('C-001', 'Олена', 'вул. Хрещатик, 1');
    const restaurant = new PartnerRestaurant('R-001', 'Ресторан «Смак»');
    return new Order('O-001', customer, restaurant, '18:30', storage);
}

async function main(): Promise<void> {
    let controller: FoodDeliveryController;
    let server: WebServer;
    try {
        // Інверсія залежностей: Order знає лише інтерфейс, а реалізацію обирає корінь композиції
        const storage: BasketItemStorageService = new SqliteBasketItemStorageService(openConnection());
        const order = createOrder(storage);
        // Контролер отримує модель і вигляд через конструктор
        controller = new FoodDeliveryController(order, new FoodDeliveryWebView());
        // Вебсервер належить до інфраструктури: далі використовується лише інтерфейс WebServer
        server = new ExpressWebServer();
    } catch (e) {
        console.log(refusalMessage(e));
        process.exit(1);
    }
    try {
        await server.start(controller, PORT);
    } catch {
        console.log('Відмова: не вдалося запустити вебсервер на порту ' + PORT
            + ' (можливо, порт зайнятий іншою програмою).');
        process.exit(1);
    }
    console.log('Вебсервер запущено: http://localhost:' + PORT);
}

/** Повідомлення «Відмова: …» з ланцюжка причин помилки (як Main.refusalMessage у Java). */
function refusalMessage(error: unknown): string {
    for (let cause = error; cause instanceof Error; cause = cause.cause) {
        if (cause.message.startsWith('Відмова:')) {
            return cause.message;
        }
    }
    return 'Відмова: ' + (error instanceof Error ? error.message : String(error));
}

await main();
