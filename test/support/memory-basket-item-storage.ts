import type { BasketItem } from '../../src/model/basket-item.js';
import type { BasketItemStorageService } from '../../src/model/basket-item-storage-service.js';
import { StorageException } from '../../src/model/storage-exception.js';

/**
 * Підставна реалізація сервісу збереження для тестів: позиції в масиві, без SQLite.
 * Поле failing імітує збій бази даних (кожен метод кидає StorageException).
 */
export class MemoryBasketItemStorage implements BasketItemStorageService {
    readonly rows: { orderId: string; item: BasketItem }[] = [];
    failing = false;
    calls = 0;

    findBasketItems(orderId: string): BasketItem[] {
        this.check('не вдалося прочитати позиції кошика');
        return this.rows.filter(row => row.orderId === orderId).map(row => row.item);
    }

    containsBasketItem(orderId: string, dishName: string): boolean {
        this.check('не вдалося перевірити страву «' + dishName + '» у кошику');
        return this.rows.some(row => row.orderId === orderId && row.item.dishName === dishName);
    }

    addBasketItem(orderId: string, item: BasketItem): void {
        this.check('не вдалося додати позицію «' + item.dishName + '»');
        this.rows.push({ orderId, item });
    }

    updateBasketItem(orderId: string, item: BasketItem): boolean {
        this.check('не вдалося змінити позицію «' + item.dishName + '»');
        const row = this.rows.find(r => r.orderId === orderId && r.item.dishName === item.dishName);
        if (row === undefined) {
            return false;
        }
        row.item = item;
        return true;
    }

    deleteBasketItem(orderId: string, dishName: string): boolean {
        this.check('не вдалося видалити позицію «' + dishName + '»');
        const index = this.rows.findIndex(r => r.orderId === orderId && r.item.dishName === dishName);
        if (index === -1) {
            return false;
        }
        this.rows.splice(index, 1);
        return true;
    }

    /** Знімок вмісту для перевірки, що відмова нічого не змінила. */
    snapshot(): string {
        return JSON.stringify(this.rows);
    }

    private check(message: string): void {
        this.calls++;
        if (this.failing) {
            throw new StorageException(message);
        }
    }
}
