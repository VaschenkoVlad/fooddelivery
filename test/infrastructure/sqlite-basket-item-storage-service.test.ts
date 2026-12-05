import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { SqliteBasketItemStorageService } from '../../src/infrastructure/sqlite-basket-item-storage-service.js';
import { BasketItem } from '../../src/model/basket-item.js';
import { StorageException } from '../../src/model/storage-exception.js';

// База даних у пам'яті: файл data/fooddelivery.db тест не створює й не змінює
let connection: DatabaseSync;
let storage: SqliteBasketItemStorageService;

beforeEach(() => {
    connection = new DatabaseSync(':memory:');
    storage = new SqliteBasketItemStorageService(connection);
});

function lines(): unknown[] {
    return connection.prepare('SELECT order_id, line_number, dish_name, quantity, unit_price FROM basket_items '
        + 'ORDER BY order_id, line_number').all().map(row => ({ ...row }));
}

describe('SqliteBasketItemStorageService (К11)', () => {
    it('створює таблицю basket_items з тими самими стовпцями, що в Java-версії', () => {
        const columns = connection.prepare('PRAGMA table_info(basket_items)').all() as unknown as { name: string; type: string; pk: number }[];
        expect(columns.map(c => [c.name, c.type, c.pk])).toEqual([
            ['order_id', 'TEXT', 1],
            ['line_number', 'INTEGER', 2],
            ['dish_name', 'TEXT', 0],
            ['quantity', 'INTEGER', 0],
            ['unit_price', 'REAL', 0],
        ]);
    });

    it('повертає позиції в порядку додавання; номер нової позиції - MAX + 1 після видалення', () => {
        storage.addBasketItem('O-001', new BasketItem('Борщ український', 1, 150));
        storage.addBasketItem('O-001', new BasketItem('Вареники з картоплею', 2, 95));
        storage.addBasketItem('O-002', new BasketItem('Узвар', 1, 30));
        expect(storage.deleteBasketItem('O-001', 'Борщ український')).toBe(true);
        storage.addBasketItem('O-001', new BasketItem('Деруни', 3, 85.5));
        expect(lines()).toEqual([
            { order_id: 'O-001', line_number: 2, dish_name: 'Вареники з картоплею', quantity: 2, unit_price: 95 },
            { order_id: 'O-001', line_number: 3, dish_name: 'Деруни', quantity: 3, unit_price: 85.5 },
            { order_id: 'O-002', line_number: 1, dish_name: 'Узвар', quantity: 1, unit_price: 30 },
        ]);
        expect(storage.findBasketItems('O-001').map(item => item.dishName)).toEqual(['Вареники з картоплею', 'Деруни']);
    });

    it('перевіряє наявність, виправляє й видаляє лише позиції свого замовлення', () => {
        storage.addBasketItem('O-001', new BasketItem('Узвар', 1, 30));
        expect(storage.containsBasketItem('O-001', 'Узвар')).toBe(true);
        expect(storage.containsBasketItem('O-002', 'Узвар')).toBe(false);
        expect(storage.updateBasketItem('O-001', new BasketItem('Узвар', 4, 35))).toBe(true);
        expect(storage.updateBasketItem('O-002', new BasketItem('Узвар', 4, 35))).toBe(false);
        expect(storage.findBasketItems('O-001')[0]).toEqual(new BasketItem('Узвар', 4, 35));
        expect(storage.deleteBasketItem('O-002', 'Узвар')).toBe(false);
        expect(storage.deleteBasketItem('O-001', 'Узвар')).toBe(true);
        expect(storage.findBasketItems('O-001')).toEqual([]);
    });

    it('помилку SQL перетворює на StorageException з поясненням українською', () => {
        connection.exec('DROP TABLE basket_items');
        expect(() => storage.findBasketItems('O-001')).toThrow(StorageException);
        expect(() => storage.findBasketItems('O-001')).toThrow('не вдалося прочитати позиції кошика');
        expect(() => storage.addBasketItem('O-001', new BasketItem('Узвар', 1, 30)))
            .toThrow('не вдалося додати позицію «Узвар»');
    });
});
