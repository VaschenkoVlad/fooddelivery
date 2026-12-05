import { readFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FoodDeliveryController } from '../src/controller/food-delivery-controller.js';
import { ExpressWebServer } from '../src/infrastructure/express-web-server.js';
import { SqliteBasketItemStorageService } from '../src/infrastructure/sqlite-basket-item-storage-service.js';
import { Customer } from '../src/model/customer.js';
import { Order } from '../src/model/order.js';
import { PartnerRestaurant } from '../src/model/partner-restaurant.js';
import { FoodDeliveryWebView } from '../src/view/food-delivery-web-view.js';

/*
 * Тести маршрутів /api/fooddelivery: той самий застосунок Express, що запускає main.ts,
 * на вільному порту; модель працює з базою даних SQLite у пам'яті.
 */
const API = '/api/fooddelivery';
const ROOT = path.join(import.meta.dirname, '..');
const BORSHCH = { dishName: 'Борщ український', quantity: 1, unitPrice: 150 };
const VARENYKY = { dishName: 'Вареники з картоплею', quantity: 2, unitPrice: 95 };
const FORBIDDEN = 'Змінювати кошик можна лише для замовлення у стані «Чернетка». Поточний стан: Подано.';

let connection: DatabaseSync;
let order: Order;
let server: Server;
let baseUrl: string;

interface Reply {
    status: number;
    body: any;
}

beforeEach(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    connection = new DatabaseSync(':memory:');
    order = new Order('O-001', new Customer('C-001', 'Олена', 'вул. Хрещатик, 1'),
        new PartnerRestaurant('R-001', 'Ресторан «Смак»'), '18:30', new SqliteBasketItemStorageService(connection));
    const controller = new FoodDeliveryController(order, new FoodDeliveryWebView());
    server = new ExpressWebServer().createApp(controller).listen(0);
    await new Promise(resolve => server.once('listening', resolve));
    baseUrl = 'http://localhost:' + (server.address() as AddressInfo).port;
});

afterEach(async () => {
    await new Promise(resolve => server.close(resolve));
    connection.close();
    vi.restoreAllMocks();
});

async function send(method: string, url: string, body?: unknown): Promise<Reply> {
    const init: RequestInit = { method };
    if (body !== undefined) {
        init.headers = { 'Content-Type': 'application/json' };
        init.body = typeof body === 'string' ? body : JSON.stringify(body);
    }
    const response = await fetch(baseUrl + url, init);
    return { status: response.status, body: await response.json() };
}

function item(name: string): string {
    return API + '/' + encodeURIComponent(name);
}

async function listed(): Promise<unknown[]> {
    return (await send('GET', API)).body.items;
}

describe('GET /api/fooddelivery і вебсторінка (М1, М5)', () => {
    it('порожній кошик: 200 і список без позицій', async () => {
        expect(await send('GET', API)).toEqual({ status: 200, body: { orderId: 'O-001', items: [] } });
    });

    it('200 зі списком у порядку додавання', async () => {
        await send('POST', API, BORSHCH);
        await send('POST', API, VARENYKY);
        expect((await send('GET', API)).body).toEqual({ orderId: 'O-001', items: [BORSHCH, VARENYKY] });
    });

    it('500, якщо базу даних не вдалося прочитати', async () => {
        connection.exec('DROP TABLE basket_items');
        expect(await send('GET', API)).toEqual({
            status: 500, body: { message: 'Відмова бази даних: не вдалося прочитати позиції кошика.' },
        });
    });

    it.each(['index.html', 'script.js', 'style.css'])('віддає %s без змін відносно Java-версії', async file => {
        const response = await fetch(baseUrl + (file === 'index.html' ? '/' : '/' + file));
        expect(response.status).toBe(200);
        const legacy = readFileSync(path.join(ROOT, 'legacy-java', 'src', 'main', 'resources', 'public', file), 'utf8');
        expect(await response.text()).toBe(legacy);
    });
});

