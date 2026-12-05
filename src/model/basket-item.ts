import { isBlank, trimText } from './java-text.js';

/**
 * Позиція кошика - частина композиції Order - BasketItem.
 * Конструктор перевіряє правила R1–R3 і відмовляє винятком RangeError
 * (у Java - IllegalArgumentException) з поясненням українською.
 */
export class BasketItem {
    readonly dishName: string;
    readonly quantity: number;
    readonly unitPrice: number;

    constructor(dishName: string, quantity: number, unitPrice: number) {
        if (dishName == null) {
            throw new TypeError('Назва страви не може бути null.');
        }
        // R1: назва обов'язкова
        if (isBlank(dishName)) {
            throw new RangeError('Назва страви не може бути порожньою.');
        }
        // R2: кількість - ціле число, більше за 0 (у Java тип int)
        if (!Number.isInteger(quantity) || quantity <= 0) {
            throw new RangeError('Кількість має бути цілим числом, більшим за 0.');
        }
        // R3: ціна одиниці - скінченне число, більше за 0
        if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
            throw new RangeError('Ціна одиниці має бути числом, більшим за 0.');
        }
        this.dishName = trimText(dishName);
        this.quantity = quantity;
        this.unitPrice = unitPrice;
    }
}
