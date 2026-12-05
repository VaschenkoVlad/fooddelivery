import type { BasketItemRow } from './basket-item-row.js';

/**
 * Дані відповіді на читання (view): ідентифікатор замовлення й рядки таблиці.
 */
export class BasketListBody {
    constructor(readonly orderId: string, readonly items: readonly BasketItemRow[]) {
    }
}