describe('POST /api/fooddelivery (М2)', () => {
    it('201 і повідомлення про додавання', async () => {
        expect(await send('POST', API, BORSHCH)).toEqual({
            status: 201, body: { message: 'Позицію «Борщ український» додано до кошика замовлення O-001.' },
        });
        expect(await listed()).toEqual([BORSHCH]);
    });

    it.each([
        ['R1: порожня назва', { dishName: '  ', quantity: 1, unitPrice: 150 }, 'Назва страви не може бути порожньою.'],
        ['R1: назва не рядок', { dishName: 5, quantity: 1, unitPrice: 150 }, 'Назва страви не може бути порожньою.'],
        ['R2: кількість 0', { dishName: 'Узвар', quantity: 0, unitPrice: 30 }, 'Кількість має бути цілим числом, більшим за 0.'],
        ['R2: дробова кількість', { dishName: 'Узвар', quantity: 2.5, unitPrice: 30 }, 'Кількість має бути цілим числом, більшим за 0.'],
        ['R2: кількість поза межами int', { dishName: 'Узвар', quantity: 3000000000, unitPrice: 30 }, 'Кількість має бути цілим числом, більшим за 0.'],
        ['R2: кількість рядком', { dishName: 'Узвар', quantity: '2', unitPrice: 30 }, 'Кількість має бути цілим числом, більшим за 0.'],
        ['R3: ціна від\'ємна', { dishName: 'Узвар', quantity: 1, unitPrice: -5 }, 'Ціна одиниці має бути числом, більшим за 0.'],
        ['R3: ціна null', { dishName: 'Узвар', quantity: 1, unitPrice: null }, 'Ціна одиниці має бути числом, більшим за 0.'],
        ['некоректний JSON', '{"dishName": "Узвар", ', 'Назва страви не може бути порожньою.'],
    ])('400 (%s), кошик не змінено', async (_name, body, message) => {
        await send('POST', API, BORSHCH);
        expect(await send('POST', API, body)).toEqual({ status: 400, body: { message } });
        expect(await listed()).toEqual([BORSHCH]);
    });

    it('ціле число з дробовою частиною .0 приймається, як у Jackson', async () => {
        expect((await send('POST', API, '{"dishName":"Узвар","quantity":2.0,"unitPrice":30}')).status).toBe(201);
        expect(await listed()).toEqual([{ dishName: 'Узвар', quantity: 2, unitPrice: 30 }]);
    });

    it('400 (R4: страва вже є), кошик не змінено', async () => {
        await send('POST', API, BORSHCH);
        expect(await send('POST', API, { ...BORSHCH, dishName: ' Борщ український ' })).toEqual({
            status: 400,
            body: { message: 'Страва «Борщ український» уже є в кошику. Змініть кількість наявної позиції.' },
        });
        expect(await listed()).toEqual([BORSHCH]);
    });

    it('409 (R5: замовлення не в стані «Чернетка»), кошик не змінено', async () => {
        await send('POST', API, BORSHCH);
        order.submit();
        expect(await send('POST', API, VARENYKY)).toEqual({ status: 409, body: { message: FORBIDDEN } });
        expect(await listed()).toEqual([BORSHCH]);
    });
});

describe('PUT /api/fooddelivery/{id} (М3)', () => {
    beforeEach(async () => {
        await send('POST', API, BORSHCH);
    });

    it('200 і повідомлення з сумою; назва з кирилицею й пробілами в {id}', async () => {
        expect(await send('PUT', item('Борщ український'), { dishName: 'Борщ український', quantity: 2, unitPrice: 140 }))
            .toEqual({ status: 200, body: { message: 'Позицію «Борщ український» змінено: 2 шт. × 140.00 грн.' } });
        expect(await listed()).toEqual([{ dishName: 'Борщ український', quantity: 2, unitPrice: 140 }]);
    });

    it('400 (R1–R3), кошик не змінено', async () => {
        expect(await send('PUT', item('Борщ український'), { dishName: 'Борщ український', quantity: -1, unitPrice: 140 }))
            .toEqual({ status: 400, body: { message: 'Кількість має бути цілим числом, більшим за 0.' } });
        expect(await listed()).toEqual([BORSHCH]);
    });

    it('400 (R7: назву змінювати не можна), кошик не змінено', async () => {
        expect(await send('PUT', item('Борщ український'), { ...BORSHCH, dishName: 'Пельмені' })).toEqual({
            status: 400,
            body: {
                message: 'Назву страви змінювати не можна: у запиті «Пельмені», а позиція «Борщ український». '
                    + 'Видаліть позицію й додайте нову.',
            },
        });
        expect(await listed()).toEqual([BORSHCH]);
    });

    it('404 (R6: позиції немає), кошик не змінено', async () => {
        expect(await send('PUT', item('Узвар'), { dishName: 'Узвар', quantity: 1, unitPrice: 30 })).toEqual({
            status: 404, body: { message: 'Позиції «Узвар» немає в кошику замовлення O-001.' },
        });
        expect(await listed()).toEqual([BORSHCH]);
    });

    it('409 (R5), кошик не змінено', async () => {
        order.submit();
        expect(await send('PUT', item('Борщ український'), { ...BORSHCH, quantity: 5 }))
            .toEqual({ status: 409, body: { message: FORBIDDEN } });
        expect(await listed()).toEqual([BORSHCH]);
    });
});

describe('DELETE /api/fooddelivery/{id} (М4)', () => {
    beforeEach(async () => {
        await send('POST', API, BORSHCH);
        await send('POST', API, VARENYKY);
    });

    it('200 і повідомлення про видалення', async () => {
        expect(await send('DELETE', item('Вареники з картоплею'))).toEqual({
            status: 200, body: { message: 'Позицію «Вареники з картоплею» видалено з кошика замовлення O-001.' },
        });
        expect(await listed()).toEqual([BORSHCH]);
    });

    it('404 (R6), кошик не змінено', async () => {
        expect(await send('DELETE', item('Узвар'))).toEqual({
            status: 404, body: { message: 'Позиції «Узвар» немає в кошику замовлення O-001.' },
        });
        expect(await listed()).toEqual([BORSHCH, VARENYKY]);
    });

    it('409 (R5), кошик не змінено', async () => {
        order.submit();
        expect(await send('DELETE', item('Борщ український'))).toEqual({ status: 409, body: { message: FORBIDDEN } });
        expect(await listed()).toEqual([BORSHCH, VARENYKY]);
    });
});
