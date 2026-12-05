/**
 * Рядок таблиці вебсторінки (view): значення атрибутів однієї позиції кошика.
 */
export class BasketItemRow {
    constructor(readonly dishName: string, readonly quantity: number, readonly unitPrice: number) {
    }
}
