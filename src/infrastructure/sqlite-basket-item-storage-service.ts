import type { DatabaseSync } from 'node:sqlite';
import { BasketItem } from '../model/basket-item.js';
import type { BasketItemStorageService } from '../model/basket-item-storage-service.js';
import { requireNonNull } from '../model/java-text.js';
import { StorageException } from '../model/storage-exception.js';

interface BasketItemRecord {
    dish_name: string;
    quantity: number;
    unit_price: number;
}

/**
 * Реалізація {@link BasketItemStorageService} на основі SQLite (інфраструктура).
 * Єдиний клас проєкту з SQL-запитами (принцип X конституції). З'єднання з базою
 * даних впроваджує корінь композиції через конструктор.
 */
export class SqliteBasketItemStorageService implements BasketItemStorageService {
    private readonly connection: DatabaseSync;

    constructor(connection: DatabaseSync) {
        this.connection = requireNonNull(connection, "З'єднання з базою даних не може бути null.");
        this.createTableIfMissing();
    }

    private createTableIfMissing(): void {
        const ddl = 'CREATE TABLE IF NOT EXISTS basket_items ('
            + 'order_id TEXT NOT NULL, '
            + 'line_number INTEGER NOT NULL, '
            + 'dish_name TEXT NOT NULL, '
            + 'quantity INTEGER NOT NULL CHECK (quantity > 0), '
            + 'unit_price REAL NOT NULL CHECK (unit_price > 0), '
            + 'PRIMARY KEY (order_id, line_number))';
        try {
            this.connection.exec(ddl);
        } catch (e) {
            throw new StorageException('не вдалося створити таблицю basket_items', e);
        }
    }

    findBasketItems(orderId: string): BasketItem[] {
        const select = 'SELECT dish_name, quantity, unit_price FROM basket_items '
            + 'WHERE order_id = ? ORDER BY line_number';
        let rows: BasketItemRecord[];
        try {
            rows = this.connection.prepare(select).all(orderId) as unknown as BasketItemRecord[];
        } catch (e) {
            throw new StorageException('не вдалося прочитати позиції кошика', e);
        }
        return rows.map(row => new BasketItem(row.dish_name, row.quantity, row.unit_price));
    }

    containsBasketItem(orderId: string, dishName: string): boolean {
        const select = 'SELECT 1 FROM basket_items WHERE order_id = ? AND dish_name = ?';
        try {
            return this.connection.prepare(select).get(orderId, dishName) !== undefined;
        } catch (e) {
            throw new StorageException('не вдалося перевірити страву «' + dishName + '» у кошику', e);
        }
    }

    addBasketItem(orderId: string, item: BasketItem): void {
        // Номер нової позиції: на одиницю більший за найбільший номер у кошику замовлення
        const insert = 'INSERT INTO basket_items (order_id, line_number, dish_name, quantity, unit_price) '
            + 'SELECT ?, COALESCE(MAX(line_number), 0) + 1, ?, ?, ? FROM basket_items WHERE order_id = ?';
        try {
            this.connection.prepare(insert).run(orderId, item.dishName, item.quantity, item.unitPrice, orderId);
        } catch (e) {
            throw new StorageException('не вдалося додати позицію «' + item.dishName + '»', e);
        }
    }

    updateBasketItem(orderId: string, item: BasketItem): boolean {
        const update = 'UPDATE basket_items SET quantity = ?, unit_price = ? '
            + 'WHERE order_id = ? AND dish_name = ?';
        try {
            return Number(this.connection.prepare(update).run(item.quantity, item.unitPrice, orderId, item.dishName).changes) > 0;
        } catch (e) {
            throw new StorageException('не вдалося змінити позицію «' + item.dishName + '»', e);
        }
    }

    deleteBasketItem(orderId: string, dishName: string): boolean {
        const remove = 'DELETE FROM basket_items WHERE order_id = ? AND dish_name = ?';
        try {
            return Number(this.connection.prepare(remove).run(orderId, dishName).changes) > 0;
        } catch (e) {
            throw new StorageException('не вдалося видалити позицію «' + dishName + '»', e);
        }
    }
}
